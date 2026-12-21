"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Palette, Check } from "lucide-react";
import { EmblemaElemento, type ElementoKris } from "@/components/tema/EmblemaElemento";
import { Badge, Botao, cn } from "@/components/ui/controles";
import { TEMAS_ELEMENTAIS, useTemaStore, type TemaElemento } from "@/store/temaStore";

const EMBLEMAS: Record<TemaElemento, ElementoKris> = {
  padrao: "padrao",
  sangue: "sangue",
  morte: "morte",
  conhecimento: "conhecimento",
  energia: "energia",
  medo: "medo",
};

export function SeletorTema({ className }: { className?: string }) {
  const tema = useTemaStore((estado) => estado.tema);
  const selecionarTema = useTemaStore((estado) => estado.selecionarTema);
  const erro = useTemaStore((estado) => estado.erro);
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!aberto) return;
    const aoClicarFora = (evento: MouseEvent) => {
      const alvo = evento.target as Node | null;
      if (alvo && containerRef.current && !containerRef.current.contains(alvo)) setAberto(false);
    };
    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setAberto(false);
    };
    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoPressionarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoPressionarTecla);
    };
  }, [aberto]);

  const temaAtual = TEMAS_ELEMENTAIS.find((item) => item.id === tema) ?? TEMAS_ELEMENTAIS[0];

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <Botao variante="fantasma" tamanho="sm" aria-label={`Tema atual: ${temaAtual.nome}`} aria-haspopup="dialog" aria-expanded={aberto} aria-controls={aberto ? idPainel : undefined} onClick={() => setAberto((valor) => !valor)} className="gap-1.5 rounded-full border border-border px-2.5">
        <Palette aria-hidden="true" className="h-4 w-4 text-accent" />
        <span className="hidden text-xs sm:inline">Tema</span>
        <EmblemaElemento elemento={EMBLEMAS[tema]} className="h-4 w-4 text-accent" />
      </Botao>
      {aberto ? (
        <div id={idPainel} role="dialog" aria-label="Escolher tema elemental" className="anim-entrada absolute right-0 z-50 mt-2 w-64 rounded-xl border border-border bg-card p-3 shadow-2xl shadow-black/40">
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Afinidade paranormal</p>
            <Badge variante="destaque">{temaAtual.nome}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {TEMAS_ELEMENTAIS.map((opcao) => {
              const ativo = opcao.id === tema;
              return (
                <button key={opcao.id} type="button" aria-pressed={ativo} onClick={() => { void selecionarTema(opcao.id); setAberto(false); }} className={cn("flex min-h-16 items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", ativo ? "border-accent/60 bg-accent/10 text-foreground" : "border-border/70 text-muted-foreground hover:border-accent/40 hover:bg-muted hover:text-foreground")}>
                  <EmblemaElemento elemento={EMBLEMAS[opcao.id]} className="h-5 w-5 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1"><span className="block text-xs font-medium">{opcao.nome}</span><span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">{opcao.descricao}</span></span>
                  {ativo ? <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-accent" /> : null}
                </button>
              );
            })}
          </div>
          {erro ? <p role="status" className="mt-2 text-xs text-vital-pv">{erro}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
