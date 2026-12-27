/**
 * As 28 perícias do K.R.I.S — chaves PT-BR, atributo padrão e flag `somenteTreinada`.
 * Regras: docs/RULES_SPEC.md §11 (base da 1ª edição, `op-1e`).
 */
import type { ChaveAtributo } from "./atributos";

/** Chaves PT-BR das 28 perícias. */
export type ChavePericia =
  | "acrobacia"
  | "crime"
  | "furtividade"
  | "iniciativa"
  | "pilotagem"
  | "pontaria"
  | "reflexos"
  | "atletismo"
  | "luta"
  | "atualidades"
  | "ciencias"
  | "investigacao"
  | "medicina"
  | "ocultismo"
  | "profissao"
  | "sobrevivencia"
  | "tatica"
  | "tecnologia"
  | "adestramento"
  | "artes"
  | "diplomacia"
  | "enganacao"
  | "intimidacao"
  | "intuicao"
  | "percepcao"
  | "religiao"
  | "vontade"
  | "fortitude";

/** Definição estática de uma perícia. */
export interface PericiaDef {
  chave: ChavePericia;
  nome: string;
  atributoPadrao: ChaveAtributo;
  /** `true` = marcada com `*` no livro: só pode ser usada se treinada. */
  somenteTreinada: boolean;
  /**
   * `true` quando a coluna **Carga** da tabela 2.1 marca a perícia: os testes
   * dela sofrem a penalidade de sobrecarga.
   */
  afetadaPorCarga: boolean;
}

/** Lista completa das 28 perícias, agrupadas por atributo. */
export const PERICIAS: readonly PericiaDef[] = [
  // Agilidade (7)
  { chave: "acrobacia", nome: "Acrobacia", atributoPadrao: "agi", somenteTreinada: false, afetadaPorCarga: true },
  { chave: "crime", nome: "Crime", atributoPadrao: "agi", somenteTreinada: true, afetadaPorCarga: true },
  { chave: "furtividade", nome: "Furtividade", atributoPadrao: "agi", somenteTreinada: false, afetadaPorCarga: true },
  { chave: "iniciativa", nome: "Iniciativa", atributoPadrao: "agi", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "pilotagem", nome: "Pilotagem", atributoPadrao: "agi", somenteTreinada: true, afetadaPorCarga: false },
  { chave: "pontaria", nome: "Pontaria", atributoPadrao: "agi", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "reflexos", nome: "Reflexos", atributoPadrao: "agi", somenteTreinada: false, afetadaPorCarga: false },
  // Força (2)
  { chave: "atletismo", nome: "Atletismo", atributoPadrao: "for", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "luta", nome: "Luta", atributoPadrao: "for", somenteTreinada: false, afetadaPorCarga: false },
  // Intelecto (9)
  { chave: "atualidades", nome: "Atualidades", atributoPadrao: "int", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "ciencias", nome: "Ciências", atributoPadrao: "int", somenteTreinada: true, afetadaPorCarga: false },
  { chave: "investigacao", nome: "Investigação", atributoPadrao: "int", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "medicina", nome: "Medicina", atributoPadrao: "int", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "ocultismo", nome: "Ocultismo", atributoPadrao: "int", somenteTreinada: true, afetadaPorCarga: false },
  { chave: "profissao", nome: "Profissão", atributoPadrao: "int", somenteTreinada: true, afetadaPorCarga: false },
  {
    chave: "sobrevivencia",
    nome: "Sobrevivência",
    atributoPadrao: "int",
    somenteTreinada: false,
    afetadaPorCarga: false,
  },
  { chave: "tatica", nome: "Tática", atributoPadrao: "int", somenteTreinada: true, afetadaPorCarga: false },
  { chave: "tecnologia", nome: "Tecnologia", atributoPadrao: "int", somenteTreinada: true, afetadaPorCarga: false },
  // Presença (9)
  {
    chave: "adestramento",
    nome: "Adestramento",
    atributoPadrao: "pre",
    somenteTreinada: true,
    afetadaPorCarga: false,
  },
  { chave: "artes", nome: "Artes", atributoPadrao: "pre", somenteTreinada: true, afetadaPorCarga: false },
  { chave: "diplomacia", nome: "Diplomacia", atributoPadrao: "pre", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "enganacao", nome: "Enganação", atributoPadrao: "pre", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "intimidacao", nome: "Intimidação", atributoPadrao: "pre", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "intuicao", nome: "Intuição", atributoPadrao: "pre", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "percepcao", nome: "Percepção", atributoPadrao: "pre", somenteTreinada: false, afetadaPorCarga: false },
  { chave: "religiao", nome: "Religião", atributoPadrao: "pre", somenteTreinada: true, afetadaPorCarga: false },
  { chave: "vontade", nome: "Vontade", atributoPadrao: "pre", somenteTreinada: false, afetadaPorCarga: false },
  // Vigor (1)
  { chave: "fortitude", nome: "Fortitude", atributoPadrao: "vig", somenteTreinada: false, afetadaPorCarga: false },
] as const;

/** Mapa indexado por chave para consulta rápida. */
export const PERICIAS_POR_CHAVE: Readonly<Record<ChavePericia, PericiaDef>> = Object.fromEntries(
  PERICIAS.map((pericia) => [pericia.chave, pericia])
) as Record<ChavePericia, PericiaDef>;
