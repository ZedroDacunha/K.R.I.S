/**
 * Limites de uso (cap. 3): um item em cada mão, no máximo **dois empunhados**,
 * e itens vestidos **sem limite**.
 *
 * A ficha não bloqueia: o resumo avisa quando passa de dois e quem decide é o
 * jogador/mestre.
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ItemInventario } from "@/schemas/ficha";

/** Uso de um item na ficha. */
export type UsoItem = "empunhado" | "vestido";

/** Duas mãos: no máximo dois itens empunhados ao mesmo tempo. */
export const LIMITE_EMPUNHADOS = 2;

/** Item mínimo para contar uso. */
interface ItemComUso {
  uso?: UsoItem;
  protecao?: { equipada?: boolean };
}

/** Resumo de uso do inventário. */
export interface ResumoUso {
  empunhados: number;
  /** Vestidos incluem as proteções equipadas. */
  vestidos: number;
  limiteEmpunhados: number;
  /** `true` quando há mais itens empunhados do que mãos. */
  excedeEmpunhados: boolean;
}

/** Conta empunhados e vestidos do inventário. */
export function resumoDeUso(itens: readonly ItemComUso[]): ResumoUso {
  const empunhados = itens.filter((item) => item.uso === "empunhado").length;
  const vestidos = itens.filter(
    (item) => item.uso === "vestido" || item.protecao?.equipada === true
  ).length;
  return {
    empunhados,
    vestidos,
    limiteEmpunhados: LIMITE_EMPUNHADOS,
    excedeEmpunhados: empunhados > LIMITE_EMPUNHADOS,
  };
}

/** Liga/desliga o uso: tocar no mesmo estado guarda o item de novo. */
export function alternarUso(uso: UsoItem | undefined, alvo: UsoItem): UsoItem | undefined {
  return uso === alvo ? undefined : alvo;
}

/** Linha curta do card (`Empunhado`, `Vestido` ou `""`). */
export function rotuloUso(uso: UsoItem | undefined): string {
  return uso === "empunhado" ? "Empunhado" : uso === "vestido" ? "Vestido" : "";
}

/** Itens empunhados (para checagens futuras de mãos). */
export function itensEmpunhados(itens: readonly ItemInventario[]): ItemInventario[] {
  return itens.filter((item) => item.uso === "empunhado");
}
