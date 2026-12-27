/**
 * Trilhas de **Ocultista** (material de referência do autor, pp. 34–35).
 *
 * **Transcrição, não invenção.** Cada trilha traz a descrição e os quatro
 * poderes em NEX 10%, 40%, 65% e 99%. O que mudou foi só a hifenização
 * quebrada pela coluna do PDF (`con jurador` → `conjurador`, `resisti dos` →
 * `resistidos`, `arma zena` → `armazena`, `gri mório` → `grimório`,
 * `re cebe` → `recebe`, `re siliência` → `resiliência`, `ex trair` → `extrair`,
 * `resis tência` → `resistência`, `capaci dades` → `capacidades`,
 * `gas tar` → `gastar`, `tempo rários` → `temporários`, `para normais` →
 * `paranormais`, `exem plo` → `exemplo`) e a remoção da marca d'água de
 * e-mail que caiu no meio da trilha Flagelador.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Trilha } from "./trilhas";

/** As cinco trilhas de Ocultista. */
export const TRILHAS_OCULTISTA: readonly Trilha[] = [
  {
    chave: "conduite",
    nome: "Conduíte",
    classe: "ocultista",
    descricao:
      "Você domina os aspectos fundamentais da conjuração de rituais e é capaz de aumentar o alcance e velocidade de suas conjurações. Conforme sua conexão com as entidades paranormais aumenta você se torna capaz de interferir com os rituais de outros ocultistas.",
    referenciaPagina: "pp. 34–35",
    poderes: [
      {
        nex: 10,
        nome: "Ampliar Ritual",
        custoPe: 2,
        descricao:
          "Quando lança um ritual, você pode gastar +2 PE para aumentar seu alcance em um passo (de curto para médio, de médio para longo ou de longo para extremo) ou dobrar sua área de efeito.",
      },
      {
        nex: 40,
        nome: "Acelerar Ritual",
        custoPe: 4,
        descricao:
          "Uma vez por rodada, você pode aumentar o custo de um ritual em 4 PE para conjurá-lo como uma ação livre.",
      },
      {
        nex: 65,
        nome: "Anular Ritual",
        custoPe: null,
        descricao:
          "Quando for alvo de um ritual, você pode gastar uma quantidade de PE igual ao custo pago por esse ritual e fazer um teste oposto de Ocultismo contra o conjurador. Se vencer, você anula o ritual, cancelando todos os seus efeitos.",
      },
      {
        nex: 99,
        nome: "Canalizar o Medo",
        custoPe: null,
        descricao: "Você aprende o ritual Canalizar o Medo.",
      },
    ],
  },
  {
    chave: "flagelador",
    nome: "Flagelador",
    classe: "ocultista",
    descricao:
      "Dor é um poderoso catalisador paranormal e você aprendeu a transformá-la em poder para seus rituais. Quando se torna especialmente poderoso, consegue usar a dor e o sofrimento de seus inimigos como instrumento de seus rituais ocultistas.",
    referenciaPagina: "pp. 34–35",
    poderes: [
      {
        nex: 10,
        nome: "Poder do Flagelo",
        custoPe: null,
        descricao:
          "Ao conjurar um ritual, você pode gastar seus próprios pontos de vida para pagar o custo em pontos de esforço, à taxa de 2 PV por PE pago. Pontos de vida gastos dessa forma só podem ser recuperados com descanso.",
      },
      {
        nex: 40,
        nome: "Abraçar a Dor",
        custoPe: 2,
        descricao:
          "Sempre que sofrer dano não paranormal, você pode gastar uma reação e 2 PE para reduzir esse dano à metade.",
      },
      {
        nex: 65,
        nome: "Absorver Agonia",
        custoPe: null,
        descricao:
          "Sempre que reduz um ou mais inimigos a 0 PV com um ritual, você recebe uma quantidade de PE temporários igual ao círculo do ritual utilizado. Por exemplo, se ativar esse poder com um ritual de 2º círculo, receberá 2 PE.",
      },
      {
        nex: 99,
        nome: "Medo Tangível",
        custoPe: null,
        descricao: "Você aprende o ritual Medo Tangível.",
      },
    ],
  },
  {
    chave: "graduado",
    nome: "Graduado",
    classe: "ocultista",
    descricao:
      "Você foca seus estudos em se tornar um conjurador versátil e poderoso, conhecendo mais rituais que os outros ocultistas e sendo capaz de torná-los mais difíceis de serem resistidos. Seu objetivo é desvendar e dominar os segredos do Outro Lado, custe o que custar.",
    referenciaPagina: "pp. 34–35",
    poderes: [
      {
        nex: 10,
        nome: "Saber Ampliado",
        custoPe: null,
        descricao:
          "Você aprende um ritual de 1º círculo. Toda vez que ganha acesso a um novo círculo, aprende um ritual adicional daquele círculo. Esses rituais não contam no seu limite de rituais.",
      },
      {
        nex: 40,
        nome: "Grimório Ritualístico",
        custoPe: null,
        descricao:
          "Você cria um grimório especial, que armazena rituais que sua mente não seria capaz de guardar. Você aprende uma quantidade de rituais de 1º ou 2º círculos igual ao seu Intelecto. Quando ganha acesso a um novo círculo, pode incluir um novo ritual desse círculo em seu grimório. Esses rituais não contam em seu limite de rituais conhecidos. Para conjurar um ritual armazenado em seu grimório, você precisa antes empunhar o grimório e gastar uma ação completa o folheando para relembrar o ritual. O grimório ocupa 1 espaço em seu inventário. Se perdê-lo, você pode replicá-lo com duas ações de interlúdio.",
      },
      {
        nex: 65,
        nome: "Rituais Eficientes",
        custoPe: null,
        descricao: "A DT para resistir a todos os seus rituais aumenta em +5.",
      },
      {
        nex: 99,
        nome: "Conhecendo o Medo",
        custoPe: null,
        descricao: "Você aprende o ritual Conhecendo o Medo.",
      },
    ],
  },
  {
    chave: "intuitivo",
    nome: "Intuitivo",
    classe: "ocultista",
    descricao:
      "Assim como combatentes treinam seus corpos para resistir a traumas físicos, você preparou sua mente para resistir aos efeitos do Outro Lado. Seu foco e força de vontade fazem com que você expanda os limites de suas capacidades paranormais.",
    referenciaPagina: "pp. 34–35",
    poderes: [
      {
        nex: 10,
        nome: "Mente Sã",
        custoPe: null,
        descricao:
          "Você compreende melhor as entidades do Outro Lado, e passa a ser menos abalado por seus efeitos. Você recebe resistência paranormal +5 (+5 em testes de resistência contra efeitos paranormais).",
      },
      {
        nex: 40,
        nome: "Presença Poderosa",
        custoPe: null,
        descricao:
          "Sua resiliência mental faz com que você possa extrair mais do Outro Lado. Você adiciona sua Presença ao seu limite de PE por turno, mas apenas para conjurar rituais (não para DT).",
      },
      {
        nex: 65,
        nome: "Inabalável",
        custoPe: null,
        descricao:
          "Você recebe resistência a dano mental e paranormal 10. Além disso, quando é alvo de um efeito paranormal que permite um teste de Vontade para reduzir o dano à metade, você não sofre dano algum se passar.",
      },
      {
        nex: 99,
        nome: "Presença do Medo",
        custoPe: null,
        descricao: "Você aprende o ritual Presença do Medo.",
      },
    ],
  },
  {
    chave: "lamina-paranormal",
    nome: "Lâmina Paranormal",
    classe: "ocultista",
    descricao:
      "Alguns ocultistas preferem ficar fechados em suas bibliotecas estudando livros e rituais. Outros preferem investigar fenômenos paranormais em sua fonte. Já você, prefere usar o paranormal como uma arma. Você aprendeu e dominou técnicas de luta mesclando suas habilidades de conjuração com suas capacidades de combate.",
    referenciaPagina: "pp. 34–35",
    poderes: [
      {
        nex: 10,
        nome: "Lâmina Maldita",
        custoPe: null,
        descricao:
          "Você aprende o ritual Amaldiçoar Arma. Se já o conhece, seu custo é reduzido em –1 PE. Além disso, quando conjura esse ritual, você pode usar Ocultismo, em vez de Luta ou Pontaria, para testes de ataque com a arma amaldiçoada.",
      },
      {
        nex: 40,
        nome: "Gladiador Paranormal",
        custoPe: null,
        descricao:
          "Sempre que acerta um ataque corpo a corpo em um inimigo, você recebe 2 PE temporários. Você pode ganhar um máximo de PE temporários por cena igual ao seu limite de PE. PE temporários desaparecem no final da cena.",
      },
      {
        nex: 65,
        nome: "Conjuração Marcial",
        custoPe: 2,
        descricao:
          "Uma vez por rodada, quando você lança um ritual com execução de uma ação padrão, pode gastar 2 PE para fazer um ataque corpo a corpo como uma ação livre.",
      },
      {
        nex: 99,
        nome: "Lâmina do Medo",
        custoPe: null,
        descricao: "Você aprende o ritual Lâmina do Medo.",
      },
    ],
  },
];
