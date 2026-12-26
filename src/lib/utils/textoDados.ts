/**
 * Marcadores de dado dentro dos textos de regra.
 *
 * O material de referência usa o **ícone de um d20** no meio da frase (ex.:
 * "sofre ⓓ20 em todos os testes de ataque"), e não o número 2 como o OCR
 * sugeria. Para não perder esse desenho, os textos guardam um marcador de texto
 * e a interface troca por `IconeD20` na hora de renderizar:
 *
 * | marcador  | significado no material              |
 * | --------- | ------------------------------------ |
 * | `{d20}`   | d20 no meio da frase                 |
 * | `{d20-}`  | d20 com marca de penalidade          |
 * | `{d20+}`  | d20 com marca de bônus               |
 *
 * Funções puras: nenhum acesso a DOM.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Variante visual do ícone de d20. */
export type VarianteDado = "neutro" | "bonus" | "penalidade";

/** Pedaço de texto: ou palavras, ou um ícone de d20. */
export type SegmentoTexto =
  | { tipo: "texto"; valor: string }
  | { tipo: "dado"; variante: VarianteDado };

const MARCADOR = /\{d20([+-])?\}/gi;

function varianteDe(marca: string | undefined): VarianteDado {
  if (marca === "-") return "penalidade";
  if (marca === "+") return "bonus";
  return "neutro";
}

/** Quebra o texto em trechos de palavras e ícones de d20. */
export function segmentosComDados(texto: string): SegmentoTexto[] {
  const segmentos: SegmentoTexto[] = [];
  let cursor = 0;

  for (const achado of texto.matchAll(MARCADOR)) {
    const inicio = achado.index ?? 0;
    if (inicio > cursor) {
      segmentos.push({ tipo: "texto", valor: texto.slice(cursor, inicio) });
    }
    segmentos.push({ tipo: "dado", variante: varianteDe(achado[1]) });
    cursor = inicio + achado[0].length;
  }

  if (cursor < texto.length) {
    segmentos.push({ tipo: "texto", valor: texto.slice(cursor) });
  }

  return segmentos;
}

/**
 * Texto sem os marcadores, com `d20` no lugar do ícone.
 *
 * Serve para busca (`normalizarTexto`), `title`/`alt` e qualquer lugar onde um
 * ícone não cabe — o conteúdo continua legível.
 */
export function textoPlanoComDados(texto: string): string {
  return texto.replace(MARCADOR, "d20");
}

/** `true` quando o texto tem pelo menos um marcador de dado. */
export function temMarcadorDeDado(texto: string): boolean {
  return /\{d20([+-])?\}/i.test(texto);
}
