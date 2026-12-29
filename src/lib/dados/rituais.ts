/**
 * Dados estruturais dos Rituais (capítulo 5).
 *
 * Clean-room: este arquivo **não** reproduz nomes, listas ou textos de rituais
 * protegidos. Há apenas tabelas de custo, classificações mecânicas e rótulos
 * necessários para a ficha. Todo ritual concreto é criado pelo usuário.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede. Os tokens CSS são apenas
 * nomes (`--elemento-*`), nunca valores de cor.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

// ---------------------------------------------------------------------------
// Círculos e custo
// ---------------------------------------------------------------------------

/** Círculos existentes na ficha (1º a 4º). */
export const CIRCULOS_RITUAL = [1, 2, 3, 4] as const;

/** Círculo de um ritual. */
export type CirculoRitual = (typeof CIRCULOS_RITUAL)[number];

/**
 * Custo base de conjuração por círculo, em PE: 1º = 1, 2º = 3, 3º = 6,
 * 4º = 10. Formas Discente e Verdadeira somam o custo extra declarado no
 * próprio ritual — o total nunca passa do limite de PE por turno.
 */
export const CUSTO_PE_POR_CIRCULO: Readonly<Record<CirculoRitual, number>> = {
  1: 1,
  2: 3,
  3: 6,
  4: 10,
} as const;

/**
 * Maior círculo que um Ocultista pode conjurar em cada faixa de NEX.
 * O NEX 5% já começa no 1º círculo; os demais passos acompanham a progressão
 * (25%, 55% e 85%). As faixas são inclusivas no mínimo e exclusivas no próximo.
 */
export const CIRCULO_MAXIMO_OCULTISTA_POR_NEX = [
  { nexMinimo: 5, circuloMaximo: 1 },
  { nexMinimo: 25, circuloMaximo: 2 },
  { nexMinimo: 55, circuloMaximo: 3 },
  { nexMinimo: 85, circuloMaximo: 4 },
] as const;

/** NEX mínimo para o 4º círculo (atalho para a UI). */
export const NEX_MINIMO_QUARTO_CIRCULO = 85;

/** Formas de aprendizado/conjuração de um ritual. */
export const FORMAS_RITUAL = [
  {
    chave: "basica",
    rotulo: "Básica",
    descricao: "Forma padrão descrita no ritual.",
  },
  {
    chave: "discente",
    rotulo: "Discente",
    descricao: "Aprimoramento que exige o ritual na forma Discente.",
  },
  {
    chave: "verdadeira",
    rotulo: "Verdadeira",
    descricao: "Forma plena do ritual; costuma exigir mais círculo e afinidade.",
  },
] as const;

/** Forma de um ritual. */
export type FormaRitual = (typeof FORMAS_RITUAL)[number]["chave"];

// ---------------------------------------------------------------------------
// Elementos
// ---------------------------------------------------------------------------

/**
 * Elementos de ritual do Outro Lado. `generico` fica de fora de propósito:
 * ele existe apenas para fichas antigas (schema 1.0.0) e não recebe afinidade
 * nem componentes ritualísticos. A UI mostra o rótulo legado quando o campo
 * estiver gravado como `"generico"`.
 */
export const ELEMENTOS_RITUAL = [
  {
    chave: "sangue",
    rotulo: "Sangue",
    exigeComponentes: true,
    permiteAfinidade: true,
    token: "--elemento-sangue",
  },
  {
    chave: "morte",
    rotulo: "Morte",
    exigeComponentes: true,
    permiteAfinidade: true,
    token: "--elemento-morte",
  },
  {
    chave: "conhecimento",
    rotulo: "Conhecimento",
    exigeComponentes: true,
    permiteAfinidade: true,
    token: "--elemento-conhecimento",
  },
  {
    chave: "energia",
    rotulo: "Energia",
    exigeComponentes: true,
    permiteAfinidade: true,
    token: "--elemento-energia",
  },
  {
    chave: "medo",
    rotulo: "Medo",
    exigeComponentes: false,
    permiteAfinidade: false,
    token: "--elemento-medo",
  },
] as const;

/** Elemento de ritual (sem o legado `generico`). */
export type ElementoRitual = (typeof ELEMENTOS_RITUAL)[number]["chave"];

/** Elemento gravado na ficha, incluindo o legado `generico`. */
export type ElementoRitualFicha = ElementoRitual | "generico";

/** Rótulo legado para fichas antigas sem elemento de entidade. */
export const ROTULO_ELEMENTO_GENERICO = "Genérico";

/** Token CSS legado de um ritual genérico. */
export const TOKEN_ELEMENTO_GENERICO = "--elemento-generico";

/** Busca a definição de um elemento; `undefined` para `generico`. */
export function elementoRitualPorChave(chave: string) {
  return ELEMENTOS_RITUAL.find((elemento) => elemento.chave === chave);
}

/** `true` para os cinco elementos de entidade (exclui `generico`). */
export function ehElementoRitual(chave: string): chave is ElementoRitual {
  return ELEMENTOS_RITUAL.some((elemento) => elemento.chave === chave);
}

/** Rótulo de qualquer elemento gravado, inclusive o legado. */
export function rotuloElementoRitual(chave: ElementoRitualFicha): string {
  return elementoRitualPorChave(chave)?.rotulo ?? ROTULO_ELEMENTO_GENERICO;
}

/** Token CSS de qualquer elemento gravado, inclusive o legado. */
export function tokenElementoRitual(chave: ElementoRitualFicha): string {
  return elementoRitualPorChave(chave)?.token ?? TOKEN_ELEMENTO_GENERICO;
}

// ---------------------------------------------------------------------------
// Execução, alcance e área
// ---------------------------------------------------------------------------

/** Tempo de execução do ritual. */
export const EXECUCOES_RITUAL = [
  { chave: "livre", rotulo: "Livre", descricao: "Sem gasto de ação relevante." },
  { chave: "reacao", rotulo: "Reação", descricao: "Usado em resposta a um gatilho." },
  { chave: "movimento", rotulo: "Movimento", descricao: "Consome o deslocamento do turno." },
  { chave: "padrao", rotulo: "Padrão", descricao: "A ação comum do turno." },
  { chave: "completa", rotulo: "Completa", descricao: "Ocupa o turno inteiro." },
  {
    chave: "maior_que_completa",
    rotulo: "Maior que completa",
    descricao: "Exige mais de um turno; o conjurador fica desprevenido enquanto executa.",
  },
  { chave: "outro", rotulo: "Outro", descricao: "Tempo descrito livremente na ficha." },
] as const;

/** Chave de execução. */
export type ExecucaoRitual = (typeof EXECUCOES_RITUAL)[number]["chave"];

/** Alcance padrão do ritual. */
export const ALCANCES_RITUAL = [
  { chave: "pessoal", rotulo: "Pessoal", metros: 0, descricao: "Afeta apenas o conjurador." },
  { chave: "toque", rotulo: "Toque", metros: 0, descricao: "Exige contato físico." },
  { chave: "curto", rotulo: "Curto", metros: 9, descricao: "Até 9 metros." },
  { chave: "medio", rotulo: "Médio", metros: 18, descricao: "Até 18 metros." },
  { chave: "longo", rotulo: "Longo", metros: 36, descricao: "Até 36 metros." },
  { chave: "extremo", rotulo: "Extremo", metros: 90, descricao: "Até 90 metros." },
  { chave: "ilimitado", rotulo: "Ilimitado", metros: null, descricao: "Sem limite de distância." },
] as const;

/** Chave de alcance. */
export type AlcanceRitual = (typeof ALCANCES_RITUAL)[number]["chave"];

/** Forma geométrica de uma área. */
export const FORMATOS_AREA = [
  { chave: "cone", rotulo: "Cone", descricao: "Abre em leque a partir do conjurador." },
  { chave: "cubo", rotulo: "Cubo", descricao: "Volume de aresta conhecida." },
  { chave: "esfera", rotulo: "Esfera", descricao: "Raio a partir de um ponto." },
  { chave: "linha", rotulo: "Linha", descricao: "Faixa reta de 1,5 m de largura." },
  { chave: "outros", rotulo: "Outros", descricao: "Formato descrito livremente." },
] as const;

/** Chave de formato de área. */
export type FormatoArea = (typeof FORMATOS_AREA)[number]["chave"];

/** Como o efeito escolhe seus alvos. */
export const TIPOS_EFEITO_RITUAL = [
  { chave: "alvo", rotulo: "Alvo", descricao: "Um ou mais alvos escolhidos." },
  { chave: "area", rotulo: "Área", descricao: "Todo mundo dentro de um formato." },
  { chave: "efeito", rotulo: "Efeito", descricao: "Manifestação sem alvo definido." },
] as const;

/** Chave de tipo de efeito. */
export type TipoEfeitoRitual = (typeof TIPOS_EFEITO_RITUAL)[number]["chave"];

// ---------------------------------------------------------------------------
// Duração e resistência
// ---------------------------------------------------------------------------

/** Duração do efeito. */
export const DURACOES_RITUAL = [
  { chave: "instantanea", rotulo: "Instantânea", descricao: "Resolve e acaba na hora." },
  { chave: "cena", rotulo: "Cena", descricao: "Dura até o fim da cena." },
  {
    chave: "sustentada",
    rotulo: "Sustentada",
    descricao: "Custa 1 PE por turno para manter; só um ritual sustentado por vez.",
  },
  { chave: "definida", rotulo: "Definida", descricao: "Tem um tempo fixo em rodadas, minutos ou horas." },
  { chave: "permanente", rotulo: "Permanente", descricao: "Não expira sozinha." },
  {
    chave: "descarregar",
    rotulo: "Até descarregar",
    descricao: "Permanece até o conjurador descarregar o efeito.",
  },
] as const;

/** Chave de duração. */
export type DuracaoRitual = (typeof DURACOES_RITUAL)[number]["chave"];

/** Perícia usada para resistir a um ritual. */
export const PERICIAS_RESISTENCIA = [
  { chave: "vontade", rotulo: "Vontade" },
  { chave: "fortitude", rotulo: "Fortitude" },
  { chave: "reflexos", rotulo: "Reflexos" },
  { chave: "ocultismo", rotulo: "Ocultismo" },
  { chave: "outra", rotulo: "Outra (descrita no ritual)" },
] as const;

/** Chave de perícia de resistência. */
export type PericiaResistencia = (typeof PERICIAS_RESISTENCIA)[number]["chave"];

/** O que acontece quando o alvo passa no teste de resistência. */
export const EFEITOS_RESISTENCIA = [
  { chave: "anula", rotulo: "Anula", descricao: "O efeito não acontece." },
  { chave: "reduz_metade", rotulo: "Reduz à metade", descricao: "Dano ou duração pela metade." },
  { chave: "parcial", rotulo: "Parcial", descricao: "O efeito acontece enfraquecido." },
  { chave: "nenhum", rotulo: "Nenhum", descricao: "Passar no teste não evita o efeito." },
] as const;

/** Chave de efeito da resistência. */
export type EfeitoResistencia = (typeof EFEITOS_RESISTENCIA)[number]["chave"];

// ---------------------------------------------------------------------------
// Aprendizado
// ---------------------------------------------------------------------------

/**
 * De onde o ritual veio. `classe` = ritual concedido pela classe Ocultista;
 * `aprender_ritual` = vaga do poder Aprender Ritual (limitada pelo Intelecto);
 * `outro` = item, patrono, homebrew etc. Fichas antigas (sem o campo) contam
 * como `outro` e nunca são bloqueadas retroativamente.
 */
export const ORIGENS_APRENDIZADO_RITUAL = [
  { chave: "classe", rotulo: "Classe", descricao: "Ritual concedido pela classe Ocultista." },
  {
    chave: "aprender_ritual",
    rotulo: "Aprender Ritual",
    descricao: "Vaga do poder Aprender Ritual; o limite é o Intelecto.",
  },
  { chave: "outro", rotulo: "Outro", descricao: "Item, patrono, recompensa ou homebrew." },
] as const;

/** Chave de origem de aprendizado. */
export type OrigemAprendizadoRitual = (typeof ORIGENS_APRENDIZADO_RITUAL)[number]["chave"];

// ---------------------------------------------------------------------------
// Medo, concentração e Custo do Paranormal
// ---------------------------------------------------------------------------

/**
 * Sanidade permanente perdida ao falhar no Custo do Paranormal de um ritual de
 * Medo, por forma. Medo não usa componentes, não aceita afinidade e não tem
 * teste de resistência: o custo é pago em PE e em Sanidade.
 */
export const PERDA_SAN_PERM_MEDO_POR_FORMA: Readonly<Record<FormaRitual, number>> = {
  basica: 1,
  discente: 2,
  verdadeira: 3,
} as const;

/**
 * DT de concentração para conjurar sob pressão.
 * - `ruim`: 15 + PE total do ritual;
 * - `terrivel`: 20 + PE total do ritual;
 * - `dano`: sofreu dano durante a conjuração — a concentração se perde.
 */
export const DTS_CONCENTRACAO = {
  ruim: 15,
  terrivel: 20,
  dano: 0,
} as const;

/** Condição de concentração durante a conjuração. */
export type CondicaoConcentracao = "nenhuma" | keyof typeof DTS_CONCENTRACAO;

/** Rótulos das condições de concentração. */
export const ROTULOS_CONDICAO_CONCENTRACAO: Readonly<Record<CondicaoConcentracao, string>> = {
  nenhuma: "Sem pressão",
  ruim: "Condição ruim",
  terrivel: "Condição terrível",
  dano: "Sofreu dano",
} as const;

/** Aviso fixo do Custo do Paranormal (DT 20 + PE do ritual). */
export const BONUS_DT_CUSTO_PARANORMAL = 20;

/** Aviso fixo da área não percebida (DT 20 + PE do ritual). */
export const BONUS_DT_AREA_NAO_PERCEBIDA = 20;

/** Custo de manutenção de um ritual sustentado, em PE por turno. */
export const CUSTO_MANUTENCAO_SUSTENTADO = 1;
