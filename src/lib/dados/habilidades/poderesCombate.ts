/**
 * Poderes de **Combatente** — catálogo de escolha, não de bônus automático.
 *
 * O Combatente recebe um poder de combatente em NEX 15%, outro em NEX 30% e um
 * a cada 15% de NEX subsequente (45%, 60%, 75% e 90%) — ver `MARCOS_COMBATENTE`
 * em `./combatente.ts`. Esses poderes **não vêm junto com o personagem**: ficam
 * disponíveis no catálogo e a pessoa escolhe quais ocupam as vagas liberadas
 * pelo NEX (ver `src/lib/regras/poderesCombate.ts`).
 *
 * Fonte dos textos: material de referência do autor, usado em modo pessoal —
 * mesma decisão registrada em `AGENTS.md` §4.2/§4.3 (projeto de fã, gratuito,
 * sem monetização e sem redistribuição do livro).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveAtributo } from "../atributos";

/** Pré-requisitos verificáveis de um poder de combatente. */
export interface RequisitosPoder {
  /** Valor mínimo de cada atributo (ex.: `{ for: 2 }`). */
  atributos?: Partial<Record<ChaveAtributo, number>>;
  /** NEX mínimo exigido pelo próprio poder (além do `nexMinimo` do catálogo). */
  nex?: number;
  /**
   * Perícias que precisam estar treinadas. `exigirTodas: false` aceita
   * qualquer uma da lista (ex.: "treinado em Luta **ou** Pontaria").
   */
  pericias?: { chaves: readonly string[]; exigirTodas: boolean };
}

/** Definição estática de um poder de combatente. */
export interface PoderCombate {
  /** Slug em snake_case sem acentos: vira `poder:<chave>`. */
  chave: string;
  nome: string;
  /** Texto do material de referência (uso pessoal). */
  descricao: string;
  /** Custo em PE quando o poder é ativado (`null` = poder passivo). */
  custoPe: number | null;
  /** NEX em que o poder pode ser escolhido. */
  nexMinimo: number;
  requisitos: RequisitosPoder;
  /** Pré-requisitos como no material (texto curto, para a interface). */
  requisitosTexto: string | null;
  /** Referência do material do autor (opcional). */
  referenciaPagina?: string | null;
}

/**
 * Os 13 poderes de combatente da lista, na ordem do material.
 *
 * Observação de transcrição: o glifo do material no meio dessas frases é o
 * **ícone de um d20**, não o número 2. Aqui ele fica como marcador de texto
 * (`{d20-}` penalidade, `{d20+}` bônus) e a interface desenha o dado — ver
 * `src/lib/utils/textoDados.ts` e `src/components/ficha/IconeD20.tsx`.
 */
export const PODERES_COMBATE: readonly PoderCombate[] = [
  {
    chave: "armamento_pesado",
    nome: "Armamento Pesado",
    descricao: "Você recebe proficiência com armas pesadas.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: { atributos: { for: 2 } },
    requisitosTexto: "Pré-requisito: For 2.",
  },
  {
    chave: "artista_marcial",
    nome: "Artista Marcial",
    descricao:
      "Seus ataques desarmados causam 1d6 pontos de dano, podem causar dano letal e se tornam ágeis. Em NEX 35%, o dano aumenta para 1d8 e, em NEX 70%, para 1d10.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "ataque_de_oportunidade",
    nome: "Ataque de Oportunidade",
    descricao:
      "Sempre que um ser sair voluntariamente de um espaço adjacente ao seu, você pode gastar uma reação e 1 PE para fazer um ataque corpo a corpo contra ele.",
    custoPe: 1,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "combater_com_duas_armas",
    nome: "Combater com Duas Armas",
    descricao:
      "Se estiver empunhando duas armas (e pelo menos uma for leve) e fizer a ação agredir, você pode fazer dois ataques, um com cada arma. Se fizer isso, sofre {d20-} em todos os testes de ataque até o seu próximo turno.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {
      atributos: { agi: 3 },
      pericias: { chaves: ["luta", "pontaria"], exigirTodas: false },
    },
    requisitosTexto: "Pré-requisitos: Agi 3, treinado em Luta ou Pontaria.",
  },
  {
    chave: "combate_defensivo",
    nome: "Combate Defensivo",
    descricao:
      "Quando usa a ação agredir, você pode combater defensivamente. Se fizer isso, até seu próximo turno, sofre {d20-} em todos os testes de ataque, mas recebe +5 na Defesa.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: { atributos: { int: 2 } },
    requisitosTexto: "Pré-requisito: Int 2.",
  },
  {
    chave: "golpe_demolidor",
    nome: "Golpe Demolidor",
    descricao:
      "Quando usa a manobra quebrar ou ataca um objeto, você pode gastar 1 PE para causar dois dados de dano extra do mesmo tipo de sua arma.",
    custoPe: 1,
    nexMinimo: 15,
    requisitos: {
      atributos: { for: 2 },
      pericias: { chaves: ["luta"], exigirTodas: true },
    },
    requisitosTexto: "Pré-requisitos: For 2, treinado em Luta.",
  },
  {
    chave: "golpe_pesado",
    nome: "Golpe Pesado",
    descricao:
      "Enquanto estiver empunhando uma arma corpo a corpo, o dano dela aumenta em mais um dado do mesmo tipo.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "incansavel",
    nome: "Incansável",
    descricao:
      "Uma vez por cena, você pode gastar 2 PE para fazer uma ação de investigação adicional, mas deve usar Força ou Agilidade como atributo-base do teste.",
    custoPe: 2,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "presteza_atletica",
    nome: "Presteza Atlética",
    descricao:
      "Quando faz um teste de facilitar a investigação, você pode gastar 1 PE para usar Força ou Agilidade no lugar do atributo-base da perícia. Se passar no teste, o próximo aliado que usar seu bônus também recebe {d20+} no teste.",
    custoPe: 1,
    nexMinimo: 15,
    requisitos: {},
    requisitosTexto: null,
  },
  {
    chave: "protecao_pesada",
    nome: "Proteção Pesada",
    descricao: "Você recebe proficiência com Proteções Pesadas.",
    custoPe: null,
    nexMinimo: 30,
    requisitos: { nex: 30 },
    requisitosTexto: "Pré-requisito: NEX 30%.",
  },
  {
    chave: "reflexos_defensivos",
    nome: "Reflexos Defensivos",
    descricao: "Você recebe +2 em Defesa e em testes de resistência.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: { atributos: { agi: 2 } },
    requisitosTexto: "Pré-requisitos: Agi 2.",
  },
  {
    chave: "saque_rapido",
    nome: "Saque Rápido",
    descricao:
      "Você pode sacar ou guardar itens como uma ação livre (em vez de ação de movimento). Além disso, caso esteja usando a regra opcional de contagem de munição, uma vez por rodada pode recarregar uma arma de disparo como uma ação livre.",
    custoPe: null,
    nexMinimo: 15,
    requisitos: { pericias: { chaves: ["iniciativa"], exigirTodas: true } },
    requisitosTexto: "Pré-requisito: treinado em Iniciativa.",
  },
  {
    chave: "segurar_o_gatilho",
    nome: "Segurar o Gatilho",
    descricao:
      "Sempre que acerta um ataque com uma arma de fogo, pode fazer outro ataque com a mesma arma contra o mesmo alvo, pagando 2 PE por cada ataque já realizado no turno. Ou seja, pode fazer o primeiro ataque extra gastando 2 PE e, se acertar, pode fazer um segundo ataque extra gastando mais 4 PE e assim por diante, até errar um ataque ou atingir o limite de seus PE por rodada.",
    custoPe: 2,
    nexMinimo: 60,
    requisitos: { nex: 60 },
    requisitosTexto: "Pré-requisito: NEX 60%.",
  },
];

/** NEX em que o Combatente escolhe um poder (15% e cada 15% depois disso). */
export const MARCOS_PODER_COMBATE: readonly number[] = [15, 30, 45, 60, 75, 90];

/** Definição pelo slug, ou `null` quando a chave não existe no catálogo. */
export function poderCombatePorChave(chave: string): PoderCombate | null {
  return PODERES_COMBATE.find((poder) => poder.chave === chave) ?? null;
}
