/**
 * **Habilidades gerais** — as que não pertencem a uma classe (habilidades de
 * trilha, poderes paranormais, habilidades de origem avulsas etc.).
 *
 * Ficam num grupo próprio, separado de Combatente/Especialista/Ocultista, e
 * aparecem na aba para qualquer classe. Mesmo desenho dos grupos de classe:
 * basta acrescentar entradas em `HABILIDADES_GERAIS` (com `grupo: "gerais"`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { DefinicaoHabilidade } from "./tipos";

/** Habilidades prontas sem classe. */
export const HABILIDADES_GERAIS: readonly DefinicaoHabilidade[] = [];
