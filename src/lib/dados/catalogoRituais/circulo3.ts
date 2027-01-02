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
    simbolo: "/rituais/simbolos/convocacao_instantanea.png",
    execucao: "padrao",
    alcance: "ilimitado",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 objeto de até 2 espaços",
    duracaoTipo: "instantanea",
    resistencia: "vontade",
    efeitoResistencia: "anula",
    descricao:
      "Você invoca um objeto de qualquer lugar para sua mão. O item deve ter sido previamente preparado com o símbolo do ritual e pode ocupar no máximo 2 espaços. Se o objeto estiver sendo empunhado por outra pessoa, ela pode fazer um teste de Vontade para negar o efeito, mas você saberá onde o objeto está e quem o está carregando (ou sua aparência, caso não conheça a pessoa). Por até 1h depois da convocação, você pode gastar uma ação de movimento para enviar o objeto de volta para o local em que ele estava antes.",
    discente: {
      custoExtraPe: 4,
      descricao: "Muda o alvo para um objeto de até 10 espaços.",
    },
    verdadeira: {
      custoExtraPe: 9,
      descricao:
        "Muda o alvo para “1 recipiente Médio (como uma mala ou caixote), com itens que somem até 10 espaços” e a duração para “permanente”. Em vez do normal, você encanta o recipiente para mantê-lo escondido no Outro Lado. Você pode convocar o recipiente para um espaço livre adjacente, ou de volta para o esconderijo paranormal, com uma ação padrão. Para isso, você deve ter em mãos uma miniatura do objeto, que funciona como um utensílio de categoria II. Quando conjura esta versão do ritual, você perde 1 PE permanentemente.",
    },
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
    simbolo: "/rituais/simbolos/ferver_sangue.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "sustentada",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "4d8",
    descricao:
      "O sangue do alvo aquece até entrar em ebulição. Quando o ritual é conjurado, e no início de cada turno do alvo, ele deve fazer um teste de Fortitude. Se falhar, sofre 4d8 pontos de dano de Sangue e fica fraco; se passar, sofre metade do dano e não fica fraco nesta rodada. Se o alvo passar nesse teste dois turnos seguidos o efeito termina.",
    verdadeira: {
      custoExtraPe: 4,
      descricao: "Muda o alvo para “seres escolhidos”.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "forma_monstruosa",
    nome: "Forma Monstruosa",
    elemento: "sangue",
    circulo: 3,
    resumo:
      "Corpo se transforma em criatura de Sangue, com +5 em ataque e 30 PV temporários.",
    simbolo: "/rituais/simbolos/forma_monstruosa.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "você",
    duracaoTipo: "cena",
    resistencia: "fortitude",
    efeitoResistencia: "nenhum",
    descricao:
      "Seu corpo se transforma, assumindo uma forma que combina suas características com as de uma criatura de Sangue; suas roupas e proteção se mesclam à sua carne, transformando-se em uma couraça, e quaisquer objetos em suas mãos se fundem aos seus braços, transformando-se em garras pontiagudas. Seu equipamento fica inacessível, mas seus bônus se mantém. Seu tamanho muda para Grande e você recebe +5 em testes de ataque e rolagens de dano corpo a corpo e 30 PV temporários. Enquanto estiver transformado, sua mente é tomada por fúria selvagem; você não pode falar nem conjurar rituais e a cada rodada deve atacar o ser mais próximo possível. Se não houver um ser que possa atacar, deve se deslocar em direção ao ser mais próximo da melhor forma possível. Se o ser mais próximo for um aliado, você pode fazer um teste de Vontade (DT do ritual). Se passar, neste turno você pode escolher qual ser atacar.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Além do normal, você recebe imunidade a atordoamento, fadiga, sangramento, sono e veneno.",
    },
    verdadeira: {
      custoExtraPe: 9,
      descricao:
        "Muda os bônus em testes de ataque e rolagens de dano para +10 e os PV temporários para 50.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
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
    resumo: "Anula os efeitos de rituais ativos em um alvo ou área.",
    simbolo: "/rituais/simbolos/dissipar_ritual.png",
    execucao: "padrao",
    alcance: "medio",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser ou objeto, ou esfera com 3m de raio",
    duracaoTipo: "instantanea",
    resistencia: "vontade",
    efeitoResistencia: "anula",
    exigeComponentes: false,
    descricao:
      "Você dissipa rituais ativos dentro do alcance, como se a duração deles tivesse expirado, anulando seus efeitos atuais. Para isso, faz um teste de Ocultismo e anula quaisquer rituais ativos no alvo ou na área cujo DT seja igual ou menor ao resultado obtido. Efeitos de rituais instantâneos que já se concretizaram não podem ser dissipados. Você também pode conjurar o ritual sobre um item amaldiçoado, convertendo-o temporariamente em um item mundano, sem seus poderes, por um dia. Se o item estiver em posse de alguém, o usuário pode fazer um teste de Vontade para negar esse efeito.",
  },
];
