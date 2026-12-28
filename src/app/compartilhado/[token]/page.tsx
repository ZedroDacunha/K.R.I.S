"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { MandalaAtributos } from "@/components/atributos/MandalaAtributos";
import { BotaoImprimir } from "@/components/ficha/BotaoImprimir";
import { FichaImpressao } from "@/components/ficha/FichaImpressao";
import { LogoKris } from "@/components/layout/LogoKris";
import { montarLinhasPericiasImpressao, resumirVitaisImpressao } from "@/lib/ficha/resumoImpressao";
import {
  lerEstadoFerimentos,
  LIMITE_TURNOS_MORRENDO,
  limiarMachucado,
} from "@/lib/regras/ferimentos";
import {
  lerEfeitosInsanidade,
  rotuloDuracaoEscopo,
} from "@/lib/regras/insanidade";
import {
  lerEstadoSanidade,
  LIMITE_RODADAS_ENLOUQUECENDO,
  limiarPerturbado,
} from "@/lib/regras/sanidade";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import { obterFichaCompartilhadaPorToken } from "@/lib/supabase/compartilhamento";
import { fichaSchema, type Ficha } from "@/schemas/ficha";

type AbaCompartilhada = "combate" | "habilidades" | "rituais" | "inventario" | "descricao";

const ABAS: Array<{ id: AbaCompartilhada; rotulo: string }> = [
  { id: "combate", rotulo: "Combate" },
  { id: "habilidades", rotulo: "Habilidades" },
  { id: "rituais", rotulo: "Rituais" },
  { id: "inventario", rotulo: "Inventário" },
  { id: "descricao", rotulo: "Descrição" },
];

export default function PaginaFichaCompartilhada() {
  const parametros = useParams<{ token: string }>();
  const token = parametros.token;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<AbaCompartilhada>("combate");

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    void obterFichaCompartilhadaPorToken(token).then((resultado) => {
      if (!ativo) return;
      if (!resultado.ok) {
        setErro(resultado.erro);
        setFicha(null);
        setCarregando(false);
        return;
      }
      const validacao = fichaSchema.safeParse(resultado.dados);
      if (!validacao.success) {
        setErro("Os dados deste compartilhamento não correspondem a uma ficha válida.");
        setFicha(null);
      } else {
        setFicha(validacao.data);
        setErro(null);
      }
      setCarregando(false);
    });
    return () => {
      ativo = false;
    };
  }, [token]);

  if (carregando) return <main className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">Carregando ficha compartilhada…</main>;

  if (!ficha) {
    return <main className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-xl font-semibold text-foreground">Ficha compartilhada indisponível</h1><p className="mt-2 text-sm text-muted-foreground">{erro ?? "Este link é inválido ou foi revogado."}</p></main>;
  }

  const fichaRecalculada = recalcularFicha(ficha);
  const derivados = calcularResumoDerivados(fichaRecalculada);
  const vitais = resumirVitaisImpressao(fichaRecalculada);
  const pericias = montarLinhasPericiasImpressao(fichaRecalculada);
  const fortitude = pericias.find((item) => item.chave === "fortitude");
  const reflexos = pericias.find((item) => item.chave === "reflexos");
  const estadoFerimentos = lerEstadoFerimentos(
    fichaRecalculada.condicoes,
    fichaRecalculada.vitais.pv.atual,
    vitais.pv.maxEfetivo
  );
  const limiarFerimentos = limiarMachucado(vitais.pv.maxEfetivo);
  const estadoSanidade = lerEstadoSanidade(
    fichaRecalculada.condicoes,
    fichaRecalculada.vitais.sanidade.atual,
    vitais.sanidade.maxEfetivo
  );
  const limiarSanidade = limiarPerturbado(vitais.sanidade.maxEfetivo);
  const efeitosInsanidade = lerEfeitosInsanidade(fichaRecalculada.condicoes);

  const blocoSanidade = (
    <section
      className="rounded-xl border border-border/70 bg-card/70 p-3"
      aria-label="Sanidade e insanidade"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Sanidade &amp; Insanidade
        </h2>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          Rodadas {estadoSanidade.rodadasEnlouquecendo}/{LIMITE_RODADAS_ENLOUQUECENDO}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {estadoSanidade.perturbado ? (
          <span
            className="rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/15 px-2 py-0.5 text-[10px] text-estado-sobrecarga"
            title={`SAN abaixo da metade (${limiarSanidade} ou menos). Sem penalidades automáticas.`}
          >
            Perturbado
          </span>
        ) : null}
        {estadoSanidade.enlouquecendo ? (
          <span
            className="rounded-full border border-vital-sanidade/40 bg-vital-sanidade/15 px-2 py-0.5 text-[10px] text-vital-sanidade"
            title={`Chegou a 0 SAN: ${estadoSanidade.rodadasEnlouquecendo}/${LIMITE_RODADAS_ENLOUQUECENDO} rodadas. Sem estabilizar, fica Insano na terceira.`}
          >
            Enlouquecendo {estadoSanidade.rodadasEnlouquecendo}/{LIMITE_RODADAS_ENLOUQUECENDO}
          </span>
        ) : null}
        {estadoSanidade.estabilizado ? (
          <span
            className="rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/15 px-2 py-0.5 text-[10px] text-estado-sobrecarga"
            title="SAN 0, estabilizado antes da terceira rodada. Cura de pelo menos 1 SAN encerra o estado."
          >
            Estabilizado
          </span>
        ) : null}
        {estadoSanidade.insano ? (
          <span
            className="rounded-full border border-vital-sanidade/40 bg-vital-sanidade/15 px-2 py-0.5 text-[10px] text-vital-sanidade"
            title="Personagem injogável: a ficha é entregue ao mestre."
          >
            Insano
          </span>
        ) : null}
        {!estadoSanidade.perturbado &&
        !estadoSanidade.enlouquecendo &&
        !estadoSanidade.estabilizado &&
        !estadoSanidade.insano ? (
          <span className="text-[10px] text-muted-foreground">Sem estados ativos.</span>
        ) : null}
      </div>
      <p className="mt-2 font-[var(--font-mono)] text-[11px] tabular-nums text-muted-foreground">
        SAN {fichaRecalculada.vitais.sanidade.atual}/{vitais.sanidade.maxEfetivo}
        {fichaRecalculada.vitais.sanidade.temporario > 0
          ? ` · +${fichaRecalculada.vitais.sanidade.temporario} temporária`
          : ""}
      </p>
      {efeitosInsanidade.length > 0 ? (
        <div className="mt-2 space-y-1.5 border-t border-border/60 pt-2" aria-label="Efeitos de insanidade ativos">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Efeitos de Insanidade ({efeitosInsanidade.length})
          </p>
          <ul className="space-y-1.5">
            {efeitosInsanidade.map((efeito) => (
              <li key={efeito.id} className="rounded-lg border border-vital-sanidade/30 bg-vital-sanidade/5 p-2">
                <div className="flex flex-wrap items-start justify-between gap-1.5">
                  <p className="min-w-0 break-words text-[11px] font-medium text-foreground">
                    #{efeito.numero} {efeito.tituloCurto}
                  </p>
                  <span className="shrink-0 rounded-full border border-vital-sanidade/40 px-1.5 py-0.5 text-[9px] font-semibold text-vital-sanidade">
                    {rotuloDuracaoEscopo(efeito.escopo).toUpperCase()}
                  </span>
                </div>
                <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                  {efeito.descricao}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="mt-1 text-[10px] text-muted-foreground">Somente leitura</p>
    </section>
  );

  return (
    <>
      <main className="print:hidden mx-auto w-full max-w-[1600px] space-y-4 px-4 py-6">
        <header className="anim-entrada flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <LogoKris className="h-9 w-9 shrink-0" />
            <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">K.R.I.S · somente leitura</p><h1 className="truncate font-[var(--font-titulo)] text-xl font-bold">{fichaRecalculada.nome}</h1><p className="truncate text-xs text-muted-foreground">{fichaRecalculada.classe}{fichaRecalculada.subclasse ? " · " + fichaRecalculada.subclasse : ""}{fichaRecalculada.origem ? " · " + fichaRecalculada.origem : ""}</p></div>
          </div>
          <div className="flex items-center gap-2"><span className="rounded-full border border-border px-2.5 py-1 text-[10px] text-muted-foreground">Ficha compartilhada</span><BotaoImprimir /></div>
        </header>

        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(260px,0.85fr)_minmax(320px,1.1fr)_minmax(300px,1fr)]">
          <aside className="min-w-0 space-y-3">
            <section className="card-interativo rounded-xl border border-border/70 bg-card/70 p-4">
              <div className="flex items-center gap-3"><div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted font-[var(--font-mono)] text-lg font-bold">{fichaRecalculada.avatarUrl ? <img src={fichaRecalculada.avatarUrl} alt="" className="h-full w-full object-cover" /> : fichaRecalculada.nome.slice(0, 2).toUpperCase()}</div><div className="min-w-0"><h2 className="truncate text-lg font-bold">{fichaRecalculada.nome}</h2><p className="text-xs text-muted-foreground">{fichaRecalculada.jogador || "Jogador não informado"}</p><p className="text-xs text-muted-foreground">NEX {fichaRecalculada.progressao.nex}% · G {fichaRecalculada.progressao.g}</p></div></div>
              <p className="mt-3 text-xs text-muted-foreground">Patente {fichaRecalculada.patente} · Prestígio {fichaRecalculada.prestigio}</p>
            </section>

            <section
              aria-label="Atributos"
              className="card-interativo rounded-xl border border-border/70 bg-card/70 p-3"
            >
              <MandalaAtributos
                modo="leitura"
                atributos={fichaRecalculada.atributos}
                className="mx-auto max-w-[290px]"
              />
            </section>

            <section className="space-y-3 rounded-xl border border-border/70 bg-card/70 p-3">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Recursos vitais</h2>
              {(["pv", "sanidade", "pe"] as const).map((chave) => {
                const item = vitais[chave];
                const cor = chave === "pv" ? "bg-vital-pv" : chave === "pe" ? "bg-vital-pe" : "bg-vital-sanidade";
                const nome = chave === "pv" ? "Vida" : chave === "pe" ? "Esforço" : "Sanidade";
                const percentual = item.maxEfetivo > 0 ? Math.max(0, Math.min(100, item.atual / item.maxEfetivo * 100)) : 0;
                return <div key={chave} className="space-y-1"><div className="flex justify-between text-xs"><span>{nome}</span><span className="font-[var(--font-mono)] tabular-nums">{item.atual} / {item.maxEfetivo}{item.temporario > 0 ? " +" + item.temporario : ""}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={"vital-barra-fill h-full rounded-full " + cor} style={{ width: percentual + "%" }} /></div></div>;
              })}
            </section>

            <section className="rounded-xl border border-border/70 bg-card/70 p-3" aria-label="Ferimentos e morte">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Ferimentos &amp; Morte</h2>
                <span className="text-[10px] tabular-nums text-muted-foreground">Turnos {estadoFerimentos.turnosMorrendo}/{LIMITE_TURNOS_MORRENDO}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {estadoFerimentos.machucado ? <span className="rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/15 px-2 py-0.5 text-[10px] text-estado-sobrecarga" title={`PV atual menor ou igual a ${limiarFerimentos} (metade do PV máximo, arredondada para baixo). Sem penalidades automáticas.`}>Machucado</span> : null}
                {estadoFerimentos.inconsciente ? <span className="rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/15 px-2 py-0.5 text-[10px] text-estado-sobrecarga" title="Fica inconsciente ao chegar a 0 PV. Qualquer cura de pelo menos 1 PV encerra apenas este estado.">Inconsciente</span> : null}
                {estadoFerimentos.morrendo ? <span className="rounded-full border border-vital-pv/40 bg-vital-pv/15 px-2 py-0.5 text-[10px] text-vital-pv" title={`Está morrendo: ${estadoFerimentos.turnosMorrendo}/${LIMITE_TURNOS_MORRENDO} turnos nesta cena. Estabilizar encerra o estado, mas não zera o contador.`}>Morrendo {estadoFerimentos.turnosMorrendo}/{LIMITE_TURNOS_MORRENDO}</span> : estadoFerimentos.turnosMorrendo > 0 && !estadoFerimentos.morto ? <span className="rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/15 px-2 py-0.5 text-[10px] text-estado-sobrecarga" title={`Risco de morte: ${estadoFerimentos.turnosMorrendo}/${LIMITE_TURNOS_MORRENDO} turnos morrendo nesta cena.`}>Risco de morte {estadoFerimentos.turnosMorrendo}/{LIMITE_TURNOS_MORRENDO}</span> : null}
                {estadoFerimentos.morto ? <span className="rounded-full border border-vital-pv/40 bg-vital-pv/15 px-2 py-0.5 text-[10px] text-vital-pv" title="Personagem morto. Reverta a morte apenas para corrigir um engano.">Morto</span> : null}
              </div>
              <p className="mt-2 font-[var(--font-mono)] text-[11px] tabular-nums text-muted-foreground">Vida {fichaRecalculada.vitais.pv.atual}/{vitais.pv.maxEfetivo}{fichaRecalculada.vitais.pv.temporario > 0 ? ` · +${fichaRecalculada.vitais.pv.temporario} temporário` : ""}</p>
              <div className="mt-1 flex items-center gap-1.5" aria-label={`Turnos morrendo: ${estadoFerimentos.turnosMorrendo} de ${LIMITE_TURNOS_MORRENDO}`}>
                <span aria-hidden="true" className="text-base leading-none tracking-[0.22em] text-vital-pv">{Array.from({ length: LIMITE_TURNOS_MORRENDO }, (_, indice) => indice < estadoFerimentos.turnosMorrendo ? "●" : "○").join("")}</span>
                <span className="text-[10px] text-muted-foreground">Somente leitura</span>
              </div>
            </section>

            {blocoSanidade}

            <section className="rounded-xl border border-border/70 bg-card/70 p-3">
              <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-widest text-muted-foreground">Defesa</p><p className="font-[var(--font-mono)] text-3xl font-bold tabular-nums">{derivados.defesa}</p></div><div className="grid grid-cols-2 gap-2 text-center"><div className="rounded-lg bg-muted/70 px-2 py-1"><p className="text-[9px] text-muted-foreground">Bloqueio</p><p className="font-[var(--font-mono)] text-sm tabular-nums">{fortitude?.grau === "destreinado" || !fortitude ? 0 : fortitude.bonusTotal}</p></div><div className="rounded-lg bg-muted/70 px-2 py-1"><p className="text-[9px] text-muted-foreground">Esquiva</p><p className="font-[var(--font-mono)] text-sm tabular-nums">{reflexos?.grau === "destreinado" || !reflexos ? "—" : derivados.defesa + reflexos.bonusTotal}</p></div></div></div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><p>DT Rituais <strong className="font-[var(--font-mono)] tabular-nums">{derivados.dtRitual}</strong></p><p>PE/turno <strong className="font-[var(--font-mono)] tabular-nums">{fichaRecalculada.progressao.limitePePorTurno}</strong></p><p>Deslocamento <strong className="font-[var(--font-mono)] tabular-nums">{derivados.deslocamento.metros} m / {derivados.deslocamento.quadrados} q</strong></p><p>Carga <strong className="font-[var(--font-mono)] tabular-nums">{derivados.carga.usado} / {derivados.carga.espacosMax}</strong></p></div>
            </section>
          </aside>

          <section className="min-w-0 rounded-xl border border-border/70 bg-card/50 p-3">
            <header className="mb-2 flex items-center justify-between gap-2"><h2 className="font-[var(--font-titulo)] text-sm font-bold uppercase tracking-[0.16em]">Perícias</h2><span className="text-[10px] text-muted-foreground">28 perícias</span></header>
            <div className="divide-y divide-border/60">
              {pericias.map((pericia) => <div key={pericia.chave} className={"flex min-h-9 items-center justify-between gap-2 py-1.5 text-xs " + (pericia.grau !== "destreinado" ? "text-pericia-treinada" : "text-foreground")}><span className="min-w-0 flex-1 truncate">{pericia.nome}{pericia.somenteTreinada ? "*" : ""}<span className="ml-1 text-[9px] opacity-60">({pericia.atributoEfetivo.toUpperCase()})</span></span><span className="shrink-0 font-[var(--font-mono)] tabular-nums">{pericia.rotuloGrau} · {pericia.bonusTotal >= 0 ? "+" : ""}{pericia.bonusTotal}</span></div>)}
            </div>
            <p className="mt-2 text-[9px] text-muted-foreground">* Somente treinada</p>
          </section>

          <section className="min-w-0 space-y-3">
            <div className="flex flex-wrap gap-1 border-b border-border/70 pb-2" role="tablist" aria-label="Seções da ficha compartilhada">
              {ABAS.map((aba) => <button key={aba.id} type="button" role="tab" aria-selected={abaAtiva === aba.id} onClick={() => setAbaAtiva(aba.id)} className={"tab-link min-h-10 rounded-lg px-2.5 text-xs " + (abaAtiva === aba.id ? "tab-ativa" : "text-muted-foreground")}>{aba.rotulo}</button>)}
            </div>
            <div className="anim-entrada rounded-xl border border-border/70 bg-card/70 p-4">
              {abaAtiva === "combate" ? <div className="space-y-3"><h2 className="font-semibold">Combate</h2>{fichaRecalculada.ataques.length ? fichaRecalculada.ataques.map((ataque) => <article key={ataque.id} className="border-b border-border/60 pb-2 text-sm"><strong>{ataque.nome}</strong><p className="mt-1 text-xs text-muted-foreground">{ataque.dano} · Crítico {ataque.critico} · {ataque.alcance}</p>{ataque.observacao ? <p className="mt-1 text-xs text-muted-foreground">{ataque.observacao}</p> : null}</article>) : <p className="text-sm text-muted-foreground">Nenhum ataque cadastrado.</p>}</div> : null}
              {abaAtiva === "habilidades" ? <div className="space-y-3"><h2 className="font-semibold">Habilidades & Poderes</h2>{fichaRecalculada.habilidades.length ? fichaRecalculada.habilidades.map((item) => <article key={item.id} className="border-b border-border/60 pb-2 text-sm"><strong>{item.nome}</strong>{item.custo !== null ? " · " + item.custo + " PE" : ""}<p className="mt-1 text-xs text-muted-foreground">{item.descricao}</p></article>) : <p className="text-sm text-muted-foreground">Nenhuma habilidade cadastrada.</p>}</div> : null}
              {abaAtiva === "rituais" ? <div className="space-y-3"><h2 className="font-semibold">Rituais</h2>{fichaRecalculada.rituais.length ? fichaRecalculada.rituais.map((item) => <article key={item.id} className="border-b border-border/60 pb-2 text-sm"><strong>{item.nome}</strong><p className="text-xs text-muted-foreground">{item.elemento} · {item.custoPe} PE</p><p className="mt-1 text-xs text-muted-foreground">{item.descricao}</p></article>) : <p className="text-sm text-muted-foreground">Nenhum ritual cadastrado.</p>}</div> : null}
              {abaAtiva === "inventario" ? <div className="space-y-3"><h2 className="font-semibold">Inventário</h2>{fichaRecalculada.inventario.itens.length ? fichaRecalculada.inventario.itens.map((item) => <article key={item.id} className="border-b border-border/60 pb-2 text-sm"><strong>{item.nome}</strong><p className="text-xs text-muted-foreground">{item.espacos} espaços · {item.categoria}{item.observacao ? " · " + item.observacao : ""}</p></article>) : <p className="text-sm text-muted-foreground">Inventário vazio.</p>}{fichaRecalculada.inventario.nota ? <p className="whitespace-pre-wrap text-xs text-muted-foreground">Mochila: {fichaRecalculada.inventario.nota}</p> : null}</div> : null}
              {abaAtiva === "descricao" ? <div className="space-y-3"><h2 className="font-semibold">Descrição</h2>{fichaRecalculada.condicoes.length ? <div className="flex flex-wrap gap-1.5">{fichaRecalculada.condicoes.map((item) => <span key={item.id} className="rounded-full border border-border px-2.5 py-1 text-xs">{item.nome}{item.duracao ? " · " + item.duracao : ""}</span>)}</div> : <p className="text-xs text-muted-foreground">Sem condições ativas.</p>}{fichaRecalculada.notas ? <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{fichaRecalculada.notas}</p> : <p className="text-xs text-muted-foreground">Sem notas registradas.</p>}</div> : null}
            </div>
          </section>
        </div>
      </main>
      <FichaImpressao ficha={ficha} />
    </>
  );
}
