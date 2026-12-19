/**
 * Formatação de data/hora em PT-BR para as telas locais.
 *
 * O formatador é criado uma única vez (custo de `Intl` é relevante) e nunca é
 * usado durante a renderização no servidor para dados do IndexedDB: as telas
 * só exibem datas depois de carregar o banco no cliente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Formatador de data e hora curtas em PT-BR (ex.: 19/12/2026, 14:32). */
export const FORMATADOR_DATA_HORA = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

/** Formata um instante ISO 8601 (ou `Date`) em data e hora curtas. */
export function formatarDataHora(entrada: string | Date): string {
  const data = entrada instanceof Date ? entrada : new Date(entrada);
  if (Number.isNaN(data.getTime())) return "data inválida";
  return FORMATADOR_DATA_HORA.format(data);
}
