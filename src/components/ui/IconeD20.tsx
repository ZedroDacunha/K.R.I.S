"use client";

/**
 * Arte do d20 (`public/dados/d20.png`) como componente reutilizável.
 *
 * A arte é um PNG RGBA de verdade (cantos `rgba(0,0,0,0)`), então não precisa
 * de `mix-blend-screen` nem de máscara: `object-contain` sobre o fundo do tema
 * já resolve. Na impressão A4 o dado sai como está (escuro sobre papel claro),
 * por isso o `print:contrast-125` só reforça o traço — sem inversão, porque
 * inverteria também o dourado das arestas.
 *
 * `alt` vazio = decorativo (`aria-hidden`), que é o caso dos usos em tabela e
 * em botão: o texto acessível mora no `aria-label` do `<button>`/célula.
 * Se a imagem não carregar, cai no `Dices` do lucide-react — nunca fica um
 * ícone quebrado.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useState } from "react";
import { Dices } from "lucide-react";

import { cn } from "@/components/ui/controles";

/** Caminho público da arte do dado — único ponto a mudar quando a arte mudar. */
export const ARTE_D20 = "/dados/d20.png";

export interface PropsIconeD20 {
  /** Classes de tamanho/rotação (`h-4 w-4`, `group-hover:rotate-12`…). */
  className?: string;
  /** Texto alternativo. Vazio (padrão) marca o ícone como decorativo. */
  alt?: string;
}

/** Dado de 20 lados renderizado com a arte do projeto. */
export function IconeD20({ className, alt = "" }: PropsIconeD20) {
  const [falhou, setFalhou] = useState(false);

  if (falhou) {
    return (
      <Dices
        aria-hidden="true"
        className={cn("shrink-0 text-muted-foreground", className ?? "h-4 w-4")}
      />
    );
  }

  return (
    <img
      src={ARTE_D20}
      alt={alt}
      aria-hidden={alt.length === 0 ? true : undefined}
      draggable={false}
      decoding="async"
      onError={() => setFalhou(true)}
      className={cn(
        "pointer-events-none shrink-0 select-none object-contain print:contrast-125",
        className ?? "h-4 w-4"
      )}
    />
  );
}
