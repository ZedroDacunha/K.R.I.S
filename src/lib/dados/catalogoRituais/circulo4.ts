/**
 * Catálogo de Rituais do 4º Círculo — 17 entradas.
 *
 * Os cinco rituais de Medo exigem um poder de trilha específico e já trazem
 * `requisitoTrilha` preenchido. O restante dos campos mecânicos e as descrições
 * completas entram nas edições incrementais.
 *
 * Sem copiar o livro: apenas estrutura mecânica e resumos curtos; nenhum texto longo do
 * livro é reproduzido.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { RitualCatalogo } from "./tipos";

export const RITUAIS_CIRCULO_4: readonly RitualCatalogo[] = [
  // Conhecimento (3)
  {
    id: "controle_mental",
    nome: "Controle Mental",
    elemento: "conhecimento",
    circulo: 4,
    resumo:
      "Faz com que a mente da vítima seja controlada por outra pessoa.",
    simbolo: "/rituais/simbolos/controle_mental.png",
    execucao: "padrao",
    alcance: "medio",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa ou animal",
    duracaoTipo: "sustentada",
    resistencia: "vontade",
    efeitoResistencia: "parcial",
    descricao:
      "Você domina a mente do alvo, que obedece a todos os seus comandos, exceto ordens suicidas. Um alvo tem direito a um teste de Vontade no final de cada um de seus turnos para se livrar do efeito. Alvos que passarem no teste ficam pasmos por 1 rodada (apenas uma vez por cena).",
    discente: {
      custoExtraPe: 5,
      descricao: "Muda o alvo para até cinco pessoas ou animais.",
    },
    verdadeira: {
      custoExtraPe: 10,
      descricao: "Muda o alvo para até dez pessoas ou animais.",
      exigeAfinidade: true,
    },
  },
  {
    id: "inexistir",
    nome: "Inexistir",
    elemento: "conhecimento",
    circulo: 4,
    resumo:
      "Você toca um alvo e o apaga completamente da existência.",
  },
  {
    id: "possessao",
    nome: "Possessão",
    elemento: "conhecimento",
    circulo: 4,
    resumo: "Transfere sua consciência para o corpo do alvo.",
  },

  // Energia (3)
  {
    id: "alterar_destino",
    nome: "Alterar Destino",
    elemento: "energia",
    circulo: 4,
    resumo:
      "Vislumbra o futuro próximo e recebe +15 em um teste de resistência ou na Defesa.",
    simbolo: "/rituais/simbolos/alterar_destino.png",
    execucao: "reacao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "Você",
    duracaoTipo: "instantanea",
    descricao:
      "Você vislumbra seu futuro próximo, analisando milhões de possibilidades e escolhendo a melhor. Você recebe +15 em um teste de resistência ou na Defesa contra um ataque.",
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para curto e o alvo para um aliado à sua escolha.",
    },
  },
  {
    id: "deflagracao_de_energia",
    nome: "Deflagração de Energia",
    elemento: "energia",
    circulo: 4,
    resumo:
      "Explosão de energia bruta causa dano e afeta itens amaldiçoados.",
    simbolo: "/rituais/simbolos/deflagracao_de_energia.png",
    execucao: "completa",
    alcance: "pessoal",
    tipoEfeito: "area",
    formatoArea: "esfera",
    alvoAreaEfeito: "explosão de 15m de raio",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "3d10x10",
    descricao:
      "Você acumula uma quantidade imensa de Energia e então a libera em uma explosão intensa, como uma estrela em plena terra. Todos na área sofrem 3d10x10 pontos de dano de Energia e todos os itens tecnológicos (armas de fogo, acessórios e utensílios) param de funcionar (em termos de regras, estão quebrados). Você não é afetado pela explosão. Alvos que passem no teste de Fortitude sofrem metade do dano e seus itens voltam a funcionar após 1d4 rodadas.",
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Afeta apenas alvos à sua escolha.",
    },
  },
  {
    id: "teletransporte",
    nome: "Teletransporte",
    elemento: "energia",
    circulo: 4,
    resumo: "Teletransporta você e outros seres.",
  },

  // Morte (3)
  {
    id: "convocar_o_algoz",
    nome: "Convocar o Algoz",
    elemento: "morte",
    circulo: 4,
    resumo:
      "Conjura o maior medo do alvo, que irá persegui-lo e tentar matá-lo.",
    simbolo: "/rituais/simbolos/convocar_o_algoz.png",
    execucao: "padrao",
    alcance: "curto",
    alcanceDetalhe: "1,5m",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "sustentada",
    resistencia: "vontade",
    efeitoResistencia: "parcial",
    // A Fortitude parcial só é aplicada quando o algoz termina o turno adjacente;
    // o campo único de resistência do app registra a Vontade, e o texto do efeito
    // preserva a segunda perícia.
    expressaoDano: "6d6",
    descricao:
      "Usando os medos subconscientes do alvo, você manipula a espiral da Morte para criar uma imagem daquilo que ele mais teme. Apenas a própria vítima vê o algoz com nitidez; outros seres presentes (incluindo você) enxergam apenas um vulto sombrio. O algoz surge adjacente a você. No fim de cada turno seu, ele flutua 12m em direção à vítima. Se o algoz terminar o turno em alcance curto da vítima, ela deve fazer um teste de Vontade; se falhar, ficará abalada. Se o algoz terminar o turno adjacente à vítima, ela deve fazer um teste de Fortitude. Se falhar, sofre um colapso e fica com 0 PV. Se passar, sofre 6d6 pontos de dano de Morte (este dano não pode reduzir o alvo a menos de 1 PV). O algoz persegue o alvo implacavelmente, mesmo além do alcance do ritual. Ele é incorpóreo e imune a dano e só desaparece se deixar o alvo morrendo ou se for dissipado.",
  },
  {
    id: "distorcao_temporal",
    nome: "Distorção Temporal",
    elemento: "morte",
    circulo: 4,
    resumo:
      "Cria um bolsão temporal de 3 rodadas ao seu redor, isolando-o de deslocamento e interações.",
    simbolo: "/rituais/simbolos/distorcao_temporal.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "Você",
    duracaoTipo: "definida",
    duracaoDetalhe: "3 rodadas",
    descricao:
      "Este ritual distorce o fluxo de tempo em relação a você, criando um pequeno bolsão temporal que dura 3 rodadas. Durante este tempo, você pode agir, mas não pode se deslocar do lugar nem interagir com seres e objetos. Da mesma forma, efeitos contínuos não o afetam, e quaisquer efeitos que você iniciar não afetarão a área ao seu redor. Efeitos de área com duração maior que este efeito vão agir normalmente quando o bolsão temporal acabar.",
  },
  {
    id: "fim_inevitavel",
    nome: "Fim Inevitável",
    elemento: "morte",
    circulo: 4,
    resumo: "Abre uma ruptura no espaço que suga tudo ao redor.",
    simbolo: "/rituais/simbolos/fim_inevitavel.png",
    execucao: "completa",
    alcance: "extremo",
    tipoEfeito: "area",
    formatoArea: "esfera",
    alvoAreaEfeito: "buraco negro com 1,5m de diâmetro",
    duracaoTipo: "definida",
    duracaoDetalhe: "4 rodadas",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "100",
    descricao:
      "Você cria um vácuo em um espaço desocupado à sua escolha. No início de cada um de seus quatro turnos seguintes, todos os seres a até 90m do vácuo, incluindo você, devem fazer um teste de Fortitude. Em caso de falha, ficam caídas e são puxados 30m na direção do vácuo. Objetos soltos também são puxados. Seres podem gastar uma ação de movimento para se segurar em algum objeto fixo, recebendo +5 em seus testes de resistência. Seres e objetos que iniciem seu turno tocando o vácuo temporal sofrem 100 pontos de dano de Morte por rodada.",
    discente: {
      custoExtraPe: 5,
      descricao:
        "Muda a duração para “5 rodadas” e o efeito para que você não seja afetado.",
      exigeAfinidade: true,
    },
    verdadeira: {
      custoExtraPe: 10,
      descricao:
        "Muda a duração para “6 rodadas” e o efeito para que seres escolhidos dentro do alcance não sejam afetados.",
      exigeAfinidade: true,
    },
  },

  // Sangue (3)
  {
    id: "capturar_o_coracao",
    nome: "Capturar o Coração",
    elemento: "sangue",
    circulo: 4,
    resumo:
      "Desperta uma paixão obcecada no alvo, que passa a ajudá-lo a todo custo.",
    simbolo: "/rituais/simbolos/capturar_o_coracao.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "cena",
    resistencia: "vontade",
    efeitoResistencia: "parcial",
    descricao:
      "Você desperta uma paixão doentia e obcecada por você no alvo, que passa a querer agradá-lo a todo custo, mesmo que para isso precise ficar contra seus amigos. No início de cada turno do alvo ele deve fazer um teste de Vontade. Se falhar, age de forma a ajudá-lo na melhor de suas capacidades naquele turno. Se o alvo passar nesse teste dois turnos seguidos o efeito termina.",
  },
  {
    id: "involucro_de_carne",
    nome: "Invólucro de Carne",
    elemento: "sangue",
    circulo: 4,
    resumo:
      "Cria um clone de carne e sangue com as mesmas estatísticas do alvo.",
  },
  {
    id: "vinculo_de_sangue",
    nome: "Vínculo de Sangue",
    elemento: "sangue",
    circulo: 4,
    resumo: "Alvo sofre todo dano que você sofrer.",
  },

  // Medo (5) — cada um exige um poder de trilha de Ocultista.
  {
    id: "canalizar_o_medo",
    nome: "Canalizar o Medo",
    elemento: "medo",
    circulo: 4,
    resumo:
      "Transfere um ritual de até 3º círculo para o alvo conjurar uma vez sem custo em PE.",
    requisitoTrilha: "Conduíte",
    exigeComponentes: false,
    simbolo: "/rituais/simbolos/canalizar_o_medo.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "permanente",
    duracaoDetalhe: "até ser descarregada",
    descricao:
      "Você transfere parte de seu poder para outra pessoa. Escolha um ritual de até 3º círculo que você conheça; o alvo pode conjurar este ritual em sua forma básica uma vez, sem pagar seu custo em PE (mas pode usar formas avançadas gastando seus próprios PE para isso). Até o ritual transferido ser conjurado, seus PE máximos diminuem em um valor igual ao custo dele.",
  },
  {
    id: "conhecendo_o_medo",
    nome: "Conhecendo o Medo",
    elemento: "medo",
    circulo: 4,
    resumo:
      "Reduz a Sanidade do alvo a 0 ou causa dano mental e pavor.",
    requisitoTrilha: "Graduado",
    exigeComponentes: false,
    simbolo: "/rituais/simbolos/conhecendo_o_medo.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "instantanea",
    resistencia: "vontade",
    efeitoResistencia: "parcial",
    descricao:
      "Você manifesta medo absoluto na mente do alvo. Se ele falhar no teste de resistência, a Sanidade dele é reduzida a 0 e ele fica enlouquecendo. Se ele passar, sofre 10d6 pontos de dano mental e fica apavorado por 1 rodada. Uma pessoa que fique insana pelo efeito deste ritual se transforma em uma criatura paranormal a critério do mestre.",
  },
  {
    id: "lamina_do_medo",
    nome: "Lâmina do Medo",
    elemento: "medo",
    circulo: 4,
    resumo: "Golpeia o alvo com uma lâmina de medo puro.",
    requisitoTrilha: "Lâmina Paranormal",
    exigeComponentes: false,
  },
  {
    id: "medo_tangivel",
    nome: "Medo Tangível",
    elemento: "medo",
    circulo: 4,
    resumo: "Recebe uma série de imunidades.",
    requisitoTrilha: "Flagelador",
    exigeComponentes: false,
  },
  {
    id: "presenca_do_medo",
    nome: "Presença do Medo",
    elemento: "medo",
    circulo: 4,
    resumo:
      "Você assume uma forma impossível dentro da Realidade.",
    requisitoTrilha: "Intuitivo",
    exigeComponentes: false,
  },
];
