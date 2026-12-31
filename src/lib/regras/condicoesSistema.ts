/**
 * Prefixos e reconhecimento das condições automáticas da ficha.
 *
 * O documento `1.0.0` não tem um campo separado para estados clínicos: eles
 * vivem em `ficha.condicoes` com ids determinísticos. Este módulo concentra o
 * prefixo reservado para que cada motor (Ferimentos & Morte, Sanidade &
 * Insanidade, dano contínuo) saiba quais condições pode substituir sem apagar
 * as do outro sistema nem as condições livres do usuário.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Prefixo reservado para qualquer condição automática do sistema. */
export const PREFIXO_CONDICAO_SISTEMA = "sistema-";

/** Prefixo das condições automáticas de Ferimentos & Morte. */
export const PREFIXO_CONDICAO_FERIMENTOS = "sistema-ferimentos-";

/** Prefixo das condições automáticas de Sanidade & Insanidade. */
export const PREFIXO_CONDICAO_SANIDADE = "sistema-sanidade-";

/** Prefixo das condições automáticas de dano contínuo (efeitos de desgaste por turno). */
export const PREFIXO_CONDICAO_CONTINUA = "sistema-hemorragia-";

/** `true` para qualquer condição automática, de qualquer motor. */
export function ehCondicaoSistema(id: string): boolean {
  return typeof id === "string" && id.startsWith(PREFIXO_CONDICAO_SISTEMA);
}

/** `true` apenas para condições automáticas de dano contínuo. */
export function ehCondicaoSistemaContinua(id: string): boolean {
  return typeof id === "string" && id.startsWith(PREFIXO_CONDICAO_CONTINUA);
}

/** `true` apenas para condições automáticas de Ferimentos & Morte. */
export function ehCondicaoSistemaFerimentos(id: string): boolean {
  return typeof id === "string" && id.startsWith(PREFIXO_CONDICAO_FERIMENTOS);
}

/** `true` apenas para condições automáticas de Sanidade & Insanidade. */
export function ehCondicaoSistemaSanidade(id: string): boolean {
  return typeof id === "string" && id.startsWith(PREFIXO_CONDICAO_SANIDADE);
}
