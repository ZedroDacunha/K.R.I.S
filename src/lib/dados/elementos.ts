/**
 * Elementos do Outro Lado usados pelos itens paranormais (tabela 3.10).
 *
 * O material fala em Sangue, Morte, Conhecimento, Energia e Medo — os
 * componentes ritualísticos, porém, não existem na versão de Medo.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Elementos do Outro Lado. */
export const ELEMENTOS = ["sangue", "morte", "conhecimento", "energia", "medo"] as const;

/** Elemento do Outro Lado. */
export type Elemento = (typeof ELEMENTOS)[number];

/** Rótulo de cada elemento. */
export const ROTULOS_ELEMENTO: Readonly<Record<Elemento, string>> = {
  sangue: "Sangue",
  morte: "Morte",
  conhecimento: "Conhecimento",
  energia: "Energia",
  medo: "Medo",
};

/** Elementos que aceitam componentes ritualísticos (todos, menos Medo). */
export const ELEMENTOS_COM_COMPONENTES: readonly Elemento[] = ELEMENTOS.filter(
  (elemento) => elemento !== "medo"
);

/** `true` quando o item da tabela 3.10 depende de um elemento. */
export function itemPedeElemento(nome: string): boolean {
  return nome.includes("(elemento)");
}

/** Nome para exibir com o elemento escolhido (`Amarras de Sangue`). */
export function nomeComElemento(nome: string, elemento?: Elemento | ""): string {
  if (!elemento || !nome.includes("(elemento)")) return nome;
  return nome.replace("(elemento)", ROTULOS_ELEMENTO[elemento]);
}

/** Elementos que o item aceita (componentes ritualísticos não têm Medo). */
export function elementosDoItem(nome: string): readonly Elemento[] {
  return nome.startsWith("Componentes ritualísticos") ? ELEMENTOS_COM_COMPONENTES : ELEMENTOS;
}
