"use client";

import { useState, type ReactNode } from "react";

import {
  EmblemaElemento,
  METADADOS_ELEMENTOS,
  type ElementoKris,
} from "@/components/tema/EmblemaElemento";
import { cn } from "@/components/ui/controles";

/**
 * Caminhos opcionais para banners rasterizados.
 *
 * Nenhum arquivo é referenciado por padrão: assim a Home e o seletor nunca
 * disparam 404. Para usar uma arte, preencha a entrada com o caminho público
 * (por exemplo, "/elementos/cards/sangue.png"). Se o arquivo falhar, o próprio
 * card volta para o fundo CSS + EmblemaElemento em SVG.
 */
export const BANNERS_ELEMENTOS: Partial<Record<ElementoKris, string | null>> = {
  // sangue: "/elementos/cards/sangue.png",
  // morte: "/elementos/cards/morte.png",
  // conhecimento: "/elementos/cards/conhecimento.png",
  // energia: "/elementos/cards/energia.png",
  // medo: "/elementos/cards/medo.png",
  sangue: null,
  morte: null,
  conhecimento: null,
  energia: null,
  medo: null,
};

const TITULOS: Partial<Record<ElementoKris, string>> = {
  sangue: "SANGUE",
  morte: "MORTE",
  conhecimento: "CONHECIMENTO",
  energia: "ENERGIA",
  medo: "MEDO",
};

const SUBTITULOS: Partial<Record<ElementoKris, ReactNode>> = {
  morte: "TODAS AS COISAS PRECISAM DE UM FIM",
  conhecimento: "SABER TUDO É PERDER TUDO",
  energia: (
    <>
      O <span className="banner-elemento-caos">CAOS</span> É INEVITÁVEL
    </>
  ),
};

type PropsCardElementoBanner = {
  elemento: ElementoKris;
  ativo?: boolean;
  compacto?: boolean;
  mostrarSubtituloCompleto?: boolean;
  onClick?: () => void;
  className?: string;
  title?: string;
};

function LetraEspiral() {
  return (
    <svg
      className="banner-elemento-letra-espiral"
      viewBox="0 0 30 42"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M20 5.5C11.7 3 5.5 9.2 5.8 16.1c.3 6.2 5.6 10 10.6 9.3 3.7-.5 5.9-3.5 5.2-6.8-.6-3-4-4.8-6.7-3.4-2.2 1.1-2.8 3.8-1.5 5.6.9 1.2 2.6 1.7 3.9 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LetraNodulo() {
  return (
    <span className="banner-elemento-letra-nodulo" aria-hidden="true">
      O
      <svg viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    </span>
  );
}

function TituloBanner({ elemento }: { elemento: ElementoKris }) {
  if (elemento === "morte") {
    return (
      <span
        className="banner-elemento-titulo banner-elemento-titulo-morte"
        role="img"
        aria-label="MORTE"
      >
        <span aria-hidden="true">M</span>
        <LetraEspiral />
        <span aria-hidden="true">RTE</span>
      </span>
    );
  }

  if (elemento === "medo") {
    return (
      <span
        className="banner-elemento-titulo banner-elemento-titulo-medo"
        role="img"
        aria-label="MEDO"
      >
        <span aria-hidden="true">MED</span>
        <LetraNodulo />
      </span>
    );
  }

  return (
    <span className={cn("banner-elemento-titulo", `banner-elemento-titulo-${elemento}`)}>
      {TITULOS[elemento] ?? METADADOS_ELEMENTOS[elemento].nome.toUpperCase()}
    </span>
  );
}

/**
 * Card panorâmico de tema/elemento.
 *
 * O botão inteiro é a área de clique; o emblema é decorativo e o nome
 * acessível vem de aria-label. A arte opcional é apenas uma camada de fundo:
 * texto, estado ativo e foco continuam em HTML para funcionar sem imagem.
 */
export function CardElementoBanner({
  elemento,
  ativo = false,
  compacto = false,
  mostrarSubtituloCompleto = false,
  onClick,
  className,
  title,
}: PropsCardElementoBanner) {
  const [arteFalhou, setArteFalhou] = useState(false);
  const metadados = METADADOS_ELEMENTOS[elemento];
  const caminhoArte = BANNERS_ELEMENTOS[elemento];
  const mostrarArte = Boolean(caminhoArte) && !arteFalhou;

  const subtitulo =
    elemento === "sangue"
      ? mostrarSubtituloCompleto
        ? "O FLUXO QUE BANHA O OUTRO LADO"
        : null
      : elemento === "medo"
        ? mostrarSubtituloCompleto
          ? "O MEDO É IMPOSSÍVEL"
          : null
        : SUBTITULOS[elemento];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      aria-label={`Tema ${metadados.nome}`}
      title={title ?? metadados.descricao}
      data-elemento={elemento}
      data-ativo={ativo ? "true" : "false"}
      className={cn(
        "banner-elemento",
        `banner-elemento-${elemento}`,
        compacto && "banner-elemento-compacto",
        className,
      )}
    >
      {mostrarArte ? (
        <span className="banner-elemento-arte" aria-hidden="true">
          <img
            src={caminhoArte ?? undefined}
            alt=""
            onError={() => setArteFalhou(true)}
            decoding="async"
          />
        </span>
      ) : null}

      <span className="banner-elemento-conteudo">
        <span className="banner-elemento-emblema" aria-hidden="true">
          <EmblemaElemento
            elemento={elemento}
            variante="banner"
            className="banner-elemento-simbolo"
          />
        </span>

        <span className="banner-elemento-texto">
          <TituloBanner elemento={elemento} />
          {subtitulo && !compacto ? (
            <span className="banner-elemento-subtitulo">{subtitulo}</span>
          ) : null}
        </span>
      </span>

      {elemento === "energia" ? (
        <svg
          className="banner-elemento-raios-titulo"
          viewBox="0 0 180 44"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M2 30 22 27 18 21 44 24 39 14 68 19 62 9 92 16 86 6 118 15 112 8 143 18 139 12 166 22 178 19" />
          <path d="M13 38 36 34 31 40 59 35 54 42 86 36 81 43 114 36 109 42 139 35 135 41 162 34" opacity=".55" />
        </svg>
      ) : null}

      {ativo ? <span className="banner-elemento-selo">Ativo</span> : null}
    </button>
  );
}
