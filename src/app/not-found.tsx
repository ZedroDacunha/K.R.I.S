import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import Link from "next/link";

export default function PaginaNaoEncontrada() {
  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-4 py-16 text-center anim-entrada">
      <EmblemaElemento elemento="medo" className="mb-5 h-12 w-12 text-accent/70" /><p className="font-[var(--font-mono)] text-4xl font-bold tracking-[0.2em] text-accent">404</p>
      <h1 className="mt-3 text-3xl font-bold text-foreground">Esta página não foi encontrada</h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
        O endereço pode estar incorreto ou o conteúdo pode não estar mais disponível.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/agentes"
          className="btn-tatil min-h-11 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Meus Agentes
        </Link>
        <Link
          href="/"
          className="btn-tatil min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Início
        </Link>
      </div>
    </section>
  );
}
