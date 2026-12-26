"use client";

/**
 * Moldura da arte de uma habilidade (topo do cartão).
 *
 * - `modo: "cena"`    → ilustração com fundo, cortada em `object-cover`;
 * - `modo: "recorte"` → PNG transparente, `object-contain` sobre um brilho.
 *
 * Se o arquivo falhar (404, caminho antigo), a moldura some sem deixar `<img>`
 * quebrada nem erro no console. Módulo puramente visual.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useState } from "react";

import { posicaoDaArteHabilidade } from "@/components/ficha/artesHabilidade";
import type { ArteHabilidade } from "@/components/ficha/artesHabilidade";
import { cn } from "@/components/ui/controles";

/** Acento de reserva quando a arte não declara cor (azul-aço discreto). */
const ACENTO_PADRAO_HABILIDADE = "176, 196, 214";

export interface PropsImagemDaHabilidade {
  arte: ArteHabilidade;
  alt: string;
}

export function ImagemDaHabilidade({ arte, alt }: PropsImagemDaHabilidade) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;

  const recorte = arte.modo === "recorte";
  const acento = arte.acentoRgb ?? ACENTO_PADRAO_HABILIDADE;

  return (
    <div
      className={cn("relative overflow-hidden border-b", recorte ? "h-32 sm:h-36" : "h-28 sm:h-32")}
      style={{ borderColor: `rgba(${acento}, 0.28)` }}
    >
      {recorte ? (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `radial-gradient(70% 90% at 50% 100%, rgba(${acento}, 0.22) 0%, transparent 72%)`,
          }}
        />
      ) : null}
      <img
        src={arte.imagem}
        alt={alt}
        draggable={false}
        decoding="async"
        loading="lazy"
        onError={() => setFalhou(true)}
        style={{ objectPosition: posicaoDaArteHabilidade(arte.posicao) }}
        className={cn(
          "relative h-full w-full",
          recorte ? "object-contain object-bottom p-1" : "object-cover"
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg, transparent 52%, rgba(0,0,0,0.45) 100%)" }}
      />
    </div>
  );
}
