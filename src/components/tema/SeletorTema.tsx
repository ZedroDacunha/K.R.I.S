"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Palette } from "lucide-react";
import { CardElementoBanner } from "@/components/tema/CardElementoBanner";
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
      <Botao variante="fantasma" tamanho="sm" aria-label={`Tema atual: ${temaAtual.nome}`} aria-haspopup="dialog" aria-expanded={aberto} aria-controls={aberto ? idPainel : undefined} onClick={() => setAberto((valor) => !valor)} className="min-h-11 gap-1.5 rounded-full border border-border px-2.5 sm:min-h-8">
        <Palette aria-hidden="true" className="h-4 w-4 text-accent" />
        <span className="hidden text-xs sm:inline">Tema</span>
        <EmblemaElemento elemento={EMBLEMAS[tema]} className="h-4 w-4 text-accent" />
      </Botao>
      {aberto ? (
        <div id={idPainel} role="dialog" aria-label="Escolher tema elemental" className="anim-popover-in absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-[18rem] max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-3 shadow-2xl shadow-black/40 [--popover-origem:top_right] max-sm:fixed max-sm:right-3 max-sm:top-16 max-sm:mt-1">
          <div className="mb-2 flex items-start justify-between gap-2 px-1">
            <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground">
              Afinidade paranormal
            </p>
            <Badge variante="destaque" className={cn("shrink-0", temaAtual.id === "sangue" && "sangue-badge", temaAtual.id === "morte" && "morte-faixa-lodo", temaAtual.id === "conhecimento" && "conhecimento-badge", temaAtual.id === "energia" && "energia-badge", temaAtual.id === "medo" && "medo-badge")}>{temaAtual.nome}</Badge>
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              data-tema-opcao="padrao"
              aria-pressed={tema === "padrao"}
              aria-label="Tema Espectral"
              onClick={() => {
                void selecionarTema("padrao");
                setAberto(false);
              }}
              className="banner-elemento-espectral"
            >
              <EmblemaElemento elemento="padrao" className="h-5 w-5 shrink-0 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium leading-tight">Espectral</span>
                <span className="mt-0.5 block text-[10px] leading-snug text-muted-foreground">
                  Violeta espectral e linha multicolorida
                </span>
              </span>
              {tema === "padrao" ? (
                <span className="shrink-0 rounded-full border border-border bg-black/30 px-2 py-0.5 font-[var(--font-mono)] text-[7px] uppercase tracking-[0.16em] text-foreground">
                  Ativo
                </span>
              ) : null}
            </button>

            {TEMAS_ELEMENTAIS.filter((opcao) => opcao.id !== "padrao").map((opcao) => (
              <CardElementoBanner
                key={opcao.id}
                elemento={EMBLEMAS[opcao.id]}
                compacto
                ativo={tema === opcao.id}
                title={opcao.descricao}
                onClick={() => {
                  void selecionarTema(opcao.id);
                  setAberto(false);
                }}
              />
            ))}
          </div>
          {temaAtual.id === "sangue" ? (
            <p className="sangue-placa-papel mt-2 px-4 py-2 text-center text-[11px] leading-snug">
              “Tudo começa pelo Sangue.”
            </p>
          ) : null}
          {temaAtual.id === "morte" ? (
            <p className="morte-placa-nota mt-2 px-3 py-2 text-center text-[10px] leading-snug">
              “Todas as coisas precisam de um fim.”
            </p>
          ) : null}
          {temaAtual.id === "conhecimento" ? (
            <p className="conhecimento-pergaminho mt-2 py-2 text-center text-[11px] leading-snug">
              “Saber tudo é perder tudo.”
            </p>
          ) : null}
          {temaAtual.id === "energia" ? (
            <p className="energia-caixa-corte mt-2 px-4 py-2 text-center text-[11px] leading-snug">
              “O caos é inevitável.”
            </p>
          ) : null}
          {temaAtual.id === "medo" ? (
            <p className="medo-nota-lacrada mt-2 px-4 py-2 text-center text-[11px] leading-snug">
              “O Medo é impossível.”
            </p>
          ) : null}
          {erro ? <p role="status" className="mt-2 text-xs text-vital-pv">{erro}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
