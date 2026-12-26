/**
 * Poderes de **Especialista** — catálogo de escolha, não de bônus automático.
 *
 * O Especialista recebe um poder de especialista em NEX 15%, outro em NEX 30%
 * e um a cada 15% de NEX subsequente (45%, 60%, 75% e 90%) — os seis marcos
 * "Poder de especialista" de `MARCOS_ESPECIALISTA` em `./especialista.ts`
 * (Tabela 1.4 do material). Como no Combatente, esses poderes **não entram
 * sozinhos** na ficha: ficam no catálogo e a pessoa escolhe quais ocupam as
 * vagas (ver `src/lib/regras/poderesEspecialista.ts`).
 *
 * Observação de transcrição: no material o bônus/penalidade que aparece no
 * meio das frases é o **ícone de um d20**, não a letra "O" nem o número 2 que
 * o OCR entrega. Aqui ele vira o marcador `{d20+}`, e a interface desenha o
 * dado (`src/lib/utils/textoDados.ts` + `IconeD20`). Dois ícones seguidos
 * (como em "Primeira Impressão" e no bônus acumulado de "Na Trilha Certa")
 * ficam como `{d20+}{d20+}`, exatamente o que o material mostra.
 *
 * Fonte dos textos: material de referência do autor, usado em modo pessoal —
 * mesma decisão registrada em `AGENTS.md` §4.2/§4.3 (projeto de fã, gratuito,
 * sem monetização e sem redistribuição do livro).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { RequisitosPoder } from "./poderesCombate";

/** Definição estática de um poder de especialista. */
export interface PoderEspecialista {
  /** Slug em snake_case sem acentos: vira `poder_esp:<chave>`. */
  chave: string;
  nome: string;
  /** Texto do material de referência (uso pessoal). */
  descricao: string;
  /** Resumo curto para o catálogo (sem marcadores `{d20}`). */
  resumo: string;
  /** Custo em PE quando o poder é ativado (`null` = poder passivo). */
  custoPe: number | null;
  /** NEX em que o poder pode ser escolhido. */
  nexMinimo: number;
  requisitos: RequisitosPoder;
  /** Pré-requisitos como no material (texto curto, para a interface). */
  requisitosTexto: string | null;
  /** `true` quando o material permite escolher o mesmo poder várias vezes. */
  repetivel?: boolean;
  /** Referência do material do autor (opcional). */
  referenciaPagina?: string | null;
}

/**
 * Os 15 poderes de especialista da lista, na ordem do material.
 *
 * "Artista Marcial", "Transcender" e "Treinamento em Perícia" também existem na
 * lista do Combatente: aqui são definições próprias, com id próprio
 * (`poder_esp:`), para a vaga de especialista não se confundir com a de
 * combatente.
 */
export const PODERES_ESPECIALISTA: readonly PoderEspecialista[] = [
  {
    chave: "artista_marcial",
    nome: "Artista Marcial",
    descricao:
      "Seus ataques desarmados causam 1d6 pontos de dano, podem causar dano letal e contam como armas ágeis. Em NEX 35%, o dano aumenta para 1d8 e, em NEX 70%, para 1d10.",
    resumo: "Ataques desarmados 1d6, letais e ágeis; 1d8 em NEX 35% e 1d10 em NEX 70%.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "balistica_avancada",
    nome: "Balística Avançada",
    descricao:
      "Você recebe proficiência com armas táticas de fogo e +2 em rolagens de dano com armas de fogo.",
    resumo: "Proficiência com armas táticas de fogo e +2 de dano com armas de fogo.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "conhecimento_aplicado",
    nome: "Conhecimento Aplicado",
    descricao:
      "Quando faz um teste de perícia (exceto Luta e Pontaria), você pode gastar 2 PE para mudar o atributo-base da perícia para Int.\n\nPré-requisito: Int 2.",
    resumo: "Gasta 2 PE para trocar o atributo-base de um teste de perícia para Int.",
    custoPe: 2,
    nexMinimo: 15,
    requisitos: { atributos: { int: 2 } },
    requisitosTexto: "Pré-requisito: Int 2.",
  },
  {
    chave: "hacker",
    nome: "Hacker",
    descricao:
      "Você recebe +5 em testes de Tecnologia para invadir sistemas e diminui o tempo necessário para hackear qualquer sistema para uma ação completa.\n\nPré-requisito: treinado em Tecnologia.",
    resumo: "+5 em Tecnologia para invadir sistemas; hackear passa a ser uma ação completa.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: { pericias: { chaves: ["tecnologia"], exigirTodas: true } },
    requisitosTexto: "Pré-requisito: treinado em Tecnologia.",
  },
  {
    chave: "maos_rapidas",
    nome: "Mãos Rápidas",
    descricao:
      "Ao fazer um teste de Crime, você pode pagar 1 PE para fazê-lo como uma ação livre.\n\nPré-requisitos: Agi 3, treinado em Crime.",
    resumo: "Paga 1 PE para fazer um teste de Crime como ação livre.",
    custoPe: 1,
    nexMinimo: 15,
    requisitos: {
      atributos: { agi: 3 },
      pericias: { chaves: ["crime"], exigirTodas: true },
    },
    requisitosTexto: "Pré-requisitos: Agi 3, treinado em Crime.",
  },
  {
    chave: "mochila_de_utilidades",
    nome: "Mochila de Utilidades",
    descricao:
      "Um item a sua escolha (exceto armas) conta como uma categoria abaixo e ocupa 1 espaço a menos.",
    resumo: "Um item (exceto arma) desce uma categoria de carga e ocupa 1 espaço a menos.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "movimento_tatico",
    nome: "Movimento Tático",
    descricao:
      "Você pode gastar 1 PE para ignorar a penalidade em deslocamento por terreno difícil e por escalar até o final do turno.\n\nPré-requisito: treinado em Atletismo.",
    resumo: "Gasta 1 PE para ignorar a penalidade de terreno difícil e de escalar até o fim do turno.",
    custoPe: 1,
    nexMinimo: 15,
    requisitos: { pericias: { chaves: ["atletismo"], exigirTodas: true } },
    requisitosTexto: "Pré-requisito: treinado em Atletismo.",
  },
  {
    chave: "na_trilha_certa",
    nome: "Na Trilha Certa",
    descricao:
      "Sempre que tiver sucesso em um teste para procurar pistas, você pode gastar 1 PE para receber {d20+} no próximo teste. Os custos e os bônus são cumulativos (se passar num segundo teste, pode pagar 2 PE para receber um total de {d20+}{d20+} no próximo teste, e assim por diante).",
    resumo: "Paga 1 PE por pista encontrada para acumular bônus no próximo teste.",
    custoPe: 1,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "nerd",
    nome: "Nerd",
    descricao:
      "Você é um repositório de conhecimento útil (e inútil). Uma vez por cena, pode gastar 2 PE para fazer um teste de Atualidades (DT 20). Se passar, recebe uma informação útil para essa cena (se for uma investigação, uma dica para uma pista; se for um combate, uma fraqueza de um inimigo, e assim por diante). A fonte da informação pode ser desde um livro antigo que você leu na biblioteca até um episódio de sua série de ficção favorita.",
    resumo: "Uma vez por cena, 2 PE e Atualidades DT 20 para receber uma informação útil.",
    custoPe: 2,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "ninja_urbano",
    nome: "Ninja Urbano",
    descricao:
      "Você recebe proficiência com armas táticas de ataque corpo a corpo e de disparo (exceto de fogo) e +2 em rolagens de dano com armas de corpo a corpo e de disparo.",
    resumo:
      "Proficiência com armas táticas corpo a corpo e de disparo (exceto fogo) e +2 de dano com elas.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "pensamento_agil",
    nome: "Pensamento Ágil",
    descricao:
      "Uma vez por rodada, durante uma cena de investigação, você pode gastar 2 PE para fazer uma ação de procurar pistas adicional.",
    resumo: "Gasta 2 PE, uma vez por rodada, para uma ação extra de procurar pistas.",
    custoPe: 2,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "perito_em_explosivos",
    nome: "Perito em Explosivos",
    descricao:
      "Você soma seu Intelecto na DT para resistir aos seus explosivos e pode excluir dos efeitos da explosão um número de alvos igual ao seu valor de Intelecto.",
    resumo: "Soma Int na DT dos seus explosivos e exclui da explosão um número de alvos igual a Int.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "primeira_impressao",
    nome: "Primeira Impressão",
    descricao:
      "Você recebe {d20+}{d20+} no primeiro teste de Diplomacia, Enganação, Intimidação ou Intuição que fizer em uma cena.",
    resumo: "Bônus no primeiro teste de Diplomacia, Enganação, Intimidação ou Intuição da cena.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "transcender",
    nome: "Transcender",
    descricao:
      "Escolha um poder paranormal (veja a página 114). Você recebe o poder escolhido, mas não ganha Sanidade neste aumento de NEX. Você pode escolher este poder várias vezes.",
    resumo: "Recebe um poder paranormal à escolha, sem a Sanidade desse aumento de NEX.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
    repetivel: true,
    referenciaPagina: "p. 114",
  },
  {
    chave: "treinamento_em_pericia",
    nome: "Treinamento em Perícia",
    descricao:
      "Escolha duas perícias. Você se torna treinado nessas perícias. A partir de NEX 35%, você pode escolher perícias nas quais já é treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para se tornar expert. Você pode escolher este poder várias vezes.",
    resumo:
      "Torna-se treinado em duas perícias; em NEX 35% sobe para veterano e em NEX 70% para expert.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
    repetivel: true,
    referenciaPagina: "Tabela 1.4",
  },
];

/** NEX dos seis marcos "Poder de especialista" da Tabela 1.4. */
export const MARCOS_PODER_ESPECIALISTA: readonly number[] = [15, 30, 45, 60, 75, 90];

/** Definição pelo slug, ou `null` quando a chave não existe no catálogo. */
export function poderEspecialistaPorChave(chave: string): PoderEspecialista | null {
  return PODERES_ESPECIALISTA.find((poder) => poder.chave === chave) ?? null;
}
