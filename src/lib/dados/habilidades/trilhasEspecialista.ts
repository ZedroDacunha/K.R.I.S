/**
 * Trilhas de **Especialista** (material de referência do autor, pp. 30–31).
 *
 * **Transcrição, não invenção.** Cada trilha traz a descrição e os quatro
 * poderes em NEX 10%, 40%, 65% e 99%. O que mudou foi só a hifenização
 * quebrada pela coluna do PDF (`terminan do` → `terminando`, `Infiltrad or` →
 * `Infiltrador`, `influen ciar` → `influenciar`, `Di plomacia` → `Diplomacia`,
 * `gas tar` → `gastar`, `equi pamento` → `equipamento`, `mis são` → `missão`,
 * `mor rendo` → `morrendo`, `impro visado` → `improvisado`) e a remoção da
 * marca d'água de e-mail que caiu no meio da trilha Infiltrador.
 *
 * O pré-requisito do Médico de Campo (treino em Medicina e kit de medicina)
 * vem em `requisitos` e aparece na escolha da trilha.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Trilha } from "./trilhas";

/** As cinco trilhas de Especialista. */
export const TRILHAS_ESPECIALISTA: readonly Trilha[] = [
  {
    chave: "atirador-de-elite",
    nome: "Atirador de Elite",
    classe: "especialista",
    descricao:
      "Um tiro, uma morte. Ao contrário dos combatentes, você é perito em neutralizar ameaças de longe, terminando uma briga antes mesmo que ela comece. Você trata sua arma como uma ferramenta de precisão, sendo capaz de executar façanhas incríveis.",
    referenciaPagina: "pp. 30–31",
    poderes: [
      {
        nex: 10,
        nome: "Mira de Elite",
        custoPe: null,
        descricao:
          "Você recebe proficiência com armas de fogo que usam balas longas e soma seu Intelecto em rolagens de dano com essas armas.",
      },
      {
        nex: 40,
        nome: "Disparo Letal",
        custoPe: 1,
        descricao:
          "Quando faz a ação mirar você pode gastar 1 PE para aumentar em +2 a margem de ameaça do próximo ataque que fizer até o final de seu próximo turno.",
      },
      {
        nex: 65,
        nome: "Disparo Impactante",
        custoPe: 2,
        descricao:
          "Se estiver usando uma arma de fogo com calibre grosso você pode gastar 2 PE para fazer as manobras derrubar, desarmar, empurrar ou quebrar usando um ataque à distância.",
      },
      {
        nex: 99,
        nome: "Atirar para Matar",
        custoPe: null,
        descricao:
          "Quando faz um acerto crítico com uma arma de fogo, você causa dano máximo, sem precisar rolar dados.",
      },
    ],
  },
  {
    chave: "infiltrador",
    nome: "Infiltrador",
    classe: "especialista",
    descricao:
      "Você é um perito em infiltração e sabe neutralizar alvos desprevenidos sem causar alarde. Combinando talento acrobático, destreza manual e conhecimento técnico você é capaz de superar qualquer barreira de defesa, mesmo quando a missão parece impossível.",
    referenciaPagina: "pp. 30–31",
    poderes: [
      {
        nex: 10,
        nome: "Ataque Furtivo",
        custoPe: 1,
        descricao:
          "Você sabe atingir os pontos vitais de um inimigo distraído. Uma vez por rodada, quando atinge um alvo desprevenido com um ataque corpo a corpo ou em alcance curto, ou um alvo que você esteja flanqueando, você pode gastar 1 PE para causar +1d6 pontos de dano do mesmo tipo da arma. Em NEX 40% o dano adicional aumenta para +2d6, em NEX 65% aumenta para +3d6 e em NEX 99% aumenta para +4d6.",
      },
      {
        nex: 40,
        nome: "Gatuno",
        custoPe: null,
        descricao:
          "Você recebe +5 em Atletismo e Crime e pode percorrer seu deslocamento normal quando se esconder sem penalidade (veja a perícia Furtividade).",
      },
      {
        nex: 65,
        nome: "Assassinar",
        custoPe: 3,
        descricao:
          "Você pode gastar uma ação de movimento e 3 PE para analisar um alvo em alcance curto. Até o fim de seu próximo turno, seu primeiro Ataque Furtivo que causar dano a ele tem seus dados de dano extras dessa habilidade dobrados. Além disso, se sofrer dano de seu ataque, o alvo fica inconsciente ou morrendo, à sua escolha (Fortitude DT Agi evita).",
      },
      {
        nex: 99,
        nome: "Sombra Fugaz",
        custoPe: 3,
        descricao:
          "Quando faz um teste de Furtividade após atacar ou fazer outra ação chamativa, você pode gastar 3 PE para não sofrer a penalidade de –3d20 no teste.",
      },
    ],
  },
  {
    chave: "medico-de-campo",
    nome: "Médico de Campo",
    classe: "especialista",
    descricao:
      "Você é treinado em técnicas de primeiros socorros e tratamento de emergência, o que torna você um membro valioso para qualquer grupo de agentes. Ao contrário dos profissionais de saúde convencionais, você está acostumado com o campo de batalha e sabe tomar decisões rápidas no meio do caos.",
    requisitos:
      "Para escolher esta trilha, você precisa ser treinado em Medicina. Para usar as habilidades desta trilha, você precisa possuir um kit de medicina.",
    referenciaPagina: "pp. 30–31",
    poderes: [
      {
        nex: 10,
        nome: "Paramédico",
        custoPe: 2,
        descricao:
          "Você pode usar uma ação padrão e 2 PE para curar 2d10 pontos de vida de si mesmo ou de um aliado adjacente. Você pode curar +1d10 PV respectivamente em NEX 40%, 65% e 99%, gastando +1 PE por dado adicional de cura.",
      },
      {
        nex: 40,
        nome: "Equipe de Trauma",
        custoPe: 2,
        descricao:
          "Você pode usar uma ação padrão e 2 PE para remover uma condição negativa (exceto morrendo) de um aliado adjacente.",
      },
      {
        nex: 65,
        nome: "Resgate",
        custoPe: null,
        descricao:
          "Uma vez por rodada, se estiver em alcance curto de um aliado machucado ou morrendo, você pode se aproximar do aliado com uma ação livre (desde que seja capaz de fazê-lo usando seu deslocamento normal). Além disso, sempre que curar PV ou remover condições do aliado, você e o aliado recebem +5 na Defesa até o início de seu próximo turno. Por fim, para você, o total de espaços ocupados por carregar um personagem é reduzido pela metade.",
      },
      {
        nex: 99,
        nome: "Reanimação",
        custoPe: 10,
        descricao:
          "Uma vez por cena, você pode gastar uma ação completa e 10 PE para trazer de volta à vida um personagem que tenha morrido na mesma cena (exceto morte por dano massivo).",
      },
    ],
  },
  {
    chave: "negociador",
    nome: "Negociador",
    classe: "especialista",
    descricao:
      "Você é um diplomata habilidoso e consegue influenciar outras pessoas, seja por lábia ou intimidação. Sua capacidade de avaliar situações com rapidez e eficiência pode tirar o grupo de apuros que nem a mais poderosa das armas poderia resolver.",
    referenciaPagina: "pp. 30–31",
    poderes: [
      {
        nex: 10,
        nome: "Eloquência",
        custoPe: 1,
        descricao:
          "Você pode usar uma ação completa e 1 PE por alvo em alcance curto para afetar outros personagens com sua fala. Faça um teste de Diplomacia, Enganação ou Intimidação contra a Vontade dos alvos. Se você vencer, os alvos ficam fascinados enquanto você se concentrar (uma ação padrão por rodada). Um alvo hostil ou que esteja envolvido em combate recebe +5 em seu teste de resistência e tem direito a um novo teste por rodada, sempre que você se concentrar. Um personagem que passar no teste fica imune a este efeito por um dia.",
      },
      {
        nex: 40,
        nome: "Discurso Motivador",
        custoPe: 4,
        descricao:
          "Você pode gastar uma ação padrão e 4 PE para inspirar seus aliados com suas palavras. Você e todos os seus aliados em alcance curto ganham +1d20 em testes de perícia até o fim da cena. A partir de NEX 65%, você pode gastar 8 PE para fornecer um bônus total de +2d20.",
      },
      {
        nex: 65,
        nome: "Eu Conheço um Cara",
        custoPe: null,
        descricao:
          "Uma vez por missão, você pode ativar sua rede de contatos para pedir um favor, como por exemplo trocar todo o equipamento do seu grupo (como se tivesse uma segunda fase de preparação de missão), conseguir um local de descanso ou mesmo ser resgatado de uma cena. O mestre tem a palavra final de quando é possível usar essa habilidade e quais favores podem ser obtidos.",
      },
      {
        nex: 99,
        nome: "Truque de Mestre",
        custoPe: 5,
        descricao:
          "Acostumado a uma vida de fingimento e manipulação, você pode gastar 5 PE para simular o efeito de qualquer habilidade que você tenha visto um de seus aliados usar durante a cena. Você ignora os pré-requisitos da habilidade, mas ainda precisa pagar todos os seus custos, incluindo ações, PE e materiais, e ela usa os seus parâmetros de jogo, como se você estivesse usando a habilidade em questão.",
      },
    ],
  },
  {
    chave: "tecnico",
    nome: "Técnico",
    classe: "especialista",
    descricao:
      "Sua principal habilidade é a manutenção e reparo do valioso equipamento que seu time carrega em missão. Seu conhecimento técnico também permite que improvise ferramentas com o que tiver à disposição e sabote os itens usados por seus inimigos.",
    referenciaPagina: "pp. 30–31",
    poderes: [
      {
        nex: 10,
        nome: "Inventário Otimizado",
        custoPe: null,
        descricao:
          "Você soma seu Intelecto à sua Força para calcular sua capacidade de carga. Por exemplo, se você tem Força 1 e Intelecto 3, seu inventário tem 20 espaços.",
      },
      {
        nex: 40,
        nome: "Remendão",
        custoPe: 1,
        descricao:
          "Você pode gastar uma ação completa e 1 PE para remover a condição quebrado de um equipamento adjacente até o final da cena. Além disso, qualquer equipamento geral tem sua categoria reduzida em I para você.",
      },
      {
        nex: 65,
        nome: "Improvisar",
        custoPe: 2,
        descricao:
          "Você pode improvisar equipamentos com materiais ao seu redor. Escolha um equipamento geral e gaste uma ação completa e 2 PE, mais 2 PE por categoria do item escolhido. Você cria uma versão funcional do equipamento, que segue suas regras de espaço e categoria como normal. Ao final da cena, seu equipamento improvisado se torna inútil.",
      },
      {
        nex: 99,
        nome: "Preparado para Tudo",
        custoPe: 3,
        descricao:
          "Você sempre tem o que precisa para qualquer situação. Sempre que precisar de um item qualquer (exceto armas), pode gastar uma ação de movimento e 3 PE por categoria do item para lembrar que colocou ele no fundo da bolsa! Depois de encontrado, o item segue normalmente as regras de inventário.",
      },
    ],
  },
];
