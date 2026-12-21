"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { BotaoImprimir } from "@/components/ficha/BotaoImprimir";
import { FichaImpressao } from "@/components/ficha/FichaImpressao";
import { montarLinhasPericiasImpressao, resumirVitaisImpressao } from "@/lib/ficha/resumoImpressao";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import { obterFichaCompartilhadaPorToken } from "@/lib/supabase/compartilhamento";
import { fichaSchema, type Ficha } from "@/schemas/ficha";

export default function PaginaFichaCompartilhada() {
  const parametros = useParams<{ token: string }>();
  const token = parametros.token;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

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

  if (carregando) {
    return <main className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">Carregando ficha compartilhada…</main>;
  }

  if (!ficha) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-xl font-semibold text-foreground">Ficha compartilhada indisponível</h1>
        <p className="mt-2 text-sm text-muted-foreground">{erro ?? "Este link é inválido ou foi revogado."}</p>
      </main>
    );
  }

  const fichaRecalculada = recalcularFicha(ficha);
  const derivados = calcularResumoDerivados(fichaRecalculada);
  const vitais = resumirVitaisImpressao(fichaRecalculada);
  const pericias = montarLinhasPericiasImpressao(fichaRecalculada);

  return (
    <>
      <main className="print:hidden mx-auto w-full max-w-5xl space-y-4 px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
          <div>
            <h1 className="text-sm font-semibold text-foreground">Ficha compartilhada</h1>
            <p className="text-xs text-muted-foreground">Visualização somente para leitura.</p>
          </div>
          <BotaoImprimir />
        </div>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-2xl font-bold text-foreground">{fichaRecalculada.nome}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {fichaRecalculada.jogador ? `Jogador: ${fichaRecalculada.jogador} · ` : ""}
            {fichaRecalculada.classe}{fichaRecalculada.subclasse ? ` · ${fichaRecalculada.subclasse}` : ""}
            {fichaRecalculada.origem ? ` · ${fichaRecalculada.origem}` : ""}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            NEX {fichaRecalculada.progressao.nex}% · Passo {fichaRecalculada.progressao.passo} · G {fichaRecalculada.progressao.g} · Patente {fichaRecalculada.patente} · Prestígio {fichaRecalculada.prestigio}
          </p>
        </section>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold text-foreground">Atributos e recursos vitais</h2>
          <div className="grid grid-cols-5 gap-2">
            {(["agi", "for", "int", "pre", "vig"] as const).map((chave) => (
              <div key={chave} className="rounded border border-border p-2 text-center">
                <strong>{chave.toUpperCase()}</strong><p className="text-lg">{fichaRecalculada.atributos[chave]}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(["pv", "pe", "sanidade"] as const).map((chave) => (
              <div key={chave} className="rounded border border-border p-2">
                <strong>{chave === "pv" ? "PV" : chave === "pe" ? "PE" : "Sanidade"}</strong>
                <p>{vitais[chave].atual} / {vitais[chave].maxEfetivo}</p>
                {vitais[chave].temporario > 0 ? <small>+{vitais[chave].temporario} temporário</small> : null}
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-5">
            <p>Defesa: {derivados.defesa}</p>
            <p>Deslocamento: {derivados.deslocamento.metros} m / {derivados.deslocamento.quadrados} q</p>
            <p>Limite PE/turno: {fichaRecalculada.progressao.limitePePorTurno}</p>
            <p>DT de Rituais: {derivados.dtRitual}</p>
            <p>Carga: {derivados.carga.usado} / {derivados.carga.espacosMax} ({derivados.carga.estado})</p>
          </div>
        </section>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold text-foreground">Perícias</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {pericias.map((pericia) => (
              <p key={pericia.chave} className="border-b border-border pb-1 text-sm">
                {pericia.nome}{pericia.somenteTreinada ? "*" : ""}: {pericia.rotuloGrau}, {pericia.atributoEfetivo.toUpperCase()}, {pericia.bonusTotal >= 0 ? "+" : ""}{pericia.bonusTotal}
              </p>
            ))}
          </div>
        </section>
        {fichaRecalculada.ataques.length > 0 ? (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-2 font-semibold text-foreground">Ataques</h2>
            {fichaRecalculada.ataques.map((ataque) => <p key={ataque.id} className="text-sm">{ataque.nome} · {ataque.dano} · Crítico {ataque.critico} · {ataque.alcance}</p>)}
          </section>
        ) : null}
        {fichaRecalculada.habilidades.length > 0 ? (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-2 font-semibold text-foreground">Habilidades & Poderes</h2>
            {fichaRecalculada.habilidades.map((item) => <div key={item.id} className="mb-2 text-sm"><strong>{item.nome}</strong>{item.custo !== null ? ` · ${item.custo} PE` : ""}<p>{item.descricao}</p></div>)}
          </section>
        ) : null}
        {fichaRecalculada.rituais.length > 0 ? (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-2 font-semibold text-foreground">Rituais</h2>
            {fichaRecalculada.rituais.map((item) => <div key={item.id} className="mb-2 text-sm"><strong>{item.nome}</strong> · {item.elemento} · {item.custoPe} PE<p>{item.descricao}</p></div>)}
          </section>
        ) : null}
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-2 font-semibold text-foreground">Inventário</h2>
          {fichaRecalculada.inventario.itens.map((item) => <p key={item.id} className="text-sm">{item.nome} · {item.espacos} espaços · {item.categoria}{item.observacao ? ` · ${item.observacao}` : ""}</p>)}
          {fichaRecalculada.inventario.nota ? <p className="mt-2 text-sm">Mochila: {fichaRecalculada.inventario.nota}</p> : null}
        </section>
        {fichaRecalculada.condicoes.length > 0 || fichaRecalculada.notas.trim() ? (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-2 font-semibold text-foreground">Condições e notas</h2>
            {fichaRecalculada.condicoes.map((item) => <p key={item.id} className="text-sm">{item.nome}{item.duracao ? ` · ${item.duracao}` : ""}{item.descricao ? ` — ${item.descricao}` : ""}</p>)}
            {fichaRecalculada.notas ? <p className="mt-2 whitespace-pre-wrap text-sm">{fichaRecalculada.notas}</p> : null}
          </section>
        ) : null}
      </main>
      <FichaImpressao ficha={ficha} />
    </>
  );
}
