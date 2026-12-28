"use client";

import { useId, type SVGProps } from "react";

import { cn } from "@/components/ui/controles";

export type ElementoKris =
  | "padrao"
  | "sangue"
  | "morte"
  | "conhecimento"
  | "energia"
  | "medo"
  | "realidade";

export type VarianteEmblema = "simbolo" | "banner";

export const METADADOS_ELEMENTOS: Record<
  ElementoKris,
  { nome: string; rotulo: string; titulo: string; descricao: string; cor: string }
> = {
  padrao: {
    nome: "Espectral",
    rotulo: "Espectral",
    titulo: "Espectral",
    descricao: "A convergência silenciosa entre todos os elementos.",
    cor: "#A8A29E",
  },
  sangue: {
    nome: "Sangue",
    rotulo: "Sangue",
    titulo: "Sangue",
    descricao: "Tudo começa pelo Sangue.",
    cor: "#E01E26",
  },
  morte: {
    nome: "Morte",
    rotulo: "Morte",
    titulo: "Morte",
    descricao: "Todas as coisas precisam de um fim.",
    cor: "#D2D6DA",
  },
  conhecimento: {
    nome: "Conhecimento",
    rotulo: "Conhecimento",
    titulo: "Conhecimento",
    descricao: "Saber tudo é perder tudo.",
    cor: "#F5C542",
  },
  energia: {
    nome: "Energia",
    rotulo: "Energia",
    titulo: "Energia",
    descricao: "O caos é inevitável.",
    cor: "#FF2DA5",
  },
  medo: {
    nome: "Medo",
    rotulo: "Medo",
    titulo: "Medo",
    descricao: "O Medo é impossível.",
    cor: "#E5E7EB",
  },
  realidade: {
    nome: "Realidade",
    rotulo: "Realidade",
    titulo: "Realidade",
    descricao: "A linha que separa o possível do inevitável.",
    cor: "#94A3B8",
  },
};

export const CAMINHOS: Record<ElementoKris, string | null> = {
  padrao: null,
  sangue: "/elementos/sangue.webp",
  morte: "/elementos/morte.webp",
  conhecimento: "/elementos/conhecimento.webp",
  energia: "/elementos/energia.webp",
  medo: "/elementos/medo.webp",
  realidade: null,
};

type PropsEmblemaElemento = Omit<SVGProps<SVGSVGElement>, "children"> & {
  elemento: ElementoKris;
  className?: string;
  /**
   * "simbolo" mantém o desenho compacto para cabeçalhos, fichas e badges.
   * "banner" libera halo, respingos, raios e fumaça para os cards panorâmicos.
   */
  variante?: VarianteEmblema;
};

/**
 * Símbolos desenhados à mão em SVG.
 *
 * A geometria é propositalmente assimétrica: cada elemento tem um traço de
 * pincel/risco próprio. A versão "simbolo" usa currentColor e remove camadas
 * caras para continuar nítida entre 16 e 24 px; a versão "banner" recebe as
 * camadas de tinta, poeira, plasma e fumaça das artes de referência.
 */
export function EmblemaElemento({
  elemento,
  className,
  variante = "simbolo",
  ...props
}: PropsEmblemaElemento) {
  const identificador = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const banner = variante === "banner";
  const compacto = /(?:^|\s)[hw]-(?:3(?:\.5)?|4|5|6|7|8)(?:\s|$)/.test(
    className ?? "",
  );

  if (elemento === "padrao") {
    return (
      <svg
        {...props}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={props["aria-hidden"] ?? true}
        className={className}
        data-elemento={elemento}
        data-variante={variante}
      >
        <path d="M12 2.8 20.2 7.5v9L12 21.2 3.8 16.5v-9L12 2.8Z" />
        <path d="m12 6.2 5.2 3v5.6l-5.2 3-5.2-3V9.2l5.2-3Z" />
        <path d="m12 2.8 0 18.4M3.8 7.5l16.4 9M20.2 7.5l-16.4 9" />
      </svg>
    );
  }

  if (elemento === "realidade") {
    return (
      <svg
        {...props}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={props["aria-hidden"] ?? true}
        className={className}
        data-elemento={elemento}
        data-variante={variante}
      >
        <path d="M3 12h18M12 3v18" />
        <circle cx="12" cy="12" r="8.5" />
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    );
  }

  if (elemento === "sangue") {
    const tinta = banner ? "#050505" : "currentColor";

    return (
      <svg
        {...props}
        viewBox="0 0 64 64"
        className={cn("shrink-0", className)}
        fill="none"
        aria-hidden={props["aria-hidden"] ?? true}
        data-elemento={elemento}
        data-variante={variante}
      >
        {banner ? (
          <g className="sangue-explosao" fill="#C8161D">
            <path d="M37 9c2.2-3.7 7.4-2.3 7.8 1.8.3 3.6-3.5 6.3-6.6 4.5-2.2-1.2-2.7-4.3-1.2-6.3Z" />
            <path d="M46 19c2.7-2.1 6.5-.3 6.2 3-.2 2.8-3.3 4.4-5.5 2.7-1.8-1.3-2.1-4.1-.7-5.7Z" opacity=".9" />
            <path d="M12 12c2.5-2.8 7.1-1.4 7.5 2.2.4 3.4-3.2 5.8-6.1 4.2-2.1-1.2-2.7-4.4-1.4-6.4Z" opacity=".75" />
            <circle cx="47" cy="9" r="2.1" />
            <circle cx="55" cy="16" r="1.5" fill="#E01E26" />
            <circle cx="8" cy="28" r="1.7" opacity=".8" />
            <circle cx="14" cy="20" r="1.2" fill="#E01E26" />
            <circle cx="58" cy="34" r="2.4" opacity=".85" />
            <circle cx="51" cy="29" r="1.1" fill="#E01E26" />
            <circle cx="20" cy="10" r="1.3" opacity=".7" />
          </g>
        ) : null}

        <g className="sangue-cruz" fill={tinta} stroke={tinta} strokeWidth=".55" strokeLinejoin="round">
          {/* Haste: ponta afilada em cima, corpo largo e base irregular. */}
          <path d="M30.2 5.6 35.9 5 37.1 20.2 38.2 44.8 37.2 52.6 30.1 53.2 28.7 45.1 29.2 20.4Z" />
          {/* Travessa central em pincel seco. */}
          <path d="M6.8 24.6 15.5 23.5 29.2 24.2 54.8 23.1 56 27.4 52.3 29.8 37.8 28.9 17.2 29.8 6.2 28.3Z" />
          {/* Base alargada, com a ponta direita escorrendo. */}
          <path d="M4.6 45.3 14.8 44.4 29.1 45.2 53.1 43.9 56.7 48.2 53.2 52.1 38.4 51.4 21.5 52.7 15.6 55.1 4.2 51.5Z" />
          <path d="M37.8 50.8 39.1 59.4 35.5 56.8Z" opacity=".9" />
        </g>

        {banner ? (
          <g className="sangue-respingos" fill="#E01E26">
            <circle cx="24" cy="8" r="1.2" />
            <circle cx="40" cy="4.5" r="1" />
            <circle cx="59" cy="22" r="1.1" />
            <circle cx="53" cy="55" r="1.2" opacity=".9" />
            <path d="M42 38c2.2-.6 3.6 1.5 2.2 3.2-1.2 1.5-4 .7-4-1.3 0-1 .7-1.7 1.8-1.9Z" opacity=".8" />
          </g>
        ) : null}
      </svg>
    );
  }

  if (elemento === "morte") {
    const tinta = banner ? "#050505" : "currentColor";

    return (
      <svg
        {...props}
        viewBox="0 0 64 64"
        className={cn("shrink-0", className)}
        fill="none"
        aria-hidden={props["aria-hidden"] ?? true}
        data-elemento={elemento}
        data-variante={variante}
      >
        {banner ? (
          <g className="morte-aura" fill="rgba(210,214,218,.22)">
            <circle cx="32" cy="32" r="28" />
            <circle cx="19" cy="17" r="8" opacity=".5" />
            <circle cx="46" cy="45" r="10" opacity=".4" />
          </g>
        ) : null}

        <g
          className="morte-sigilo"
          stroke={tinta}
          strokeWidth={banner ? 2.5 : 3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Haste que atravessa a espiral. */}
          <path d="M32 3.5v57" strokeWidth={banner ? 3.4 : 4.2} />
          {/* Quatro a cinco espinhos diagonais: curtos no símbolo pequeno. */}
          <path
            d={banner
              ? "M32 32 20 13M32 32 10.5 29M32 32 21 51M32 32 46 52M32 32 53 22"
              : "M32 32 23 18M32 32 16 30M32 32 24 47M32 32 42 48M32 32 48 24"}
            opacity={banner ? ".9" : ".72"}
          />
          {/* Espiral concêntrica, aberta no canto inferior esquerdo. */}
          <path d="M32 31.5c2.3-1.9 5.8-1.2 7 1.4 1.5 3.3-1.1 6.9-4.6 6.9-4.5 0-7.7-4-6.6-8.4 1.2-5 6.6-7.7 11.2-5.9 5.9 2.3 8.2 9.4 5.2 14.9-3.2 6.1-11.1 8.2-16.7 4.3" />
          <path d="M32 24.8c4.9-2.7 11 .5 11.4 6 .4 5.3-4.3 9.6-9.5 9.2" opacity=".55" strokeWidth={banner ? 1.6 : 2.2} />
          {banner ? (
            <circle cx="32" cy="32" r="22" strokeDasharray=".7 5.2" strokeWidth="1.2" opacity=".48" />
          ) : null}
        </g>

        {banner ? (
          <g className="morte-poeira" fill="rgba(210,214,218,.6)">
            <circle cx="11" cy="14" r=".9" />
            <circle cx="53" cy="12" r=".7" />
            <circle cx="58" cy="40" r="1" />
            <circle cx="9" cy="49" r=".8" />
            <circle cx="47" cy="58" r=".9" />
          </g>
        ) : null}
      </svg>
    );
  }

  if (elemento === "conhecimento") {
    const tinta = banner ? "#140D04" : "currentColor";
    const idOuro = `ouro-${identificador}`;
    const totalRunas = compacto ? 8 : 16;
    const runas = [
      "M0-3v6M-2 0h4",
      "M-2-2h4v4h-4Z",
      "M-2 2 2-2M-2-2 2 2",
      "M-2-2v4h4",
      "M0-3v3l2 2v1",
      "M-2 0h4M0-3v6",
      "M-2-2 2 2M2-2-2 2",
      "M-1-3h2v6h-2Z",
    ];

    return (
      <svg
        {...props}
        viewBox="0 0 64 64"
        className={cn("shrink-0", className)}
        fill="none"
        aria-hidden={props["aria-hidden"] ?? true}
        data-elemento={elemento}
        data-variante={variante}
      >
        <defs>
          <radialGradient id={idOuro} cx="50%" cy="48%" r="55%">
            <stop offset="0" stopColor="#FFE082" />
            <stop offset=".48" stopColor="#E2B44A" />
            <stop offset=".78" stopColor="#C99A34" />
            <stop offset="1" stopColor="#6B470D" />
          </radialGradient>
        </defs>

        {banner ? (
          <g className="conhecimento-disco">
            <circle cx="32" cy="32" r="28.5" fill={`url(#${idOuro})`} opacity=".92" />
            <g stroke="#FFE082" strokeWidth=".9" opacity=".65">
              {Array.from({ length: 24 }, (_, indice) => (
                <path key={indice} d="M32 3.5v4.5" transform={`rotate(${indice * 15} 32 32)`} />
              ))}
            </g>
            <circle cx="32" cy="32" r="24.5" fill="none" stroke="#6B470D" strokeWidth="1.2" opacity=".8" />
          </g>
        ) : null}

        <g
          className="conhecimento-sigilo"
          stroke={tinta}
          strokeWidth={banner ? 2.1 : 3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="32" cy="32" r="25.5" strokeDasharray=".8 3.8" opacity=".8" strokeWidth={banner ? 1.2 : 2} />
          <g className="conhecimento-runas">
            {Array.from({ length: totalRunas }, (_, indice) => (
              <g
                key={indice}
                transform={`rotate(${(indice * 360) / totalRunas} 32 32) translate(32 9.5)`}
                strokeWidth={banner ? 1.5 : 2.2}
              >
                <path d={runas[indice % runas.length]} />
              </g>
            ))}
          </g>
          <circle cx="32" cy="32" r="19.5" opacity=".7" strokeWidth={banner ? 1.4 : 2.2} />
          <circle cx="32" cy="32" r="14.5" strokeWidth={banner ? 1.2 : 1.8} opacity=".45" />
          {/* Infinito vertical: o oito é o eixo de toda a mandala. */}
          <path
            d="M32 20.2c-4.6 0-7.6 3-7.6 6.7 0 3.1 2.2 5.5 5.2 6.5-3 1-5.2 3.4-5.2 6.5 0 3.7 3 6.7 7.6 6.7s7.6-3 7.6-6.7c0-3.1-2.2-5.5-5.2-6.5 3-1 5.2-3.4 5.2-6.5 0-3.7-3-6.7-7.6-6.7Z"
            strokeWidth={banner ? 3.4 : 5}
          />
          <circle cx="32" cy="32" r="1.4" fill={tinta} stroke="none" />
        </g>
      </svg>
    );
  }

  if (elemento === "energia") {
    const idPlasma = `plasma-${identificador}`;
    const contorno = banner ? `url(#${idPlasma})` : "currentColor";
    const corpo = "M32 3 38 17 48 8 46 23 60 21 50 32 60 43 46 41 48 56 38 47 32 61 26 47 16 56 18 41 4 43 14 32 4 21 18 23 16 8 26 17Z";
    const nucleo = "M32 16.5 41.5 32 32 47.5 22.5 32Z";

    return (
      <svg
        {...props}
        viewBox="0 0 64 64"
        className={cn("shrink-0", className)}
        fill="none"
        aria-hidden={props["aria-hidden"] ?? true}
        data-elemento={elemento}
        data-variante={variante}
      >
        <defs>
          <linearGradient id={idPlasma} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset=".42" stopColor="#FF2DA5" />
            <stop offset="1" stopColor="#9D2BFF" />
          </linearGradient>
        </defs>

        {banner ? (
          <g className="energia-halo" stroke={`url(#${idPlasma})`} opacity=".38">
            <path d="M32 1.5 39 16 51 6 49 22 62 19 52 32 62 45 49 42 51 58 39 48 32 62.5 25 48 13 58 15 42 2 45 12 32 2 19 15 22 13 6 25 16Z" />
            <circle cx="32" cy="32" r="29" strokeDasharray="1 7" />
          </g>
        ) : null}

        <g className="energia-emblema">
          {banner ? (
            <>
              <path
                d={corpo}
                fill="#120416"
                stroke={contorno}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path
                d={nucleo}
                fill="#05010A"
                stroke={contorno}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </>
          ) : (
            /* No tamanho pequeno o miolo é vazado de verdade (evenodd), para
               diferenciar a Energia do asterisco da Morte em 16 px. */
            <path
              d={`${corpo} ${nucleo}`}
              fill="currentColor"
              fillRule="evenodd"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          <g
            className="energia-arcos"
            stroke={banner ? "#FF2DA5" : "currentColor"}
            strokeWidth={banner ? 1.3 : 2}
            strokeLinecap="round"
          >
            <path d="M32 8.5c9.8 7.6 13.8 17.4 9 28" />
            <path d="M32 55.5c-9.8-7.6-13.8-17.4-9-28" />
            <path d="M16 32c1-6 5-10.5 11-12.5M48 32c-1 6-5 10.5-11 12.5" opacity=".9" />
          </g>
          {banner ? (
            <g className="energia-centelhas" fill="#FFFFFF">
              <circle cx="23" cy="11" r=".9" />
              <circle cx="50" cy="15" r=".7" />
              <circle cx="55" cy="47" r=".8" />
              <circle cx="12" cy="45" r=".7" />
              <circle cx="39" cy="57" r=".9" />
            </g>
          ) : null}
        </g>
      </svg>
    );
  }

  return (
    <svg
      {...props}
      viewBox="0 0 64 64"
      className={cn("shrink-0", className)}
      fill="none"
      aria-hidden={props["aria-hidden"] ?? true}
      data-elemento="medo"
      data-variante={variante}
    >
      {banner ? (
        <g className="medo-fumaca" fill="#050505">
          <path d="M32 6c-8-5-18 2-18 11 0 4 2 7 5 9-6 2-9 8-7 13 2 6 9 8 14 5-2 5 1 10 6 11 6 1 10-3 10-9 4 3 9 2 11-2 2-4 0-9-5-11 3-3 4-8 1-12-3-4-8-5-12-2-2-5-8-7-12-4Z" opacity=".92" />
          <path d="M20 34c-5 1-8 6-5 10 2 3 7 3 9 0-3-2-5-6-4-10ZM45 17c5-2 9 1 8 6-1 4-6 5-9 2 2-2 2-5 1-8Z" opacity=".8" />
          <circle cx="51" cy="31" r="4.5" opacity=".75" />
          <circle cx="14" cy="21" r="3.3" opacity=".65" />
        </g>
      ) : null}

      <g
        className="medo-sigilo"
        stroke={banner ? "#FFFFFF" : "currentColor"}
        strokeWidth={banner ? 3.2 : 4.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Nó vazado do topo esquerdo. */}
        <circle cx="13" cy="12" r="3.3" strokeWidth={banner ? 2.4 : 3.2} />
        {/* Gancho luminoso que desce até a ponta inferior direita. */}
        <path d="M16.5 13.2c6.8-4.8 14.8-1.8 16 5.9 1.2 7.4-4.2 12.8-10 16.8-4.8 3.3-7.1 7.3-6.1 12.2" />
        <path d="M22.5 51.3c6.2 4.3 15 3.7 21.1-1.2" strokeWidth={banner ? 2.4 : 3.2} />
        {/* Haste central, afilada na base. */}
        <path d="M32.5 18.5 36.4 31.2 33.2 59 29.3 31.2Z" fill={banner ? "#050505" : "none"} />
        {/* Asas/ramos simétricos. */}
        <path d="M31 30 14 36 27 38.5M33 30 50 36 37 38.5" strokeWidth={banner ? 2.4 : 3.2} />
        {/* Segundo nó vazado, na ponta inferior direita. */}
        <circle cx="43" cy="48.5" r="2.7" strokeWidth={banner ? 2.2 : 3} fill={banner ? "#050505" : "none"} />
      </g>

      {banner ? (
        <g className="medo-brilhos" fill="#FFFFFF">
          <circle cx="8" cy="7" r=".8" />
          <circle cx="56" cy="9" r=".7" />
          <circle cx="58" cy="53" r=".9" />
          <circle cx="7" cy="56" r=".7" />
        </g>
      ) : null}
    </svg>
  );
}
