/**
 * Validação de criação de atributos — módulo puro complementar a
 * `src/lib/dados/atributos.ts` (tabelas e constantes).
 * Regras: docs/RULES_SPEC.md §3 — inteiros em [0, 3] e soma exatamente 9.
 */
import {
  ATRIBUTOS,
  MAX_INICIAL_ATRIBUTO,
  MIN_INICIAL_ATRIBUTO,
  SOMA_CRIACAO_ATRIBUTOS,
  VALOR_INICIAL_ATRIBUTO,
} from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";

/** Resultado detalhado da validação de criação. */
export interface ResultadoValidacaoCriacao {
  valido: boolean;
  /** Soma atual dos 5 atributos. */
  soma: number;
  /**
   * Pontos da reserva ainda não distribuídos (= `9 - soma` quando todos os
   * valores são inteiros; negativo = pontos a mais gastos).
   * A redução 1→0 devolve +1 à reserva e remove 1 da soma (efeito líquido zero).
   */
  pontosRestantes: number;
  /** Quantidade de atributos reduzidos de 1 para 0. */
  reducoes: number;
  /** Todos os problemas encontrados, em PT-BR. */
  erros: string[];
}

/**
 * Valida os atributos na criação: cada valor inteiro em `[0, 3]` e `soma === 9`.
 * Não lança exceção — retorna todos os problemas em PT-BR.
 */
export function validarCriacaoAtributos(
  atributos: Record<ChaveAtributo, number>
): ResultadoValidacaoCriacao {
  const erros: string[] = [];
  let soma = 0;
  let reducoes = 0;

  for (const { chave, rotulo } of ATRIBUTOS) {
    const valor = atributos[chave];
    if (typeof valor !== "number" || !Number.isInteger(valor)) {
      erros.push(`${rotulo} (${chave}) deve ser um número inteiro (recebido: ${String(valor)}).`);
      continue;
    }
    if (valor < MIN_INICIAL_ATRIBUTO || valor > MAX_INICIAL_ATRIBUTO) {
      erros.push(
        `${rotulo} (${chave}) deve estar entre ${MIN_INICIAL_ATRIBUTO} e ${MAX_INICIAL_ATRIBUTO} na criação (recebido: ${valor}).`
      );
    }
    soma += valor;
    if (valor < VALOR_INICIAL_ATRIBUTO) {
      reducoes += 1;
    }
  }

  if (soma !== SOMA_CRIACAO_ATRIBUTOS) {
    erros.push(
      `A soma dos atributos deve ser ${SOMA_CRIACAO_ATRIBUTOS} na criação (recebido: ${soma}).`
    );
  }

  return {
    valido: erros.length === 0,
    soma,
    pontosRestantes: SOMA_CRIACAO_ATRIBUTOS - soma,
    reducoes,
    erros,
  };
}
