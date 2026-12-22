/**
 * Tipos e metadados do Wizard de criação de agente (7 telas / 4 marcos).
 *
 * Este arquivo só descreve **navegação e forma do estado**: nenhuma fórmula de
 * regra vive aqui. As validações vêm de `src/lib/regras/` (ex.:
 * `validarCriacaoAtributos`) e as validações de etapa de `./estadoWizard`.
 *
 * O fluxo é enxuto de propósito: cada tela pede uma coisa só.
 *
 * 1. `atributos`        → marco "Atributos"
 * 2. `origem`           → marco "Origem"
 * 3. `pericias-origem`  → marco "Origem"
 * 4. `classe`           → marco "Classe"
 * 5. `pericias-classe`  → marco "Classe"
 * 6. `identidade`       → marco "Toques Finais"
 * 7. `revisao`          → marco "Toques Finais"
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { RascunhoAgente } from "./estadoWizard";

// ---------------------------------------------------------------------------
// Identificadores
// ---------------------------------------------------------------------------

/** Identificador de cada uma das 7 telas do Wizard. */
export type EtapaWizardId =
  | "atributos"
  | "origem"
  | "pericias-origem"
  | "classe"
  | "pericias-classe"
  | "identidade"
  | "revisao";

/** Identificador de cada um dos 4 marcos exibidos na barra superior. */
export type MarcoWizardId = "atributos" | "origem" | "classe" | "toques-finais";

// ---------------------------------------------------------------------------
// Definições
// ---------------------------------------------------------------------------

/** Marco (grupo de telas) exibido na barra de progresso. */
export interface MarcoWizard {
  id: MarcoWizardId;
  /** Rótulo curto exibido na barra. */
  rotulo: string;
  /** Frase de apoio (usada em `title`/`aria-label`, não no visual). */
  descricao: string;
}

/** Definição de uma tela do Wizard. */
export interface EtapaWizard {
  id: EtapaWizardId;
  /** Rótulo curto da tela (ex.: "Perícias da origem"). */
  rotulo: string;
  /** Rótulo do marco a que a tela pertence. */
  marco: MarcoWizardId;
}

/** Os 4 marcos, na ordem da barra superior. */
export const MARCOS_WIZARD: readonly MarcoWizard[] = [
  { id: "atributos", rotulo: "Atributos", descricao: "Distribuir os 5 atributos na mandala" },
  { id: "origem", rotulo: "Origem", descricao: "Nomear a origem e escolher 2 perícias" },
  { id: "classe", rotulo: "Classe", descricao: "Classe, NEX e perícias da classe" },
  { id: "toques-finais", rotulo: "Toques Finais", descricao: "Identidade e revisão da ficha" },
] as const;

/** As 7 telas, na ordem de navegação. */
export const ETAPAS_WIZARD: readonly EtapaWizard[] = [
  { id: "atributos", rotulo: "Atributos", marco: "atributos" },
  { id: "origem", rotulo: "Origem", marco: "origem" },
  { id: "pericias-origem", rotulo: "Perícias da origem", marco: "origem" },
  { id: "classe", rotulo: "Classe e NEX", marco: "classe" },
  { id: "pericias-classe", rotulo: "Perícias da classe", marco: "classe" },
  { id: "identidade", rotulo: "Identidade", marco: "toques-finais" },
  { id: "revisao", rotulo: "Revisão", marco: "toques-finais" },
] as const;

/** Mapa direto tela → marco. */
export const MAPA_ETAPA_MARCO: Readonly<Record<EtapaWizardId, MarcoWizardId>> = {
  atributos: "atributos",
  origem: "origem",
  "pericias-origem": "origem",
  classe: "classe",
  "pericias-classe": "classe",
  identidade: "toques-finais",
  revisao: "toques-finais",
};

// ---------------------------------------------------------------------------
// Consultas puras
// ---------------------------------------------------------------------------

/** Índice (0-based) da tela na ordem do fluxo; `-1` se o id não existir. */
export function obterIndiceEtapa(id: EtapaWizardId): number {
  return ETAPAS_WIZARD.findIndex((etapa) => etapa.id === id);
}

/** Índice (0-based) do marco na barra superior; `-1` se o id não existir. */
export function obterIndiceMarco(id: MarcoWizardId): number {
  return MARCOS_WIZARD.findIndex((marco) => marco.id === id);
}

/** Definição da tela (lança se o id for inválido — uso interno tipado). */
export function obterEtapa(id: EtapaWizardId): EtapaWizard {
  const etapa = ETAPAS_WIZARD.find((item) => item.id === id);
  if (!etapa) throw new Error(`Etapa do Wizard desconhecida: "${id}".`);
  return etapa;
}

/** Definição do marco (lança se o id for inválido — uso interno tipado). */
export function obterMarco(id: MarcoWizardId): MarcoWizard {
  const marco = MARCOS_WIZARD.find((item) => item.id === id);
  if (!marco) throw new Error(`Marco do Wizard desconhecido: "${id}".`);
  return marco;
}

/** Marco a que a tela pertence, já resolvido. */
export function marcoDaEtapa(id: EtapaWizardId): MarcoWizard {
  return obterMarco(MAPA_ETAPA_MARCO[id]);
}

/** Telas de um marco, na ordem do fluxo (1 ou 2 itens). */
export function etapasDoMarco(marco: MarcoWizardId): readonly EtapaWizard[] {
  return ETAPAS_WIZARD.filter((etapa) => etapa.marco === marco);
}

/** Primeira tela de um marco (usada ao clicar no marco da barra). */
export function primeiraEtapaDoMarco(marco: MarcoWizardId): EtapaWizard {
  const etapas = etapasDoMarco(marco);
  if (etapas.length === 0) throw new Error(`Marco sem etapas: "${marco}".`);
  return etapas[0];
}

/** `true` se todas as telas do marco estão concluídas. */
export function marcoConcluido(
  marco: MarcoWizardId,
  etapasConcluidas: readonly EtapaWizardId[]
): boolean {
  const etapas = etapasDoMarco(marco);
  return etapas.length > 0 && etapas.every((etapa) => etapasConcluidas.includes(etapa.id));
}

// ---------------------------------------------------------------------------
// Estado compartilhado
// ---------------------------------------------------------------------------

/**
 * Estado do Wizard. É o mesmo rascunho já usado pelas etapas existentes
 * (`RascunhoAgente`), apenas com o nome do fluxo novo.
 */
export type EstadoWizard = RascunhoAgente;

/** Props comuns às 7 telas. */
export interface PropsEtapaWizard {
  /** Rascunho em edição (fonte única de verdade do orquestrador). */
  rascunho: EstadoWizard;
  /** Aplica um patch parcial no rascunho. */
  atualizar: (parcial: Partial<EstadoWizard>) => void;
}
