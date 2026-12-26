"use client";

/**
 * Ícone do d20 usado pelo material de referência no meio das frases de regra.
 *
 * A arte vem de `IconeD20` (`src/components/ui/IconeD20.tsx`), que aponta para
 * `public/dados/d20.png` — aqui só mora o comportamento inline: o dado herda a
 * altura da linha (`1.15em`) e ganha a marca de bônus/penalidade desenhada em
 * CSS quando a variante pede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { cn } from "@/components/ui/controles";
import { IconeD20 as IconeD20Base } from "@/components/ui/IconeD20";
import type { VarianteDado } from "@/lib/utils/textoDados";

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
      <IconeD20Base className="h-[1.15em] w-auto" />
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
