/**
 * Catálogo de Rituais do 1º Círculo — 29 entradas.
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

export const RITUAIS_CIRCULO_1: readonly RitualCatalogo[] = [
  // Conhecimento (7)
  {
    id: "amaldicoar_arma_conhecimento",
    nome: "Amaldiçoar Arma",
    elemento: "conhecimento",
    circulo: 1,
    resumo:
      "Imbui arma ou munição com um elemento para causar +1d6 de dano.",
    simbolo: "/rituais/simbolos/amaldicoar_arma_conhecimento.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 arma corpo a corpo ou pacote de munição",
    duracaoTipo: "cena",
    descricao:
      "Este ritual é do elemento Conhecimento. Você imbui a arma ou munições com o elemento, fazendo com que causem +1d6 de dano do tipo do elemento.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda o bônus de dano para +2d6.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Muda o bônus de dano para +4d6.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "compreensao_paranormal",
    nome: "Compreensão Paranormal",
    elemento: "conhecimento",
    circulo: 1,
    resumo:
      "Compreende qualquer idioma humano ao tocar um ser ou objeto.",
    simbolo: "/rituais/simbolos/compreensao_paranormal.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser ou objeto",
    duracaoTipo: "cena",
    resistencia: "vontade",
    efeitoResistencia: "anula",
    descricao:
      "O ritual confere a você compreensão sobrenatural da linguagem. Se tocar um objeto contendo informação (ou livro, um dispositivo com uma gravação…), você entende as palavras mesmo que não conheça seu idioma, contanto que se trate de um idioma humano (não funciona com símbolos ou sigilos paranormais). Se tocar uma pessoa, pode se comunicar com ela como se falassem um idioma em comum. Se tocar um ser não inteligente, como um animal, pode perceber seus sentimentos básicos, como medo ou felicidade. Um alvo involuntário tem direito a um teste de Vontade.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Muda o alcance para “curto” e o alvo para “alvos escolhidos”. Você pode entender todos os alvos afetados.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para “pessoal” e o alvo para “você”. Em vez do normal, você pode falar, entender e escrever qualquer idioma humano.",
      circuloMinimo: 3,
    },
  },
  {
    id: "enfeiticar",
    nome: "Enfeitiçar",
    elemento: "conhecimento",
    circulo: 1,
    resumo:
      "Alvo se torna prestativo; com o Discente, executa uma sugestão.",
    simbolo: "/rituais/simbolos/enfeiticar.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa",
    duracaoTipo: "cena",
    resistencia: "vontade",
    efeitoResistencia: "anula",
    descricao:
      "Este ritual torna o alvo prestativo. Ele não fica sob seu controle, mas percebe suas palavras e ações da maneira mais favorável possível. Você recebe um bônus de +10 em testes de Diplomacia com ele. Um alvo hostil ou que esteja envolvido em combate recebe +5 em seu teste de resistência. Se você ou seus aliados tomarem qualquer ação hostil contra o alvo, o efeito é dissipado e o alvo retorna à atitude que tinha antes (ou piora, de acordo com o mestre).",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Em vez do normal, você sugere uma ação para o alvo e ele obedece. A sugestão deve ser feita de modo que pareça aceitável, a critério do mestre. Pedir que o alvo atire em seu companheiro, por exemplo, dissipa o efeito. Já sugerir a um guarda que descanse um pouco, de modo que você e seus aliados passem por ele, é aceitável. Quando o alvo executa a ação, o efeito termina. Você pode determinar uma condição específica para a sugestão: por exemplo, que o policial prenda a próxima pessoa de casaco verde que ele encontrar.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Afeta todos os alvos dentro do alcance.",
      circuloMinimo: 3,
    },
  },
  {
    id: "perturbacao",
    nome: "Perturbação",
    elemento: "conhecimento",
    circulo: 1,
    resumo: "Força o alvo a obedecer a uma ordem.",
  },
  {
    id: "ouvir_os_sussurros",
    nome: "Ouvir os Sussurros",
    elemento: "conhecimento",
    circulo: 1,
    resumo:
      "Você se comunica com vozes do Outro Lado para receber informações.",
  },
  {
    id: "tecer_ilusao",
    nome: "Tecer Ilusão",
    elemento: "conhecimento",
    circulo: 1,
    resumo: "Cria uma ilusão visual ou sonora.",
  },
  {
    id: "terceiro_olho",
    nome: "Terceiro Olho",
    elemento: "conhecimento",
    circulo: 1,
    resumo: "Você vê manifestações paranormais.",
  },

  // Energia (7)
  {
    id: "amaldicoar_arma_energia",
    nome: "Amaldiçoar Arma",
    elemento: "energia",
    circulo: 1,
    resumo:
      "Imbui arma ou munição com um elemento para causar +1d6 de dano.",
    simbolo: "/rituais/simbolos/amaldicoar_arma_energia.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 arma corpo a corpo ou pacote de munição",
    duracaoTipo: "cena",
    descricao:
      "Este ritual é do elemento Energia. Você imbui a arma ou munições com o elemento, fazendo com que causem +1d6 de dano do tipo do elemento.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda o bônus de dano para +2d6.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Muda o bônus de dano para +4d6.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "amaldicoar_tecnologia",
    nome: "Amaldiçoar Tecnologia",
    elemento: "energia",
    circulo: 1,
    resumo:
      "Imbui um acessório ou arma de fogo com Energia para funcionar acima da capacidade.",
    simbolo: "/rituais/simbolos/amaldicoar_tecnologia.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 acessório ou arma de fogo",
    duracaoTipo: "cena",
    descricao:
      "Você imbui o alvo com Energia, fazendo-o funcionar acima de sua capacidade. O item recebe uma modificação a sua escolha.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda para duas modificações.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Muda para três modificações.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "coincidencia_forcada",
    nome: "Coincidência Forçada",
    elemento: "energia",
    circulo: 1,
    resumo: "Concede +2 em testes de perícias ao alvo.",
    simbolo: "/rituais/simbolos/coincidencia_forcada.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    descricao:
      "Você manipula os caminhos do caos para que o alvo tenha mais sorte. O alvo recebe +2 em testes de perícias.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda o alvo para aliados à sua escolha.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Muda o alvo para aliados à sua escolha e o bônus para +5.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "eletrocussao",
    nome: "Eletrocussão",
    elemento: "energia",
    circulo: 1,
    resumo:
      "Corrente elétrica causa dano e deixa o alvo vulnerável; vulnerável a objetos eletrônicos.",
    simbolo: "/rituais/simbolos/eletrocussao.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser ou objeto",
    duracaoTipo: "instantanea",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "3d6",
    descricao:
      "Você manifesta e dispara uma corrente elétrica contra o alvo, que sofre 3d6 pontos de dano de eletricidade e fica vulnerável por uma rodada. Se passar no teste de resistência, sofre apenas metade do dano e evita a condição. Se usado contra objetos eletrônicos, este ritual causa o dobro de dano e ignora resistência.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Muda o alvo para “área: linha de 30m”. Você dispara um poderoso raio que causa 6d6 pontos de dano de Energia em todos os seres e objetos livres na área.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o alvo para “alvos escolhidos”. Em vez do normal, você dispara vários relâmpagos, um para cada alvo escolhido, causando 8d6 pontos de dano de Energia em cada.",
      circuloMinimo: 3,
    },
  },
  {
    id: "embaralhar",
    nome: "Embaralhar",
    elemento: "energia",
    circulo: 1,
    resumo:
      "Cria três cópias ilusórias para confundir os inimigos, com bônus na Defesa.",
    simbolo: "/rituais/simbolos/embaralhar.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "você",
    duracaoTipo: "cena",
    resistencia: "fortitude",
    efeitoResistencia: "nenhum",
    descricao:
      "Você cria três cópias ilusórias suas, como hologramas extremamente realistas. As cópias ficam ao seu redor e imitam suas ações, tornando difícil para um inimigo saber quem é o verdadeiro. Você recebe +6 na Defesa. Cada vez que um ataque contra você erra, uma das imagens desaparece e o bônus na Defesa diminui em 2. Um oponente deve ver as cópias para ser confundido. Se você estiver invisível, ou o atacante fechar os olhos, você não recebe o bônus (mas o atacante sofre as penalidades normais por não enxergar).",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Muda o número de cópias para 5 (e o bônus na Defesa para +10).",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o número de cópias para 8 (e o bônus na Defesa para +16). Além do normal, toda vez que uma cópia é destruída, emite um clarão de luz. O ser que destruiu a cópia fica ofuscado por uma rodada.",
      circuloMinimo: 3,
    },
  },
  {
    id: "luz",
    nome: "Luz",
    elemento: "energia",
    circulo: 1,
    resumo: "Objeto brilha como uma lâmpada.",
  },
  {
    id: "polarizacao_caotica",
    nome: "Polarização Caótica",
    elemento: "energia",
    circulo: 1,
    resumo:
      "Objetos metálicos são atraídos ou repelidos conforme sua vontade.",
  },

  // Morte (7)
  {
    id: "amaldicoar_arma_morte",
    nome: "Amaldiçoar Arma",
    elemento: "morte",
    circulo: 1,
    resumo:
      "Imbui arma ou munição com um elemento para causar +1d6 de dano.",
    simbolo: "/rituais/simbolos/amaldicoar_arma_morte.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 arma corpo a corpo ou pacote de munição",
    duracaoTipo: "cena",
    descricao:
      "Este ritual é do elemento Morte. Você imbui a arma ou munições com o elemento, fazendo com que causem +1d6 de dano do tipo do elemento.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda o bônus de dano para +2d6.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Muda o bônus de dano para +4d6.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "cicatrizacao",
    nome: "Cicatrização",
    elemento: "morte",
    circulo: 1,
    resumo: "Cura 3d8+3 PV, mas o alvo envelhece 1 ano.",
    simbolo: "/rituais/simbolos/cicatrizacao.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "instantanea",
    descricao:
      "Você acelera o tempo ao redor das feridas do alvo, que cicatrizam instantaneamente. O alvo recupera 3d8+3 PV, mas envelhece 1 ano automaticamente.",
    discente: {
      custoExtraPe: 2,
      descricao: "Aumenta a cura para 5d8+5 PV.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 9,
      descricao:
        "Muda o alcance para “curto”, o alvo para “seres escolhidos” e aumenta a cura para 7d8+7 PV.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "consumir_manancial",
    nome: "Consumir Manancial",
    elemento: "morte",
    circulo: 1,
    resumo: "Suga vida ao redor e recebe 3d6 PV temporários.",
    simbolo: "/rituais/simbolos/consumir_manancial.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "Você",
    duracaoTipo: "instantanea",
    descricao:
      "Você suga uma pequena porção do tempo de vida de plantas, insetos e até mesmo do solo ao redor, gerando Lodo e recebendo 3d6 pontos de vida temporários. Os PV temporários desaparecem ao final da cena.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda os PV temporários recebidos para 6d6.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o alvo para “área: esfera com 6m de raio centrada em você” e a resistência para “Fortitude reduz à metade”. Em vez do normal, você suga energia de todos os seres vivos na área, causando 3d6 pontos de dano de Morte em cada um e recebendo PV temporários iguais ao dano total causado até o final da cena.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "decadencia",
    nome: "Decadência",
    elemento: "morte",
    circulo: 1,
    resumo:
      "Acelera o envelhecimento dos órgãos internos do alvo, fazendo seu corpo definhar.",
    simbolo: "/rituais/simbolos/decadencia.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "instantanea",
    resistencia: "fortitude",
    efeitoResistencia: "reduz_metade",
    expressaoDano: "2d8+2",
    descricao:
      "Espirais de trevas envolvem sua mão e definham o alvo, que sofre 2d8+2 pontos de dano de Morte.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Muda a resistência para “nenhuma” e o dano para 3d8+3. Como parte da execução do ritual, você transfere as espirais para uma arma e faz um ataque corpo a corpo contra o alvo com esta arma. Se acertar, causa o dano da arma e do ritual, somados.",
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para “pessoal”, o alvo para “área: explosão com 6m de raio” e o dano para 8d8+8. As espirais afetam todos os seres na área.",
      circuloMinimo: 3,
    },
  },
  {
    id: "definhar",
    nome: "Definhar",
    elemento: "morte",
    circulo: 1,
    resumo: "Alvo fica fatigado ou vulnerável.",
    simbolo: "/rituais/simbolos/definhar.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    resistencia: "fortitude",
    efeitoResistencia: "parcial",
    descricao:
      "Você dispara uma lufada de cinzas que drena as forças do alvo. O alvo fica fatigado. Se passar no teste de resistência, em vez disso fica vulnerável.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Em vez do normal, o alvo fica exausto. Se passar na resistência, fica fatigado.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Como discente, mas muda o alvo para “até 5 seres”.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "espirais_da_perdicao",
    nome: "Espirais da Perdição",
    elemento: "morte",
    circulo: 1,
    resumo:
      "Espirais surgem no corpo do alvo, tornando seus movimentos lentos.",
    simbolo: "/rituais/simbolos/espirais_da_perdicao.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 ser",
    duracaoTipo: "cena",
    resistencia: "fortitude",
    efeitoResistencia: "nenhum",
    descricao:
      "Espirais surgem no corpo do alvo, tornando seus movimentos lentos. O alvo sofre –1d20 em testes de ataque.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda a penalidade para –2d20.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 8,
      descricao:
        "Muda a penalidade para –2d20 e o alvo para “seres escolhidos”.",
      circuloMinimo: 3,
    },
  },
  {
    id: "nuvem_de_cinzas",
    nome: "Nuvem de Cinzas",
    elemento: "morte",
    circulo: 1,
    resumo: "Nuvem fornece camuflagem.",
  },

  // Sangue (7)
  {
    id: "amaldicoar_arma_sangue",
    nome: "Amaldiçoar Arma",
    elemento: "sangue",
    circulo: 1,
    resumo:
      "Imbui arma ou munição com um elemento para causar +1d6 de dano.",
    simbolo: "/rituais/simbolos/amaldicoar_arma_sangue.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 arma corpo a corpo ou pacote de munição",
    duracaoTipo: "cena",
    descricao:
      "Este ritual é do elemento Sangue. Você imbui a arma ou munições com o elemento, fazendo com que causem +1d6 de dano do tipo do elemento.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda o bônus de dano para +2d6.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Muda o bônus de dano para +4d6.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "arma_atroz",
    nome: "Arma Atroz",
    elemento: "sangue",
    circulo: 1,
    resumo:
      "Arma corpo a corpo recebe +2 em testes de ataque e +1 na margem de ameaça.",
    simbolo: "/rituais/simbolos/arma_atroz.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 arma corpo a corpo",
    duracaoTipo: "sustentada",
    descricao:
      "A arma é recoberta por veias carmesim e passa a exalar uma aura de violência. Ela fornece +2 em testes de ataque e +1 na margem de ameaça.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda o bônus para +5 em testes de ataque.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o bônus para +5 em testes de ataque e +2 na margem de ameaça e no multiplicador de crítico.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  },
  {
    id: "armadura_de_sangue",
    nome: "Armadura de Sangue",
    elemento: "sangue",
    circulo: 1,
    resumo: "Carapaça de sangue endurecido fornece +5 em Defesa.",
    simbolo: "/rituais/simbolos/armadura_de_sangue.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "Você",
    duracaoTipo: "cena",
    descricao:
      "Seu sangue escorre para fora do corpo, cobrindo-o sob a forma de uma carapaça que fornece +5 em Defesa. Esse bônus é cumulativo com outros rituais, mas não com bônus fornecido por equipamento.",
    discente: {
      custoExtraPe: 5,
      descricao:
        "Muda o efeito para “fornece +10 na Defesa e resistência a balístico, corte, impacto e perfuração 5”.",
      circuloMinimo: 3,
    },
    verdadeira: {
      custoExtraPe: 9,
      descricao:
        "Muda o efeito para “fornece +15 na Defesa e resistência a balístico, corte, impacto e perfuração 10”.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "corpo_adaptado",
    nome: "Corpo Adaptado",
    elemento: "sangue",
    circulo: 1,
    resumo:
      "Ignora frio e calor, pode respirar debaixo d’água.",
    simbolo: "/rituais/simbolos/corpo_adaptado.png",
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "1 pessoa ou animal",
    duracaoTipo: "cena",
    descricao:
      "Este ritual modifica a biologia do alvo para permitir a sobrevivência em ambientes hostis. O alvo fica imune a calor e frio extremos, pode respirar na água se respirar ar (ou vice-versa) e não sufoca em fumaça densa.",
    discente: {
      custoExtraPe: 2,
      descricao: "Muda a duração para 1 dia.",
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para “curto” e o alvo para “pessoas ou animais escolhidos”.",
    },
  },
  {
    id: "distorcer_aparencia",
    nome: "Distorcer Aparência",
    elemento: "sangue",
    circulo: 1,
    resumo:
      "Modifica a aparência para parecer outra pessoa, com bônus em disfarces.",
    simbolo: "/rituais/simbolos/distorcer_aparencia.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "Você",
    duracaoTipo: "cena",
    resistencia: "vontade",
    efeitoResistencia: "anula",
    descricao:
      "Você modifica sua aparência de modo a parecer com outra pessoa. Isso inclui altura, peso, tom de pele, cor de cabelo, timbre de voz, impressão digital, córnea etc. Você recebe +10 em testes de Enganação para disfarce, mas não recebe habilidades da nova forma nem modifica suas demais estatísticas.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Muda o alcance para “curto” e o alvo para “1 ser”. Um alvo involuntário pode anular o efeito com um teste de Vontade.",
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Como em Discente, mas muda o alvo para “seres escolhidos”.",
      circuloMinimo: 3,
    },
  },
  {
    id: "fortalecimento_sensorial",
    nome: "Fortalecimento Sensorial",
    elemento: "sangue",
    circulo: 1,
    resumo: "Potencializa os sentidos, melhorando percepção e defesa.",
    simbolo: "/rituais/simbolos/fortalecimento_sensorial.png",
    execucao: "padrao",
    alcance: "pessoal",
    tipoEfeito: "alvo",
    alvoAreaEfeito: "você",
    duracaoTipo: "cena",
    resistencia: "fortitude",
    efeitoResistencia: "nenhum",
    descricao:
      "Você potencializa seus sentidos, recebendo +1d20 em Investigação, Luta, Percepção e Pontaria.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Além do normal, seus inimigos sofrem –1d20 em testes de ataque contra você.",
      circuloMinimo: 2,
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Além do normal, você apura seus sentidos para perceber perigo. Você fica imune às condições surpreendido e desprevenido e recebe +10 em Defesa e Reflexos.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    },
  },
  {
    id: "odio_incontrolavel",
    nome: "Ódio Incontrolável",
    elemento: "sangue",
    circulo: 1,
    resumo:
      "Aumenta dano corpo a corpo e perícias físicas, mas impede calma e concentração.",
  },

  // Medo (1)
  {
    id: "cineraria",
    nome: "Cinerária",
    elemento: "medo",
    circulo: 1,
    resumo: "Névoa aumenta em +5 a DT dos rituais dentro da área.",
    exigeComponentes: false,
    simbolo: "/rituais/simbolos/cineraria.png",
    execucao: "padrao",
    alcance: "curto",
    tipoEfeito: "area",
    formatoArea: "esfera",
    alvoAreaEfeito: "nuvem de 6m de raio",
    duracaoTipo: "cena",
    descricao:
      "Você manifesta uma névoa carregada de essência paranormal. Rituais conjurados dentro da névoa têm sua DT aumentada em +5.",
    discente: {
      custoExtraPe: 2,
      descricao:
        "Além do normal, rituais conjurados dentro da névoa custam –2 PE.",
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao:
        "Além do normal, rituais conjurados dentro da névoa causam dano maximizado.",
    },
  },
];
