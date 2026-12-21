"use client";

import { EmblemaElemento } from "@/components/tema/EmblemaElemento";

import Link from "next/link";

export default function PaginaErro({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-4 py-16 text-center anim-entrada">
      <EmblemaElemento elemento="medo" className="mb-5 h-12 w-12 text-accent/70" /><p className="font-[var(--font-mono)] text-sm font-semibold tracking-[0.2em] text-accent">ERRO</p>
      <h1 className="mt-3 text-3xl font-bold text-foreground">Não foi possível concluir esta operação</h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
        Ocorreu um problema ao carregar esta página. Nenhum detalhe técnico ou dado interno é exibido aqui.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="btn-tatil min-h-11 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Tentar novamente
        </button>
        <Link
          href="/agentes"
          className="btn-tatil min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Meus Agentes
        </Link>
      </div>
    </section>
  );
}
