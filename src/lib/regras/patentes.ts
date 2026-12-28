/**
 * Patente do agente: derivada dos **pontos de prestígio** (Tabela 3.1) e usada
 * para ler o limite de crédito e o limite de itens por categoria.
 *
 * O texto `ficha.patente` continua livre — fichas antigas e patentes de casa
 * seguem válidas. Aqui ficam só as consultas puras: quem quiser a patente da
 * tabela usa `patentePorPrestigio(ficha.prestigio)` e pode aplicar o nome.
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  CATEGORIAS_PATENTE,
  CREDITOS,
  PATENTES,
  type CategoriaPatente,
  type NivelCredito,
  type Patente,
} from "@/lib/dados/patentes";
import type { ItemInventario } from "@/schemas/ficha";

import { categoriaComFavorita } from "./armaFavorita";
import { derivarItemProtecao } from "./protecoes";

/** Normaliza nome de patente para comparar (`Agente Especial` = `agente especial`). */
function normalizarNome(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ");
}

/**
 * Patente da tabela pelo **nome escrito na ficha** (`null` quando é livre).
 *
 * A patente da ficha é escolha do jogador: esta consulta só reconhece os nomes
 * da Tabela 3.1 para mostrar crédito e limites, sem trocar o texto.
 */
export function patentePorNome(nome: string): Patente | null {
  const alvo = normalizarNome(nome);
  if (!alvo) return null;
  return PATENTES.find((patente) => normalizarNome(patente.nome) === alvo) ?? null;
}

/** Patente da tabela para um total de PP (`Recruta` abaixo de 20). */
export function patentePorPrestigio(prestigio: number): Patente {
  const pontos = Number.isFinite(prestigio) ? Math.max(0, prestigio) : 0;
  let atual = PATENTES[0];
  for (const patente of PATENTES) {
    if (pontos >= patente.ppMinimo) atual = patente;
  }
  return atual;
}

/** Próxima patente da tabela (`null` em Agente de elite). */
export function proximaPatente(prestigio: number): Patente | null {
  const atual = patentePorPrestigio(prestigio);
  const indice = PATENTES.findIndex((patente) => patente.chave === atual.chave);
  return PATENTES[indice + 1] ?? null;
}

/** Quantos PP faltam para a próxima patente (`null` quando já é a última). */
export function ppParaProximaPatente(prestigio: number): number | null {
  const proxima = proximaPatente(prestigio);
  if (!proxima) return null;
  return Math.max(0, proxima.ppMinimo - Math.max(0, prestigio));
}

/** Crédito da patente (rótulo + descrição do manual). */
export function creditoDaPatente(patente: Patente): { rotulo: string; descricao: string } {
  return CREDITOS[patente.credito];
}

/** Rótulo curto do nível de crédito (`Médio`). */
export function rotuloCredito(nivel: NivelCredito): string {
  return CREDITOS[nivel].rotulo;
}

/**
 * Categoria do item como a tabela lê: `I`–`IV`.
 *
 * A proteção usa a categoria **derivada** (as modificações somam I), igual ao
 * que o inventário mostra. Categoria `0`, vazia ou fora da tabela não entra
 * no limite de patente.
 */
export function categoriaDeItem(
  item: ItemInventario,
  opcoes?: { reducaoFavorita?: number }
): CategoriaPatente | null {
  const derivada = derivarItemProtecao(item.protecao);
  const base = derivada ? derivada.categoria : item.categoria;
  // A Favorita reduz a categoria da arma na leitura da ficha; o limite da
  // patente tem de ler a mesma categoria que o card mostra.
  const comFavorita =
    item.arma?.favorita && (opcoes?.reducaoFavorita ?? 0) > 0
      ? categoriaComFavorita(base, opcoes?.reducaoFavorita ?? 0, true).efetiva
      : base;
  const texto = comFavorita.trim().toUpperCase();
  return (CATEGORIAS_PATENTE as readonly string[]).includes(texto)
    ? (texto as CategoriaPatente)
    : null;
}

/** Limite de itens da categoria na patente (`0` = indisponível). */
export function limiteDaCategoria(patente: Patente, categoria: CategoriaPatente): number {
  return patente.limites[categoria] ?? 0;
}

/** Situação de uma categoria: limite da patente e quantos itens a ficha tem. */
export interface SituacaoCategoria {
  categoria: CategoriaPatente;
  /** Itens de categoria I–IV na mochila (proteção pela categoria derivada). */
  usados: number;
  limite: number;
  /** `true` quando a mochila passa do que a patente libera. */
  excedido: boolean;
  /** `true` quando a patente não libera nada dessa categoria. */
  indisponivel: boolean;
}

/** Limite por categoria × uso atual, na ordem I, II, III, IV. */
export function resumoLimitesPorCategoria(
  itens: readonly ItemInventario[],
  patente: Patente,
  opcoes?: { reducaoFavorita?: number }
): SituacaoCategoria[] {
  const contagem = new Map<CategoriaPatente, number>();
  for (const item of itens) {
    const categoria = categoriaDeItem(item, opcoes);
    if (categoria) contagem.set(categoria, (contagem.get(categoria) ?? 0) + 1);
  }

  return CATEGORIAS_PATENTE.map((categoria) => {
    const limite = limiteDaCategoria(patente, categoria);
    const usados = contagem.get(categoria) ?? 0;
    return {
      categoria,
      usados,
      limite,
      excedido: usados > limite,
      indisponivel: limite === 0,
    };
  });
}

/** Frase curta da próxima promoção (`6 PP para Operador`), ou `null`. */
export function textoProximaPatente(prestigio: number): string | null {
  const proxima = proximaPatente(prestigio);
  const faltam = ppParaProximaPatente(prestigio);
  if (!proxima || faltam === null) return null;
  return `${faltam} PP para ${proxima.nome}`;
}
