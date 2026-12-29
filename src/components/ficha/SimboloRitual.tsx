"use client";

/**
 * Miniatura do símbolo de um ritual.
 *
 * Quando o ritual tem `simbolo` e a imagem carrega, mostra a arte; se o arquivo
 * não existir ou falhar, volta silenciosamente para o emblema do elemento — a
 * ficha nunca exibe o ícone de imagem quebrada. Sem `simbolo`, o emblema do
 * elemento é o visual padrão.
 *
 * Apenas tokens CSS e `EmblemaElemento`; nenhuma dependência nova.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useState } from "react";

import { EmblemaElemento, type ElementoKris } from "@/components/tema/EmblemaElemento";
import { cn } from "@/components/ui/controles";
import type { ElementoRitualFicha } from "@/lib/dados/rituais";

/** Converte o elemento gravado na ficha para o elemento visual do emblema. */
export function elementoKrisDoRitual(elemento: ElementoRitualFicha): ElementoKris {
  return elemento === "generico" ? "realidade" : elemento;
}

export interface PropsSimboloRitual {
  simbolo?: string;
  elemento: ElementoRitualFicha;
  className?: string;
}

/** Símbolo com fallback silencioso para o emblema do elemento. */
export function SimboloRitual({ simbolo, elemento, className }: PropsSimboloRitual) {
  const [falhou, setFalhou] = useState(false);

  // Se o caminho mudar (edição do ritual), tenta carregar de novo.
  useEffect(() => {
    setFalhou(false);
  }, [simbolo]);

  if (!simbolo || falhou) {
    return <EmblemaElemento elemento={elementoKrisDoRitual(elemento)} className={className} />;
  }

  return (
    <img
      src={simbolo}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
      className={cn("shrink-0 object-contain print:invert", className)}
    />
  );
}
