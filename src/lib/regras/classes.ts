/**
 * Fórmulas por classe: PV, PE, Sanidade e perícias iniciais.
 * Regras: docs/RULES_SPEC.md §8.
 */
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse, ClasseDef } from "@/lib/dados/classes";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import type { ChavePericia } from "@/lib/dados/pericias";

import { calcularProgressao } from "./progressao";

function obterClasse(classe: ChaveClasse): ClasseDef {
  const def = CLASSES_POR_CHAVE[classe];
  if (!def) {
    throw new Error(
      `Classe inválida: "${classe}". Use combatente, especialista ou ocultista.`
    );
  }
  return def;
}

/** Máximos base de vitais (antes de Transcender e overrides). */
export interface BasesClasse {
  pvBase: number;
  peBase: number;
  sanidadeBase: number;
}

/**
 * Calcula os máximos base da classe no NEX dado:
 * - PV = `(base + vig) + G * (ganho + vig)`
 * - PE = `(base + pre) + G * (ganho + pre)`
 * - Sanidade = `base + G * ganho`
 * (G vem da progressão de NEX — borda 99% tratada em `calcularProgressao`.)
 */
export function calcularBasesClasse(
  classe: ChaveClasse,
  atributos: Record<ChaveAtributo, number>,
  nex: number
): BasesClasse {
  const def = obterClasse(classe);
  const { g } = calcularProgressao(nex);
  const { vig, pre } = atributos;
  return {
    pvBase: def.pv.base + vig + g * (def.pv.ganho + vig),
    peBase: def.pe.base + pre + g * (def.pe.ganho + pre),
    sanidadeBase: def.sanidade.base + g * def.sanidade.ganho,
  };
}

/** Estrutura detalhada das perícias iniciais da classe. */
export interface PericiasIniciaisCalculadas {
  /** Perícias marcadas automaticamente (ex.: ocultismo + vontade). */
  obrigatorias: readonly ChavePericia[];
  /** Cada grupo exige escolher exatamente 1 (ex.: "luta OU pontaria"). */
  gruposEscolhaUnica: readonly (readonly ChavePericia[])[];
  /** Escolhas livres = base + int (int negativo conta como 0; piso 0). */
  escolhasLivres: number;
  /** Sempre 2 perícias da Origem. */
  escolhasOrigem: number;
  /** obrigatorias + 1 por grupo + livres. */
  escolhasClasseTotal: number;
  /** escolhasClasseTotal + origem. */
  periciasTreinaveisTotal: number;
}

/**
 * Perícias iniciais da classe além da Origem:
 * - Combatente: (luta|pontaria) + (fortitude|reflexos) + (1 + int);
 * - Especialista: (7 + int);
 * - Ocultista: ocultismo + vontade + (3 + int).
 * A parcela livre usa `Math.max(0, ...)` para nunca ficar negativa.
 */
export function calcularPericiasIniciais(
  classe: ChaveClasse,
  intelecto: number
): PericiasIniciaisCalculadas {
  const regra = obterClasse(classe).periciasIniciais;
  const escolhasLivres = Math.max(0, regra.escolhasLivresBase + Math.max(0, intelecto));
  const escolhasOrigem = 2;
  const escolhasClasseTotal =
    regra.obrigatorias.length + regra.gruposEscolhaUnica.length + escolhasLivres;
  return {
    obrigatorias: regra.obrigatorias,
    gruposEscolhaUnica: regra.gruposEscolhaUnica,
    escolhasLivres,
    escolhasOrigem,
    escolhasClasseTotal,
    periciasTreinaveisTotal: escolhasClasseTotal + escolhasOrigem,
  };
}
