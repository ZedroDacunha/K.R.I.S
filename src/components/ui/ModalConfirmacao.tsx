"use client";

/**
 * Modal de confirmação acessível (sem radix/shadcn).
 *
 * Usos previstos na Fase 1: exclusão de agente e conflito de `id` na
 * importação de JSON. Requisitos atendidos:
 *  - `role="dialog"`, `aria-modal="true"`, título associado por `aria-labelledby`;
 *  - fecha com `Escape` e com clique no fundo;
 *  - foco inicial no botão de cancelar e contenção de foco com `Tab`;
 *  - apenas tokens CSS (`bg-card`, `border-border`, `ring-ring`…).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

import { Botao, cn } from "./controles";

export interface PropsModalConfirmacao {
  /** Controla a visibilidade (o componente não guarda estado próprio). */
  aberto: boolean;
  /** Título curto em PT-BR (usado como rótulo acessível do diálogo). */
  titulo: string;
  /** Texto explicativo opcional. */
  descricao?: ReactNode;
  /** Conteúdo extra (ex.: lista de conflitos da importação). */
  children?: ReactNode;
  rotuloConfirmar?: string;
  rotuloCancelar?: string;
  varianteConfirmar?: "primario" | "perigo";
  /** Desabilita as ações enquanto uma operação assíncrona acontece. */
  carregando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
  /** Sufixo dos ids do diálogo (evita colisão com outros modais). */
  idBase?: string;
  /**
   * Ações adicionais exibidas em uma linha própria, acima dos botões
   * principais (ex.: "Substituir ficha existente" no conflito de importação).
   */
  acoesExtras?: ReactNode;
  /**
   * Onde colocar o foco ao abrir. Padrão `"cancelar"` (ação segura);
   * use `"confirmar"` quando a ação primária for a recomendada.
   */
  focoInicial?: "cancelar" | "confirmar";
}

const SELETOR_FOCAVEIS =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Diálogo de confirmação com foco contido e fechamento por `Escape`. */
export function ModalConfirmacao({
  aberto,
  titulo,
  descricao,
  children,
  rotuloConfirmar = "Confirmar",
  rotuloCancelar = "Cancelar",
  varianteConfirmar = "primario",
  carregando = false,
  onConfirmar,
  onCancelar,
  idBase = "modal-confirmacao",
  acoesExtras,
  focoInicial = "cancelar",
}: PropsModalConfirmacao) {
  const idGerado = useId();
  const idTitulo = `${idBase}-titulo-${idGerado}`;
  const idDescricao = `${idBase}-descricao-${idGerado}`;

  const caixaRef = useRef<HTMLDivElement | null>(null);
  const botaoCancelarRef = useRef<HTMLButtonElement | null>(null);
  const botaoConfirmarRef = useRef<HTMLButtonElement | null>(null);

  // Mesmo cuidado do catálogo: o pai recria `onCancelar` a cada render e, sem
  // a ref, o efeito reexecutava e destravava/travava o scroll do documento.
  const cancelarRef = useRef(onCancelar);
  useEffect(() => {
    cancelarRef.current = onCancelar;
  }, [onCancelar]);

  // Foco inicial, trava do scroll e atalhos de teclado.
  useEffect(() => {
    if (!aberto || typeof document === "undefined") return;

    const elementoAnterior = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alvoInicial =
      focoInicial === "confirmar" ? botaoConfirmarRef.current : botaoCancelarRef.current;
    alvoInicial?.focus();

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        cancelarRef.current();
        return;
      }

      if (evento.key !== "Tab") return;

      const focaveis = caixaRef.current?.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS);
      if (!focaveis || focaveis.length === 0) return;

      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      const ativo = document.activeElement;

      if (evento.shiftKey && ativo === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && ativo === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", aoPressionarTecla);

    return () => {
      document.removeEventListener("keydown", aoPressionarTecla);
      document.body.style.overflow = overflowAnterior;
      elementoAnterior?.focus();
    };
  }, [aberto, focoInicial]);

  if (!aberto) return null;

  return (
    <div
      className="anim-backdrop-in fixed inset-0 z-[120] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm print:hidden"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onCancelar();
      }}
    >
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descricao ? idDescricao : undefined}
        className={cn(
          "modal-entrada w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-[0_24px_60px_rgb(0_0_0_/_0.55)]",
          "bg-[linear-gradient(180deg,hsl(var(--accent)/.07),transparent_38%)] border-t-2 border-t-accent/50",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={idTitulo} className="text-base font-semibold text-foreground">
            {titulo}
          </h2>
          <Botao
            variante="fantasma"
            tamanho="sm"
            onClick={onCancelar}
            aria-label="Fechar"
            disabled={carregando}
            className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </div>

        {descricao ? (
          <p id={idDescricao} className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {descricao}
          </p>
        ) : null}

        {children ? <div className="mt-3 text-sm text-muted-foreground">{children}</div> : null}

        <div className="mt-5 space-y-2">
          {acoesExtras ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">{acoesExtras}</div>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Botao
              ref={botaoCancelarRef}
              variante="contorno"
              onClick={onCancelar}
              disabled={carregando}
            >
              {rotuloCancelar}
            </Botao>
            <Botao
              ref={botaoConfirmarRef}
              variante={varianteConfirmar}
              onClick={onConfirmar}
              carregando={carregando}
            >
              {rotuloConfirmar}
            </Botao>
          </div>
        </div>
      </div>
    </div>
  );
}
