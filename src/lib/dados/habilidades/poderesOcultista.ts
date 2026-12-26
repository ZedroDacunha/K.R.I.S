/**
 * Poderes de **Ocultista** — catálogo de escolha, não de bônus automático.
 *
 * O Ocultista recebe um poder de ocultista em NEX 15%, outro em NEX 30% e um a
 * cada 15% de NEX subsequente (45%, 60%, 75% e 90%) — os seis marcos "Poder de
 * ocultista" de `MARCOS_OCULTISTA` em `./ocultista.ts` (Tabela 1.5). Como no
 * Combatente e no Especialista, esses poderes **não entram sozinhos** na ficha:
 * ficam no catálogo e a pessoa escolhe quais ocupam as vagas (ver
 * `src/lib/regras/poderesOcultista.ts`).
 *
 * Limite com as habilidades prontas: `Camuflar Ocultismo`, `Criar Selo` e
 * `Envolto em Mistério` são **habilidades de classe** (vêm com o Ocultista,
 * junto de `Escolhido pelo Outro Lado`) e vivem em `./ocultista.ts`. A lista
 * abaixo começa em `Especialista em Elemento`, que é poder escolhido — é dela
 * que `Mestre em Elemento` cobra pré-requisito.
 *
 * Fonte dos textos: material de referência do autor, usado em modo pessoal —
 * mesma decisão registrada em `AGENTS.md` §4.2/§4.3 (projeto de fã, gratuito,
 * sem monetização e sem redistribuição do livro).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { RequisitosPoder } from "./poderesCombate";

/** Definição estática de um poder de ocultista. */
export interface PoderOcultista {
  /** Slug em snake_case sem acentos: vira `poder_ocu:<chave>`. */
  chave: string;
  nome: string;
  /** Texto do material de referência (uso pessoal). */
  descricao: string;
  /** Resumo curto para o catálogo. */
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

/** NEX dos seis marcos "Poder de ocultista" da Tabela 1.5. */
export const MARCOS_PODER_OCULTISTA: readonly number[] = [15, 30, 45, 60, 75, 90];

/**
 * Os 13 poderes de ocultista da lista, na ordem do material.
 *
 * `Transcender` e `Treinamento em Perícia` também existem nas listas do
 * Combatente e do Especialista: aqui são definições próprias, com id próprio
 * (`poder_ocu:`), para a vaga de ocultista não se confundir com as outras.
 */
export const PODERES_OCULTISTA: readonly PoderOcultista[] = [
  {
    chave: "especialista_em_elemento",
    nome: "Especialista em Elemento",
    descricao: "Escolha um elemento. A DT para resistir aos seus rituais desse elemento aumenta em +2.",
    resumo: "Escolhe um elemento; a DT para resistir aos rituais dele aumenta em +2.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "ferramentas_paranormais",
    nome: "Ferramentas Paranormais",
    descricao:
      "Você reduz a categoria de um item paranormal em I e pode ativar itens paranormais sem pagar seu custo em PE.",
    resumo: "Reduz em I a categoria de um item paranormal e ativa itens paranormais sem pagar PE.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "guiado_pelo_paranormal",
    nome: "Guiado pelo Paranormal",
    descricao: "Uma vez por cena, você pode gastar 2 PE para fazer uma ação de investigação adicional.",
    resumo: "Uma vez por cena, gasta 2 PE para uma ação de investigação adicional.",
    custoPe: 2,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "identificacao_paranormal",
    nome: "Identificação Paranormal",
    descricao:
      "Você recebe +10 em testes de Ocultismo para identificar criaturas, objetos ou rituais.",
    resumo: "+10 em Ocultismo para identificar criaturas, objetos ou rituais.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "improvisar_componentes",
    nome: "Improvisar Componentes",
    descricao:
      "Uma vez por cena, você pode gastar uma ação completa para fazer um teste de Investigação (DT 15). Se passar, encontra objetos que podem servir como componentes ritualísticos de um elemento à sua escolha. O mestre define se é possível usar esse poder na cena atual.",
    resumo:
      "Uma vez por cena, ação completa e Investigação (DT 15) para achar componentes ritualísticos de um elemento.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "intuicao_paranormal",
    nome: "Intuição Paranormal",
    descricao:
      "Sempre que usa a ação facilitar investigação, você soma seu Intelecto ou Presença no teste (à sua escolha).",
    resumo: "Na ação facilitar investigação, soma Intelecto ou Presença no teste (à escolha).",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "ritual_potente",
    nome: "Ritual Potente",
    descricao:
      "Você soma seu Intelecto nas rolagens de dano ou nos efeitos de cura de seus rituais.",
    resumo: "Soma Intelecto nas rolagens de dano ou nos efeitos de cura dos rituais.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: { atributos: { int: 2 } },
    requisitosTexto: "Int 2.",
  },
  {
    chave: "ritual_predileto",
    nome: "Ritual Predileto",
    descricao:
      "Escolha um ritual que você conhece. Você reduz em –1 PE o custo do ritual. Essa redução se acumula com reduções fornecidas por outras fontes.",
    resumo: "Escolhe um ritual conhecido e reduz o custo dele em –1 PE, acumulando com outras reduções.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "tatuagem_ritualistica",
    nome: "Tatuagem Ritualística",
    descricao:
      "Símbolos marcados em sua pele reduzem em –1 PE o custo de rituais de alcance pessoal que têm você como alvo.",
    resumo: "–1 PE no custo de rituais de alcance pessoal que têm você como alvo.",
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
    resumo:
      "Recebe um poder paranormal à escolha, sem ganhar Sanidade neste aumento de NEX. Repetível.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
    repetivel: true,
    referenciaPagina: "Cap. 6 — Poderes paranormais",
  },
  {
    chave: "treinamento_em_pericia",
    nome: "Treinamento em Perícia",
    descricao:
      "Escolha duas perícias. Você se torna treinado nessas perícias. A partir de NEX 35%, você pode escolher perícias nas quais já é treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para se tornar expert. Você pode escolher este poder várias vezes.",
    resumo:
      "Treinado em duas perícias; NEX 35% sobe para veterano e NEX 70% para expert. Repetível.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
    repetivel: true,
  },
  {
    chave: "mestre_em_elemento",
    nome: "Mestre em Elemento",
    descricao: "Escolha um elemento. O custo para lançar rituais desse elemento diminui em –1 PE.",
    resumo: "Rituais do elemento escolhido custam –1 PE.",
    custoPe: null,
    nexMinimo: 45,
    requisitos: { nex: 45, poderes: ["especialista_em_elemento"] },
    requisitosTexto: "Especialista em Elemento no elemento escolhido, NEX 45%.",
  },
  {
    chave: "fluxo_de_poder",
    nome: "Fluxo de Poder",
    descricao:
      "Você pode manter dois efeitos sustentados de rituais ativos ao mesmo tempo com apenas uma ação livre, pagando o custo de cada efeito separadamente.",
    resumo:
      "Mantém dois efeitos sustentados de rituais ao mesmo tempo com uma ação livre, pagando cada custo.",
    custoPe: null,
    nexMinimo: 60,
    requisitos: { nex: 60 },
    requisitosTexto: "NEX 60%.",
  },
];

/** Poder pela chave (`null` quando não existe). */
export function poderOcultistaPorChave(chave: string): PoderOcultista | null {
  return PODERES_OCULTISTA.find((poder) => poder.chave === chave) ?? null;
}
