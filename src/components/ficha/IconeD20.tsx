"use client";

/**
 * Ícone do d20 usado pelo material de referência no meio das frases de regra.
 *
 * O desenho fica em `public/dados/d20.png` (fundo transparente, gerado pelo
 * autor do projeto). Trocar a arte = trocar o arquivo; nenhum código muda.
 * Enquanto a variante específica não existir, a marca de bônus/penalidade é
 * desenhada em CSS sobre o mesmo dado.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { cn } from "@/components/ui/controles";
import type { VarianteDado } from "@/lib/utils/textoDados";

/** Caminho público da arte do dado — único ponto a mudar quando a arte mudar. */
export const ARTE_D20 = "/dados/d20.png";

const ROTULOS: Record<VarianteDado, string> = {
  neutro: "d20",
  bonus: "d20 (bônus)",
  penalidade: "d20 (penalidade)",
};

export interface PropsIconeD20 {
  variante?: VarianteDado;
  className?: string;
}

/** Dado inline, alinhado à linha de texto. */
export function IconeD20({ variante = "neutro", className }: PropsIconeD20) {
  return (
    <span
      role="img"
      aria-label={ROTULOS[variante]}
      title={ROTULOS[variante]}
      className={cn("relative inline-flex shrink-0 items-center align-[-0.18em]", className)}
    >
      <img
        src={ARTE_D20}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="h-[1.15em] w-auto select-none"
      />
      {variante === "neutro" ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-1 -top-1 font-sans text-[0.62em] font-bold leading-none",
            variante === "bonus" ? "text-accent" : "text-vital-pv"
          )}
        >
          {variante === "bonus" ? "+" : "−"}
        </span>
      )}
    </span>
  );
}
