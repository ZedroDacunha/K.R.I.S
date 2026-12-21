/**
 * Regra de Transcender: validação de níveis e penalidade de Sanidade.
 * Regras: docs/RULES_SPEC.md §9.
 */
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { PASSOS_NEX } from "@/lib/dados/nex";

/**
 * Rejeita níveis inválidos (erro em PT-BR):
 * - `5` (5% é a criação inicial, não um aumento de NEX);
 * - valores fora da tabela `PASSOS_NEX`;
 * - valores duplicados.
 */
export function validarNiveisTranscender(niveis: readonly number[]): void {
  const vistos = new Set<number>();
  for (const nivel of niveis) {
    if (nivel === 5) {
      throw new Error(
        "Nível de Transcender inválido: 5% é a criação inicial, não um aumento de NEX (use passos >= 10)."
      );
    }
    if (!(PASSOS_NEX as readonly number[]).includes(nivel)) {
      throw new Error(
        `Nível de Transcender inválido: "${nivel}". Use passos de NEX da tabela (10 a 95 de 5 em 5, ou 99).`
      );
    }
    if (vistos.has(nivel)) {
      throw new Error(`Nível de Transcender duplicado: "${nivel}".`);
    }
    vistos.add(nivel);
  }
}

/** Resultado do cálculo da penalidade de Transcender. */
export interface ResultadoTranscender {
  /** Soma das penalidades já aplicadas (apenas níveis `n <= NEX atual`). */
  penalidadeAplicada: number;
  /** Níveis com efeito já aplicado. */
  niveisAplicados: number[];
  /** Níveis acima do NEX atual: pendentes, sem efeito até o NEX alcançá-los. */
  niveisPendentes: number[];
}

/**
 * Desconta a penalidade de Sanidade apenas dos níveis `n <= NEX atual`
 * (por nível: -3 Combatente, -4 Especialista, -5 Ocultista).
 * Não valida a lista — use `validarNiveisTranscender` separadamente.
 */
export function calcularPenalidadeTranscender(
  classe: ChaveClasse,
  nexAtual: number,
  niveisTranscender: readonly number[],
  opcoes?: { desabilitarDesconto?: boolean }
): ResultadoTranscender {
  const def = CLASSES_POR_CHAVE[classe];
  if (!def) {
    throw new Error(
      `Classe inválida: "${classe}". Use combatente, especialista ou ocultista.`
    );
  }
  const niveisAplicados = opcoes?.desabilitarDesconto === true ? [] : niveisTranscender.filter((nivel) => nivel <= nexAtual);
  const niveisPendentes = niveisTranscender.filter((nivel) => nivel > nexAtual);
  return {
    penalidadeAplicada: niveisAplicados.length * def.penalidadeTranscender,
    niveisAplicados,
    niveisPendentes,
  };
}
