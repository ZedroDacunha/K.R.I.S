"use client";

/**
 * Comportamento comum dos modais em camada fixa (catálogo de itens, item novo).
 *
 * Reúne o que os dois precisam e é fácil de errar em cada um:
 * - montar só no cliente (o conteúdo sai por `createPortal`);
 * - `Escape` e clique no fundo fecham;
 * - scroll do documento travado enquanto está aberto;
 * - foco inicial no primeiro controle marcado com `data-foco-inicial`;
 * - foco devolvido ao elemento anterior ao fechar.
 *
 * O `onFechar` vive numa ref: o pai recria a função a cada render e, sem isso,
 * o efeito reexecutava e destravava/travava o scroll do documento a cada
 * digitação (o mesmo cuidado que `ModalProgressaoNex` e `ModalConfirmacao` já
 * tomam).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

/** Atributo que marca o controle que recebe o foco ao abrir. */
export const ATRIBUTO_FOCO_INICIAL = "data-foco-inicial";

export interface OpcoesModalFixo {
  aberto: boolean;
  onFechar: () => void;
  /** Caixa do diálogo (para achar o foco inicial). */
  caixaRef: RefObject<HTMLElement | null>;
}

export interface EstadoModalFixo {
  /** `true` depois do primeiro efeito — antes disso não há `document.body`. */
  montado: boolean;
  /** Fechamento estável (usado no `Escape` e no fundo). */
  fechar: () => void;
}

/** Efeitos de comportamento do modal fixo. */
export function usarModalFixo({ aberto, onFechar, caixaRef }: OpcoesModalFixo): EstadoModalFixo {
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setMontado(true);
  }, []);

  const fecharRef = useRef(onFechar);
  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto || typeof document === "undefined") return;

    const elementoAnterior = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        fecharRef.current();
      }
    };

    document.addEventListener("keydown", aoTeclar);

    const foco = window.setTimeout(() => {
      const alvo =
        caixaRef.current?.querySelector<HTMLElement>(`[${ATRIBUTO_FOCO_INICIAL}]`) ??
        caixaRef.current;
      alvo?.focus();
    }, 20);

    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
      window.clearTimeout(foco);
      elementoAnterior?.focus();
    };
  }, [aberto, caixaRef]);

  return { montado, fechar: () => fecharRef.current() };
}
