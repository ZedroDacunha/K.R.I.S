import Link from "next/link";

/** Atalhos preparados para as rotas da Fase 1 (sem lógica de banco nesta parte). */
const ACOES = [
  {
    href: "/agentes",
    titulo: "Fichas",
    descricao: "Lista dos seus agentes (personagens) — tela em breve.",
  },
  {
    href: "/agentes/novo",
    titulo: "Novo agente",
    descricao: "Wizard de criação passo a passo — em breve.",
    destaque: true,
  },
  {
    href: "/homebrew",
    titulo: "Compêndio / Homebrew",
    descricao: "Importar e exportar pacotes JSON — em breve.",
  },
] as const;

export default function PaginaInicial() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 md:py-16">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Projeto de fã não oficial · gratuito e sem monetização
        </p>
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">K.R.I.S</h1>
        <p className="max-w-2xl text-muted-foreground">
          Fichas digitais e gestão de mesas para RPG investigativo paranormal. Nome de trabalho
          temporário; foco em legibilidade durante as sessões.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-5 md:p-6">
        <h2 className="font-semibold">Status — Fase 1</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Fase 1 em andamento. <strong className="text-foreground">Parte 1A concluída:</strong>{" "}
          configuração base (Next.js + TypeScript + Tailwind CSS v4), tabelas estáticas de dados,
          schemas Zod (<code className="text-accent">versaoSchema 1.0.0</code> /{" "}
          <code className="text-accent">edicaoId op-1e</code>) e o registro multi-edição. O motor de
          regras testado e a ficha interativa chegam na Parte 1B.
        </p>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Atalhos</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ACOES.map((acao) => (
            <Link
              key={acao.href}
              href={acao.href}
              className="group rounded-xl border border-border bg-card p-5 transition hover:border-accent"
            >
              <h3 className="font-semibold group-hover:text-accent">{acao.titulo}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{acao.descricao}</p>
              <span className="mt-4 inline-block text-xs font-medium text-accent">
                Abrir {acao.href} →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
