/**
 * Progressão de NEX: passo, G e limite de PE por turno.
 * Regras: docs/RULES_SPEC.md §5 — caso de borda `NEX === 99%` explícito.
 */
import { PASSOS_NEX } from "@/lib/dados/nex";

/** Resultado completo do cálculo de progressão (inclui o próprio NEX). */
export interface ProgressaoNex {
  nex: number;
  passo: number;
  g: number;
  limitePePorTurno: number;
}

/** `true` se o NEX é um passo válido da tabela (5..95 de 5 em 5, ou 99). */
export function ehPassoNexValido(nex: number): boolean {
  return (PASSOS_NEX as readonly number[]).includes(nex);
}

/**
 * Calcula a progressão de um NEX:
 * - 5..95 (múltiplos de 5): `passo = nex / 5`, `g = passo - 1`,
 *   `limitePePorTurno = floor(nex / 5)`.
 * - Borda `99%`: `passo = 20`, `g = 19`, `limitePePorTurno = 20`
 *   (nunca usar `99 / 5`, que não é inteiro).
 * NEX fora da lista → erro em PT-BR.
 */
export function calcularProgressao(nex: number): ProgressaoNex {
  if (nex === 99) {
    return { nex: 99, passo: 20, g: 19, limitePePorTurno: 20 };
  }
  if (!ehPassoNexValido(nex)) {
    throw new Error(`NEX inválido: "${nex}". Passos válidos: 5 a 95 de 5 em 5, e 99.`);
  }
  const passo = nex / 5;
  return { nex, passo, g: passo - 1, limitePePorTurno: Math.floor(nex / 5) };
}
