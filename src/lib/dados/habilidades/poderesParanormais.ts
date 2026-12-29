/**
 * Poderes paranormais — catálogo escolhido por **Transcender**.
 *
 * O material lista dois poderes gerais (Aprender Ritual e Resistir a um
 * elemento) e cinco poderes de cada elemento. Para não inventar um campo de
 * escolha no JSON da ficha, cada variante de elemento tem a própria chave:
 * `aprender_ritual_morte`, `resistir_sangue` etc. Assim o poder já nasce com o
 * elemento certo, os pré-requisitos "Morte 2" contam corretamente e a ficha
 * continua em `versaoSchema: "1.0.0"` sem migração.
 *
 * A ligação com a vaga é feita em `src/lib/regras/poderesParanormais.ts`: cada
 * ocorrência de **Transcender** (de qualquer classe) libera **um** poder
 * paranormal. O poder em si fica em `ficha.habilidades` com o prefixo
 * `poder_par:`.
 *
 * Fonte dos textos: material de referência do autor, usado em modo pessoal —
 * mesma decisão registrada em `AGENTS.md` §4.2/§4.3 (projeto de fã, gratuito,
 * sem monetização e sem redistribuição do livro).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Os quatro elementos que podem receber Afinidade. */
export type ElementoPoderParanormal = "conhecimento" | "energia" | "morte" | "sangue";

/** Elemento do poder; `geral` não conta para pré-requisitos elementais. */
export type ElementoDoPoder = ElementoPoderParanormal | "geral";

/** Definição estática de um poder paranormal. */
export interface PoderParanormal {
  /** Slug em snake_case sem acentos: vira `poder_par:<chave>`. */
  chave: string;
  nome: string;
  elemento: ElementoDoPoder;
  /** Texto-base do poder, sem a linha de Afinidade. */
  descricao: string;
  /** Resumo curto para o catálogo. */
  resumo: string;
  /** Custo em PE quando ativado (`null` = passivo). */
  custoPe: number | null;
  /**
   * Pré-requisito de quantidade de **outros** poderes do elemento
   * (ex.: Morte 2 → `{ elemento: "morte", quantidade: 2 }`).
   */
  requisitoElemento?: { elemento: ElementoPoderParanormal; quantidade: number };
  /** Pré-requisitos como no material, para a interface. */
  requisitosTexto: string | null;
  /** Benefício da segunda escolha com Afinidade (`null` = não há). */
  afinidade: string | null;
  /** `true` quando o material permite escolher o mesmo poder várias vezes. */
  repetivel?: boolean;
  /** Referência do material do autor. */
  referenciaPagina: string;
}

const REFERENCIA = "Cap. 6 — Poderes paranormais";

/** Texto comum das quatro variantes de Aprender Ritual. */
const DESCRICAO_APRENDER_RITUAL =
  "Através de uma conexão com as memórias de ocultistas do passado e os segredos das entidades, você aprende e pode conjurar um ritual de 1º círculo à sua escolha. Além disso, você pode substituir um ritual que já conhece por outro. A partir de 45% de NEX, quando escolhe este poder, você aprende um ritual de até 2º círculo e, a partir de 75% de NEX, aprende um ritual de até 3º círculo. Você pode escolher este poder quantas vezes quiser, mas está sujeito ao limite de rituais conhecidos. Este poder conta como um poder do elemento do ritual escolhido.";

const RESUMO_APRENDER_RITUAL =
  "Aprende um ritual de 1º círculo (2º a partir de NEX 45%, 3º a partir de NEX 75%); repetível e conta como poder do elemento escolhido.";

const AFINIDADE_RESISTIR = "aumenta a resistência para 20.";

const TEXTO_APRENDER_RITUAL: Readonly<Record<ElementoPoderParanormal, string>> = {
  conhecimento: "Conhecimento",
  energia: "Energia",
  morte: "Morte",
  sangue: "Sangue",
};

const APRENDER_RITUAL: readonly PoderParanormal[] = (
  Object.keys(TEXTO_APRENDER_RITUAL) as ElementoPoderParanormal[]
).map((elemento) => ({
  chave: `aprender_ritual_${elemento}`,
  nome: `Aprender Ritual (${TEXTO_APRENDER_RITUAL[elemento]})`,
  elemento,
  descricao: DESCRICAO_APRENDER_RITUAL,
  resumo: RESUMO_APRENDER_RITUAL,
  custoPe: null,
  requisitosTexto: null,
  afinidade: null,
  repetivel: true,
  referenciaPagina: REFERENCIA,
}));

const RESISTIR: readonly PoderParanormal[] = (
  Object.keys(TEXTO_APRENDER_RITUAL) as ElementoPoderParanormal[]
).map((elemento) => ({
  chave: `resistir_${elemento}`,
  nome: `Resistir a ${TEXTO_APRENDER_RITUAL[elemento]}`,
  elemento,
  descricao: `Você recebe resistência 10 contra ${TEXTO_APRENDER_RITUAL[elemento]}. Este poder conta como um poder de ${TEXTO_APRENDER_RITUAL[elemento]}.`,
  resumo: `Resistência 10 contra ${TEXTO_APRENDER_RITUAL[elemento]}; conta como poder do elemento.`,
  custoPe: null,
  requisitosTexto: null,
  afinidade: AFINIDADE_RESISTIR,
  referenciaPagina: REFERENCIA,
}));

const PODERES_CONHECIMENTO: readonly PoderParanormal[] = [
  {
    chave: "expansao_de_conhecimento",
    nome: "Expansão de Conhecimento",
    elemento: "conhecimento",
    descricao:
      "Você se conecta com o Conhecimento do Outro Lado, rompendo os limites de sua compreensão. Você aprende um poder de classe que não pertença à sua classe (caso o poder possua pré-requisitos, você precisa preenchê-los).",
    resumo:
      "Aprende um poder de classe de outra classe, cumprindo os pré-requisitos dele; com Afinidade, aprende um segundo.",
    custoPe: null,
    requisitoElemento: { elemento: "conhecimento", quantidade: 1 },
    requisitosTexto: "Conhecimento 1.",
    afinidade: "você aprende um segundo poder de classe que não pertença à sua classe.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "percepcao_paranormal",
    nome: "Percepção Paranormal",
    elemento: "conhecimento",
    descricao:
      "O Conhecimento sussurra em sua mente. Em cenas de investigação, sempre que fizer um teste para procurar pistas, você pode rolar novamente um dado com resultado menor que 10. Você deve aceitar a segunda rolagem, mesmo que seja menor que a primeira.",
    resumo:
      "Em investigação, rerrola um dado menor que 10 ao procurar pistas e aceita a segunda rolagem.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "você pode rolar novamente até dois dados com resultado menor que 10.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "precognicao",
    nome: "Precognição",
    elemento: "conhecimento",
    descricao:
      "Você possui um “sexto sentido” que o avisa do perigo antes que ele aconteça. Você recebe +2 em Defesa e em testes de resistência.",
    resumo: "+2 em Defesa e testes de resistência.",
    custoPe: null,
    requisitoElemento: { elemento: "conhecimento", quantidade: 1 },
    requisitosTexto: "Conhecimento 1.",
    afinidade: "você fica imune à condição desprevenido.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "sensitivo",
    nome: "Sensitivo",
    elemento: "conhecimento",
    descricao:
      "Você consegue sentir as emoções e intenções de outros seres, como medo, raiva ou malícia, recebendo +5 em testes de Diplomacia, Intimidação e Intuição.",
    resumo: "+5 em Diplomacia, Intimidação e Intuição.",
    custoPe: null,
    requisitosTexto: null,
    afinidade:
      "em um teste oposto usando uma dessas perícias, o oponente sofre –1.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "visao_do_oculto",
    nome: "Visão do Oculto",
    elemento: "conhecimento",
    descricao:
      "Você não enxerga mais pelos olhos, mas sim pela percepção do Conhecimento em sua mente. Você recebe +5 em testes de Percepção e enxerga no escuro.",
    resumo: "+5 em Percepção e enxerga no escuro.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "você ignora camuflagem.",
    referenciaPagina: REFERENCIA,
  },
];

const PODERES_ENERGIA: readonly PoderParanormal[] = [
  {
    chave: "afortunado",
    nome: "Afortunado",
    elemento: "energia",
    descricao:
      "A Energia considera resultados medíocres entediantes. Uma vez por rolagem, você pode rolar novamente um resultado 1 em qualquer dado que não seja d20.",
    resumo: "Uma vez por rolagem, rerrola um resultado 1 em dados que não sejam d20.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "uma vez por teste, você pode rolar novamente um resultado 1 em d20.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "campo_protetor",
    nome: "Campo Protetor",
    elemento: "energia",
    descricao:
      "Você consegue gerar um campo de Energia que o protege de perigos. Quando usa a ação esquiva, você pode gastar 1 PE para receber +5 em Defesa.",
    resumo: "Ao esquivar, gasta 1 PE para +5 em Defesa.",
    custoPe: 1,
    requisitoElemento: { elemento: "energia", quantidade: 1 },
    requisitosTexto: "Energia 1.",
    afinidade:
      "ao usar este poder, também recebe +5 em Reflexo e, até o início do seu próximo turno, se passar em um teste de Reflexo que reduziria o dano à metade, não sofre dano algum.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "causalidade_fortuita",
    nome: "Causalidade Fortuita",
    elemento: "energia",
    descricao:
      "A Energia o conduz rumo a descobertas. Em cenas de investigação, a DT para procurar pistas diminui em –5 para você até você encontrar uma pista.",
    resumo: "Em investigação, –5 na DT para procurar pistas até encontrar uma.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "a DT para procurar pistas sempre diminui em –5 para você.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "golpe_de_sorte",
    nome: "Golpe de Sorte",
    elemento: "energia",
    descricao: "Seus ataques recebem +1 na margem de ameaça.",
    resumo: "+1 na margem de ameaça dos ataques.",
    custoPe: null,
    requisitoElemento: { elemento: "energia", quantidade: 1 },
    requisitosTexto: "Energia 1.",
    afinidade: "seus ataques recebem +1 no multiplicador de crítico.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "manipular_entropia",
    nome: "Manipular Entropia",
    elemento: "energia",
    descricao:
      "Nada diverte mais a Energia do que a possibilidade de um desastre ainda maior. Quando outro ser em alcance curto faz um teste de perícia, você pode gastar 2 PE para fazê-lo rolar novamente um dos dados desse teste.",
    resumo:
      "Gasta 2 PE para fazer outro ser em alcance curto rerrolar um dado de um teste de perícia.",
    custoPe: 2,
    requisitoElemento: { elemento: "energia", quantidade: 1 },
    requisitosTexto: "Energia 1.",
    afinidade: "o alvo rola novamente todos os dados que você escolher.",
    referenciaPagina: REFERENCIA,
  },
];

const PODERES_MORTE: readonly PoderParanormal[] = [
  {
    chave: "encarar_a_morte",
    nome: "Encarar a Morte",
    elemento: "morte",
    descricao:
      "Sua conexão com a Morte faz com que você não hesite em situações de perigo. Durante cenas de ação, seu limite de gasto de PE aumenta em +1 (isso não afeta a DT de seus efeitos).",
    resumo: "Em cenas de ação, +1 no limite de gasto de PE (sem alterar a DT).",
    custoPe: null,
    requisitosTexto: null,
    afinidade:
      "durante cenas de ação, seu limite de gasto de PE aumenta em +2 (para um total de +3).",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "escapar_da_morte",
    nome: "Escapar da Morte",
    elemento: "morte",
    descricao:
      "A Morte tem um interesse especial em sua caminhada. Uma vez por cena, quando receber dano que o deixaria com 0 PV, você fica com 1 PV. Não funciona em caso de dano massivo.",
    resumo: "Uma vez por cena, dano que o deixaria com 0 PV o deixa com 1 PV; não vale para dano massivo.",
    custoPe: null,
    requisitoElemento: { elemento: "morte", quantidade: 1 },
    requisitosTexto: "Morte 1.",
    afinidade:
      "em vez do normal, você evita completamente o dano. Em caso de dano massivo, você fica com 1 PV.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "potencial_aprimorado",
    nome: "Potencial Aprimorado",
    elemento: "morte",
    descricao:
      "A Morte lhe concede potencial latente de momentos roubados de outro lugar. Você recebe +1 ponto de esforço por NEX. Quando sobe de NEX, os PE que recebe por este poder aumentam de acordo. Por exemplo, se escolher este poder em NEX 30%, recebe 6 PE. Quando subir para NEX 35%, recebe +1 PE adicional, e assim por diante.",
    resumo: "+1 PE por NEX, acompanhando os aumentos de NEX.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "você recebe +1 PE adicional por NEX (para um total de +2 PE por NEX).",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "potencial_reaproveitado",
    nome: "Potencial Reaproveitado",
    elemento: "morte",
    descricao:
      "Você absorve os momentos desperdiçados de outros seres. Uma vez por rodada, quando passa num teste de resistência, você ganha 2 PE temporários cumulativos. Os pontos desaparecem no final da cena.",
    resumo:
      "Uma vez por rodada, ao passar em resistência, ganha 2 PE temporários cumulativos até o fim da cena.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "você ganha 3 PE temporários, em vez de 2.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "surto_temporal",
    nome: "Surto Temporal",
    elemento: "morte",
    descricao:
      "A sua percepção temporal se torna distorcida e espiralizada, fazendo com que a noção de passagem do tempo nunca mais seja a mesma para você. Uma vez por cena, durante seu turno, você pode gastar 3 PE para realizar uma ação padrão adicional.",
    resumo: "Uma vez por cena, gasta 3 PE para uma ação padrão adicional.",
    custoPe: 3,
    requisitoElemento: { elemento: "morte", quantidade: 2 },
    requisitosTexto: "Morte 2.",
    afinidade: "em vez de uma vez por cena, você pode usar este poder uma vez por turno.",
    referenciaPagina: REFERENCIA,
  },
];

const PODERES_SANGUE: readonly PoderParanormal[] = [
  {
    chave: "anatomia_insana",
    nome: "Anatomia Insana",
    elemento: "sangue",
    descricao:
      "O seu corpo é transfigurado e parece desenvolver um instinto próprio separado da sua consciência. Você tem 50% de chance (resultado par em 1d4) de ignorar o dano adicional de um acerto crítico ou ataque furtivo.",
    resumo:
      "50% de chance (par em 1d4) de ignorar o dano adicional de crítico ou ataque furtivo.",
    custoPe: null,
    requisitoElemento: { elemento: "sangue", quantidade: 2 },
    requisitosTexto: "Sangue 2.",
    afinidade: "você é imune aos efeitos de acertos críticos e ataques furtivos.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "arma_de_sangue",
    nome: "Arma de Sangue",
    elemento: "sangue",
    descricao:
      "O Sangue devora parte de seu corpo e se manifesta como parte de você. Você pode gastar uma ação de movimento e 2 PE para produzir garras, chifres ou uma lâmina de sangue cristalizado que brota de seu antebraço. Qualquer que seja sua escolha, é considerada uma arma simples, corpo a corpo e leve, que você não precisa empunhar e causa 1d6 pontos de dano de Sangue. Uma vez por turno, quando você usa a ação agredir, pode gastar 1 PE para fazer um ataque adicional com essa arma. A arma dura até o final da cena, e então se desfaz numa poça de sangue coagulado.",
    resumo:
      "2 PE e ação de movimento criam arma simples leve de 1d6 de Sangue; 1 PE para um ataque adicional por turno.",
    custoPe: 2,
    requisitosTexto: null,
    afinidade:
      "a arma se torna parte permanente de você e causa 1d10 pontos de dano de Sangue.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "sangue_de_ferro",
    nome: "Sangue de Ferro",
    elemento: "sangue",
    descricao:
      "O seu sangue flui de forma paranormal e agressiva, concedendo vigor não natural. Você recebe +2 pontos de vida por NEX. Quando sobe de NEX, os PV que recebe por este poder aumentam de acordo. Por exemplo, se escolher este poder em NEX 50%, recebe 20 PV. Quando subir para NEX 55%, recebe +2 PV, e assim por diante.",
    resumo: "+2 PV por NEX, acompanhando os aumentos de NEX.",
    custoPe: null,
    requisitosTexto: null,
    afinidade: "você recebe +5 em Fortitude e se torna imune a venenos e doenças.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "sangue_fervente",
    nome: "Sangue Fervente",
    elemento: "sangue",
    descricao:
      "A intensidade da dor desperta em você sentimentos bestiais e prazerosos que você nem imaginava que existiam. Enquanto estiver machucado, você recebe +1 em Agilidade ou Força, à sua escolha (escolha sempre que este efeito for ativado).",
    resumo: "Enquanto machucado, +1 em Agilidade ou Força, à escolha a cada ativação.",
    custoPe: null,
    requisitoElemento: { elemento: "sangue", quantidade: 2 },
    requisitosTexto: "Sangue 2.",
    afinidade: "o bônus em Agilidade ou Força aumenta para +2.",
    referenciaPagina: REFERENCIA,
  },
  {
    chave: "sangue_vivo",
    nome: "Sangue Vivo",
    elemento: "sangue",
    descricao:
      "A carnificina não pode parar, o Sangue precisa continuar fluindo. Na primeira vez que ficar machucado durante uma cena, você recebe cura acelerada 2 (veja a página 179). Esse efeito nunca cura você acima da metade dos PV máximos (ou seja, você nunca deixa de estar machucado) e termina no fim da cena ou caso você perca a condição machucado.",
    resumo:
      "Ao ficar machucado pela primeira vez na cena, cura acelerada 2 até a metade dos PV, até o fim da cena.",
    custoPe: null,
    requisitoElemento: { elemento: "sangue", quantidade: 1 },
    requisitosTexto: "Sangue 1.",
    afinidade: "a cura acelerada aumenta para 5.",
    referenciaPagina: REFERENCIA,
  },
];

/** Catálogo completo, na ordem do material: gerais, K, E, M, S. */
export const PODERES_PARANORMAIS: readonly PoderParanormal[] = [
  ...APRENDER_RITUAL,
  ...RESISTIR,
  ...PODERES_CONHECIMENTO,
  ...PODERES_ENERGIA,
  ...PODERES_MORTE,
  ...PODERES_SANGUE,
];

/** Poder pela chave (`null` quando não existe). */
export function poderParanormalPorChave(chave: string): PoderParanormal | null {
  return PODERES_PARANORMAIS.find((poder) => poder.chave === chave) ?? null;
}

/** Rótulo do elemento para a interface. */
export const ROTULO_ELEMENTO_PODER: Readonly<Record<ElementoDoPoder, string>> = {
  geral: "Geral",
  conhecimento: "Conhecimento",
  energia: "Energia",
  morte: "Morte",
  sangue: "Sangue",
};
