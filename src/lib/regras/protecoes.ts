/**
 * Regras de proteção (tabelas 3.6 e 3.7): Derivação das características a
 * partir do tipo e das modificações, soma de Defesa das proteções equipadas e
 * troca de proteção equipada.
 *
 * Só matemática e leitura de dados — nada de React e nada de persistência.
 * A Defesa da ficha continua sendo `10 + agi + modificadores` (`defesa.ts`):
 * aqui só se calcula **quanto** a proteção soma nesse modificador.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  MODIFICACOES_PROTECAO,
  modificacaoProtecao,
  protecaoPorTipo,
  type ModificacaoProtecaoId,
  type ModificacaoProtecaoOficial,
  type TipoProtecao,
} from "@/lib/dados/protecoes";

/** Como a proteção fica guardada no item do inventário. */
export interface DadosProtecaoInventario {
  tipo: TipoProtecao;
  /** Defesa **da tabela** (5, 10 ou 2); as modificações entram na derivação. */
  defesa: number;
  /** Modificações aplicadas (tabela 3.7). */
  modificacoes?: readonly ModificacaoProtecaoId[];
  /** `true` quando está vestida: soma Defesa na ficha. */
  equipada?: boolean;
}

/** Item do inventário no mínimo necessário para as regras de proteção. */
interface ItemComProtecao {
  id: string;
  nome: string;
  protecao?: DadosProtecaoInventario;
}

/** Características finais de uma proteção já com as modificações aplicadas. */
export interface ProtecaoDerivada {
  tipo: TipoProtecao;
  defesa: number;
  espacos: number;
  categoria: string;
  rd: number;
  tiposResistencia: readonly string[];
  /** Penalidade em perícias que sofrem penalidade de carga (`0` quando não há). */
  penalidadeCarga: number;
  modificacoes: readonly ModificacaoProtecaoId[];
  bonusArea: number;
  bonusOcultar: number;
  dispensaTreinoOcultar: boolean;
}

const CATEGORIAS = ["0", "I", "II", "III", "IV", "V", "VI"] as const;

/**
 * Soma passos de categoria (`I` + 1 = `II`).
 *
 * A tabela usa `0`, `I`, `II`…; categoria desconhecida volta como veio, para
 * não inventar valor em item digitado à mão.
 */
export function somarCategoria(base: string, passos: number): string {
  const normalizada = base.trim().toUpperCase();
  const indice = CATEGORIAS.indexOf(normalizada as (typeof CATEGORIAS)[number]);
  if (indice < 0) return base.trim();
  const alvo = Math.min(CATEGORIAS.length - 1, Math.max(0, indice + passos));
  return CATEGORIAS[alvo];
}

/** Modificações que a tabela permite no tipo (sem olhar as já escolhidas). */
export function modificacoesDoTipo(tipo: TipoProtecao): readonly ModificacaoProtecaoOficial[] {
  return MODIFICACOES_PROTECAO.filter((modificacao) => modificacao.somenteEm.includes(tipo));
}

/** `true` quando a modificação pode entrar junto das já escolhidas. */
export function podeAplicarModificacao(
  tipo: TipoProtecao,
  selecionadas: readonly ModificacaoProtecaoId[],
  id: ModificacaoProtecaoId
): boolean {
  const modificacao = modificacaoProtecao(id);
  if (!modificacao) return false;
  if (!modificacao.somenteEm.includes(tipo)) return false;
  if (selecionadas.includes(id)) return false;
  return !modificacao.incompativelCom.some((outra) => selecionadas.includes(outra));
}

/**
 * Liga/desliga uma modificação respeitando as regras da tabela: só entra a que
 * o tipo aceita, modificação igual não se acumula e reforçada/discreta não
 * convivem (a que sai é a incompatível).
 */
export function alternarModificacao(
  tipo: TipoProtecao,
  selecionadas: readonly ModificacaoProtecaoId[],
  id: ModificacaoProtecaoId
): ModificacaoProtecaoId[] {
  if (selecionadas.includes(id)) return selecionadas.filter((outra) => outra !== id);

  const modificacao = modificacaoProtecao(id);
  if (!modificacao || !modificacao.somenteEm.includes(tipo)) return [...selecionadas];

  const semIncompativeis = selecionadas.filter(
    (outra) => !modificacao.incompativelCom.includes(outra)
  );
  return [...semIncompativeis, id];
}

/** Descarta o que o tipo não aceita (ficha antiga/editada à mão). */
export function normalizarModificacoes(
  tipo: TipoProtecao,
  selecionadas: readonly ModificacaoProtecaoId[]
): ModificacaoProtecaoId[] {
  return selecionadas.reduce<ModificacaoProtecaoId[]>((validas, id) => {
    if (!podeAplicarModificacao(tipo, validas, id)) return validas;
    return [...validas, id];
  }, []);
}

/**
 * Características finais: Defesa e espaços somados, RD e bônus de área/ocultar
 * das modificações e a categoria subindo **I por modificação**.
 */
export function derivarProtecao(
  tipo: TipoProtecao,
  modificacoes: readonly ModificacaoProtecaoId[] = []
): ProtecaoDerivada {
  const base = protecaoPorTipo(tipo) ?? protecaoPorTipo("leve")!;
  const ids = normalizarModificacoes(tipo, modificacoes);

  let defesa = base.defesa;
  let espacos = base.espacos;
  let rd = base.rd;
  let bonusArea = 0;
  let bonusOcultar = 0;
  let dispensaTreinoOcultar = false;

  for (const id of ids) {
    const modificacao = modificacaoProtecao(id);
    if (!modificacao) continue;
    defesa += modificacao.defesaExtra;
    espacos += modificacao.espacosExtra;
    if (modificacao.rd !== null) rd = Math.max(rd, modificacao.rd);
    bonusArea += modificacao.bonusArea;
    bonusOcultar += modificacao.bonusOcultar;
    dispensaTreinoOcultar = dispensaTreinoOcultar || modificacao.dispensaTreinoOcultar;
  }

  return {
    tipo,
    defesa,
    espacos: Math.max(0, espacos),
    categoria: somarCategoria(base.categoria, ids.length),
    rd,
    tiposResistencia: base.tiposResistencia,
    penalidadeCarga: base.penalidadeCarga,
    modificacoes: ids,
    bonusArea,
    bonusOcultar,
    dispensaTreinoOcultar,
  };
}

/** Derivação a partir do bloco guardado no item (ou `null` sem proteção). */
export function derivarItemProtecao(protecao?: DadosProtecaoInventario): ProtecaoDerivada | null {
  if (!protecao) return null;
  const derivada = derivarProtecao(protecao.tipo, protecao.modificacoes ?? []);
  // Defesa digitada à mão manda: a tabela só serve de base.
  const extra = derivada.defesa - (protecaoPorTipo(protecao.tipo)?.defesa ?? 0);
  return { ...derivada, defesa: protecao.defesa + extra };
}

/**
 * Espaços que o item ocupa de fato: os da proteção derivada (modificação
 * discreta/blindada/reforçada muda o valor) ou o campo digitado no item.
 */
export function espacosEfetivos(item: {
  espacos: number;
  protecao?: DadosProtecaoInventario;
}): number {
  const derivada = derivarItemProtecao(item.protecao);
  return derivada ? derivada.espacos : item.espacos;
}

/** Linha curta do card: `Proteção pesada · Defesa +10 · Cat. II · 5 esp.`. */
export function resumoProtecao(derivada: ProtecaoDerivada): string {
  return [
    derivada.tipo === "escudo" ? "Escudo" : `Proteção ${derivada.tipo}`,
    `Defesa +${derivada.defesa}`,
    `Cat. ${derivada.categoria}`,
    `${derivada.espacos} esp.`,
    ...(derivada.rd > 0 ? [`RD ${derivada.rd}`] : []),
  ].join(" · ");
}

/** Proteção equipada, pronta para exibir e somar. */
export interface ProtecaoEquipada {
  id: string;
  nome: string;
  derivada: ProtecaoDerivada;
}

/** Soma das proteções equipadas (escudo acumula com a do corpo). */
export interface ResumoProtecoes {
  defesa: number;
  rd: number;
  tiposResistencia: readonly string[];
  /**
   * Penalidade das proteções equipadas nas perícias que sofrem penalidade de
   * carga (proteção pesada: −5). Somada à da sobrecarga.
   */
  penalidadeCarga: number;
  corpo: ProtecaoEquipada | null;
  escudo: ProtecaoEquipada | null;
  equipadas: readonly ProtecaoEquipada[];
}

/** Proteções vestidas na ficha, com a Defesa somada. */
export function resumoProtecoes(itens: readonly ItemComProtecao[]): ResumoProtecoes {
  const equipadas: ProtecaoEquipada[] = [];

  for (const item of itens) {
    if (!item.protecao?.equipada) continue;
    const derivada = derivarItemProtecao(item.protecao);
    if (!derivada) continue;
    equipadas.push({ id: item.id, nome: item.nome, derivada });
  }

  const corpo = equipadas.find((entrada) => entrada.derivada.tipo !== "escudo") ?? null;
  const escudo = equipadas.find((entrada) => entrada.derivada.tipo === "escudo") ?? null;

  return {
    defesa: equipadas.reduce((total, entrada) => total + entrada.derivada.defesa, 0),
    rd: corpo ? corpo.derivada.rd : 0,
    tiposResistencia: corpo ? corpo.derivada.tiposResistencia : [],
    penalidadeCarga: equipadas.reduce(
      (total, entrada) => total + entrada.derivada.penalidadeCarga,
      0
    ),
    corpo,
    escudo,
    equipadas,
  };
}

/**
 * Equipa/desequipa um item.
 *
 * O corpo é um slot só (vestir uma pesada tira a leve), o escudo é outro e
 * acumula; equipar um escudo tira o outro escudo.
 */
export function alternarEquipada<T extends ItemComProtecao>(
  itens: readonly T[],
  id: string
): T[] {
  const alvo = itens.find((item) => item.id === id);
  if (!alvo?.protecao) return [...itens];

  const estavaEquipado = alvo.protecao.equipada === true;
  const tipo = alvo.protecao.tipo;

  return itens.map((item) => {
    if (item.id === id) {
      const { equipada: _ignorada, ...resto } = item.protecao!;
      return { ...item, protecao: { ...resto, equipada: !estavaEquipado } };
    }

    if (estavaEquipado || !item.protecao?.equipada) return item;
    const mesmoSlot = tipo === "escudo" ? item.protecao.tipo === "escudo" : item.protecao.tipo !== "escudo";
    if (!mesmoSlot) return item;

    const { equipada: _ignorada, ...resto } = item.protecao;
    return { ...item, protecao: { ...resto, equipada: false } };
  });
}
