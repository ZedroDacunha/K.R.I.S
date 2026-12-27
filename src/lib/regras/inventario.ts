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

/** Soma dos espaços extras de carga oferecidos por itens (mochila militar: +2). */
export function capacidadeExtraDosItens(
  itens: readonly { capacidadeExtra?: number }[]
): number {
  return itens.reduce((total, item) => total + (item.capacidadeExtra ?? 0), 0);
}

/**
 * Carga máxima = `(for === 0 ? 2 : 5 * for) + cargaBonus`, com piso 0.
 * Borda `for === 0` → 2 espaços.
 */
export function calcularCargaMaxima(forca: number, cargaBonus = 0): number {
  const base = forca === 0 ? 2 : 5 * forca;
  return Math.max(0, base + cargaBonus);
}

/** Penalidades de estar sobrecarregado (manual do autor, cap. 3). */
export const PENALIDADE_SOBRECARGA = {
  defesa: -5,
  deslocamentoMetros: -3,
} as const;

/** Efeito da carga: sobrecarga ativa as penalidades; o dobro é o teto. */
export interface PenalidadesCarga {
  /** `usado > espacosMax`: sobrecarregado (independente do alerta mascarado). */
  sobrecarregado: boolean;
  /** `usado > 2 * espacosMax`: acima do dobro que as regras permitem. */
  acimaDoDobro: boolean;
  /** Penalidade de Defesa (`0` ou `-5`). */
  defesa: number;
  /** Penalidade de deslocamento em metros (`0` ou `-3`). */
  deslocamentoMetros: number;
}

/**
 * Penalidades da carga: `-5` em Defesa e `-3 m` de deslocamento ao passar do
 * limite. O material também fala em `-5` nos testes das perícias afetadas por
 * carga — quais são ainda não está definido no material que temos, então essa
 * parte fica só como aviso na interface.
 *
 * Lê a classificação **crua**, sem o opcional que mascara o alerta: esconder o
 * aviso não devolve Defesa nem deslocamento ao personagem.
 */
export function penalidadesDeCarga(usado: number, espacosMax: number): PenalidadesCarga {
  const sobrecarregado = classificarEstadoCarga(usado, espacosMax) !== "normal";
  return {
    sobrecarregado,
    acimaDoDobro: usado > 2 * espacosMax,
    defesa: sobrecarregado ? PENALIDADE_SOBRECARGA.defesa : 0,
    deslocamentoMetros: sobrecarregado ? PENALIDADE_SOBRECARGA.deslocamentoMetros : 0,
  };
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
