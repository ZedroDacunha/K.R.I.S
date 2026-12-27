/**
 * Tabela 3.8 — **Equipamentos Gerais** (transcrição da tabela do material).
 *
 * Cada linha traz só o que a tabela mostra: nome, categoria e espaços. As
 * descrições de leitura dos itens ainda não foram transcritas; por isso o
 * catálogo monta uma linha mecânica ("explosivo · categoria I · 1 espaço") em
 * vez de inventar texto de sabor.
 *
 * Os três acessórios (**kit de perícia**, **utensílio** e **vestimenta**) têm
 * regra própria no material e ficam marcados com `acessorio`.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Grupos da tabela 3.8. */
export const GRUPOS_EQUIPAMENTO_GERAL = ["acessorios", "explosivos", "operacionais"] as const;

/** Grupo de um equipamento geral. */
export type GrupoEquipamentoGeral = (typeof GRUPOS_EQUIPAMENTO_GERAL)[number];

/** Rótulo de cada grupo. */
export const ROTULOS_GRUPO_EQUIPAMENTO: Readonly<Record<GrupoEquipamentoGeral, string>> = {
  acessorios: "Acessórios",
  explosivos: "Explosivos",
  operacionais: "Itens operacionais",
};

/** Acessórios com regra própria (tabela 3.8). */
export const TIPOS_ACESSORIO = ["kit", "utensilio", "vestimenta"] as const;

/** Tipo de acessório. */
export type TipoAcessorio = (typeof TIPOS_ACESSORIO)[number];

/** Rótulo de cada acessório. */
export const ROTULOS_ACESSORIO: Readonly<Record<TipoAcessorio, string>> = {
  kit: "Kit de perícia",
  utensilio: "Utensílio",
  vestimenta: "Vestimenta",
};

/** Uma linha da tabela 3.8. */
export interface EquipamentoGeral {
  nome: string;
  /** Categoria (`0`, `I`…). */
  categoria: string;
  /** Espaços; `null` quando a tabela marca `*`. */
  espacos: number | null;
  grupo: GrupoEquipamentoGeral;
  /** Marca os três acessórios da tabela. */
  acessorio?: TipoAcessorio;
  /** Espaços extras de carga que o item oferece (mochila militar: 2). */
  capacidadeExtra?: number;
  /** Observação curta quando a tabela usa `*`. */
  nota?: string;
}

/** Tabela 3.8 transcrita, na ordem do material. */
export const EQUIPAMENTOS_GERAIS: readonly EquipamentoGeral[] = [
  // Acessórios
  { nome: "Kit de perícia", categoria: "0", espacos: 1, grupo: "acessorios", acessorio: "kit" },
  { nome: "Utensílio", categoria: "I", espacos: 1, grupo: "acessorios", acessorio: "utensilio" },
  { nome: "Vestimenta", categoria: "I", espacos: 1, grupo: "acessorios", acessorio: "vestimenta" },

  // Explosivos
  { nome: "Granada de atordoamento", categoria: "0", espacos: 1, grupo: "explosivos" },
  { nome: "Granada de fragmentação", categoria: "I", espacos: 1, grupo: "explosivos" },
  { nome: "Granada de fumaça", categoria: "0", espacos: 1, grupo: "explosivos" },
  { nome: "Granada incendiária", categoria: "I", espacos: 1, grupo: "explosivos" },
  { nome: "Mina antipessoal", categoria: "I", espacos: 1, grupo: "explosivos" },

  // Itens operacionais
  { nome: "Algemas", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Arpéu", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Bandoleira", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Binóculos", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Bloqueador de sinal", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Cicatrizante", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Corda", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Equipamento de sobrevivência", categoria: "0", espacos: 2, grupo: "operacionais" },
  { nome: "Lanterna tática", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Máscara de gás", categoria: "0", espacos: 1, grupo: "operacionais" },
  {
    nome: "Mochila militar",
    categoria: "I",
    espacos: 0,
    grupo: "operacionais",
    capacidadeExtra: 2,
  },
  { nome: "Óculos de visão térmica", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Pé de cabra", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Pistola de dardos", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Pistola sinalizadora", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Soqueira", categoria: "0", espacos: 1, grupo: "operacionais" },
  { nome: "Spray de pimenta", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Taser", categoria: "I", espacos: 1, grupo: "operacionais" },
  { nome: "Traje hazmat", categoria: "I", espacos: 2, grupo: "operacionais" },
];

/** Linha da tabela 3.8 pelo nome normalizado. */
export function equipamentoGeralPorNome(nome: string): EquipamentoGeral | undefined {
  const alvo = nome.trim().toLowerCase();
  return EQUIPAMENTOS_GERAIS.find((item) => item.nome.toLowerCase() === alvo);
}
