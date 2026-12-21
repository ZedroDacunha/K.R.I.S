/**
 * Carga máxima e estados de sobrecarga do inventário.
 * Regras: docs/RULES_SPEC.md §7. Nunca trava a adição de itens — a Fase 1 é
 * organização livre; a UI apenas exibe o alerta do estado retornado.
 */
import type { EstadoCarga } from "@/lib/edicoes/registro";

/** Estrutura mínima de item usada nos cálculos (`espacos` aceita 0, 0.5, 1…). */
export interface ItemEspacos {
  espacos: number;
}

/**
 * Carga máxima = `(for === 0 ? 2 : 5 * for) + cargaBonus`, com piso 0.
 * Borda `for === 0` → 2 espaços.
 */
export function calcularCargaMaxima(forca: number, cargaBonus = 0): number {
  const base = forca === 0 ? 2 : 5 * forca;
  return Math.max(0, base + cargaBonus);
}

/**
 * Classifica a carga:
 * - `normal`: `usado <= espacosMax`;
 * - `sobrecarga`: `espacosMax < usado <= 2 * espacosMax` (até o dobro, inclusive);
 * - `excedido`: `usado > 2 * espacosMax`.
 */
export function classificarEstadoCarga(usado: number, espacosMax: number): EstadoCarga {
  if (usado <= espacosMax) return "normal";
  if (usado <= 2 * espacosMax) return "sobrecarga";
  return "excedido";
}

/**
 * Soma os espaços dos itens com arredondamento a 3 casas decimais (evita erro
 * de ponto flutuante: `0.1 + 0.2 = 0.30000000000000004`) e retorna
 * `{ usado, espacosMax, estado }`.
 */
export function calcularEstadoCarga(
  itens: readonly ItemEspacos[],
  forca: number,
  cargaBonus = 0,
  opcoes?: { ignorarAlertasSobrecarga?: boolean }
): { usado: number; espacosMax: number; estado: EstadoCarga } {
  const somaBruta = itens.reduce((acc, item) => acc + item.espacos, 0);
  const usado = Math.round(somaBruta * 1000) / 1000;
  const espacosMax = calcularCargaMaxima(forca, cargaBonus);
  const estadoCalculado = classificarEstadoCarga(usado, espacosMax);
  return { usado, espacosMax, estado: opcoes?.ignorarAlertasSobrecarga === true ? "normal" : estadoCalculado };
}
