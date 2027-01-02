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
    simbolo: "/rituais/simbolos/deteccao_de_ameacas.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "area",
    formatoArea: "esfera",
    alvoAreaEfeito: "esfera de 18m de raio",
    duracaoTipo: "cena",
    descricao:
      "Você recebe uma percepção aguçada sobre perigos à sua volta. Quando um ser hostil ou armadilha entra na área do efeito, você tem uma sensação de perigo e pode gastar uma ação de movimento para fazer um teste de Percepção (DT 20). Se passar, sabe a direção e distância do perigo.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Além do normal, você não fica desprevenido contra perigos detectados e recebe +5 em testes de resistência contra armadilhas.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda a duração para “1 dia” e concede os mesmos benefícios de discente.",
      circuloMinimo: 4,
    },
  },
  {
    id: "esconder_dos_olhos",
    nome: "Esconder dos Olhos",
    elemento: "conhecimento",
    circulo: 2,
    resumo:
      "Torna o usuário invisível com camuflagem total e +15 em Furtividade.",
    simbolo: "/rituais/simbolos/esconder_dos_olhos.png",
    execucao: "livre",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "você",
    duracaoTipo: "definida",
    duracaoDetalhe: "1 rodada",
    resistencia: "fortitude",
    efeitoResistencia: "nenhum",
    descricao:
      "Você fica invisível, incluindo seu equipamento, recebendo camuflagem total e +15 em testes de Furtividade. Como o normal, seres que não possam vê-lo ficam desprevenidos contra seus ataques. O efeito termina se você faz um ataque ou usa uma habilidade hostil. Ações contra objetos livres não dissipam Esconder dos Olhos (você pode tocar ou apanhar objetos que não estejam sendo segurados por outros seres). Causar dano indiretamente — por exemplo, preparar explosivos para detonar mais tarde — não é considerado um ataque. Objetos soltos voltam a ser visíveis e objetos apanhados por você ficam invisíveis. Luz transportada nunca fica invisível (mesmo que sua fonte esteja). Qualquer parte de um item carregado que se estenda além de seu alcance corpo a corpo natural se torna visível.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Muda a duração para “sustentada”. Em vez do normal, você gera uma esfera de invisibilidade. Você e todos os aliados a até 3m de você se tornam invisíveis, como no efeito normal do ritual (ainda ficam visíveis caso façam uma ação hostil). A esfera se move junto com você; qualquer coisa que saia da esfera fica visível.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao:
        "Muda a execução para “ação padrão”, o alcance para “toque”, o alvo para “1 ser” e a duração para “sustentada”. O efeito não é dissipado caso o alvo faça um ataque ou ação hostil.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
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
    resumo:
      "Manipula calor e fogo para chamejar, esquentar, extinguir ou modelar chamas.",
    simbolo: "/rituais/simbolos/chamas_do_caos.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "veja texto",
    duracaoTipo: "cena",
    descricao:
      "Você manipula o calor e o fogo. Ao conjurar o ritual, escolha um dos seguintes efeitos.\n\nChamejar: o alvo é uma arma corpo a corpo. Ela causa +1d6 pontos de dano de fogo.\n\nEsquentar: o alvo é um objeto, que começa a esquentar. Ele sofre 1d6 pontos de dano de fogo por rodada e causa o mesmo dano a qualquer ser que o esteja empunhando ou vestindo. A critério do mestre, o objeto ou o ser pode pegar fogo. Um ser pode gastar uma ação completa para resfriar o objeto (jogando areia ou jogando-o numa fonte de água próxima, por exemplo) e cancelar o efeito do ritual.\n\nExtinguir: o alvo é uma chama de tamanho Grande ou menor, que é apagada. Isso cria uma nuvem de fumaça que ocupa uma esfera de 3m de raio centrada onde estava a chama. Dentro da fumaça, seres têm camuflagem leve.\n\nModelar: o alvo é uma chama de tamanho Grande ou menor. A cada rodada, você pode gastar uma ação livre para movimentá-la 9m em qualquer direção. Se atravessar o espaço ocupado por um ser, ela causa 3d6 pontos de dano de fogo nele. Um ser só pode sofrer dano dessa maneira uma vez por rodada.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Muda a duração para sustentada e adiciona “Resistência: Reflexos reduz à metade”. Em vez do normal, uma vez por rodada você pode gastar uma ação de movimento para projetar uma labareda, num alvo em alcance curto. O alvo sofre 4d6 pontos de dano de Energia (Reflexos reduz à metade).",
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao: "Como discente, mas muda o dano para 8d6.",
      circuloMinimo: 3,
    },
  },
  {
    id: "contencao_fantasmagorica",
    nome: "Contenção Fantasmagórica",
    elemento: "energia",
    circulo: 2,
    resumo:
      "Três laços de Energia prendem o alvo; cada laço tem Defesa 10, 10 PV e RD 5.",
    simbolo: "/rituais/simbolos/contencao_fantasmagorica.png",
    execucao: "padrao",
    alcance: "medio",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    resistencia: "reflexos",
    efeitoResistencia: "anula",
    descricao:
      "Três laços de Energia surgem do chão e se enroscam no alvo, deixando-o agarrado. O alvo pode tentar se livrar, gastando uma ação padrão para fazer um teste de Atletismo (DT do ritual). Se passar, destrói um laço, mais um laço adicional para cada 5 pontos pelos quais superou a DT. Os laços também podem ser atacados e destruídos: cada um tem Defesa 10, 10 PV, RD 5 e imunidade a Energia. Se todos os laços forem destruídos, o ritual é dissipado. Por serem feitos de Energia, os laços afetam criaturas incorpóreas.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Aumenta o número de laços para 6, e você pode escolher o alvo de cada laço, com um mínimo de dois laços por alvo.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Como discente, e cada laço destruído libera uma onda de choque que causa 2d6+2 pontos de dano de Energia no alvo agarrado.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "dissonancia_acustica",
    nome: "Dissonância Acústica",
    elemento: "energia",
    circulo: 2,
    resumo: "Área de dissonância sonora surda e que impede a conjuração de rituais.",
    simbolo: "/rituais/simbolos/dissonancia_acustica.png",
    execucao: "padrao",
    alcance: "medio",
    tipoEfeito: "area",
    formatoArea: "esfera",
    alvoAreaEfeito: "esfera com 6m de raio",
    duracaoTipo: "sustentada",
    descricao:
      "Você manipula a vibração do ar, criando uma área de dissonância sonora. Enquanto estiverem na área, todos os seres ficam surdos. Essa dissonância impede que seres dentro da área conjurem rituais.",
    discente: {
      custoExtraPe: 1,
      descricao:
        "Muda a área para “alvo: 1 objeto”. Em vez do normal, o alvo emana uma área de silêncio com 3m de raio. Se conjurar o ritual num objeto de um ser involuntário, ele tem direito a um teste de Vontade para anulá-lo.",
    },
    verdadeira: {
      custoExtraPe: 3,
      descricao:
        "Muda a duração para cena. Em vez do normal, nenhum som pode deixar a área, mas seres dentro da área podem falar, ouvir e conjurar rituais normalmente.",
      circuloMinimo: 3,
    },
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
    simbolo: "/rituais/simbolos/desacelerar_impacto.png",
    execucao: "reacao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser ou objetos somando até 10 espaços",
    duracaoTipo: "definida",
    duracaoDetalhe: "até chegar ao solo ou cena, o que vier primeiro",
    descricao:
      "O alvo cai lentamente. A velocidade da queda é reduzida para 18m por rodada — o suficiente para não causar dano. Como conjurar este ritual é uma reação, você pode conjurá-lo rápido o bastante para salvar a si ou um aliado de quedas inesperadas. Se o alvo for um projétil — como um disparo de arma ou um objeto largado do alto de um prédio —, o ritual faz com que ele cause metade do dano normal, devido à lentidão. Este ritual só funciona em alvos em queda livre ou similar; não pode frear um golpe de faca ou o mergulho rasante de um atacante voador.",
    verdadeira: {
      custoExtraPe: 3,
      descricao:
        "Aumenta o total de alvos para seres ou objetos somando até 100 espaços.",
    },
  },
  {
    id: "eco_espiral",
    nome: "Eco Espiral",
    elemento: "morte",
    circulo: 2,
    resumo:
      "Repete o dano que o alvo sofreu ao longo das rodadas concentrando.",
    simbolo: "/rituais/simbolos/eco_espiral.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "definida",
    duracaoDetalhe: "2 rodadas",
    resistencia: "fortitude",
    efeitoResistencia: "reduz_metade",
    descricao:
      "Você manifesta em suas mãos uma pequena cópia do alvo feita de cinzas. No início do próximo turno após conjurar este ritual, você precisa gastar uma ação padrão para se concentrar nele; caso contrário, ele se dissipa sem efeito. No início do segundo turno, você precisa gastar uma ação padrão para descarregá-lo. Se fizer isso, a cópia explode e o alvo sofre dano de Morte igual à quantidade de dano que sofreu na rodada em que você se concentrou (Fortitude reduz à metade). Se não fizer, o ritual se dissipa sem efeito.",
    discente: {
      custoExtraPe: 3,
      descricao: "Muda o alvo para “até 5 seres”.",
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao:
        "Muda a duração para “até 3 rodadas”, permitindo que você se concentre nas duas primeiras e descarregue na terceira.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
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
    simbolo: "/rituais/simbolos/descarnar.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "instantanea",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "6d8",
    descricao:
      "Causa dano direto dividido entre corte e Sangue e impõe uma condição de dano contínuo. No início de cada turno afetado, um teste de Fortitude evita o dano do turno e avança o encerramento; falhar causa o dano contínuo e zera os sucessos consecutivos; dois sucessos seguidos encerram o efeito. Passar na resistência inicial reduz o dano direto pela metade e impede a condição.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Muda o dano direto para 10d8 (metade corte, metade Sangue) e o dano da condição contínua para 4d8 de Sangue por turno.",
      circuloMinimo: 3,
      exigeAfinidade: false,
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao:
        "Muda o alcance para pessoal (você) e a duração para sustentada (1 PE como ação livre no início de cada turno do conjurador para manter ativo, com no máximo um ritual sustentado por vez e encerramento se o conjurador morrer). Enquanto ativo, os ataques corpo a corpo do conjurador recebem +4d8 de dano de Sangue adicional e aplicam automaticamente a condição contínua Hemorragia no nível básico (2d8 de Sangue por turno, com teste de Fortitude no início de cada turno do alvo e encerramento após 2 sucessos seguidos).",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "flagelo_de_sangue",
    nome: "Flagelo de Sangue",
    elemento: "sangue",
    circulo: 2,
    resumo: "Marca o alvo com uma ordem; desobediência causa dano e enjoo.",
    simbolo: "/rituais/simbolos/flagelo_de_sangue.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "cena",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "10d6",
    descricao:
      "Você toca uma pessoa, gravando uma marca escarificada no corpo dela enquanto profere uma ordem, como “não ataque a mim ou meus aliados”, “siga-me” ou “não saia desta sala”. A cada rodada que o alvo desobedecer à ordem, a marca inflige uma dor excruciante, que causa 10d6 pontos de dano de Sangue e deixa o alvo enjoado pela rodada (Fortitude reduz o dano à metade e evita a condição). Se o alvo passar nesse teste dois turnos seguidos a marca desaparece.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Muda o alvo para “1 ser (exceto criaturas de Sangue)”.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao:
        "Como Discente, e muda a duração para “1 dia”.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "hemofagia",
    nome: "Hemofagia",
    elemento: "sangue",
    circulo: 2,
    resumo:
      "Absorve o sangue do alvo, causando dano e recuperando seus pontos de vida.",
    simbolo: "/rituais/simbolos/hemofagia.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "instantanea",
    resistencia: "fortitude",
    efeitoResistencia: "reduz_metade",
    expressaoDano: "6d6",
    descricao:
      "Ao tocar o alvo, você drena parte de sua energia vital/sanguínea, causando 6d6 pontos de dano de Sangue e recuperando PV iguais à metade do dano causado.",
    discente: {
      custoExtraPe: 3,
      descricao:
        "Muda a resistência para “nenhuma”. Como parte da execução da habilidade, você realiza um ataque corpo a corpo contra o alvo. Se acertar, soma o dano do ataque ao dano da habilidade e recupera PV iguais à metade do dano total causado.",
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao:
        "Muda o alcance para “pessoal”, o alvo para “você” e a duração para “cena”. Em vez do efeito normal, a cada rodada você pode gastar uma ação padrão para tocar 1 ser e causar 4d6 pontos de dano de Sangue, recuperando PV iguais à metade do dano causado.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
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
