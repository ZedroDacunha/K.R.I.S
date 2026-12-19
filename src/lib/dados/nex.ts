/**
 * Passos de NEX, níveis de Transcender e graus de treinamento.
 * Regras: docs/RULES_SPEC.md §4.2 e §5 (base da 1ª edição, `op-1e`).
 */

/** Sequência completa de passos de NEX: 5..95 de 5 em 5, mais o passo final 99. */
export const PASSOS_NEX = [
  5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99,
] as const;

/** Um valor válido de NEX. */
export type PassoNex = (typeof PASSOS_NEX)[number];

/**
 * Passos válidos para `niveisTranscender`: apenas aumentos de NEX (`>= 10`).
 * O passo `5` (5%) é a criação inicial, não um aumento — por isso é excluído.
 */
export const PASSOS_TRANSCENDER: readonly PassoNex[] = PASSOS_NEX.filter((nex) => nex >= 10);

/** Graus de treinamento e seus bônus (RULES_SPEC §4.2). */
export type GrauTreinamento = "destreinado" | "treinado" | "veterano" | "expert";

/** Definição estática de um grau de treinamento. */
export interface GrauTreinamentoDef {
  chave: GrauTreinamento;
  rotulo: string;
  /** Bônus somado ao resultado do teste. */
  bonus: number;
  /** NEX mínimo liberado para usar o grau. */
  nexMinimo: PassoNex;
}

/** Tabela dos4 graus de treinamento, na ordem crescente de bônus. */
export const GRAUS_TREINAMENTO: readonly GrauTreinamentoDef[] = [
  { chave: "destreinado", rotulo: "Destreinado", bonus: 0, nexMinimo: 5 },
  { chave: "treinado", rotulo: "Treinado", bonus: 5, nexMinimo: 5 },
  { chave: "veterano", rotulo: "Veterano", bonus: 10, nexMinimo: 35 },
  { chave: "expert", rotulo: "Expert", bonus: 15, nexMinimo: 70 },
] as const;
