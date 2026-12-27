/**
 * **Patentes** da Ordem (manual do autor, Tabela 3.1, pp. 51–52).
 *
 * **Transcrição, não invenção.** A tabela traz os pontos de prestígio de cada
 * patente, o limite de crédito e quantos itens de cada categoria a Ordem
 * libera. O `—` da tabela vira `0` (categoria indisponível naquela patente).
 *
 * A patente da ficha continua sendo texto livre; o catálogo serve para
 * derivar a patente dos PP e mostrar crédito e limites (`regras/patentes.ts`).
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Categorias de item que a patente limita. */
export const CATEGORIAS_PATENTE = ["I", "II", "III", "IV"] as const;

/** Categoria limitada pela patente. */
export type CategoriaPatente = (typeof CATEGORIAS_PATENTE)[number];

/** Chave estável de cada patente (slug sem acento). */
export type ChavePatente =
  | "recruta"
  | "operador"
  | "agente-especial"
  | "oficial-de-operacoes"
  | "agente-de-elite";

/** Nível do limite de crédito. */
export type NivelCredito = "baixo" | "medio" | "alto" | "ilimitado";

/** Uma patente da Ordem. */
export interface Patente {
  chave: ChavePatente;
  nome: string;
  /** Pontos de prestígio mínimos para estar nela. */
  ppMinimo: number;
  credito: NivelCredito;
  /** Quantos itens de cada categoria a patente libera (`0` = indisponível). */
  limites: Readonly<Record<CategoriaPatente, number>>;
  descricao: string;
  referenciaPagina: string;
}

/** A Tabela 3.1: Patentes. */
export const PATENTES: readonly Patente[] = [
  {
    chave: "recruta",
    nome: "Recruta",
    ppMinimo: 0,
    credito: "baixo",
    limites: { I: 2, II: 0, III: 0, IV: 0 },
    descricao: "Agente novato, ainda sem experiência em missões.",
    referenciaPagina: "pp. 51–52",
  },
  {
    chave: "operador",
    nome: "Operador",
    ppMinimo: 20,
    credito: "medio",
    limites: { I: 3, II: 1, III: 0, IV: 0 },
    descricao:
      "Já possui alguma experiência e resolveu alguns casos paranormais. Patente da maioria dos membros da Ordem.",
    referenciaPagina: "pp. 51–52",
  },
  {
    chave: "agente-especial",
    nome: "Agente especial",
    ppMinimo: 50,
    credito: "medio",
    limites: { I: 3, II: 2, III: 1, IV: 0 },
    descricao:
      "Agente experiente, chamado para resolver casos difíceis e complexos, que exigem grande conhecimento e capacidade. Um agente especial já pode indicar novos recrutas para a Ordem.",
    referenciaPagina: "pp. 51–52",
  },
  {
    chave: "oficial-de-operacoes",
    nome: "Oficial de operações",
    ppMinimo: 100,
    credito: "alto",
    limites: { I: 3, II: 3, III: 2, IV: 1 },
    descricao:
      "Com dezenas de casos resolvidos, esses agentes são acionados para missões de alta importância e perigo. Têm acesso à maioria dos arquivos confidenciais, além de prisioneiros e objetos amaldiçoados mantidos dentro da Ordem.",
    referenciaPagina: "pp. 51–52",
  },
  {
    chave: "agente-de-elite",
    nome: "Agente de elite",
    ppMinimo: 200,
    credito: "ilimitado",
    limites: { I: 3, II: 3, III: 3, IV: 2 },
    descricao:
      "As grandes lendas da Ordem, os raros agentes que sobreviveram à guerra contra o Outro Lado por muitos anos. Os melhores entre os melhores, chamados pela Ordem para resolver casos que envolvem perigos de escala global.",
    referenciaPagina: "pp. 51–52",
  },
];

/** Um evento que rende (ou custa) pontos de prestígio por missão. */
export interface EventoPrestigio {
  evento: string;
  /** Pontos ganhos (positivo) ou perdidos (negativo). */
  pontos: number;
}

/** A Tabela 3.2: pontos de prestígio por missão. */
export const EVENTOS_PRESTIGIO: readonly EventoPrestigio[] = [
  { evento: "Solução do caso", pontos: 10 },
  { evento: "Pista adicional encontrada", pontos: 2 },
  { evento: "Morte de inocente", pontos: -2 },
  { evento: "Morte de membro do grupo", pontos: -5 },
];

/** Notas do material sobre o limite de itens (categoria 0 e acima de IV). */
export const NOTAS_LIMITE_ITENS = {
  categoriaZero:
    "Itens de categoria 0 não têm limite pela patente — só a capacidade de carga.",
  acimaDeIV:
    "Item acima de IV: reduza a categoria para IV ou menos para poder escolhê-lo.",
  porMissao:
    "A patente diz quantos itens de cada categoria você escolhe em cada missão.",
} as const;

/** Descrição de cada nível de limite de crédito. */
export const CREDITOS: Readonly<Record<NivelCredito, { rotulo: string; descricao: string }>> = {
  baixo: {
    rotulo: "Baixo",
    descricao:
      "Você tem aprovação para comprar mantimentos básicos como comida, roupas e remédios. Também pode comprar passagens de transporte público, como ônibus, metrô ou trem, alugar veículos comuns e usar serviços particulares de transporte, como táxi. Pode se hospedar em acomodações simples (descanso normal), como pensões e hotéis com três estrelas ou menos. Por fim, pode utilizar serviços emergenciais como mecânicos ou socorro médico.",
  },
  medio: {
    rotulo: "Médio",
    descricao:
      "Você tem acesso a passagens aéreas e acomodações de boa qualidade (descanso confortável), e pode pagar por qualquer produto ou serviço comum que precisar.",
  },
  alto: {
    rotulo: "Alto",
    descricao:
      "Este limite cobre qualquer despesa necessária, incluindo acomodações da melhor qualidade (descanso luxuoso), contanto que não seja absurda, a critério do mestre.",
  },
  ilimitado: {
    rotulo: "Ilimitado",
    descricao:
      "Equipes de elite têm acesso ilimitado aos recursos da Ordem, pois costumam ser enviados em missões de extrema importância. No entanto, ainda estão limitados a produtos e serviços disponíveis no lugar onde estiverem.",
  },
};
