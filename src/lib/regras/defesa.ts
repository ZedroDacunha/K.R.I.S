/**
 * Defesa, DT de Rituais e deslocamento.
 * Regras: docs/RULES_SPEC.md §6.
 */

/** Defesa = `10 + agi + modificador`. */
export function calcularDefesa(agi: number, modificadorDefesa = 0): number {
  return 10 + agi + modificadorDefesa;
}

/** DT de Rituais = `10 + limite de PE por turno + pre + modificador`. */
export function calcularDtRitual(
  limitePePorTurno: number,
  pre: number,
  modificadorDt = 0
): number {
  return 10 + limitePePorTurno + pre + modificadorDt;
}

/**
 * Deslocamento em metros (`base + modificador`) e em quadrados de 1,5 m
 * (`metros / 1.5`). Padrão: 9 m = 6 quadrados.
 */
export function calcularDeslocamento(
  baseMetros = 9,
  modificadorMetros = 0
): { metros: number; quadrados: number } {
  const metros = baseMetros + modificadorMetros;
  return { metros, quadrados: metros / 1.5 };
}
