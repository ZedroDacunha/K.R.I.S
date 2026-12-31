/**
 * Catálogo de Rituais do 3º Círculo — 17 entradas.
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

export const RITUAIS_CIRCULO_3: readonly RitualCatalogo[] = [
  // Conhecimento (4)
  {
    id: "alterar_memoria",
    nome: "Alterar Memória",
    elemento: "conhecimento",
    circulo: 3,
    resumo:
      "Invade a mente do alvo e altera ou apaga suas memórias de até uma hora atrás.",
    simbolo: "/rituais/simbolos/alterar_memoria.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "instantanea",
    resistencia: "vontade",
    efeitoResistencia: "anula",
    descricao:
      "Você invade a mente do alvo e altera ou apaga suas memórias de até uma hora atrás. Se escolher alterar as memórias, você pode mudar detalhes de eventos recentes, como a identidade de alguém encontrado ou o endereço de um lugar visitado, mas não reescrever completamente esses eventos. O alvo recupera suas memórias após 1d4 dias.",
    verdadeira: {
      custoExtraPe: 4,
      descricao: "Você pode alterar ou apagar memórias de até 24 horas atrás.",
      circuloMinimo: 4,
    },
  },
  {
    id: "contato_paranormal",
    nome: "Contato Paranormal",
    elemento: "conhecimento",
    circulo: 3,
    resumo:
      "Barganha seis d6 de auxílio com a entidade de Conhecimento, ao custo de Sanidade.",
    simbolo: "/rituais/simbolos/contato_paranormal.png",
    execucao: "completa",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "Você",
    duracaoTipo: "definida",
    duracaoDetalhe: "1 dia",
    descricao:
      "Você barganha com a entidade de Conhecimento para que o auxilie durante o dia, em troca de se alimentar de sua Sanidade. Quando o ritual é conjurado, você recebe seis d6. Sempre que fizer um teste de perícia, você pode gastar um desses d6, rolá-lo e adicionar o resultado no teste. No entanto, essa ajuda tem um preço: sempre que rolar um 6 no dado, a entidade toma 2 pontos de Sanidade de você. Se você ficar sem dados ou chegar a Sanidade 0, o ritual acaba.",
    discente: {
      custoExtraPe: 4,
      descricao:
        "Muda os dados de auxílio para d8. Sempre que rolar um 8 num desses dados, a entidade toma 3 pontos de sua Sanidade.",
      circuloMinimo: 4,
    },
    verdadeira: {
      custoExtraPe: 9,
      descricao:
        "Muda os dados de auxílio para d12. Sempre que rolar um 12 num desses dados, a entidade toma 5 pontos de sua Sanidade.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "mergulho_mental",
    nome: "Mergulho Mental",
    elemento: "conhecimento",
    circulo: 3,
    resumo:
      "Se infiltra na mente do alvo para vasculhar seus pensamentos.",
  },
  {
    id: "videncia",
    nome: "Vidência",
    elemento: "conhecimento",
    circulo: 3,
    resumo: "Pode observar e ouvir um alvo à distância.",
  },

  // Energia (4)
  {
    id: "convocacao_instantanea",
    nome: "Convocação Instantânea",
    elemento: "energia",
    circulo: 3,
    resumo: "Teletransporta um objeto marcado para suas mãos.",
  },
  {
    id: "salto_fantasma",
    nome: "Salto Fantasma",
    elemento: "energia",
    circulo: 3,
    resumo:
      "Teletransporta você e outros seres para um ponto dentro do alcance.",
  },
  {
    id: "transfigurar_agua",
    nome: "Transfigurar Água",
    elemento: "energia",
    circulo: 3,
    resumo: "Água e gelo se comportam de forma caótica.",
  },
  {
    id: "transfigurar_terra",
    nome: "Transfigurar Terra",
    elemento: "energia",
    circulo: 3,
    resumo: "Rochas, lama e areia se comportam de forma caótica.",
  },

  // Morte (4)
  {
    id: "ancora_temporal",
    nome: "Âncora Temporal",
    elemento: "morte",
    circulo: 3,
    resumo:
      "Aura impede o alvo de se deslocar enquanto ele falhar no teste de Vontade.",
    simbolo: "/rituais/simbolos/ancora_temporal.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    resistencia: "vontade",
    efeitoResistencia: "parcial",
    descricao:
      "Uma aura espiralada surge sobre o alvo. No início de cada turno dele, ele deve fazer um teste de Vontade. Se falhar, não poderá se deslocar naquele turno (ele ainda pode agir, só não pode se deslocar). Se o alvo passar nesse teste dois turnos seguidos o efeito termina.",
    verdadeira: {
      custoExtraPe: 4,
      descricao: "Muda o alvo para “seres a sua escolha”.",
      circuloMinimo: 4,
    },
  },
  {
    id: "poeira_da_podridao",
    nome: "Poeira da Podridão",
    elemento: "morte",
    circulo: 3,
    resumo: "Nuvem de poeira apodrece tudo que toca.",
  },
  {
    id: "tentaculos_de_lodo",
    nome: "Tentáculos de Lodo",
    elemento: "morte",
    circulo: 3,
    resumo:
      "Tentáculos pretos atacam e agarram seres na área.",
  },
  {
    id: "zerar_entropia",
    nome: "Zerar Entropia",
    elemento: "morte",
    circulo: 3,
    resumo: "O alvo fica lento ou paralisado.",
  },

  // Sangue (4)
  {
    id: "ferver_sangue",
    nome: "Ferver Sangue",
    elemento: "sangue",
    circulo: 3,
    resumo:
      "Faz o sangue do alvo entrar em ebulição, causando dano e deixando-o fraco.",
  },
  {
    id: "forma_monstruosa",
    nome: "Forma Monstruosa",
    elemento: "sangue",
    circulo: 3,
    resumo:
      "Você assume a aparência e forma de uma criatura monstruosa.",
  },
  {
    id: "purgatorio",
    nome: "Purgatório",
    elemento: "sangue",
    circulo: 3,
    resumo:
      "Área de sangue deixa alvos vulneráveis a dano e causa dor a quem tentar sair.",
  },
  {
    id: "vomitar_pestes",
    nome: "Vomitar Pestes",
    elemento: "sangue",
    circulo: 3,
    resumo:
      "Vomita um enxame de pequenas criaturas de Sangue.",
  },

  // Medo (1)
  {
    id: "dissipar_ritual",
    nome: "Dissipar Ritual",
    elemento: "medo",
    circulo: 3,
    resumo: "Cancela os efeitos de rituais em um alvo ou área.",
    exigeComponentes: false,
  },
];
