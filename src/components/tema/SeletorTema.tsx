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
      <Botao variante="fantasma" tamanho="sm" aria-label={`Tema atual: ${temaAtual.nome}`} aria-haspopup="dialog" aria-expanded={aberto} aria-controls={aberto ? idPainel : undefined} onClick={() => setAberto((valor) => !valor)} className="min-h-11 gap-1.5 rounded-full border border-border px-2.5 sm:min-h-8">
        <Palette aria-hidden="true" className="h-4 w-4 text-accent" />
        <span className="hidden text-xs sm:inline">Tema</span>
        <EmblemaElemento elemento={EMBLEMAS[tema]} className="h-4 w-4 text-accent" />
      </Botao>
      {aberto ? (
        <div id={idPainel} role="dialog" aria-label="Escolher tema elemental" className="anim-popover-in absolute right-0 z-50 mt-2 w-[18rem] max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-card p-3 shadow-2xl shadow-black/40 [--popover-origem:top_right] max-sm:fixed max-sm:right-3 max-sm:top-16 max-sm:mt-1">
          <div className="mb-2 flex items-start justify-between gap-2 px-1">
            <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground">
              Afinidade paranormal
            </p>
            <Badge variante="destaque" className={cn("shrink-0", temaAtual.id === "sangue" && "sangue-badge", temaAtual.id === "morte" && "morte-faixa-lodo", temaAtual.id === "conhecimento" && "conhecimento-badge", temaAtual.id === "energia" && "energia-badge", temaAtual.id === "medo" && "medo-badge")}>{temaAtual.nome}</Badge>
          </div>
          <div className="grid grid-cols-2 items-stretch gap-1.5">
            {TEMAS_ELEMENTAIS.map((opcao) => {
              const ativo = opcao.id === tema;
              return (
                <button
                  key={opcao.id}
                  type="button"
                  data-tema-opcao={opcao.id}
                  aria-pressed={ativo}
                  title={opcao.id === "medo" ? "O Medo é impossível" : opcao.id === "sangue" ? "Tudo começa pelo Sangue" : undefined}
                  onClick={() => { void selecionarTema(opcao.id); setAberto(false); }}
                  className={cn(
                    "group relative flex h-full min-h-[4.5rem] items-start gap-1.5 rounded-lg border px-2.5 py-2 text-left",
                    "transition-[background-color,border-color,color] duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] active:scale-[.985]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                    opcao.id === "sangue" && "sangue-opcao-tema",
                    opcao.id === "morte" && "morte-opcao-tema",
                    opcao.id === "conhecimento" && "conhecimento-opcao-tema",
                    opcao.id === "energia" && "energia-opcao-tema",
                    opcao.id === "medo" && "medo-opcao-tema",
                    ativo
                      ? "border-accent/60 bg-accent/10"
                      : "border-border/70 hover:border-accent/40 hover:bg-muted"
                  )}
                >
                  <EmblemaElemento
                    elemento={EMBLEMAS[opcao.id]}
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0 transicao-ui",
                      ativo ? "text-accent" : "text-muted-foreground group-hover:text-accent",
                      opcao.id === "sangue" && ativo && "sangue-emblema-ativo",
                      opcao.id === "morte" && ativo && "morte-emblema-ativo",
                      opcao.id === "conhecimento" && ativo && "conhecimento-emblema-ativo",
                      opcao.id === "energia" && ativo && "energia-emblema-ativo",
                      opcao.id === "medo" && ativo && "medo-emblema-ativo"
                    )}
                  />
                  {/* pr constante: o check é absoluto e nunca rouba largura do texto. */}
                  <span className={cn("min-w-0 flex-1", ativo && "pr-3")}>
                    <span className="block break-words text-[11px] font-medium leading-tight text-foreground">
                      {opcao.nome}
                    </span>
                    <span className="mt-1 block text-[10px] leading-snug text-muted-foreground">
                      {opcao.descricao}
                    </span>
                  </span>
                  {ativo ? (
                    <Check
                      aria-hidden="true"
                      className="anim-check absolute right-1.5 top-1.5 h-3 w-3 text-accent"
                    />
                  ) : null}
                </button>
              );
            })}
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
