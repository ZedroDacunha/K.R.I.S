/**
 * Trilhas de classe — catálogo agregado por classe.
 *
 * Cada classe tem o seu módulo de dados (`trilhasCombatente`,
 * `trilhasEspecialista`, `trilhasOcultista`); aqui ficam os tipos comuns e as
 * consultas. Os poderes entram na ficha sozinhos, conforme o NEX (ver
 * `regras/trilhas.ts`).
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "../classes";

import { TRILHAS_COMBATENTE } from "./trilhasCombatente";
import { TRILHAS_ESPECIALISTA } from "./trilhasEspecialista";
import { TRILHAS_OCULTISTA } from "./trilhasOcultista";

/** NEX em que cada poder de trilha é recebido. */
export const NEXS_DO_PODER_DE_TRILHA = [10, 40, 65, 99] as const;

/** NEX de um poder de trilha. */
export type NexPoderTrilha = (typeof NEXS_DO_PODER_DE_TRILHA)[number];

/** Efeito/opção listado dentro de um poder (ex.: os efeitos da Técnica Secreta). */
export interface OpcaoPoderTrilha {
  nome: string;
  descricao: string;
}

/** Um poder da trilha, no NEX em que é recebido. */
export interface PoderTrilha {
  nex: NexPoderTrilha;
  nome: string;
  descricao: string;
  /** Custo em PE citado pelo próprio poder (`null` quando não há). */
  custoPe: number | null;
  /** Efeitos/opções do poder, na ordem do material. */
  opcoes?: readonly OpcaoPoderTrilha[];
}

/** Trilha de classe. */
export interface Trilha {
  /** Slug em kebab-case sem acento (vira id de habilidade e arte). */
  chave: string;
  nome: string;
  classe: ChaveClasse;
  descricao: string;
  /**
   * Pré-requisitos da trilha, quando o material exige algum (ex.: Médico de
   * Campo pede treino em Medicina e um kit de medicina).
   */
  requisitos?: string;
  poderes: readonly PoderTrilha[];
  referenciaPagina: string;
}

/** Trilhas por classe. */
export const TRILHAS_POR_CLASSE: Readonly<Record<ChaveClasse, readonly Trilha[]>> = {
  combatente: TRILHAS_COMBATENTE,
  especialista: TRILHAS_ESPECIALISTA,
  ocultista: TRILHAS_OCULTISTA,
};

/** Todas as trilhas do catálogo. */
export const TRILHAS: readonly Trilha[] = Object.values(TRILHAS_POR_CLASSE).flat();

/** Trilhas de uma classe. */
export function trilhasDaClasse(classe: ChaveClasse): readonly Trilha[] {
  return TRILHAS_POR_CLASSE[classe] ?? [];
}

/** Trilha pelo slug (`null` quando não existe). */
export function trilhaPorChave(chave: string): Trilha | null {
  return TRILHAS.find((trilha) => trilha.chave === chave) ?? null;
}

/** Poderes de uma trilha já liberados no NEX, na ordem do material. */
export function poderesDaTrilhaAte(
  trilha: Trilha,
  nex: number
): readonly PoderTrilha[] {
  return trilha.poderes.filter((poder) => poder.nex <= nex);
}
