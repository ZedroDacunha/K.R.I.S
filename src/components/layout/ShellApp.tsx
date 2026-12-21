"use client";

/**
 * Shell da aplicação: inicializa o tema, monta o cabeçalho fixo responsivo e
 * o rodapé com os avisos obrigatórios.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Menu, X } from "lucide-react";

import { AcaoConta } from "@/components/auth/AcaoConta";
import { SeletorTema } from "@/components/tema/SeletorTema";
import { Badge, Botao, cn } from "@/components/ui/controles";
import { useTemaStore } from "@/store/temaStore";

interface ItemNavegacao {
  href: string;
  rotulo: string;
  descricao: string;
  disponivel: boolean;
}

const NAVEGACAO: readonly ItemNavegacao[] = [
  { href: "/", rotulo: "Início", descricao: "Página inicial", disponivel: true },
  { href: "/agentes", rotulo: "Agentes", descricao: "Fichas salvas neste dispositivo", disponivel: true },
  { href: "/agentes/novo", rotulo: "Novo agente", descricao: "Criação de ficha passo a passo", disponivel: true },
  { href: "/homebrew", rotulo: "Compêndio", descricao: "Pacotes de homebrew em JSON", disponivel: false },
  { href: "/campanhas", rotulo: "Campanhas", descricao: "Gestão de mesas", disponivel: true },
];

function calcularHrefAtivo(rotaAtual: string): string | null {
  const correspondentes = NAVEGACAO.filter(
    (item) => item.disponivel && (rotaAtual === item.href || rotaAtual.startsWith(`${item.href}/`))
  ).sort((a, b) => b.href.length - a.href.length);
  return correspondentes[0]?.href ?? null;
}

export interface PropsShellApp {
  children: ReactNode;
}

export function ShellApp({ children }: PropsShellApp) {
  const rotaAtual = usePathname() ?? "/";
  const carregarTemaLocal = useTemaStore((estado) => estado.carregarTemaLocal);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    void carregarTemaLocal();
  }, [carregarTemaLocal]);

  useEffect(() => {
    setMenuAberto(false);
  }, [rotaAtual]);

  const hrefAtivo = calcularHrefAtivo(rotaAtual);

  if (rotaAtual.startsWith("/portrait/")) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a href="#conteudo-principal" className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        Ir para o conteúdo principal
      </a>
      <header className="print:hidden fixed inset-x-0 top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/" className="flex items-baseline gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <span className="text-lg font-bold tracking-widest text-foreground">K.R.I.S</span>
            <span className="hidden text-[11px] uppercase tracking-widest text-muted-foreground sm:inline">projeto de fã não oficial</span>
          </Link>
          <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
            {NAVEGACAO.map((item) =>
              item.disponivel ? (
                <Link key={item.href} href={item.href} aria-current={hrefAtivo === item.href ? "page" : undefined}
                  className={cn("rounded-lg px-3 py-1.5 text-sm transition-colors", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", hrefAtivo === item.href ? "bg-accent/10 font-medium text-accent" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  {item.rotulo}
                </Link>
              ) : (
                <span key={item.href} aria-disabled="true" title={`${item.descricao} — em breve`} className="flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground/70">
                  {item.rotulo}<Badge variante="neutro">em breve</Badge>
                </span>
              )
            )}
          </nav>
          <div className="flex items-center gap-2">
            <SeletorTema />
            <AcaoConta />
            <Botao variante="contorno" tamanho="sm" className="md:hidden" aria-label={menuAberto ? "Fechar menu" : "Abrir menu"} aria-expanded={menuAberto} aria-controls="menu-mobile" onClick={() => setMenuAberto((anterior) => !anterior)}>
              {menuAberto ? <X aria-hidden="true" className="h-4 w-4" /> : <Menu aria-hidden="true" className="h-4 w-4" />}
            </Botao>
          </div>
        </div>
        {menuAberto ? (
          <div id="menu-mobile" className="border-t border-border bg-card md:hidden">
            <nav aria-label="Navegação principal (mobile)" className="mx-auto max-w-5xl px-2 py-2">
              <ul className="space-y-1">
                {NAVEGACAO.map((item) => (
                  <li key={item.href}>
                    {item.disponivel ? (
                      <Link href={item.href} aria-current={hrefAtivo === item.href ? "page" : undefined} className={cn("block rounded-lg px-3 py-2 text-sm transition-colors", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", hrefAtivo === item.href ? "bg-accent/10 font-medium text-accent" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                        {item.rotulo}<span className="mt-0.5 block text-[11px] text-muted-foreground">{item.descricao}</span>
                      </Link>
                    ) : (
                      <span aria-disabled="true" className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground/70">
                        <span>{item.rotulo}<span className="mt-0.5 block text-[11px]">{item.descricao}</span></span><Badge variante="neutro">em breve</Badge>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : null}
      </header>
      <main id="conteudo-principal" tabIndex={-1} className="flex-1 pt-16 focus:outline-none">{children}</main>
      <footer className="print:hidden border-t border-border px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">
        <p>K.R.I.S — nome de trabalho temporário. Projeto de fã não oficial, gratuito e sem monetização.</p>
        <p>Contém material gerado/assistido por inteligência artificial. Sem vínculo com autores, editoras ou detentores de direitos de quaisquer obras.</p>
      </footer>
    </div>
  );
}
