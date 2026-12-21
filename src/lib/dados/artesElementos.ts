/**
 * Artes próprias dos símbolos elementais.
 *
 * Os cinco elementos têm sigilos desenhados para o projeto (arte do autor,
 * gerada/assistida por IA) em `public/elementos/`. Os elementos sem arte
 * (`padrao` e `realidade`) continuam com o emblema vetorial do
 * `EmblemaElemento`.
 *
 * Módulo puro (sem React) para poder ser testado no Vitest.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Elementos que possuem arte raster própria. */
export type ElementoComArte = "sangue" | "morte" | "conhecimento" | "energia" | "medo";

/** Caminho público da arte de cada elemento. */
export const ARTES_ELEMENTO: Record<ElementoComArte, string> = {
  sangue: "/elementos/sangue.webp",
  morte: "/elementos/morte.webp",
  conhecimento: "/elementos/conhecimento.webp",
  energia: "/elementos/energia.webp",
  medo: "/elementos/medo.webp",
};

/** Ordem de exibição das artes (mesma dos temas elementais). */
export const ELEMENTOS_COM_ARTE: readonly ElementoComArte[] = [
  "sangue",
  "morte",
  "conhecimento",
  "energia",
  "medo",
];

/** Devolve a arte do elemento ou `null` quando ele usa o emblema vetorial. */
export function arteDoElemento(elemento: string): string | null {
  return (ARTES_ELEMENTO as Record<string, string>)[elemento] ?? null;
}

/** `true` quando o elemento tem arte raster própria. */
export function elementoPossuiArte(elemento: string): boolean {
  return arteDoElemento(elemento) !== null;
}
