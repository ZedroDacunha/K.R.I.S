/**
 * Vínculo entre armas e munições (tabelas 3.3 e 3.5).
 *
 * A ficha mostra qual munição a arma consome, avisa quando ela não está na
 * mochila e sinaliza o **Calibre Grosso**, que só rende o dado extra com
 * munição de calibre grosso (balas longas). Nada bloqueia: os avisos aparecem.
 *
 * Módulo puro: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { MUNICAO_POR_ARMA, PALAVRAS_MUNICAO } from "@/lib/dados/armasMunicoes";
import { normalizarTexto } from "@/lib/utils/texto";
import {
  ROTULOS_MUNICAO,
  tipoMunicaoDoItem,
  type TipoMunicao,
} from "@/lib/regras/municoes";
import type { ItemInventario } from "@/schemas/ficha";

/** Munição que a arma consome, ou `null` quando não é arma de munição. */
export function municaoDaArma(nome: string): TipoMunicao | null {
  // Hífens viram espaço (`Lança-chamas` → `lanca chamas`).
  const chave = normalizarTexto(nome)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (chave.length === 0) return null;

  const exata = MUNICAO_POR_ARMA[chave];
  if (exata) return exata as TipoMunicao;

  for (const { trecho, municao } of PALAVRAS_MUNICAO) {
    if (chave.includes(trecho)) return municao as TipoMunicao;
  }
  return null;
}

/** Munição de **calibre grosso**: balas longas. */
export const MUNICAO_CALIBRE_GROSSO: TipoMunicao = "balas-longas";

/** `true` quando a arma usa a munição pedida pelo Calibre Grosso. */
export function aceitaCalibreGrosso(nome: string): boolean {
  return municaoDaArma(nome) === MUNICAO_CALIBRE_GROSSO;
}

/** Conta as munições da mochila por tipo. */
export function municoesNaMochila(
  itens: readonly ItemInventario[]
): Readonly<Record<TipoMunicao, number>> {
  const contagem: Record<TipoMunicao, number> = {
    flechas: 0,
    "balas-curtas": 0,
    "balas-longas": 0,
    cartuchos: 0,
    foguete: 0,
    combustivel: 0,
  };
  for (const item of itens) {
    if (item.tipoItem !== "municao" && !item.municao) continue;
    const tipo = tipoMunicaoDoItem(item);
    if (tipo) contagem[tipo] += 1;
  }
  return contagem;
}

/** `true` quando existe munição compatível na mochila. */
export function temMunicaoDaArma(nome: string, itens: readonly ItemInventario[]): boolean {
  const tipo = municaoDaArma(nome);
  if (!tipo) return true;
  return municoesNaMochila(itens)[tipo] > 0;
}

/** Nomes das armas da mochila que usam uma munição. */
export function armasQueUsamMunicao(
  itens: readonly ItemInventario[],
  tipo: TipoMunicao
): string[] {
  return itens
    .filter((item) => item.arma && municaoDaArma(item.nome) === tipo)
    .map((item) => item.nome);
}

/** Resumo curto (`Balas longas`), ou `null` quando a arma não usa munição. */
export function resumoMunicaoDaArma(nome: string): string | null {
  const tipo = municaoDaArma(nome);
  return tipo ? ROTULOS_MUNICAO[tipo] : null;
}

/** Aviso exibido no card da arma. */
export interface AvisoMunicaoArma {
  tipo: "sem-municao" | "calibre-grosso";
  texto: string;
}

/** Avisos de munição da arma (nunca bloqueiam). */
export function avisosDeMunicao(
  arma: { nome: string; modificacoes?: readonly string[] },
  itens: readonly ItemInventario[]
): AvisoMunicaoArma[] {
  const tipo = municaoDaArma(arma.nome);
  if (!tipo) return [];

  const avisos: AvisoMunicaoArma[] = [];
  if (!temMunicaoDaArma(arma.nome, itens)) {
    avisos.push({
      tipo: "sem-municao",
      texto: `Sem ${ROTULOS_MUNICAO[tipo]} na mochila.`,
    });
  }
  if (arma.modificacoes?.includes("calibre-grosso") && tipo !== MUNICAO_CALIBRE_GROSSO) {
    avisos.push({
      tipo: "calibre-grosso",
      texto: `Calibre Grosso só rende o dado extra com munição de calibre grosso (${ROTULOS_MUNICAO[MUNICAO_CALIBRE_GROSSO]}).`,
    });
  }
  return avisos;
}
