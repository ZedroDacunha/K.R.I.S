"use client";

/**
 * Painel de Agentes — lista as fichas salvas no IndexedDB local.
 *
 * Busca, filtro por classe, importação JSON (com tratamento de conflito),
 * duplicação, exportação e exclusão confirmada. Os vitais exibidos são os
 * gravados pelo motor na última gravação.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Download, Eye, Plus, Search, Settings, Trash2 } from "lucide-react";
import { EmblemaElemento } from "@/components/tema/EmblemaElemento";

import { BarraVital } from "@/components/ficha/BarraVital";
import { ImportarFichaJson } from "@/components/ficha/ImportarFichaJson";
import {
  AvisoEstado,
  Badge,
  Botao,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { baixarFichaJson } from "@/lib/db/exportar";
import { duplicarFicha, excluirFicha, listarFichas } from "@/lib/db/fichas";
import { formatarDataHora } from "@/lib/utils/data";
import { iniciaisDeNome, normalizarTexto } from "@/lib/utils/texto";
import type { Ficha } from "@/schemas/ficha";
import { PainelRegrasOpcionais } from "@/components/config/PainelRegrasOpcionais";
import { contarRegrasOpcionaisAtivas, REGRAS_OPCIONAIS_PADRAO } from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";
import { lerRegrasGlobais, salvarRegrasGlobais } from "@/lib/config/regrasOpcionaisStorage";

type FiltroClasse = "todas" | ChaveClasse;

interface OpcaoFiltro {
  valor: FiltroClasse;
  rotulo: string;
}

const OPCOES_CLASSE: readonly OpcaoFiltro[] = [
  { valor: "todas", rotulo: "Todas as classes" },
  { valor: "combatente", rotulo: "Combatente" },
  { valor: "especialista", rotulo: "Especialista" },
  { valor: "ocultista", rotulo: "Ocultista" },
];

export default function PaginaAgentes() {
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [filtroClasse, setFiltroClasse] = useState<FiltroClasse>("todas");
  const [paraExcluir, setParaExcluir] = useState<Ficha | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [duplicandoId, setDuplicandoId] = useState<string | null>(null);
  const [painelRegrasAberto, setPainelRegrasAberto] = useState(false);
  const [regrasGlobais, setRegrasGlobais] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });

  useEffect(() => { setRegrasGlobais(lerRegrasGlobais()); }, []);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      const lista = await listarFichas();
      setFichas(lista);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const filtradas = useMemo(() => {
    const termo = normalizarTexto(busca);

    return fichas.filter((ficha) => {
      if (filtroClasse !== "todas" && ficha.classe !== filtroClasse) return false;
      if (termo.length === 0) return true;

      const campos = [
        ficha.nome,
        ficha.jogador,
        ficha.origem,
        ficha.subclasse ?? "",
        CLASSES_POR_CHAVE[ficha.classe].rotulo,
      ];
      return campos.some((campo) => normalizarTexto(campo).includes(termo));
    });
  }, [fichas, busca, filtroClasse]);

  const duplicar = async (ficha: Ficha) => {
    setDuplicandoId(ficha.id);
    setErro(null);
    try {
      await duplicarFicha(ficha.id);
      await recarregar();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setDuplicandoId(null);
    }
  };

  const exportar = (ficha: Ficha) => {
    try {
      baixarFichaJson(ficha);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;

    setExcluindo(true);
    try {
      await excluirFicha(paraExcluir.id);
      setParaExcluir(null);
      await recarregar();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">Fase 1</p>
          <h1 className="text-3xl font-bold tracking-tight">Meus Agentes</h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {carregando
              ? "Lendo fichas salvas neste navegador…"
              : `${fichas.length} ficha(s) salva(s) localmente. Nada é enviado para servidores na Fase 1.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Botao variante="contorno" tamanho="sm" onClick={() => setPainelRegrasAberto(true)}>
            <Settings2 aria-hidden="true" className="h-3.5 w-3.5" />
            Regras
            {contarRegrasOpcionaisAtivas(regrasGlobais) > 0 ? <Badge variante="destaque">{contarRegrasOpcionaisAtivas(regrasGlobais)}</Badge> : null}
          </Botao>
          <ImportarFichaJson aoImportar={() => void recarregar()} />
          <Link
            href="/agentes/novo"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Novo Agente
          </Link>
        </div>
      </header>

      {erro ? (
        <div className="mb-4">
          <AvisoEstado variante="erro" titulo="Algo deu errado">
            {erro}
          </AvisoEstado>
        </div>
      ) : null}

      <Cartao espacamento="compacto" className="mb-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <CampoTexto
            id="agentes-busca"
            rotulo="Buscar"
            placeholder="Nome, jogador, origem, trilha ou classe"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
          <SelectCampo
            id="agentes-filtro-classe"
            rotulo="Classe"
            value={filtroClasse}
            onChange={(evento) => setFiltroClasse(evento.target.value as FiltroClasse)}
            opcoes={OPCOES_CLASSE.map((opcao) => ({
              valor: opcao.valor,
              rotulo: opcao.rotulo,
            }))}
          />
        </div>
      </Cartao>

      {carregando ? (
        <p role="status" className="py-12 text-center text-sm text-muted-foreground">
          Carregando fichas…
        </p>
      ) : fichas.length === 0 ? (
        <Cartao className="py-12 text-center">
          <div className="mx-auto flex max-w-md flex-col items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
            >
              <UserRound className="h-6 w-6" />
            </span>
            <h2 className="text-lg font-semibold">Nenhum agente salvo ainda</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Crie o primeiro agente em quatro etapas ou importe um arquivo <code>.json</code>{" "}
              exportado anteriormente. As fichas ficam apenas neste navegador.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/agentes/novo"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Criar primeiro agente
              </Link>
              <ImportarFichaJson aoImportar={() => void recarregar()} variante="contorno" />
            </div>
          </div>
        </Cartao>
      ) : filtradas.length === 0 ? (
        <AvisoEstado variante="info" titulo="Nenhum resultado">
          Nenhuma ficha corresponde à busca “{busca}”
          {filtroClasse !== "todas"
            ? ` e ao filtro de classe ${CLASSES_POR_CHAVE[filtroClasse].rotulo}`
            : ""}
          . Ajuste os filtros ou crie um novo agente.
        </AvisoEstado>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtradas.map((ficha) => {
            const classe = CLASSES_POR_CHAVE[ficha.classe];
            const editadoEm = formatarDataHora(ficha.atualizadoEm);

            return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <header className="mb-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Arquivo pessoal</p>
            <h1 className="mt-1 font-[var(--font-titulo)] text-3xl font-bold tracking-tight">Agentes</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-[var(--font-titulo)] text-base font-semibold tabular-nums">Agentes: {fichas.length}</span>
              {filtradas.length !== fichas.length ? <span className="ml-2 text-xs tabular-nums">· {filtradas.length} exibidos</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Botao variante="contorno" onClick={() => setPainelRegrasAberto(true)}>
              <Settings aria-hidden="true" className="h-4 w-4" /> Regras
              {contarRegrasOpcionaisAtivas(regrasGlobais) > 0 ? <Badge variante="destaque">{contarRegrasOpcionaisAtivas(regrasGlobais)}</Badge> : null}
            </Botao>
            <ImportarFichaJson aoImportar={() => void recarregar()} />
            <Link href="/agentes/novo" className="btn-tatil inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground">
              <Plus aria-hidden="true" className="h-4 w-4" /> Novo Agente
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          <label htmlFor="agentes-busca" className="sr-only">Buscar agentes</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="agentes-busca" value={busca} onChange={(evento) => setBusca(evento.target.value)} placeholder="Buscar por nome, jogador, origem ou classe"
              className="min-h-11 w-full rounded-xl border border-border bg-input py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20" />
          </div>
          <div role="tablist" aria-label="Filtrar por classe" className="flex gap-5 overflow-x-auto border-b border-border">
            {OPCOES_CLASSE.map((opcao) => <button key={opcao.valor} type="button" role="tab" aria-selected={filtroClasse === opcao.valor}
              onClick={() => setFiltroClasse(opcao.valor)} className={filtroClasse === opcao.valor ? "tab-link tab-ativa min-h-10 whitespace-nowrap text-sm" : "tab-link min-h-10 whitespace-nowrap text-sm"}>
              {opcao.valor === "todas" ? "Todas" : opcao.rotulo}
            </button>)}
          </div>
        </div>
      </header>
      {erro ? <div className="mb-4"><AvisoEstado variante="erro" titulo="Algo deu errado">{erro}</AvisoEstado></div> : null}
      {carregando ? <p role="status" className="py-16 text-center text-sm text-muted-foreground">Carregando fichas…</p> :
        fichas.length === 0 ? (
          <section className="anim-entrada rounded-2xl border border-dashed border-border px-5 py-14 text-center">
            <EmblemaElemento elemento="padrao" className="mx-auto mb-4 h-12 w-12 text-accent/60" />
            <h2 className="font-[var(--font-titulo)] text-xl font-semibold">Seu arquivo começa aqui</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Crie seu primeiro agente ou importe uma ficha JSON existente. Seus dados locais continuam sob seu controle.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/agentes/novo" className="btn-tatil inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground"><Plus className="h-4 w-4" /> Novo Agente</Link>
              <ImportarFichaJson aoImportar={() => void recarregar()} variante="contorno" />
            </div>
          </section>
        ) : filtradas.length === 0 ? (
          <AvisoEstado variante="info" titulo="Nenhum agente encontrado">Ajuste a busca ou selecione outra classe para continuar.</AvisoEstado>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtradas.map((ficha, indice) => {
              const classe = CLASSES_POR_CHAVE[ficha.classe];
              const pv = ficha.vitais.pv;
              const san = ficha.vitais.sanidade;
              const pe = ficha.vitais.pe;
              const percentual = (atual: number, maximo: number) => maximo > 0 ? Math.max(0, Math.min(100, atual / maximo * 100)) : 0;
              const estado = pv.atual <= 0 ? "Morrendo" : san.atual <= 0 ? "Enlouquecendo" : pv.max > 0 && pv.atual <= Math.floor(pv.max / 2) ? "Machucado" : null;
              return (
                <li key={ficha.id} style={{ "--indice": indice } as import("react").CSSProperties} className="anim-entrada anim-stagger">
                  <article className="card-interativo group flex min-h-52 overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="relative w-[34%] min-w-28 max-w-40 overflow-hidden bg-muted">
                      {ficha.avatarUrl ? <img src={ficha.avatarUrl} alt={`Retrato de ${ficha.nome}`} className="h-full min-h-52 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> :
                        <div className="flex h-full min-h-52 items-center justify-center bg-gradient-to-br from-accent/20 via-muted to-background">
                          <span className="font-[var(--font-titulo)] text-3xl font-semibold tracking-widest text-accent/80">{iniciaisDeNome(ficha.nome)}</span>
                          <EmblemaElemento elemento="padrao" className="absolute -bottom-4 -right-4 h-24 w-24 text-accent/10" />
                        </div>}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate font-[var(--font-titulo)] text-lg font-semibold leading-tight">{ficha.nome}</h2>
                          <p className="mt-1 truncate font-[var(--font-mono)] text-[10px] uppercase tracking-wide text-muted-foreground">{classe.rotulo}{ficha.subclasse ? ` · ${ficha.subclasse}` : ""} · NEX {ficha.progressao.nex}%</p>
                        </div>
                        <details className="relative shrink-0" onKeyDown={(evento) => { if (evento.key === "Escape") evento.currentTarget.open = false; }} onBlur={(evento) => { if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) evento.currentTarget.open = false; }}>
                          <summary aria-label={`Ações de ${ficha.nome}`} className="btn-tatil flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted"><Settings className="h-4 w-4" /></summary>
                          <div className="absolute right-0 z-20 mt-2 w-44 origin-top-right animate-in rounded-xl border border-border bg-popover p-1.5 shadow-xl">
                            <Link href={`/agentes/${ficha.id}`} className="block rounded-lg px-3 py-2.5 text-sm hover:bg-muted">Abrir Ficha</Link>
                            <button type="button" onClick={() => void duplicar(ficha)} disabled={duplicandoId === ficha.id} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm hover:bg-muted disabled:opacity-50">Duplicar</button>
                            <button type="button" onClick={() => exportar(ficha)} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm hover:bg-muted">Exportar JSON</button>
                            <button type="button" onClick={() => setParaExcluir(ficha)} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm text-vital-pv hover:bg-muted">Excluir</button>
                          </div>
                        </details>
                      </div>
                      <p className="mt-1 text-[10px] text-muted-foreground">Registrado em <span className="tabular-nums">{formatarDataHora(ficha.atualizadoEm)}</span></p>
                      <div className="mt-3 space-y-2">
                        {([{ nome: "PV", valor: pv.atual, maximo: pv.max, cor: "bg-vital-pv" }, { nome: "SAN", valor: san.atual, maximo: san.max, cor: "bg-vital-sanidade" }, { nome: "PE", valor: pe.atual, maximo: pe.max, cor: "bg-vital-pe" }] as const).map((vital) => (
                          <div key={vital.nome} className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 text-[10px]">
                            <span className="font-[var(--font-mono)] text-muted-foreground">{vital.nome}</span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={`vital-barra-fill h-full rounded-full ${vital.cor}`} style={{ width: `${percentual(vital.valor, vital.maximo)}%` }} /></div>
                            <span className="font-[var(--font-mono)] tabular-nums text-muted-foreground">{vital.valor}/{vital.maximo}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                        {estado ? <span className={estado === "Morrendo" || estado === "Enlouquecendo" ? "text-[10px] font-medium text-vital-pv" : "text-[10px] text-muted-foreground"}>{estado}</span> : <span className="text-[10px] text-muted-foreground">Em atividade</span>}
                        <Link href={`/agentes/${ficha.id}`} className="btn-tatil inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground"><Eye className="h-3.5 w-3.5" />Acessar Ficha</Link>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      <PainelRegrasOpcionais aberto={painelRegrasAberto} modo="global" aoFechar={() => setPainelRegrasAberto(false)}
        aoAplicar={(regras) => { salvarRegrasGlobais(regras); setRegrasGlobais(regras); }} />
      <ModalConfirmacao idBase="excluir-agente" aberto={paraExcluir !== null} titulo="Excluir este agente?"
        descricao={paraExcluir ? `A ficha "${paraExcluir.nome}" será removida deste navegador. Exporte um JSON antes se quiser manter uma cópia.` : ""}
        rotuloConfirmar="Excluir definitivamente" rotuloCancelar="Manter ficha" varianteConfirmar="perigo" carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()} onCancelar={() => setParaExcluir(null)} />
    </main>
  );
}
