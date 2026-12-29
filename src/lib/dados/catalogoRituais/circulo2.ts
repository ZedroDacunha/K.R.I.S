/**
 * Catálogo de Rituais do 2º Círculo — 22 entradas.
 *
 * Esqueleto inicial: id, nome, elemento, círculo e resumo. Descrição completa,
 * parâmetros mecânicos e símbolo entram nas próximas edições incrementais.
 *
 * Sem copiar o livro: apenas estrutura mecânica e resumos curtos; nenhum texto longo do
 * livro é reproduzido.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { RitualCatalogo } from "./tipos";

export const RITUAIS_CIRCULO_2: readonly RitualCatalogo[] = [
  // Conhecimento (5)
  {
    id: "aprimorar_mente",
    nome: "Aprimorar Mente",
    elemento: "conhecimento",
    circulo: 2,
    resumo:
      "Energiza a mente do alvo, dando +1 em Intelecto ou Presença.",
    simbolo: "/rituais/simbolos/aprimorar_mente.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    descricao:
      "O alvo tem sua mente energizada por fagulhos do Conhecimento. Ele recebe +1 em Intelecto ou Presença, à escolha dele (PE, perícias treinadas ou graus de treinamento).",
    discente: {
      custoExtraPe: 3,
      descricao: "Muda o bônus para +2.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao: "Muda o bônus para +3.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "deteccao_de_ameacas",
    nome: "Detecção de Ameaças",
    elemento: "conhecimento",
    circulo: 2,
    resumo: "Detecta seres hostis e armadilhas na área.",
  },
  {
    id: "esconder_dos_olhos",
    nome: "Esconder dos Olhos",
    elemento: "conhecimento",
    circulo: 2,
    resumo:
      "Torna o usuário invisível aos olhos comuns por determinado tempo.",
  },
  {
    id: "invadir_mente",
    nome: "Invadir Mente",
    elemento: "conhecimento",
    circulo: 2,
    resumo: "Gera uma rajada mental ou se conecta telepaticamente.",
  },
  {
    id: "localizacao",
    nome: "Localização",
    elemento: "conhecimento",
    circulo: 2,
    resumo:
      "Determina em que direção está um objeto ou ser a sua escolha.",
  },

  // Energia (5)
  {
    id: "chamas_do_caos",
    nome: "Chamas do Caos",
    elemento: "energia",
    circulo: 2,
    resumo: "Controla o fogo.",
  },
  {
    id: "contencao_fantasmagorica",
    nome: "Contenção Fantasmagórica",
    elemento: "energia",
    circulo: 2,
    resumo: "Laços de energia prendem o alvo.",
  },
  {
    id: "dissonancia_acustica",
    nome: "Dissonância Acústica",
    elemento: "energia",
    circulo: 2,
    resumo: "Cria uma área em que é impossível ouvir sons.",
  },
  {
    id: "sopro_do_caos",
    nome: "Sopro do Caos",
    elemento: "energia",
    circulo: 2,
    resumo: "Move o ar de formas impossíveis.",
  },
  {
    id: "tela_de_ruido",
    nome: "Tela de Ruído",
    elemento: "energia",
    circulo: 2,
    resumo: "Cria uma película protetora que absorve dano.",
  },

  // Morte (5)
  {
    id: "desacelerar_impacto",
    nome: "Desacelerar Impacto",
    elemento: "morte",
    circulo: 2,
    resumo:
      "Diminui dano de queda e reduz o dano de projéteis à metade.",
  },
  {
    id: "eco_espiral",
    nome: "Eco Espiral",
    elemento: "morte",
    circulo: 2,
    resumo:
      "Repete o dano que o alvo sofreu ao longo das rodadas concentrando.",
  },
  {
    id: "paradoxo",
    nome: "Paradoxo",
    elemento: "morte",
    circulo: 2,
    resumo:
      "Cria uma área de tempo paradoxal, capaz de envelhecer corpo e alma.",
  },
  {
    id: "miasma_entropico",
    nome: "Miasma Entrópico",
    elemento: "morte",
    circulo: 2,
    resumo: "Nuvem tóxica enjoa e sufoca os alvos.",
  },
  {
    id: "velocidade_mortal",
    nome: "Velocidade Mortal",
    elemento: "morte",
    circulo: 2,
    resumo: "Alvo acelera no tempo, realizando ações adicionais.",
  },

  // Sangue (5)
  {
    id: "aprimorar_fisico",
    nome: "Aprimorar Físico",
    elemento: "sangue",
    circulo: 2,
    resumo:
      "Tonifica músculos e reforça ligamentos, dando +1 em Agilidade ou Força.",
    simbolo: "/rituais/simbolos/aprimorar_fisico.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    descricao:
      "O alvo tem seus músculos tonificados e seus ligamentos reforçados, recebendo +1 em Agilidade ou Força, à escolha dele.",
    discente: {
      custoExtraPe: 3,
      descricao: "Muda o bônus para +2.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao: "Muda o bônus para +3.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "descarnar",
    nome: "Descarnar",
    elemento: "sangue",
    circulo: 2,
    resumo:
      "A pele do alvo é dilacerada, abrindo cortes profundos.",
  },
  {
    id: "flagelo_de_sangue",
    nome: "Flagelo de Sangue",
    elemento: "sangue",
    circulo: 2,
    resumo: "Alvo precisa obedecer uma ordem.",
  },
  {
    id: "hemofagia",
    nome: "Hemofagia",
    elemento: "sangue",
    circulo: 2,
    resumo:
      "Absorve o sangue do alvo, causando dano e recuperando seus pontos de vida.",
  },
  {
    id: "transfusao_vital",
    nome: "Transfusão Vital",
    elemento: "sangue",
    circulo: 2,
    resumo:
      "Transferir vida do usuário para um ser, curando-o instantaneamente.",
  },

  // Medo (2)
  {
    id: "protecao_contra_rituais",
    nome: "Proteção contra Rituais",
    elemento: "medo",
    circulo: 2,
    resumo:
      "Alvo recebe resistência contra efeitos e criaturas paranormais.",
    exigeComponentes: false,
  },
  {
    id: "rejeitar_nevoa",
    nome: "Rejeitar Névoa",
    elemento: "medo",
    circulo: 2,
    resumo: "Enfraquece a conjuração de rituais.",
    exigeComponentes: false,
  },
];
