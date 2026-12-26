"use client";

/**
 * Renderiza um texto de regra trocando os marcadores `{d20}`, `{d20+}` e
 * `{d20-}` pelo ícone do dado, sem perder a quebra de linha original.
 *
 * Usado em todo lugar que mostra a descrição de uma habilidade/poder: cartão da
 * ficha, prévia do catálogo e impressão.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { IconeD20 } from "@/components/ficha/IconeD20";
import { segmentosComDados } from "@/lib/utils/textoDados";

export interface PropsTextoComDados {
  texto: string;
  className?: string;
}

export function TextoComDados({ texto, className }: PropsTextoComDados) {
  return (
    <span className={className}>
      {segmentosComDados(texto).map((segmento, indice) =>
        segmento.tipo === "dado" ? (
          <IconeD20 key={`dado-${indice}`} variante={segmento.variante} />
        ) : (
          <span key={`texto-${indice}`}>{segmento.valor}</span>
        )
      )}
    </span>
  );
}
