"use client";

import { useState, type ReactNode, type SVGProps } from "react";

import { cn } from "@/components/ui/controles";
import { arteDoElemento } from "@/lib/dados/artesElementos";

export type ElementoKris = "padrao" | "sangue" | "morte" | "conhecimento" | "energia" | "medo" | "realidade";

export const METADADOS_ELEMENTOS: Record<ElementoKris, { rotulo: string; cor: string; descricao: string }> = {
  padrao: { rotulo: "Espectral", cor: "var(--accent)", descricao: "Convergência dos cinco elementos." },
  sangue: { rotulo: "Sangue", cor: "hsl(var(--elemento-sangue))", descricao: "Instinto, intensidade e emoção extrema." },
  morte: { rotulo: "Morte", cor: "hsl(var(--elemento-morte))", descricao: "Fim, entropia e tempo distorcido." },
  conhecimento: { rotulo: "Conhecimento", cor: "hsl(var(--elemento-conhecimento))", descricao: "Ordem, sigilos e o preço de saber." },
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
 * O tamanho vem de `className` (ex.: `h-7 w-7`); a arte é encaixada com
 * `object-contain`. Se o WebP falhar, o componente volta ao SVG antigo.
 */
export function EmblemaElemento({ elemento, className, ...props }: { elemento: ElementoKris; className?: string } & Omit<SVGProps<SVGSVGElement>, "children">) {
  const arte = arteDoElemento(elemento);
  const [arteFalhou, setArteFalhou] = useState(false);

  if (arte && !arteFalhou) {
    return (
      <img
        src={arte}
        alt=""
        aria-hidden={props["aria-hidden"] ?? true}
        draggable={false}
        decoding="async"
        data-elemento={elemento}
        onError={() => setArteFalhou(true)}
        className={cn("shrink-0 object-contain", className)}
      />
    );
  }

  if (elemento === "conhecimento") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("conhecimento-emblema", className)} {...props}>
        <g className="conhecimento-raios" strokeWidth=".95">
          <path d="M12 2.8 12 .9M15.69 3.08 16 2.35M18.51 5.49 19.85 4.15M20.92 8.31 21.65 8M21.2 12h1.9M20.92 15.69 21.65 16M18.51 18.51 19.85 19.85M15.69 20.92 16 21.65M12 21.2v1.9M8.31 20.92 8 21.65M5.49 18.51 4.15 19.85M3.08 15.69 2.35 16M2.8 12H.9M3.08 8.31 2.35 8M5.49 5.49 4.15 4.15M8.31 3.08 8 2.35" />
        </g>
        <circle className="conhecimento-aro" cx="12" cy="12" r="9.15" />
        <circle className="conhecimento-sigilos" cx="12" cy="12" r="7.55" strokeWidth=".95" strokeDasharray=".8 2.1" />
        <path className="conhecimento-sigilos" d="M17.8 5.65 18.35 6.2 17.8 6.75 17.25 6.2ZM17.8 17.25 18.35 17.8 17.8 18.35 17.25 17.8ZM6.2 17.25 6.75 17.8 6.2 18.35 5.65 17.8ZM6.2 5.65 6.75 6.2 6.2 6.75 5.65 6.2Z" />
        <g className="conhecimento-nucleo">
          <circle cx="12" cy="12" r="5.25" />
          <path d="M12 7.6 16.4 12 12 16.4 7.6 12Z" />
          <circle cx="12" cy="12" r="1.9" />
          <circle cx="12" cy="12" r=".72" fill="currentColor" stroke="none" />
        </g>
      </svg>
    );
  }

  if (elemento === "energia") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="miter" aria-hidden="true" className={cn("energia-emblema", className)} {...props}>
        <g className="energia-halo" strokeWidth=".7" opacity=".38">
          <path d="M12 1.4 15.5 5 14.1 8.3 18.2 6.4 21.3 12 18 15.3 20.5 18.6 15.9 20.1 12 22.6 8.1 20.1 3.5 18.6 6 15.3 2.7 12 5.8 6.4 9.9 8.3 8.5 5Z" />
        </g>
        <g className="energia-descargas" strokeWidth="1.05">
          <path d="M12 1.6 10.2 6.2 12.9 8.8 11 12.1 13.6 15 12 22.4" />
          <path d="M12 2.4 15.4 5.6 14.1 8.9 19.7 7.8 17.1 12.2 20.9 15.8 16 17.4 12.8 20.7" />
          <path d="M11.8 2.3 8.7 5.8 10 9.1 4.3 7.9 6.8 12.2 3 15.8 8 17.3 11.1 20.6" />
        </g>
        <path className="energia-nucleo" d="M12 8.2 15.2 12 12 15.8 8.8 12Z" fill="currentColor" fillOpacity=".10" strokeWidth="1.1" />
        <path className="energia-faisca" d="M12 10.2v3.6M10.2 12h3.6" strokeWidth=".9" />
        <circle className="energia-centelha" cx="12" cy="12" r="1.05" fill="currentColor" stroke="none" />
        <circle className="energia-micro" cx="15.9" cy="16.3" r=".62" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (elemento === "morte") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("morte-emblema", className)} {...props}>
        <g className="morte-poeira" fill="currentColor" stroke="none">
          <circle cx="5.2" cy="4.4" r=".42" />
          <circle cx="18.6" cy="5.4" r=".32" />
          <circle cx="3.2" cy="19.1" r=".38" />
          <circle cx="20.2" cy="19.7" r=".3" />
          <circle cx="15.3" cy="22.1" r=".24" />
        </g>
        <path className="morte-aro" d="M12 2.7c4.8 0 8.8 3.5 9.2 8.1M20.7 13.8c-.8 4.1-4.4 7-8.5 7M9.1 20.3C5.7 19.1 3.4 16 3.1 12.2M3.5 10.2C4.4 6.1 7.9 3 12 2.7" />
        <path className="morte-espiral" d="M12 6.8c2.7 0 4.8 2.1 4.8 4.8s-2.1 4.8-4.8 4.8-4.8-2.1-4.8-4.8 2.1-4.8 4.8-4.8 3.4 1.5 3.4 3.4-1.5 3.4-3.4 3.4-2.4-1-2.4-2.4 1-2.4 2.4-2.4 1.7.7 1.7 1.7-.7 1.7-1.7 1.7" />
        <path className="morte-haste" d="M12 1.7v20.6" />
        <path className="morte-agulhas" d="m12 2.2-2.5 3.4M12 2.2l2.5 3.4M3.6 16.9l4.2-2.4M20.4 16.9l-4.2-2.4M5.1 7.4l3 1.9M18.9 7.4l-3 1.9" />
      </svg>
    );
  }

  if (elemento === "medo") {
    // O sigilo do Medo: laço aberto, dois anéis e a lâmina descendente.
    // O halo prismático só entra em tamanhos médios/grandes; em chips de
    // 16–28 px o traço fica limpo e monocromático em `currentColor`.
    const compacto = /\b[hw]-[3-7]\b/.test(className ?? "");
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("medo-emblema", className)} {...props}>
        <g className={cn("medo-halo", compacto && "medo-halo-oculto")} fill="none" stroke="currentColor" strokeWidth=".45" opacity=".55">
          <circle className="medo-halo-ciano" cx="12" cy="12" r="11.15" strokeOpacity=".42" />
          <circle className="medo-halo-violeta" cx="12" cy="12" r="10.45" strokeOpacity=".30" />
          <circle className="medo-halo-ouro" cx="12" cy="12" r="9.75" strokeOpacity=".20" />
        </g>
        <g className="medo-traco">
          <circle className="medo-aro" cx="7.2" cy="6.5" r="1.75" />
          <path d="M8.7 7.3c2.9-1.1 6.1-.4 7.3 2 1.4 2.7-.3 5.4-2.1 7.8-1.7 2.3-2.3 4.1-1.8 6.2" />
          <path d="M12 23.1c-1.1-4.4-.4-8.6 1.1-12.3.8-2.1.7-3.7-.7-4.8-1.4-1.1-3.5-.7-4.6.9" />
          <path className="medo-lamina" d="M8.7 10.2 11.6 15 9.2 20.3 6.6 15.7Z" />
          <path d="M15.6 14.4c1.3.4 1.9 1.2 1.9 2.2 0 1.4-1.1 2.4-2.5 2.4" />
          <circle className="medo-aro-menor" cx="18.2" cy="15" r="1.05" />
          <path className="medo-eixo" d="M11.3 8.2v14" />
        </g>
        <circle className="medo-centro" cx="7.2" cy="6.5" r=".38" fill="currentColor" stroke="none" />
      </svg>
    );
  }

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
