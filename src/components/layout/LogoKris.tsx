"use client";

/**
 * Logo oficial do K.R.I.S — selo esotérico em linhas brancas sobre transparente.
 *
 * Ponto único de exibição da marca do site. A arte vive em
 * `public/logo/kris-logo.png` como PNG RGBA (alpha real, sem quadrado preto).
 *
 * **Fundos escuros:** `mix-blend-screen` faz o preto residual do arquivo
 * desaparecer em qualquer fundo — inclusive se a arte ainda tiver pixels
 * escuros por compressão. Por isso não há `bg-black` em volta.
 *
 * **Impressão A4:** `print:invert` vira as linhas brancas em pretas (fundo
 * branco da folha) e `print:mix-blend-normal` desliga a mesclagem, que não faz
 * sentido no papel. `print:brightness-100 print:contrast-100` devolve o contraste
 * original do arquivo.
 *
 * **Fallback:** só quando a imagem falha de verdade (`onError`) o componente
 * troca pelo emblema geométrico padrão — nunca desenha o SVG antigo por trás da
 * imagem, para não duplicar a marca.
 *
 * Sem dependências novas: `<img>` nativo + Tailwind v4 + tokens do projeto.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useState } from "react";

import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import { cn } from "@/components/ui/controles";

/** Caminho público da arte da marca (PNG com transparência). */
export const CAMINHO_LOGO_KRIS = "/logo/kris-logo.png";

export interface PropsLogoKris {
  /** Tamanho e espaçamento vêm daqui (ex.: `h-8 w-8 sm:h-9 sm:w-9`). */
  className?: string;
  /**
   * Texto alternativo. Vazio (padrão) quando a logo acompanha o texto
   * "K.R.I.S." — assim o leitor de tela não lê a marca duas vezes.
   */
  alt?: string;
  /** Força o modo decorativo mesmo com `alt` preenchido. */
  decorativa?: boolean;
  /** Marca d'água de fundo: opacidade baixa, sem container extra. */
  marcaDagua?: boolean;
}

export function LogoKris({
  className,
  alt = "",
  decorativa = false,
  marcaDagua = false,
}: PropsLogoKris) {
  const [erroImagem, setErroImagem] = useState(false);

  const textoAlternativo = alt.trim();
  const somenteDecorativa = decorativa || textoAlternativo.length === 0;

  if (erroImagem) {
    return (
      <span
        role={somenteDecorativa ? undefined : "img"}
        aria-label={somenteDecorativa ? undefined : textoAlternativo}
        aria-hidden={somenteDecorativa ? true : undefined}
        className={cn(
          "inline-flex shrink-0 items-center justify-center text-accent",
          "select-none pointer-events-none",
          marcaDagua ? "opacity-[0.08]" : null,
          className
        )}
      >
        <EmblemaElemento elemento="padrao" className="h-full w-full" />
      </span>
    );
  }

  return (
    <img
      src={CAMINHO_LOGO_KRIS}
      alt={somenteDecorativa ? "" : textoAlternativo}
      aria-hidden={somenteDecorativa ? true : undefined}
      draggable={false}
      decoding="async"
      onError={() => setErroImagem(true)}
      onLoad={() => setErroImagem(false)}
      className={cn(
        "bg-transparent object-contain select-none pointer-events-none",
        "mix-blend-screen brightness-95 contrast-125",
        "print:invert print:mix-blend-normal print:brightness-100 print:contrast-100",
        marcaDagua ? "opacity-[0.08]" : null,
        className
      )}
    />
  );
}
