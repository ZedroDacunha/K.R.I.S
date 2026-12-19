/**
 * Gerador de números aleatórios puro e injetável (PRNG criptográfico).
 * Regras: docs/RULES_SPEC.md §4.3 — sem viés de módulo (rejection sampling).
 * Projeto de fã não oficial, gratuito e sem monetização; material gerado/assistido por IA.
 */

/** Retorna um inteiro uniforme no intervalo [1, faces]. */
export type GeradorAleatorio = (faces: number) => number;

/**
 * PRNG padrão via Web Crypto (`crypto.getRandomValues`).
 * Rejection sampling: só aceita valores dentro da maior faixa de 2^32 que é
 * divisível igualmente pelas faces — elimina o viés de módulo (`% faces`).
 */
export function rngCriptografico(faces: number): number {
  if (!Number.isInteger(faces) || faces < 2) {
    throw new Error(
      `Número de faces inválido: "${faces}". Informe um inteiro maior ou igual a 2.`
    );
  }
  const limite = 0x100000000; // 2^32
  const faixaValida = limite - (limite % faces);
  const buffer = new Uint32Array(1);
  let valor = 0;
  do {
    crypto.getRandomValues(buffer);
    valor = buffer[0];
  } while (valor >= faixaValida);
  return (valor % faces) + 1;
}

/**
 * Cria um RNG determinístico que devolve os `valores` na ordem (testes).
 * Cada chamada consome o próximo valor da sequência; valores fora de [1, faces]
 * ou sequência esgotada geram erro em PT-BR.
 */
export function criarRngSequencia(valores: readonly number[]): GeradorAleatorio {
  let indice = 0;
  return (faces: number): number => {
    if (!Number.isInteger(faces) || faces < 2) {
      throw new Error(
        `Número de faces inválido: "${faces}". Informe um inteiro maior ou igual a 2.`
      );
    }
    if (indice >= valores.length) {
      throw new Error(
        `Sequência de teste esgotada: faltou um valor para ${faces} faces (fim da sequência com ${valores.length} valores).`
      );
    }
    const valor = valores[indice];
    indice += 1;
    if (!Number.isInteger(valor) || valor < 1 || valor > faces) {
      throw new Error(`Valor de teste "${valor}" fora do intervalo [1, ${faces}] para ${faces} faces.`);
    }
    return valor;
  };
}
