/**
 * Parser e avaliador de expressões de dano/crítico (ex.: "2d6+4").
 * Regras: docs/RULES_SPEC.md §4.4 — gramática, limites de segurança e
 * multiplicador crítico (multiplica apenas a quantidade de dados `N`).
 */
import type { TermoExpressao } from "@/lib/edicoes/registro";

import { rngCriptografico, type GeradorAleatorio } from "./rng";

const MAXIMO_TERMOS = 20;
const MAXIMO_DADOS_POR_TERMO = 100;
const MINIMO_FACES = 2;
const MAXIMO_FACES = 1000;

/**
 * Resultado do parse: `termos` + `sinais` (+1/-1) par a par com `termos`.
 * Compatível com `ExpressaoParseada` (src/lib/edicoes/registro.ts), que expõe
 * apenas `termos`; `sinais` é usado internamente na avaliação e no crítico.
 */
export interface ExpressaoCompleta {
  termos: readonly TermoExpressao[];
  sinais: readonly number[];
}

/** Casas termo com sinal opcional: "+"/"-", depois `NdF` (ou `dF`) ou inteiro. */
const REGEX_TERMO = /([+-]?)(\d*d\d+|\d+)/g;

/**
 * Faz o parse de uma expressão. Regras:
 * - termos separados por `+`/`-`; primeiro termo pode ter sinal `-`;
 * - termo = inteiro `>= 0` ou lançamento `NdF` (`dF` = `1dF`); espaços ignorados;
 * - limites: `1 <= N <= 100`, `2 <= F <= 1000`, máximo de 20 termos.
 * Entrada inválida → erro em PT-BR (ex.: `Expressão inválida: "2x6"`).
 */
export function parseExpressao(expressao: string): ExpressaoCompleta {
  if (typeof expressao !== "string" || expressao.trim().length === 0) {
    throw new Error(`Expressão inválida: "${expressao}". Use uma expressão como "2d6+4".`);
  }

  const limpo = expressao.replace(/\s+/g, "");
  const termos: TermoExpressao[] = [];
  const sinais: number[] = [];
  let posicao = 0;

  REGEX_TERMO.lastIndex = 0;
  let correspondencia: RegExpExecArray | null;
  while ((correspondencia = REGEX_TERMO.exec(limpo)) !== null) {
    if (correspondencia.index !== posicao) {
      const trecho = limpo.slice(posicao, correspondencia.index + 1);
      throw new Error(
        `Expressão inválida: "${expressao}". Caractere inesperado em "${trecho}".`
      );
    }
    posicao = REGEX_TERMO.lastIndex;

    const sinal = correspondencia[1] === "-" ? -1 : 1;
    const corpo = correspondencia[2];

    if (corpo.includes("d")) {
      const [quantidadeTexto, facesTexto] = corpo.split("d");
      const quantidade = quantidadeTexto === "" ? 1 : Number(quantidadeTexto);
      const faces = Number(facesTexto);
      if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAXIMO_DADOS_POR_TERMO) {
        throw new Error(
          `Expressão inválida: "${expressao}". Quantidade de dados inválida em "${corpo}" (use 1 a ${MAXIMO_DADOS_POR_TERMO}).`
        );
      }
      if (!Number.isInteger(faces) || faces < MINIMO_FACES || faces > MAXIMO_FACES) {
        throw new Error(
          `Expressão inválida: "${expressao}". Número de faces inválido em "${corpo}" (use ${MINIMO_FACES} a ${MAXIMO_FACES}).`
        );
      }
      termos.push({ tipo: "lancamento", quantidade, faces });
    } else {
      const valor = Number(corpo);
      if (!Number.isInteger(valor) || valor < 0) {
        throw new Error(
          `Expressão inválida: "${expressao}". Termo numérico inválido: "${corpo}".`
        );
      }
      termos.push({ tipo: "inteiro", valor });
    }
    sinais.push(sinal);
  }

  if (termos.length === 0) {
    throw new Error(`Expressão inválida: "${expressao}". Nenhum termo encontrado.`);
  }
  if (posicao !== limpo.length) {
    const trecho = limpo.slice(posicao);
    throw new Error(
      `Expressão inválida: "${expressao}". Trecho não reconhecido: "${trecho}".`
    );
  }
  if (termos.length > MAXIMO_TERMOS) {
    throw new Error(
      `Expressão inválida: "${expressao}". Máximo de ${MAXIMO_TERMOS} termos (recebido: ${termos.length}).`
    );
  }

  return { termos, sinais };
}

/**
 * Aplica o multiplicador crítico: multiplica **apenas** a quantidade de dados
 * `N` de cada termo `NdF` (ex.: `2d6+4` x2 → `4d6+4`; x3 → `6d6+4`).
 * Termos numéricos fixos (`+4`) **nunca** são multiplicados.
 * Erro em PT-BR se `N * multiplicador > 100` ou multiplicador < 1 / não inteiro.
 */
export function aplicarMultiplicadorCritico(
  termos: readonly TermoExpressao[],
  multiplicador = 2,
  opcoes?: { multiplicarBonusFixo?: boolean }
): TermoExpressao[] {
  if (!Number.isInteger(multiplicador) || multiplicador < 1) {
    throw new Error(
      `Multiplicador crítico inválido: "${multiplicador}". Use um inteiro maior ou igual a 1.`
    );
  }
  return termos.map((termo) => {
    if (termo.tipo === "inteiro") {
      return { tipo: "inteiro", valor: opcoes?.multiplicarBonusFixo === true ? termo.valor * multiplicador : termo.valor };
    }
    const novaQuantidade = termo.quantidade * multiplicador;
    if (novaQuantidade > MAXIMO_DADOS_POR_TERMO) {
      throw new Error(
        `Multiplicador crítico excede o limite de ${MAXIMO_DADOS_POR_TERMO} dados: "${termo.quantidade}d${termo.faces}" x ${multiplicador} = ${novaQuantidade} dados.`
      );
    }
    return { tipo: "lancamento", quantidade: novaQuantidade, faces: termo.faces };
  });
}

/** Opções de avaliação da expressão. */
export interface OpcoesAvaliacaoExpressao {
  rng?: GeradorAleatorio;
  /** Padrão 1 (sem crítico). Use 2, 3… para simular o crítico. */
  multiplicadorCritico?: number;
  multiplicarBonusFixo?: boolean;
}

/**
 * Detalhe de um termo já sorteado — usado pelo Roll Drawer para mostrar cada
 * dado rolado sem reimplementar nenhuma conta na interface.
 */
export interface DetalheTermoAvaliado {
  /** Notação do termo com o crítico aplicado (ex.: "4d6") ou o inteiro ("4"). */
  rotulo: string;
  /** Sinal na expressão: 1 (`+`) ou -1 (`-`). */
  sinal: 1 | -1;
  /** Dados sorteados no termo, na ordem (vazio em termos inteiros). */
  rolados: number[];
  /** Soma dos dados do termo, sem aplicar o sinal. */
  subtotal: number;
}

/** Resultado completo da avaliação (para o Roll Drawer). */
export interface ResultadoAvaliacaoExpressao {
  expressaoOriginal: string;
  /** Expressão reescrita com o crítico aplicado (ex.: "4d6+4"). */
  expressaoAvaliada: string;
  termos: readonly TermoExpressao[];
  /** Detalhe termo a termo (mesma ordem de `termos`). */
  detalhes: readonly DetalheTermoAvaliado[];
  total: number;
}

/** Sorteia um termo devolvendo os dados individuais e a soma (sem sinal). */
function sortearTermo(
  termo: TermoExpressao,
  rng: GeradorAleatorio
): { rolados: number[]; subtotal: number } {
  if (termo.tipo === "inteiro") {
    return { rolados: [], subtotal: termo.valor };
  }
  const rolados: number[] = [];
  for (let i = 0; i < termo.quantidade; i += 1) {
    rolados.push(rng(termo.faces));
  }
  return { rolados, subtotal: rolados.reduce((soma, valor) => soma + valor, 0) };
}

function descreverExpressao(termos: readonly TermoExpressao[], sinais: readonly number[]): string {
  return termos
    .map((termo, i) => {
      const texto =
        termo.tipo === "inteiro" ? String(termo.valor) : `${termo.quantidade}d${termo.faces}`;
      if (i === 0) return sinais[i] === -1 ? `-${texto}` : texto;
      return `${sinais[i] === -1 ? "-" : "+"}${texto}`;
    })
    .join("");
}

/**
 * Avalia a expressão: faz o parse, aplica o multiplicador crítico (se houver),
 * sorteia os dados via RNG injetável e soma os termos com seus sinais.
 */
export function avaliarExpressao(
  expressao: string,
  opcoes: OpcoesAvaliacaoExpressao = {}
): ResultadoAvaliacaoExpressao {
  const { rng = rngCriptografico, multiplicadorCritico = 1, multiplicarBonusFixo = false } = opcoes;
  const parseada = parseExpressao(expressao);
  const termos =
    multiplicadorCritico === 1
      ? [...parseada.termos]
      : aplicarMultiplicadorCritico(parseada.termos, multiplicadorCritico, { multiplicarBonusFixo });

  let total = 0;
  const detalhes: DetalheTermoAvaliado[] = [];
  termos.forEach((termo, i) => {
    const sinal = parseada.sinais[i] === -1 ? -1 : 1;
    const { rolados, subtotal } = sortearTermo(termo, rng);
    total += sinal * subtotal;
    detalhes.push({
      rotulo: termo.tipo === "inteiro" ? String(termo.valor) : `${termo.quantidade}d${termo.faces}`,
      sinal,
      rolados,
      subtotal,
    });
  });

  return {
    expressaoOriginal: expressao,
    expressaoAvaliada: descreverExpressao(termos, parseada.sinais),
    termos,
    detalhes,
    total,
  };
}
