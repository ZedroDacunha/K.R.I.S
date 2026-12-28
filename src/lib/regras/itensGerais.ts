/**
 * Acessórios da tabela 3.8 — **kit de perícia**, **utensílio** e **vestimenta**.
 *
 * Regras do material:
 * - **Kit de perícia** (categoria 0, 1 espaço): sem o kit você sofre −5 nos
 *   testes da perícia correspondente.
 * - **Utensílio** (categoria I, 1 espaço): +2 em testes de uma perícia, exceto
 *   Luta e Pontaria; precisa estar empunhado.
 * - **Vestimenta** (categoria I, 1 espaço): +2 em testes de uma perícia, exceto
 *   Luta e Pontaria; no máximo duas; vestir/despir é uma ação completa.
 * - **Bônus de itens não são cumulativos entre si**: dois utensílios na mesma
 *   perícia continuam dando +2, não +4.
 *
 * Nada aqui bloqueia a ficha: os limites viram aviso, como pedido.
 *
 * Módulo puro: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { PERICIAS, type ChavePericia } from "@/lib/dados/pericias";
import { PERICIAS_SEM_BONUS_ACESSORIO } from "@/lib/dados/acessoriosModificacoes";
import {
  ROTULOS_ACESSORIO,
  type TipoAcessorio,
} from "@/lib/dados/equipamentosGerais";
import type { ItemInventario } from "@/schemas/ficha";
import {
  bonusDoAcessorioNaPericia,
  derivarAcessorio,
  type DadosAcessorio,
} from "./acessoriosModificacoes";

/** Bônus de um utensílio/vestimenta em uma perícia. */
export const BONUS_ACESSORIO = 2;

/** Penalidade por usar uma perícia que pede kit sem tê-lo. */
export const PENALIDADE_SEM_KIT = 5;

/** Máximo de vestimentas (o material pede no máximo duas). */
export const MAX_VESTIMENTAS = 2;

/** Perícias que não aceitam o bônus de utensílio nem de vestimenta. */
export const PERICIAS_SEM_ACESSORIO: readonly ChavePericia[] =
  PERICIAS_SEM_BONUS_ACESSORIO;

/** Texto das regras de cada acessório (para a ficha e o formulário). */
export const REGRAS_ACESSORIO: Readonly<Record<TipoAcessorio, string>> = {
  kit: `Sem o kit, você sofre −${PENALIDADE_SEM_KIT} nos testes da perícia correspondente.`,
  utensilio: `+${BONUS_ACESSORIO} nos testes de uma perícia (exceto Luta e Pontaria). Precisa estar empunhado.`,
  vestimenta: `+${BONUS_ACESSORIO} nos testes de uma perícia (exceto Luta e Pontaria). No máximo ${MAX_VESTIMENTAS}; vestir ou despir é uma ação completa.`,
};

/** Lembrete do material: bônus de itens não se somam. */
export const TEXTO_BONUS_NAO_CUMULATIVO =
  "Bônus fornecidos por itens não são cumulativos: dois acessórios na mesma perícia ainda dão +2.";

/** Item mínimo para as contas de acessório. */
interface ItemComAcessorio {
  acessorio?: DadosAcessorio;
  /** Utensílio só vale empunhado; vestimenta, vestida. */
  uso?: "empunhado" | "vestido";
}

/** `true` quando a perícia aceita utensílio/vestimenta. */
export function periciaAceitaAcessorio(pericia: ChavePericia): boolean {
  return !PERICIAS_SEM_ACESSORIO.includes(pericia);
}

/**
 * Perícias oferecidas para um acessório: o kit serve a qualquer perícia; o
 * utensílio e a vestimenta ficam sem Luta e Pontaria (não dão bônus nelas).
 */
export function periciasDoAcessorio(tipo: TipoAcessorio): ChavePericia[] {
  return PERICIAS.filter(
    (pericia) => tipo === "kit" || periciaAceitaAcessorio(pericia.chave)
  ).map((pericia) => pericia.chave);
}

/** Acessórios do inventário que dão bônus em uma perícia. */
export function acessoriosDaPericia(
  itens: readonly ItemComAcessorio[],
  pericia: ChavePericia
): Array<{ item: ItemComAcessorio; tipo: TipoAcessorio }> {
  return itens.flatMap((item) => {
    const tipo = item.acessorio?.tipo;
    if (!tipo || tipo === "kit") return [];
    const derivado = derivarAcessorio(item.acessorio, { categoria: "0", espacos: 0 });
    if (bonusDoAcessorioNaPericia(derivado, pericia) <= 0) return [];
    return [{ item, tipo }];
  });
}

/**
 * Bônus de item na perícia: **+2 no máximo**, mesmo com vários acessórios.
 *
 * O material só considera o acessório **em uso**: utensílio precisa estar
 * empunhado e vestimenta, vestida. `kit` não dá bônus (a regra dele é a
 * penalidade de −5 sem o kit), e Luta e Pontaria ficam de fora.
 */
export function bonusDeItensNaPericia(
  itens: readonly ItemComAcessorio[],
  pericia: ChavePericia
): number {
  if (!periciaAceitaAcessorio(pericia)) return 0;
  const valores = itens.flatMap((item) => {
    const tipo = item.acessorio?.tipo;
    if (!tipo || tipo === "kit") return [];
    if (tipo === "utensilio" && item.uso !== "empunhado") return [];
    if (tipo === "vestimenta" && item.uso !== "vestido") return [];
    const derivado = derivarAcessorio(item.acessorio, { categoria: "0", espacos: 0 });
    const valor = bonusDoAcessorioNaPericia(derivado, pericia);
    return valor > 0 ? [valor] : [];
  });
  // Bônus de itens não são cumulativos: vale o maior, nunca a soma.
  return valores.length > 0 ? Math.max(...valores) : 0;
}

/**
 * Penalidade por fazer um teste que **exige kit** sem ter o kit daquela perícia.
 * A tabela 2.1 marca a coluna Kit (Crime, Enganação, Medicina e Tecnologia).
 */
export function penalidadeDeKit(usaKit: boolean, temKit: boolean): number {
  return usaKit && !temKit ? -PENALIDADE_SEM_KIT : 0;
}

/** `true` quando a perícia tem pelo menos um kit na mochila. */
export function temKitDaPericia(
  itens: readonly ItemComAcessorio[],
  pericia: ChavePericia
): boolean {
  return itens.some((item) => {
    const dados = item.acessorio;
    if (!dados) return false;
    if (dados.tipo === "kit" && dados.pericia === pericia) return true;
    // Instrumental: o acessório vale como kit da perícia escolhida.
    const derivado = derivarAcessorio(dados, { categoria: "0", espacos: 0 });
    return derivado?.kit === pericia;
  });
}

/** Resumo dos acessórios da mochila. */
export interface ResumoAcessorios {
  kits: number;
  utensilios: number;
  /** Vestimentas na mochila (vestidas ou não). */
  vestimentas: number;
  /** Vestimentas marcadas como vestidas — só elas contam para o limite. */
  vestimentasEmUso: number;
  /** Aviso quando passa de duas vestimentas em uso (não trava). */
  vestimentasAcimaDoLimite: boolean;
}

/** Conta kits, utensílios e vestimentas da mochila. */
export function resumoAcessorios(itens: readonly ItemComAcessorio[]): ResumoAcessorios {
  const contar = (tipo: TipoAcessorio) =>
    itens.filter((item) => item.acessorio?.tipo === tipo).length;
  const vestimentas = contar("vestimenta");
  const vestimentasEmUso = itens.filter(
    (item) => item.acessorio?.tipo === "vestimenta" && item.uso === "vestido"
  ).length;
  return {
    kits: contar("kit"),
    utensilios: contar("utensilio"),
    vestimentas,
    vestimentasEmUso,
    vestimentasAcimaDoLimite: vestimentasEmUso > MAX_VESTIMENTAS,
  };
}

/**
 * Lembrete de uso do acessório: utensílio precisa estar empunhado e vestimenta,
 * vestida. O bônus não depende da marca (nada bloqueia), mas o aviso aparece.
 */
export function avisoUsoAcessorio(item: {
  acessorio?: { tipo: TipoAcessorio };
  uso?: "empunhado" | "vestido";
}): string | null {
  if (item.acessorio?.tipo === "utensilio" && item.uso !== "empunhado") {
    return "Marque como empunhado: a regra pede o utensílio na mão.";
  }
  if (item.acessorio?.tipo === "vestimenta" && item.uso !== "vestido") {
    return "Marque como vestida: vestir/despir é uma ação completa.";
  }
  return null;
}

/** Rótulo curto do acessório (`Utensílio · Furtividade`). */
export function rotuloAcessorio(item: {
  acessorio?: { tipo: TipoAcessorio; pericia?: ChavePericia };
}): string {
  const tipo = item.acessorio?.tipo;
  if (!tipo) return "";
  const rotulo = ROTULOS_ACESSORIO[tipo];
  return item.acessorio?.pericia ? `${rotulo} · ${item.acessorio.pericia}` : rotulo;
}

/** Itens que são acessórios (para o card e as contas). */
export function itensAcessorio(itens: readonly ItemInventario[]): ItemInventario[] {
  return itens.filter((item) => Boolean(item.acessorio?.tipo));
}
