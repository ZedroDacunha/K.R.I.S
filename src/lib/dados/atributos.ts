/**
 * Atributos do K.R.I.S — chaves, rótulos e constantes de criação.
 * Regras: docs/RULES_SPEC.md §3 (base da 1ª edição, `op-1e`).
 */

/** Chaves PT-BR dos 5 atributos. */
export type ChaveAtributo = "agi" | "for" | "int" | "pre" | "vig";

/** Definição estática de um atributo. */
export interface AtributoDef {
  chave: ChaveAtributo;
  rotulo: string;
}

/** Lista ordenada dos 5 atributos. */
export const ATRIBUTOS: readonly AtributoDef[] = [
  { chave: "agi", rotulo: "Agilidade" },
  { chave: "for", rotulo: "Força" },
  { chave: "int", rotulo: "Intelecto" },
  { chave: "pre", rotulo: "Presença" },
  { chave: "vig", rotulo: "Vigor" },
] as const;

/** Valor inicial de cada atributo na criação. */
export const VALOR_INICIAL_ATRIBUTO = 1;

/** Pontos distribuídos na criação (além dos valores iniciais). */
export const PONTOS_CRIACAO = 4;

/** Mínimo absoluto de um atributo na criação (redução de 1 para 0 devolve +1 ponto). */
export const MIN_INICIAL_ATRIBUTO = 0;

/** Máximo de um atributo na criação. */
export const MAX_INICIAL_ATRIBUTO = 3;

/**
 * Soma obrigatória dos 5 atributos na criação: 9.
 * Efeito líquido da redução 1→0 é zero na soma (remove 1 do total, devolve 1 à reserva);
 * base 5 + 4 pontos distribuídos = 9. Ex.: [3, 3, 2, 1, 0] e [3, 2, 2, 1, 1] somam 9.
 */
export const SOMA_CRIACAO_ATRIBUTOS = 9;
