/**
 * Trilhas de **Combatente** (material de referência do autor, pp. 26–27).
 *
 * **Transcrição, não invenção.** Cada trilha traz a descrição e os quatro
 * poderes em NEX 10%, 40%, 65% e 99%. O que mudou foi só a hifenização quebrada
 * pela coluna do PDF (`companhei ros` → `companheiros`, `au mento` → `aumento`,
 * `ata que` → `ataque`, `ro dada` → `rodada`, `afeta dos` → `afetados`,
 * `oponen te` → `oponente`, `machu cado` → `machucado`, `re sistir` →
 * `resistir`, `calcula das` → `calculadas`, `inteli gente` → `inteligente`,
 * `empur rar` → `empurrar`) e a remoção da marca d'água de e-mail que caiu no
 * meio da trilha Comandante de Campo.
 *
 * Os poderes que listam efeitos (Técnica Secreta e Técnica Sublime) guardam as
 * opções em `opcoes`, para a ficha mostrar cada uma como item da lista.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "../classes";

/** NEX em que cada poder de trilha é recebido. */
export const NEXS_DO_PODER_DE_TRILHA = [10, 40, 65, 99] as const;

/** NEX de um poder de trilha. */
export type NexPoderTrilha = (typeof NEXS_DO_PODER_DE_TRILHA)[number];

/** Efeito/opção listado dentro de um poder (ex.: os efeitos da Técnica Secreta). */
export interface OpcaoPoderTrilha {
  nome: string;
  descricao: string;
}

/** Um poder da trilha, no NEX em que é recebido. */
export interface PoderTrilha {
  nex: NexPoderTrilha;
  nome: string;
  descricao: string;
  /** Custo em PE citado pelo próprio poder (`null` quando não há). */
  custoPe: number | null;
  /** Efeitos/opções do poder, na ordem do material. */
  opcoes?: readonly OpcaoPoderTrilha[];
}

/** Trilha de classe. */
export interface Trilha {
  /** Slug em kebab-case sem acento (vira id de habilidade e arte). */
  chave: string;
  nome: string;
  classe: ChaveClasse;
  descricao: string;
  poderes: readonly PoderTrilha[];
  referenciaPagina: string;
}

/** As cinco trilhas de Combatente. */
export const TRILHAS_COMBATENTE: readonly Trilha[] = [
  {
    chave: "aniquilador",
    nome: "Aniquilador",
    classe: "combatente",
    descricao:
      "Você é treinado para abater alvos com eficiência e velocidade. Suas armas são suas melhores amigas e você cuida tão bem delas quanto de seus companheiros de equipe. Talvez até melhor.",
    referenciaPagina: "pp. 26–27",
    poderes: [
      {
        nex: 10,
        nome: "A Favorita",
        custoPe: null,
        descricao:
          "Escolha uma arma para ser sua favorita, como katana ou fuzil de assalto. A categoria da arma escolhida é reduzida em I.",
      },
      {
        nex: 40,
        nome: "Técnica Secreta",
        custoPe: 2,
        descricao:
          "A categoria da arma favorita passa a ser reduzida em II. Quando faz um ataque com ela, você pode gastar 2 PE para executar um dos efeitos abaixo como parte do ataque. Você pode adicionar mais efeitos gastando +2 PE por efeito adicional.",
        opcoes: [
          {
            nome: "Amplo",
            descricao:
              "O ataque pode atingir um alvo adicional em seu alcance e adjacente ao original (use o mesmo teste de ataque para ambos).",
          },
          {
            nome: "Destruidor",
            descricao: "Aumenta o multiplicador de crítico da arma em +1.",
          },
        ],
      },
      {
        nex: 65,
        nome: "Técnica Sublime",
        custoPe: null,
        descricao: "Você adiciona os seguintes efeitos à lista de sua Técnica Secreta:",
        opcoes: [
          {
            nome: "Letal",
            descricao:
              "Aumenta a margem de ameaça em +2. Você pode escolher este efeito duas vezes para aumentar a margem de ameaça em +5.",
          },
          {
            nome: "Perfurante",
            descricao: "Ignora até 5 pontos de resistência a dano de qualquer tipo do alvo.",
          },
        ],
      },
      {
        nex: 99,
        nome: "Máquina de Matar",
        custoPe: null,
        descricao:
          "A categoria da arma favorita passa a ser reduzida em III, ela recebe +2 na margem de ameaça e seu dano aumenta em um dado do mesmo tipo.",
      },
    ],
  },
  {
    chave: "comandante-de-campo",
    nome: "Comandante de Campo",
    classe: "combatente",
    descricao:
      "Sem um oficial uma batalha não passa de uma briga de bar. Você é treinado para coordenar e auxiliar seus companheiros em combate, tomando decisões rápidas e tirando melhor proveito da situação e do talento de seus aliados.",
    referenciaPagina: "pp. 26–27",
    poderes: [
      {
        nex: 10,
        nome: "Inspirar Confiança",
        custoPe: 2,
        descricao:
          "Sua liderança inspira seus aliados. Você pode gastar uma reação e 2 PE para fazer um aliado em alcance curto rolar novamente um teste recém realizado.",
      },
      {
        nex: 40,
        nome: "Estrategista",
        custoPe: 1,
        descricao:
          "Você pode direcionar aliados em alcance curto. Gaste uma ação padrão e 1 PE por aliado que quiser direcionar (limitado pelo seu Intelecto). No próximo turno dos aliados afetados, eles ganham uma ação de movimento adicional.",
      },
      {
        nex: 65,
        nome: "Brecha na Guarda",
        custoPe: 2,
        descricao:
          "Uma vez por rodada, quando um aliado causar dano em um inimigo que esteja em seu alcance curto, você pode gastar uma reação e 2 PE para que você ou outro aliado em alcance curto faça um ataque adicional contra o mesmo inimigo. Além disso, o alcance de inspirar confiança e estrategista aumenta para médio.",
      },
      {
        nex: 99,
        nome: "Oficial Comandante",
        custoPe: 5,
        descricao:
          "Você pode gastar uma ação padrão e 5 PE para que cada aliado que você possa ver em alcance médio receba uma ação padrão adicional no próximo turno dele.",
      },
    ],
  },
  {
    chave: "guerreiro",
    nome: "Guerreiro",
    classe: "combatente",
    descricao:
      "Você treinou sua musculatura e movimentos a ponto de transformar seu corpo em uma verdadeira arma. Com golpes corpo a corpo tão poderosos quanto uma bala, você enfrenta inimigos sem medo.",
    referenciaPagina: "pp. 26–27",
    poderes: [
      {
        nex: 10,
        nome: "Técnica Letal",
        custoPe: null,
        descricao:
          "Você recebe um aumento de +2 na margem de ameaça com todos os seus ataques corpo a corpo.",
      },
      {
        nex: 40,
        nome: "Revidar",
        custoPe: 2,
        descricao:
          "Sempre que bloquear um ataque, você pode gastar uma reação e 2 PE para fazer um ataque corpo a corpo no inimigo que o atacou.",
      },
      {
        nex: 65,
        nome: "Força Opressora",
        custoPe: 1,
        descricao:
          "Quando acerta um ataque corpo a corpo, você pode gastar 1 PE para realizar uma manobra derrubar ou empurrar contra o alvo do ataque como ação livre. Se escolher empurrar, recebe um bônus de +5 para cada 10 pontos de dano que causou no alvo. Se escolher derrubar e vencer no teste oposto, você pode gastar 1 PE para fazer um ataque adicional contra o alvo caído.",
      },
      {
        nex: 99,
        nome: "Potência Máxima",
        custoPe: null,
        descricao:
          "Quando usa seu Ataque Especial com armas corpo a corpo, todos os bônus numéricos são dobrados. Por exemplo, se usar 5 PE para receber +5 no ataque e +15 no dano, você recebe +10 no ataque e +30 no dano.",
      },
    ],
  },
  {
    chave: "operacoes-especiais",
    nome: "Operações Especiais",
    classe: "combatente",
    descricao:
      "Você é um combatente eficaz. Suas ações são calculadas e otimizadas, sempre antevendo os movimentos inimigos e se posicionando da maneira mais inteligente no campo de batalha.",
    referenciaPagina: "pp. 26–27",
    poderes: [
      {
        nex: 10,
        nome: "Iniciativa Aprimorada",
        custoPe: null,
        descricao:
          "Você recebe +5 em Iniciativa e uma ação de movimento adicional na primeira rodada.",
      },
      {
        nex: 40,
        nome: "Ataque Extra",
        custoPe: 2,
        descricao:
          "Uma vez por rodada, quando faz um ataque, você pode gastar 2 PE para fazer um ataque adicional.",
      },
      {
        nex: 65,
        nome: "Surto de Adrenalina",
        custoPe: 5,
        descricao:
          "Uma vez por rodada, você pode gastar 5 PE para realizar uma ação padrão ou de movimento adicional.",
      },
      {
        nex: 99,
        nome: "Sempre Alerta",
        custoPe: null,
        descricao: "Você recebe uma ação padrão adicional no início de cada cena de combate.",
      },
    ],
  },
  {
    chave: "tropa-de-choque",
    nome: "Tropa de Choque",
    classe: "combatente",
    descricao:
      "Você é duro na queda. Treinou seu corpo para resistir a traumas físicos, tornando-o praticamente inquebrável, e por isso não teme se colocar entre seus aliados e o perigo.",
    referenciaPagina: "pp. 26–27",
    poderes: [
      {
        nex: 10,
        nome: "Casca Grossa",
        custoPe: null,
        descricao:
          "Você recebe +1 PV para cada 5% de NEX e, quando faz um bloqueio, soma seu Vigor na resistência a dano recebida.",
      },
      {
        nex: 40,
        nome: "Cai Dentro",
        custoPe: 1,
        descricao:
          "Sempre que um oponente em alcance curto ataca um de seus aliados, você pode gastar uma reação e 1 PE para fazer com que esse oponente faça um teste de Vontade (DT Vig). Se falhar, o oponente deve atacar você em vez de seu aliado. Este poder só funciona se você puder ser efetivamente atacado e estiver no alcance do ataque (por exemplo, adjacente a um oponente atacando em corpo a corpo ou dentro do alcance de uma arma de ataque à distância). Um oponente que passe no teste de Vontade não pode ser afetado por seu poder Cai Dentro até o final da cena.",
      },
      {
        nex: 65,
        nome: "Duro de Matar",
        custoPe: 2,
        descricao:
          "Ao sofrer dano não paranormal, você pode gastar uma reação e 2 PE para reduzir esse dano à metade. Em NEX 85%, você pode usar esta habilidade para reduzir dano paranormal.",
      },
      {
        nex: 99,
        nome: "Inquebrável",
        custoPe: null,
        descricao:
          "Enquanto estiver machucado, você recebe +5 na Defesa e resistência a dano 5. Enquanto estiver morrendo, em vez do normal, você não fica indefeso e ainda pode realizar ações. Você ainda segue as regras de morte normalmente.",
      },
    ],
  },
];

/** Trilhas por classe (só Combatente por enquanto). */
export const TRILHAS_POR_CLASSE: Readonly<Record<ChaveClasse, readonly Trilha[]>> = {
  combatente: TRILHAS_COMBATENTE,
  especialista: [],
  ocultista: [],
};

/** Todas as trilhas do catálogo. */
export const TRILHAS: readonly Trilha[] = Object.values(TRILHAS_POR_CLASSE).flat();

/** Trilhas de uma classe. */
export function trilhasDaClasse(classe: ChaveClasse): readonly Trilha[] {
  return TRILHAS_POR_CLASSE[classe] ?? [];
}

/** Trilha pelo slug (`null` quando não existe). */
export function trilhaPorChave(chave: string): Trilha | null {
  return TRILHAS.find((trilha) => trilha.chave === chave) ?? null;
}

/** Poderes de uma trilha já liberados no NEX, na ordem do material. */
export function poderesDaTrilhaAte(
  trilha: Trilha,
  nex: number
): readonly PoderTrilha[] {
  return trilha.poderes.filter((poder) => poder.nex <= nex);
}
