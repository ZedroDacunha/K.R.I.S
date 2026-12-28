"use client";

/**
 * Painel inicial do K.R.I.S.
 *
 * Client Component porque lê a contagem real de fichas no IndexedDB local
 * (`listarFichas`). Nenhum dado sai do dispositivo na Fase 1.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Library, Plus, Users, Sparkles } from "lucide-react";
import { LogoKris } from "@/components/layout/LogoKris";
import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import { TEMAS_ELEMENTAIS, useTemaStore } from "@/store/temaStore";
import { supabaseEstaConfigurado } from "@/lib/supabase/client";

import { AvisoEstado, Badge, cn } from "@/components/ui/controles";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { listarFichas } from "@/lib/db/fichas";
import { formatarDataHora } from "@/lib/utils/data";
import type { Ficha } from "@/schemas/ficha";

export default function PaginaInicial() {
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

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

  const recentes = useMemo(() => fichas.slice(0, 3), [fichas]);

  const tema = useTemaStore((estado) => estado.tema);
  const selecionarTema = useTemaStore((estado) => estado.selecionarTema);
  const nuvemConfigurada = supabaseEstaConfigurado();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 md:py-14">
      <header className="anim-entrada relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-10 sm:px-10 md:py-14">
        <div className="pointer-events-none absolute -right-10 -top-16">{tema === "sangue" ? <EmblemaElemento elemento="sangue" className="sangue-emblema h-80 w-80 text-accent opacity-[0.08]" /> : tema === "morte" ? <EmblemaElemento elemento="morte" className="morte-emblema h-80 w-80 text-accent opacity-[0.08]" /> : tema === "conhecimento" ? <EmblemaElemento elemento="conhecimento" className="conhecimento-emblema h-80 w-80 text-accent opacity-[0.08]" /> : tema === "energia" ? <EmblemaElemento elemento="energia" className="energia-emblema h-80 w-80 text-accent opacity-[0.09]" /> : tema === "medo" ? <EmblemaElemento elemento="medo" className="medo-emblema h-80 w-80 text-accent opacity-[0.09]" /> : <LogoKris marcaDagua className="h-80 w-80" />}</div>
        <div className="relative max-w-3xl space-y-5">
          <div className="flex items-center gap-3"><span className={`rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-[var(--font-mono)] text-[10px] tracking-widest text-accent ${tema === "sangue" ? "sangue-selo" : tema === "conhecimento" ? "conhecimento-selo" : tema === "energia" ? "energia-selo" : tema === "medo" ? "medo-selo" : ""}`}>v1.0.0</span><span className={`text-[10px] uppercase tracking-[0.2em] text-muted-foreground ${tema === "sangue" ? "sangue-subtitulo" : tema === "morte" ? "morte-subtitulo" : tema === "conhecimento" ? "conhecimento-subtitulo" : tema === "energia" ? "energia-subtitulo" : tema === "medo" ? "medo-subtitulo" : ""}`}>Arquivo paranormal</span></div>
          <h1 className={`font-[var(--font-titulo)] text-5xl font-bold tracking-tight sm:text-6xl ${tema === "sangue" ? "sangue-titulo-destaque" : tema === "morte" ? "morte-titulo-destaque" : tema === "conhecimento" ? "conhecimento-titulo-destaque" : tema === "energia" ? "energia-titulo-destaque" : tema === "medo" ? "medo-titulo-destaque" : ""}`}>K.R.I.S<span className="text-accent">.</span></h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground">Fichas digitais e ferramentas de mesa para organizar suas investigações paranormais.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/agentes" className="btn-tatil inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground"><Users className="h-4 w-4" />Acessar Agentes</Link>
            <Link href="/agentes/novo" className="btn-tatil inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium hover:bg-muted"><Plus className="h-4 w-4" />Novo Agente</Link>
            <Link href="/campanhas" className="btn-tatil inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium hover:bg-muted"><Sparkles className="h-4 w-4" />Campanhas</Link>
            <Link href="/homebrew" className="btn-tatil inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium hover:bg-muted"><Library className="h-4 w-4" />Homebrew</Link>
          </div>
        </div>
      </header>

      <section className="anim-entrada space-y-4" aria-labelledby="temas-elementos">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">Personalização</p><h2 id="temas-elementos" className="font-[var(--font-titulo)] text-xl font-semibold">Temas dos Elementos</h2></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {TEMAS_ELEMENTAIS.map((opcao) => <button key={opcao.id} type="button" data-tema-opcao={opcao.id} onClick={() => void selecionarTema(opcao.id)} aria-pressed={tema === opcao.id}
            className={(tema === opcao.id ? "card-interativo flex min-h-16 items-center gap-3 rounded-xl border border-accent bg-accent/10 px-3 text-left shadow-[0_0_22px_-12px_var(--accent)]" : "card-interativo flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card px-3 text-left hover:border-accent/50") + (opcao.id === "sangue" ? " sangue-opcao-tema" : opcao.id === "morte" ? " morte-opcao-tema" : opcao.id === "conhecimento" ? " conhecimento-opcao-tema" : opcao.id === "energia" ? " energia-opcao-tema" : opcao.id === "medo" ? " medo-opcao-tema" : "")}>
            <EmblemaElemento elemento={opcao.id} className={`h-7 w-7 shrink-0 text-accent${opcao.id === "sangue" && tema === "sangue" ? " sangue-emblema-ativo" : opcao.id === "morte" && tema === "morte" ? " morte-emblema-ativo" : opcao.id === "conhecimento" && tema === "conhecimento" ? " conhecimento-emblema-ativo" : opcao.id === "energia" && tema === "energia" ? " energia-emblema-ativo" : opcao.id === "medo" && tema === "medo" ? " medo-emblema-ativo" : ""}`} /><span className="min-w-0"><span className="block text-sm font-medium">{opcao.id === "padrao" ? "Padrão" : opcao.nome}</span>{tema === opcao.id ? <span className="block text-[10px] text-muted-foreground">Ativo</span> : null}</span>
          </button>)}
        </div>
      </section>

      {tema === "sangue" ? (
        <p className="sangue-faixa-brush mx-auto max-w-2xl px-6 py-2.5 text-center text-[10px] leading-relaxed">
          Tudo começa pelo Sangue
        </p>
      ) : null}

      {tema === "morte" ? (
        <p className="morte-faixa-lodo mx-auto max-w-2xl px-5 py-2 text-center text-[10px] leading-relaxed text-foreground">
          Todas as coisas precisam de um fim
        </p>
      ) : null}

      {tema === "conhecimento" ? (
        <p className="conhecimento-faixa-sigilo mx-auto max-w-2xl px-5 py-2 text-center text-[10px] uppercase leading-relaxed tracking-[0.16em]">
          Saber tudo é perder tudo
        </p>
      ) : null}

      {tema === "energia" ? (
        <p className="energia-faixa-glitch mx-auto max-w-2xl px-5 py-2 text-center text-[10px] uppercase leading-relaxed tracking-[0.16em]">
          O caos é inevitável
        </p>
      ) : null}

      {tema === "medo" ? (
        <p className="medo-faixa-censura mx-auto max-w-2xl px-5 py-2 text-center text-[10px] leading-relaxed">
          O medo é impossível
        </p>
      ) : null}

      {erro ? <AvisoEstado variante="erro" titulo="Não foi possível ler o banco local">{erro}</AvisoEstado> : null}
      <section className="anim-entrada space-y-4" aria-labelledby="agentes-recentes">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">Seu arquivo</p><h2 id="agentes-recentes" className="font-[var(--font-titulo)] text-xl font-semibold">Agentes recentes</h2></div><Link href="/agentes" className="text-xs font-medium text-accent hover:underline">Ver todos <ArrowRight className="inline h-3 w-3" /></Link></div>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3"><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Fichas salvas neste dispositivo</p><p className="font-[var(--font-titulo)] text-3xl font-semibold tabular-nums">{carregando ? "—" : fichas.length}</p></div><Badge variante="destaque">{nuvemConfigurada ? "Nuvem disponível" : "Modo local"}</Badge></div>
        {carregando ? <p role="status" className="py-5 text-sm text-muted-foreground">Lendo fichas locais…</p> : recentes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center"><EmblemaElemento elemento={tema === "sangue" ? "sangue" : tema === "conhecimento" ? "conhecimento" : tema === "energia" ? "energia" : tema === "medo" ? "medo" : "padrao"} className={cn("mx-auto mb-3 h-8 w-8 text-accent/60 opacity-60", tema === "sangue" && "sangue-emblema", tema === "conhecimento" && "conhecimento-emblema", tema === "energia" && "energia-emblema", tema === "medo" && "medo-emblema")} /><p className="text-sm text-muted-foreground">Nenhuma ficha por enquanto.</p>{tema === "sangue" ? <p className="sangue-placa-papel mx-auto mt-3 w-fit max-w-full px-4 py-2 text-[11px] leading-snug">“Tudo começa pelo Sangue.”</p> : tema === "conhecimento" ? <p className="conhecimento-pergaminho mx-auto mt-3 w-fit max-w-full px-4 py-1.5 text-[11px] leading-snug">“Saber tudo é perder tudo.”</p> : tema === "energia" ? <p className="energia-caixa-corte mx-auto mt-3 w-fit max-w-full px-4 py-1.5 text-[11px] leading-snug">“O caos é inevitável.”</p> : tema === "medo" ? <p className="medo-nota-lacrada mx-auto mt-3 w-fit max-w-full px-4 py-1.5 text-[11px] leading-snug">“Todas as histórias são sobre os Marcados.”</p> : null}<Link href="/agentes/novo" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground"><Plus className="h-4 w-4" />Criar agente</Link></div>
        ) : <ul className="grid gap-3 md:grid-cols-3">{recentes.map((ficha, indice) => <li key={ficha.id} style={{ "--indice": indice } as import("react").CSSProperties} className="anim-entrada anim-stagger"><Link href={`/agentes/${ficha.id}`} className="card-interativo block rounded-xl border border-border bg-card p-4"><div className="flex items-center gap-3">{ficha.avatarUrl ? <img src={ficha.avatarUrl} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/10 font-[var(--font-titulo)] text-sm text-accent">{ficha.nome.slice(0,2).toUpperCase()}</span>}<span className="min-w-0 flex-1"><strong className="block truncate font-[var(--font-titulo)]">{ficha.nome}</strong><span className="block font-[var(--font-mono)] text-[10px] text-muted-foreground">{CLASSES_POR_CHAVE[ficha.classe].rotulo} · NEX {ficha.progressao.nex}%</span></span></div><div className="mt-3 grid grid-cols-3 gap-2 text-[10px] font-[var(--font-mono)] text-muted-foreground">{([{label:"PV",value:ficha.vitais.pv.atual,max:ficha.vitais.pv.max},{label:"PE",value:ficha.vitais.pe.atual,max:ficha.vitais.pe.max},{label:"SAN",value:ficha.vitais.sanidade.atual,max:ficha.vitais.sanidade.max}] as const).map(v=><span key={v.label}>{v.label} <b className="tabular-nums text-foreground">{v.value}/{v.max}</b></span>)}</div><div className="mt-2 h-1 overflow-hidden rounded-full bg-muted"><div className="vital-barra-fill h-full rounded-full bg-accent" style={{width:`${ficha.vitais.pv.max > 0 ? Math.max(0,Math.min(100,ficha.vitais.pv.atual/ficha.vitais.pv.max*100)) : 0}%`}} /></div></Link></li>)}</ul>}
      </section>
      <footer className={`flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground ${tema === "sangue" ? "sangue-meta" : tema === "morte" ? "morte-meta" : tema === "conhecimento" ? "conhecimento-meta" : tema === "energia" ? "energia-meta" : tema === "medo" ? "medo-meta" : ""}`}><span>Projeto pessoal e gratuito.</span><Badge variante="neutro">{nuvemConfigurada ? "Nuvem" : "Offline"}</Badge></footer>
    </main>
  );
}
