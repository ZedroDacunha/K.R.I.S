"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { BotaoConta } from "@/components/layout/BotaoConta";
import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import { SeletorTema } from "@/components/tema/SeletorTema";
import { cn } from "@/components/ui/controles";
import { useTemaStore } from "@/store/temaStore";

const NAVEGACAO = [
  { href: "/agentes", rotulo: "Agentes" },
  { href: "/campanhas", rotulo: "Campanhas" },
  { href: "/homebrew", rotulo: "Homebrew" },
] as const;

export interface PropsShellApp { children: ReactNode; }

export function ShellApp({ children }: PropsShellApp) {
  const pathname = usePathname();
  const rotaAtual = pathname ?? "/";
  const carregarTemaLocal = useTemaStore((estado) => estado.carregarTemaLocal);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => { void carregarTemaLocal(); }, [carregarTemaLocal]);
  useEffect(() => { setMenuAberto(false); }, [rotaAtual]);

  if (pathname?.startsWith("/portrait")) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a href="#conteudo-principal" className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Ir para o conteúdo principal</a>
      <header className="print:hidden fixed inset-x-0 top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="K.R.I.S — início" className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <EmblemaElemento elemento="padrao" className="h-7 w-7 text-accent" />
            <span className="font-mono text-lg font-bold tracking-[.16em]"><span className="text-[#00e5ff]">K</span><span className="text-[#38ef7d]">.</span><span className="text-[#ffd200]">R</span><span className="text-[#ff6a00]">.</span><span className="text-[#b620e0]">I</span><span className="text-[#5b4bff]">.</span><span className="text-foreground">S</span></span>
          </Link>
          <nav aria-label="Navegação principal" className="hidden h-full items-center gap-8 md:flex">
            {NAVEGACAO.map((item) => {
              const ativo = rotaAtual === item.href || rotaAtual.startsWith(item.href + "/");
              return <Link key={item.href} href={item.href} aria-current={ativo ? "page" : undefined} className={cn("tab-link flex h-full items-center text-sm", ativo ? "tab-ativa font-semibold text-foreground" : "text-muted-foreground hover:text-foreground")}>{item.rotulo}</Link>;
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-2"><SeletorTema /><BotaoConta /><button type="button" className="rounded-full border border-border p-2 text-muted-foreground md:hidden" aria-label={menuAberto ? "Fechar menu" : "Abrir menu"} aria-expanded={menuAberto} aria-controls="menu-mobile" onClick={() => setMenuAberto((valor) => !valor)}>{menuAberto ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}</button></div>
        </div>
        {menuAberto ? <nav id="menu-mobile" aria-label="Navegação mobile" className="anim-entrada border-t border-border bg-card px-4 py-3 md:hidden">{NAVEGACAO.map((item) => { const ativo = rotaAtual === item.href || rotaAtual.startsWith(item.href + "/"); return <Link key={item.href} href={item.href} aria-current={ativo ? "page" : undefined} className={cn("block border-b border-border/70 py-3 text-sm last:border-0", ativo ? "font-semibold text-accent" : "text-muted-foreground")}>{item.rotulo}</Link>; })}</nav> : null}
        <div className="linha-espectral" aria-hidden="true" />
      </header>
      <main id="conteudo-principal" tabIndex={-1} className="flex-1 pt-16 focus:outline-none">{children}</main>
      <footer className="print:hidden border-t border-border/70 px-4 py-5 text-center text-[11px] leading-relaxed text-muted-foreground">
        <p>K.R.I.S — projeto de fã não oficial, gratuito e sem monetização.</p>
        <p>Contém material gerado/assistido por inteligência artificial. Sem vínculo com autores, editoras ou detentores de direitos de quaisquer obras.</p>
      </footer>
    </div>
  );
}
