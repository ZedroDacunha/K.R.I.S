/**
 * Afinidade Paranormal — elemento escolhido em NEX 50%.
 *
 * A escolha é permanente. O documento da ficha guarda apenas o elemento em
 * `progressao.afinidadeElemento` (campo opcional, retrocompatível com
 * `versaoSchema: "1.0.0"`). Este módulo concentra a validação e as consultas
 * puras usadas pela UI; nenhum bônus numérico é inventado aqui.
 *
 * Limitações conhecidas do catálogo atual:
 *  - não há catálogo de poderes paranormais, então "o próximo poder vira
 *    afinidade" continua sendo uma decisão de mesa;
 *  - rituais guardam elemento e custo, mas não componentes ritualísticos; a
 *    ficha apenas marca os rituais do elemento que dispensam componentes.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Progressao, Ritual } from "@/schemas/ficha";

/** Elementos que podem receber Afinidade. */
export const ELEMENTOS_AFINIDADE = ["conhecimento", "energia", "morte", "sangue"] as const;

export type ElementoAfinidade = (typeof ELEMENTOS_AFINIDADE)[number];

/** Rótulos em PT-BR para a interface. */
export const ROTULO_ELEMENTO_AFINIDADE: Record<ElementoAfinidade, string> = {
  conhecimento: "Conhecimento",
  energia: "Energia",
  morte: "Morte",
  sangue: "Sangue",
};

/** NEX mínimo para escolher a conexão que pode se tornar Afinidade. */
export const NEX_MINIMO_AFINIDADE = 50;

export function ehElementoAfinidade(valor: string): valor is ElementoAfinidade {
  return (ELEMENTOS_AFINIDADE as readonly string[]).includes(valor);
}

/** `true` quando o NEX já permite a escolha (50% ou mais). */
export function podeEscolherAfinidade(nex: number): boolean {
  return Number.isFinite(nex) && nex >= NEX_MINIMO_AFINIDADE;
}

/** `true` quando o NEX permite e ainda não há elemento gravado. */
export function afinidadeDisponivel(progressao: Pick<Progressao, "nex" | "afinidadeElemento">): boolean {
  return podeEscolherAfinidade(progressao.nex) && !progressao.afinidadeElemento;
}

/**
 * `true` quando o elemento gravado é o mesmo do ritual. O campo é opcional e
 * `null`/ausente nunca casa com elemento nenhum.
 */
export function temAfinidadeComElemento(
  progressao: Pick<Progressao, "afinidadeElemento">,
  elemento: Ritual["elemento"]
): boolean {
  return Boolean(progressao.afinidadeElemento) && progressao.afinidadeElemento === elemento;
}

/**
 * Define a Afinidade uma única vez. Erros em PT-BR para a UI:
 *  - NEX abaixo de 50%;
 *  - elemento fora dos quatro elementos do Outro Lado;
 *  - tentativa de trocar uma escolha já feita.
 */
export function definirAfinidade(
  progressao: Progressao,
  elemento: ElementoAfinidade
): Progressao {
  if (!podeEscolherAfinidade(progressao.nex)) {
    throw new Error(`Afinidade exige NEX ${NEX_MINIMO_AFINIDADE}% ou mais.`);
  }
  if (!ehElementoAfinidade(elemento)) {
    throw new Error("Elemento de Afinidade inválido.");
  }
  if (progressao.afinidadeElemento) {
    if (progressao.afinidadeElemento === elemento) return progressao;
    throw new Error("A Afinidade já foi escolhida e não pode ser alterada.");
  }
  return { ...progressao, afinidadeElemento: elemento };
}

/** Rótulo do elemento gravado, ou `null` quando ainda não há escolha. */
export function rotuloAfinidade(
  progressao: Pick<Progressao, "afinidadeElemento">
): string | null {
  const elemento = progressao.afinidadeElemento;
  if (!elemento) return null;
  return ROTULO_ELEMENTO_AFINIDADE[elemento];
}
