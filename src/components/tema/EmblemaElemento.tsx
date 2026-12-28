"use client";

import type { ReactNode, SVGProps } from "react";

import { cn } from "@/components/ui/controles";
import { arteDoElemento } from "@/lib/dados/artesElementos";

export type ElementoKris = "padrao" | "sangue" | "morte" | "conhecimento" | "energia" | "medo" | "realidade";

export const METADADOS_ELEMENTOS: Record<ElementoKris, { rotulo: string; cor: string; descricao: string }> = {
  padrao: { rotulo: "Espectral", cor: "var(--accent)", descricao: "Convergência dos cinco elementos." },
  sangue: { rotulo: "Sangue", cor: "hsl(var(--elemento-sangue))", descricao: "Instinto, intensidade e emoção extrema." },
  morte: { rotulo: "Morte", cor: "hsl(var(--elemento-morte))", descricao: "Silêncio, ciclos e entropia." },
  conhecimento: { rotulo: "Conhecimento", cor: "hsl(var(--elemento-conhecimento))", descricao: "Símbolos, lógica e descoberta." },
  energia: { rotulo: "Energia", cor: "hsl(var(--elemento-energia))", descricao: "Caos, movimento e transformação." },
  medo: { rotulo: "Medo", cor: "hsl(var(--elemento-medo))", descricao: "O desconhecido além da realidade." },
  realidade: { rotulo: "Realidade", cor: "hsl(var(--elemento-generico))", descricao: "O limite entre o normal e o paranormal." },
};

const CAMINHOS: Record<ElementoKris, ReactNode> = {
  padrao: <><path d="M12 2.8 20.2 7.5v9L12 21.2 3.8 16.5v-9L12 2.8Z" /><path d="m12 6.2 5.2 3v5.6l-5.2 3-5.2-3V9.2l5.2-3Z" /><path d="m12 2.8 0 18.4M3.8 7.5l16.4 9M20.2 7.5l-16.4 9" /></>,
  sangue: <><path d="M12 2.8S5.2 10 5.2 14.7a6.8 6.8 0 0 0 13.6 0C18.8 10 12 2.8 12 2.8Z" /><path d="M8.8 15.5c.3 1.8 1.4 2.7 3.2 3" /></>,
  morte: <><circle cx="12" cy="12" r="8.8" /><path d="M12 3.2v17.6M3.2 12h17.6M5.8 5.8l12.4 12.4M18.2 5.8 5.8 18.2" /></>,
  conhecimento: <><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="M8 9h8M8 12h8M8 15h5" /></>,
  energia: <><path d="m13.5 2.8-8 10.1h6l-1 8.3 8-11h-6l1-7.4Z" /></>,
  medo: <><circle cx="12" cy="12" r="8.8" /><path d="M8.5 9.2h.1M15.4 9.2h.1M8.5 15.5c2.2-2.2 4.8-2.2 7 0" /><path d="M12 1.5v2M22.5 12h-2M12 22.5v-2M1.5 12h2" /></>,
  realidade: <><path d="M3 12h18M12 3v18" /><circle cx="12" cy="12" r="8.5" /><path d="m6 6 12 12M18 6 6 18" /></>,
};

/**
 * Emblema de um elemento.
 *
 * Os cinco elementos (sangue, morte, conhecimento, energia e medo) usam as
 * artes próprias de `public/elementos/`; `padrao` e `realidade` continuam com
 * o desenho vetorial, que herda a cor do texto (`currentColor`).
 *
 * O tamanho vem de `className` (ex.: `h-7 w-7`); na arte a caixa é quadrada e
 * a imagem é encaixada com `bg-contain`.
 */
export function EmblemaElemento({ elemento, className, ...props }: { elemento: ElementoKris; className?: string } & Omit<SVGProps<SVGSVGElement>, "children">) {
  const arte = arteDoElemento(elemento);

  if (arte && elemento !== "sangue") {
    return (
      <span
        aria-hidden="true"
        data-elemento={elemento}
        style={{ backgroundImage: `url(${arte})` }}
        className={cn(
          "inline-block shrink-0 rounded-[18%] bg-contain bg-center bg-no-repeat",
          className
        )}
      />
    );
  }

  if (elemento === "sangue") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("sangue-emblema", className)} {...props}>
        <path className="sangue-respingo" d="M5.1 7.4 5.8 3.1l.9 4.2-.8 2.1ZM18.2 8.2l.7-3.5.6 3.4-.7 1.8ZM9.2 5.4l.5-2.2.5 2.8-.6 1.1ZM14.1 7.2l.7-3.1.5 3.7-.8 1.2Z" />
        <path className="sangue-sigilo" d="M10.85 2.8h2.3v13.1h-2.3zM3.1 8.1h17.8v2.05H3.1zM1.8 17.2h20.4v2.2H1.8z" />
      </svg>
    );
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} {...props}>{CAMINHOS[elemento]}</svg>;
}
