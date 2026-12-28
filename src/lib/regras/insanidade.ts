/**
 * Tabela 5.1 — Efeitos de Insanidade (`1d20`) e múltiplos efeitos ativos.
 *
 * Este módulo é **100% puro**: não conhece React, Zustand, DOM, IndexedDB,
 * localStorage nem Supabase. Recebe `ficha.condicoes` e devolve as próximas
 * condições, preservando integralmente as condições livres e as reservadas de
 * outros módulos (`sistema-ferimentos-*`, `sistema-sanidade-*`).
 *
 * O formato `1.0.0` não tem campo próprio para efeitos de insanidade. Cada
 * ocorrência vive como uma condição comum:
 *
 *   id:       sistema-insanidade-efeito-04-2
 *   nome:     Insanidade #4 — Voz acusadora
 *   duracao:  Fim da cena | Fim da missão
 *
 * A tabela é apenas narrativa: nenhum efeito altera números, perícias, Defesa
 * ou atributos automaticamente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Condicao, Ficha } from "@/schemas/ficha";

/** Prefixo reservado para as condições de efeito de insanidade. */
export const PREFIXO_CONDICAO_EFEITO_INSANIDADE = "sistema-insanidade-efeito-";

/** Duração exibida para efeitos que terminam com a cena. */
export const ROTULO_DURACAO_CENA = "Fim da cena";

/** Duração exibida para efeitos que terminam com a missão. */
export const ROTULO_DURACAO_MISSAO = "Fim da missão";

/** Escopo de duração de um efeito ativo. */
export type EscopoEfeitoInsanidade = "cena" | "missao";

/** Entrada imutável da Tabela 5.1. */
export interface DefinicaoEfeitoInsanidade {
  numero: number;
  tituloCurto: string;
  descricao: string;
}

/** Efeito ativo reconstruído a partir de `ficha.condicoes`. */
export interface EfeitoInsanidadeAtivo {
  id: string;
  numero: number;
  sequencia: number;
  tituloCurto: string;
  descricao: string;
  escopo: EscopoEfeitoInsanidade;
}

/** Catálogo fixo de 20 efeitos narrativos da Tabela 5.1. */
export const TABELA_EFEITOS_INSANIDADE: readonly DefinicaoEfeitoInsanidade[] = [
  {
    numero: 1,
    tituloCurto: "Busca por dor",
    descricao: "Você procura dor constantemente, seja para senti-la ou para causá-la.",
  },
  {
    numero: 2,
    tituloCurto: "Rostos distorcidos",
    descricao:
      "Ao encarar qualquer pessoa, o rosto dela parece deformado com traços de animais ou monstros.",
  },
  {
    numero: 3,
    tituloCurto: "Vozes monstruosas",
    descricao:
      "Todas as vozes soam distorcidas, como se fossem emitidas por uma criatura.",
  },
  {
    numero: 4,
    tituloCurto: "Voz acusadora",
    descricao:
      "Uma voz interna repete sem parar na sua mente que você está mentindo.",
  },
  {
    numero: 5,
    tituloCurto: "Sangue febril",
    descricao:
      "Seu sangue parece superaquecido, como se pressionasse para escapar do corpo.",
  },
  {
    numero: 6,
    tituloCurto: "Vultos nas sombras",
    descricao:
      "Você enxerga rostos humanos e monstruosos escondidos nas sombras, sempre te observando.",
  },
  {
    numero: 7,
    tituloCurto: "Fome insaciável",
    descricao:
      "Uma fome contínua toma conta de você, como se nada fosse capaz de saciá-la.",
  },
  {
    numero: 8,
    tituloCurto: "Gosto metálico",
    descricao:
      "Um gosto constante de ferro domina sua boca, lembrando sangue.",
  },
  {
    numero: 9,
    tituloCurto: "Aversão à luz",
    descricao:
      "A luminosidade agride seus olhos como se queimassem, obrigando você a escondê-los o tempo todo.",
  },
  {
    numero: 10,
    tituloCurto: "Fala controlada",
    descricao:
      "Falar se torna quase impossível, como se uma força externa ditasse o que sai da sua boca.",
  },
  {
    numero: 11,
    tituloCurto: "Coceira ocular",
    descricao:
      "Seus olhos coçam com violência, com a sensação angustiante de que só parariam se fossem arrancados.",
  },
  {
    numero: 12,
    tituloCurto: "Memória nebulosa",
    descricao:
      "Sua memória começa a falhar; acontecimentos ocorridos há mais de uma hora tornam-se confusos e enevoados.",
  },
  {
    numero: 13,
    tituloCurto: "Emoções invertidas",
    descricao:
      "Suas reações emocionais se embaralham: situações felizes geram raiva e momentos dolorosos geram alegria.",
  },
  {
    numero: 14,
    tituloCurto: "Fala grotesca",
    descricao:
      "Você sente um impulso incessante de narrar toda ação do modo mais grotesco possível.",
  },
  {
    numero: 15,
    tituloCurto: "Vermes sob a pele",
    descricao:
      "Você tem convicção absoluta de que há vermes correndo por suas veias, órgãos e sob a sua pele.",
  },
  {
    numero: 16,
    tituloCurto: "Delírio de ritual",
    descricao:
      "Você acredita estar permanentemente sob um ritual que amplia seus poderes.",
  },
  {
    numero: 17,
    tituloCurto: "Mãos furadas",
    descricao:
      "Você percebe suas mãos perfuradas, com a impressão constante de que objetos escorrem pelos bolsos.",
  },
  {
    numero: 18,
    tituloCurto: "Submissão ao acaso",
    descricao:
      "Você se convence de que tudo depende exclusivamente da sorte, entregando suas decisões ao acaso.",
  },
  {
    numero: 19,
    tituloCurto: "Calor prazeroso",
    descricao:
      "Tudo ao redor parece estar fervendo, mas você sente prazer nessa sensação de dor.",
  },
  {
    numero: 20,
    tituloCurto: "Impulso pelo fim",
    descricao:
      "Apenas o término das coisas parece digno de celebração, e você sente necessidade de dar fim a elas.",
  },
] as const;

const NUMEROS_VALIDOS = new Set(TABELA_EFEITOS_INSANIDADE.map((efeito) => efeito.numero));

/** `true` quando o id pertence ao reservatório de efeitos de insanidade. */
export function ehCondicaoSistemaInsanidade(id: string): boolean {
  return (
    typeof id === "string" && id.startsWith(PREFIXO_CONDICAO_EFEITO_INSANIDADE)
  );
}

/** Definição da tabela para um número, ou `null` fora de `1..20`. */
export function obterDefinicaoEfeitoInsanidade(
  numero: number
): DefinicaoEfeitoInsanidade | null {
  if (!Number.isInteger(numero)) return null;
  return TABELA_EFEITOS_INSANIDADE.find((efeito) => efeito.numero === numero) ?? null;
}

function normalizarTexto(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function escopoDaDuracao(duracao: string | null): EscopoEfeitoInsanidade {
  const normalizada = normalizarTexto(duracao ?? "");
  if (normalizada.includes("missao")) return "missao";
  return "cena";
}

/** Rótulo persistido em `duracao` para o escopo escolhido. */
export function rotuloDuracaoEscopo(escopo: EscopoEfeitoInsanidade): string {
  return escopo === "missao" ? ROTULO_DURACAO_MISSAO : ROTULO_DURACAO_CENA;
}

/** Nome curto exibido na condição e nos chips do Escudo/Portrait. */
export function nomeCondicaoEfeitoInsanidade(
  numero: number,
  tituloCurto: string
): string {
  return `Insanidade #${numero} — ${tituloCurto}`;
}

interface IdEfeitoLido {
  numero: number;
  sequencia: number;
}

/** Lê `sistema-insanidade-efeito-NN-SEQ`; `null` para id malformado. */
function lerIdEfeitoInsanidade(id: string): IdEfeitoLido | null {
  if (!ehCondicaoSistemaInsanidade(id)) return null;
  const sufixo = id.slice(PREFIXO_CONDICAO_EFEITO_INSANIDADE.length);
  const partes = sufixo.split("-");
  if (partes.length !== 2) return null;

  const [numeroTexto, sequenciaTexto] = partes;
  if (!/^\d{1,2}$/.test(numeroTexto) || !/^\d+$/.test(sequenciaTexto)) return null;

  const numero = Number(numeroTexto);
  const sequencia = Number(sequenciaTexto);
  if (!NUMEROS_VALIDOS.has(numero) || !Number.isSafeInteger(sequencia) || sequencia < 1) {
    return null;
  }

  return { numero, sequencia };
}

function lerEfeitoDaCondicao(condicao: Condicao): EfeitoInsanidadeAtivo | null {
  const lido = lerIdEfeitoInsanidade(condicao.id);
  if (!lido) return null;
  const definicao = obterDefinicaoEfeitoInsanidade(lido.numero);
  if (!definicao) return null;

  return {
    id: condicao.id,
    numero: lido.numero,
    sequencia: lido.sequencia,
    tituloCurto: definicao.tituloCurto,
    descricao: definicao.descricao,
    escopo: escopoDaDuracao(condicao.duracao),
  };
}

/**
 * Reconstrói os efeitos ativos a partir de `ficha.condicoes`.
 *
 * IDs malformados são ignorados sem erro. A ordem devolve primeiro os efeitos
 * de missão e depois os de cena; dentro de cada escopo, pela sequência de
 * aquisição e, em empate, pelo número da tabela.
 */
export function lerEfeitosInsanidade(
  condicoes: readonly Condicao[]
): EfeitoInsanidadeAtivo[] {
  const ativos: EfeitoInsanidadeAtivo[] = [];
  for (const condicao of condicoes) {
    const efeito = lerEfeitoDaCondicao(condicao);
    if (efeito) ativos.push(efeito);
  }

  return ativos.sort((a, b) => {
    if (a.escopo !== b.escopo) return a.escopo === "missao" ? -1 : 1;
    if (a.sequencia !== b.sequencia) return a.sequencia - b.sequencia;
    if (a.numero !== b.numero) return a.numero - b.numero;
    return a.id.localeCompare(b.id);
  });
}

function normalizarAleatorio(valor: number): number {
  if (!Number.isFinite(valor) || valor <= 0) return 0;
  if (valor >= 1) return 0.999999999;
  return valor;
}

/**
 * Sorteia um número de `1..20` usando o `rng` injetado (ou `Math.random`).
 *
 * Com `permitirRepetido: false` (padrão), sorteia apenas entre os números que
 * ainda não estão ativos. Sem candidatos, devolve `esgotado: true` sem loop.
 */
export function sortearNumeroEfeitoInsanidade(
  ativos: readonly EfeitoInsanidadeAtivo[],
  opcoes: { permitirRepetido?: boolean; rng?: () => number } = {}
): { numero: number | null; esgotado: boolean } {
  const permitirRepetido = opcoes.permitirRepetido === true;
  const rng = opcoes.rng ?? Math.random;
  const usados = new Set(ativos.map((efeito) => efeito.numero));
  const candidatos = TABELA_EFEITOS_INSANIDADE.map((efeito) => efeito.numero).filter(
    (numero) => permitirRepetido || !usados.has(numero)
  );

  if (candidatos.length === 0) {
    return { numero: null, esgotado: true };
  }

  const indice = Math.min(
    candidatos.length - 1,
    Math.floor(normalizarAleatorio(rng()) * candidatos.length)
  );

  return { numero: candidatos[indice] ?? null, esgotado: false };
}

function validarNumeroEfeito(numero: number): DefinicaoEfeitoInsanidade {
  if (!Number.isInteger(numero) || !NUMEROS_VALIDOS.has(numero)) {
    throw new Error("O número do efeito de insanidade deve ser um inteiro de 1 a 20.");
  }
  const definicao = obterDefinicaoEfeitoInsanidade(numero);
  if (!definicao) {
    throw new Error("O número do efeito de insanidade deve ser um inteiro de 1 a 20.");
  }
  return definicao;
}

/** Adiciona uma nova ocorrência sem alterar as condições existentes. */
export function adicionarEfeitoInsanidade(
  condicoes: readonly Condicao[],
  numero: number,
  escopo: EscopoEfeitoInsanidade = "cena"
): { condicoes: Condicao[]; adicionado: EfeitoInsanidadeAtivo; eventos: string[] } {
  const definicao = validarNumeroEfeito(numero);
  if (escopo !== "cena" && escopo !== "missao") {
    throw new Error("O escopo do efeito de insanidade deve ser cena ou missão.");
  }

  const idsExistentes = new Set(condicoes.map((condicao) => condicao.id));
  const sequenciasDoNumero = condicoes
    .map((condicao) => lerIdEfeitoInsanidade(condicao.id))
    .filter((lido): lido is IdEfeitoLido => Boolean(lido) && lido?.numero === numero)
    .map((lido) => lido.sequencia);

  let sequencia = (sequenciasDoNumero.length > 0 ? Math.max(...sequenciasDoNumero) : 0) + 1;
  let id = `${PREFIXO_CONDICAO_EFEITO_INSANIDADE}${String(numero).padStart(2, "0")}-${sequencia}`;
  while (idsExistentes.has(id)) {
    sequencia += 1;
    id = `${PREFIXO_CONDICAO_EFEITO_INSANIDADE}${String(numero).padStart(2, "0")}-${sequencia}`;
  }

  const adicionado: EfeitoInsanidadeAtivo = {
    id,
    numero,
    sequencia,
    tituloCurto: definicao.tituloCurto,
    descricao: definicao.descricao,
    escopo,
  };

  const condicao: Condicao = {
    id,
    nome: nomeCondicaoEfeitoInsanidade(numero, definicao.tituloCurto),
    descricao: definicao.descricao,
    duracao: rotuloDuracaoEscopo(escopo),
  };

  return {
    condicoes: [...condicoes, condicao],
    adicionado,
    eventos: [
      `Efeito #${numero} — ${definicao.tituloCurto} adicionado (${rotuloDuracaoEscopo(escopo)}).`,
    ],
  };
}

/** Converte todos os efeitos de cena em efeitos de missão. */
export function promoverEfeitosParaMissao(
  condicoes: readonly Condicao[]
): { condicoes: Condicao[]; promovidos: number; eventos: string[] } {
  let promovidos = 0;
  const proximas = condicoes.map((condicao) => {
    const efeito = lerEfeitoDaCondicao(condicao);
    if (!efeito || efeito.escopo !== "cena") return condicao;
    promovidos += 1;
    return { ...condicao, duracao: ROTULO_DURACAO_MISSAO };
  });

  return {
    condicoes: proximas,
    promovidos,
    eventos:
      promovidos > 0
        ? [`${promovidos} efeito(s) de insanidade agora duram até o fim da missão.`]
        : ["Nenhum efeito de cena para promover."],
  };
}

/** Alterna manualmente o escopo de uma ocorrência específica. */
export function alternarEscopoEfeitoInsanidade(
  condicoes: readonly Condicao[],
  id: string
): { condicoes: Condicao[]; alterado: boolean; eventos: string[] } {
  let alterado = false;
  const proximas = condicoes.map((condicao) => {
    if (condicao.id !== id) return condicao;
    const efeito = lerEfeitoDaCondicao(condicao);
    if (!efeito) return condicao;
    const escopo: EscopoEfeitoInsanidade = efeito.escopo === "cena" ? "missao" : "cena";
    alterado = true;
    return { ...condicao, duracao: rotuloDuracaoEscopo(escopo) };
  });

  return {
    condicoes: proximas,
    alterado,
    eventos: alterado
      ? ["Escopo do efeito de insanidade alterado."]
      : ["Efeito de insanidade não encontrado."],
  };
}

/** Remove uma ocorrência individual (duplicatas têm ids diferentes). */
export function removerEfeitoInsanidade(
  condicoes: readonly Condicao[],
  id: string
): { condicoes: Condicao[]; removido: boolean; eventos: string[] } {
  const existe = condicoes.some(
    (condicao) => condicao.id === id && lerEfeitoDaCondicao(condicao) !== null
  );
  if (!existe) {
    return {
      condicoes: [...condicoes],
      removido: false,
      eventos: ["Efeito de insanidade não encontrado."],
    };
  }

  return {
    condicoes: condicoes.filter((condicao) => condicao.id !== id),
    removido: true,
    eventos: ["Efeito de insanidade removido."],
  };
}

/** Encerra a cena: remove apenas efeitos de cena, mantendo os de missão. */
export function encerrarEfeitosInsanidadeCena(
  condicoes: readonly Condicao[]
): { condicoes: Condicao[]; removidos: number; eventos: string[] } {
  let removidos = 0;
  const proximas = condicoes.filter((condicao) => {
    const efeito = lerEfeitoDaCondicao(condicao);
    if (efeito?.escopo !== "cena") return true;
    removidos += 1;
    return false;
  });

  return {
    condicoes: proximas,
    removidos,
    eventos:
      removidos > 0
        ? [`${removidos} efeito(s) de insanidade encerrado(s) com a cena.`]
        : ["Nenhum efeito de insanidade de cena ativo."],
  };
}

/** Encerra a missão: remove todas as condições de efeito de insanidade. */
export function encerrarTodosEfeitosInsanidade(
  condicoes: readonly Condicao[]
): { condicoes: Condicao[]; removidos: number; eventos: string[] } {
  let removidos = 0;
  const proximas = condicoes.filter((condicao) => {
    if (!ehCondicaoSistemaInsanidade(condicao.id)) return true;
    removidos += 1;
    return false;
  });

  return {
    condicoes: proximas,
    removidos,
    eventos:
      removidos > 0
        ? [`${removidos} efeito(s) de insanidade encerrado(s) com a missão.`]
        : ["Nenhum efeito de insanidade ativo."],
  };
}

/** Atalho de leitura para a UI: `ficha.condicoes` → efeitos ativos. */
export function lerEfeitosInsanidadeDaFicha(ficha: Ficha): EfeitoInsanidadeAtivo[] {
  return lerEfeitosInsanidade(ficha.condicoes);
}
