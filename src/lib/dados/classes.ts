/**
 * Classes do K.R.I.S — fórmulas parametrizadas de PV/PE/Sanidade,
 * penalidade de Transcender, deslocamento padrão e regras de perícias iniciais.
 * Regras: docs/RULES_SPEC.md §8 e §9 (base da 1ª edição, `op-1e`).
 *
 * Semântica dos campos de vitais:
 * - PV     = (pv.base + vig) + G * (pv.ganho + vig)
 * - PE     = (pe.base + pre) + G * (pe.ganho + pre)
 * - Sanidade = sanidade.base + G * sanidade.ganho  (menos penalidades de Transcender)
 */
import type { ChavePericia } from "./pericias";

/** Chaves PT-BR das3 classes. */
export type ChaveClasse = "combatente" | "especialista" | "ocultista";

/** Deslocamento padrão idêntico para todas as classes: 9 metros = 6 quadrados de 1,5 m. */
export const DESLOCAMENTO_PADRAO = { metros: 9, quadrados: 6 } as const;

/** Regra de perícias iniciais da classe (além das 2 perícias da Origem). */
export interface RegraPericiasIniciais {
  /** Perícias marcadas automaticamente como treinadas. */
  obrigatorias: readonly ChavePericia[];
  /** Cada grupo exige escolher exatamente 1 perícia (ex.: "luta OU pontaria"). */
  gruposEscolhaUnica: readonly (readonly ChavePericia[])[];
  /** Total de escolhas livres = escolhasLivresBase + valor do atributo `int`. */
  escolhasLivresBase: number;
}

/** Definição estática de uma classe. */
export interface ClasseDef {
  chave: ChaveClasse;
  rotulo: string;
  pv: { base: number; ganho: number };
  pe: { base: number; ganho: number };
  sanidade: { base: number; ganho: number };
  /** Pontos de Sanidade subtraídos por cada nível de Transcender aplicado. */
  penalidadeTranscender: number;
  deslocamento: { metros: number; quadrados: number };
  periciasIniciais: RegraPericiasIniciais;
}

/** Tabela parametrizada das3 classes. */
export const CLASSES: readonly ClasseDef[] = [
  {
    chave: "combatente",
    rotulo: "Combatente",
    pv: { base: 20, ganho: 4 },
    pe: { base: 2, ganho: 2 },
    sanidade: { base: 12, ganho: 3 },
    penalidadeTranscender: 3,
    deslocamento: DESLOCAMENTO_PADRAO,
    periciasIniciais: {
      obrigatorias: [],
      gruposEscolhaUnica: [
        ["luta", "pontaria"],
        ["fortitude", "reflexos"],
      ],
      escolhasLivresBase: 1,
    },
  },
  {
    chave: "especialista",
    rotulo: "Especialista",
    pv: { base: 16, ganho: 3 },
    pe: { base: 3, ganho: 3 },
    sanidade: { base: 16, ganho: 4 },
    penalidadeTranscender: 4,
    deslocamento: DESLOCAMENTO_PADRAO,
    periciasIniciais: {
      obrigatorias: [],
      gruposEscolhaUnica: [],
      escolhasLivresBase: 7,
    },
  },
  {
    chave: "ocultista",
    rotulo: "Ocultista",
    pv: { base: 12, ganho: 2 },
    pe: { base: 4, ganho: 4 },
    sanidade: { base: 20, ganho: 5 },
    penalidadeTranscender: 5,
    deslocamento: DESLOCAMENTO_PADRAO,
    periciasIniciais: {
      obrigatorias: ["ocultismo", "vontade"],
      gruposEscolhaUnica: [],
      escolhasLivresBase: 3,
    },
  },
] as const;

/** Mapa indexado por chave para consulta rápida. */
export const CLASSES_POR_CHAVE: Readonly<Record<ChaveClasse, ClasseDef>> = Object.fromEntries(
  CLASSES.map((classe) => [classe.chave, classe])
) as Record<ChaveClasse, ClasseDef>;
