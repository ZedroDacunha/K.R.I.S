/**
 * Arma favorita (poder **A Favorita**, trilha Aniquilador).
 *
 * O poder reduz a categoria da arma escolhida em I; Técnica Secreta (NEX 40%)
 * leva a redução a II e Máquina de Matar (NEX 99%) a III. A ficha guarda a
 * marca `arma.favorita` no item e a redução é **derivada** da trilha e do NEX —
 * então trocar de trilha não deixa categoria "presa" no item.
 *
 * Categoria é texto no catálogo (`0`, `I`, `II`, `III`…). Aqui ela é lida como
 * número, reduzida (com piso em 0) e escrita de volta em algarismo romano.
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "@/lib/dados/classes";
import { poderesDaTrilhaAte } from "@/lib/dados/habilidades/trilhasCombatente";
import type { ItemInventario } from "@/schemas/ficha";

import { trilhaDaFicha } from "./trilhas";

/** Algarismos aceitos na coluna de categoria do catálogo (0 a V). */
const ROMANOS = ["0", "I", "II", "III", "IV", "V"] as const;

/**
 * Redução da categoria concedida pela trilha no NEX atual:
 * `0` (sem poder), `1` (A Favorita), `2` (Técnica Secreta) ou `3` (Máquina de Matar).
 */
export function reducaoDaArmaFavorita(
  classe: ChaveClasse,
  trilhaId: string | null | undefined,
  nex: number
): number {
  const trilha = trilhaDaFicha(classe, trilhaId);
  if (!trilha) return 0;

  const nomes = poderesDaTrilhaAte(trilha, nex).map((poder) => poder.nome);
  if (nomes.includes("Máquina de Matar")) return 3;
  if (nomes.includes("Técnica Secreta")) return 2;
  if (nomes.includes("A Favorita")) return 1;
  return 0;
}

/** Categoria em número (`"II"` → `2`); `null` quando o texto não é algarismo conhecido. */
export function categoriaNumerica(categoria: string): number | null {
  const limpo = categoria.trim().toUpperCase();
  if (limpo.length === 0) return null;
  const numero = Number(limpo);
  if (Number.isInteger(numero) && numero >= 0 && numero <= 9) return numero;
  const indice = ROMANOS.indexOf(limpo as (typeof ROMANOS)[number]);
  return indice >= 0 ? indice : null;
}

/** Número de volta para categoria (`2` → `"II"`), em romano até V. */
export function formatarCategoria(valor: number): string {
  const seguro = Math.min(Math.max(0, Math.trunc(valor)), ROMANOS.length - 1);
  return ROMANOS[seguro];
}

/** Resultado da leitura de categoria com a redução da arma favorita. */
export interface CategoriaComFavorita {
  /** Categoria "de tabela" do item, como veio do catálogo. */
  original: string;
  /** Categoria efetiva já com a redução (igual à original quando não muda). */
  efetiva: string;
  /** Níveis reduzidos de fato (nunca mais que o valor da categoria). */
  reducao: number;
  /** `true` quando a categoria efetiva difere da original. */
  mudou: boolean;
}

/**
 * Aplica a redução da arma favorita na categoria do item.
 *
 * Sem redução, sem marca `favorita` ou categoria não numérica, devolve a
 * categoria original intacta — nunca inventa valor.
 */
export function categoriaComFavorita(
  categoria: string,
  reducao: number,
  favorita: boolean
): CategoriaComFavorita {
  const original = categoria.trim();
  const numero = categoriaNumerica(original);
  if (!favorita || reducao <= 0 || numero === null) {
    return { original, efetiva: original, reducao: 0, mudou: false };
  }

  const efetivaNumero = Math.max(0, numero - reducao);
  const efetiva = formatarCategoria(efetivaNumero);
  return {
    original,
    efetiva,
    reducao: numero - efetivaNumero,
    mudou: efetiva !== formatarCategoria(numero),
  };
}

/** Rótulo curto da redução (`−II`), para badge e dica. */
export function rotuloReducao(reducao: number): string {
  return reducao <= 0 ? "—" : `−${formatarCategoria(reducao)}`;
}

/** `true` quando o item é uma arma marcada como favorita. */
export function ehArmaFavorita(item: ItemInventario): boolean {
  return item.arma?.favorita === true;
}

/** Arma favorita da mochila (no máximo uma; a primeira quando houver mais). */
export function armaFavoritaDaMochila(itens: readonly ItemInventario[]): ItemInventario | null {
  return itens.find((item) => ehArmaFavorita(item)) ?? null;
}

/**
 * Marca `id` como arma favorita e desmarca as outras — a favorita é uma só.
 * `id` igual ao atual desmarca (o toque de novo desfaz a escolha).
 */
export function alternarArmaFavorita(
  itens: readonly ItemInventario[],
  id: string
): ItemInventario[] {
  const jaEra = itens.some((item) => item.id === id && ehArmaFavorita(item));

  return itens.map((item) => {
    if (!item.arma) return item;
    const marcar = !jaEra && item.id === id;
    if (marcar === (item.arma.favorita === true)) return item;
    const arma = { ...item.arma };
    if (marcar) arma.favorita = true;
    else delete arma.favorita;
    return { ...item, arma };
  });
}
