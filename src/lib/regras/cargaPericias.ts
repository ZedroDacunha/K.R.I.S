/**
 * Carga × perícias (tabelas 2.1 e cap. 3).
 *
 * A coluna **Carga** da tabela 2.1 marca **Acrobacia**, **Crime** e
 * **Furtividade**: quando o personagem está sobrecarregado, os testes dessas
 * perícias sofrem **−5**. Não há penalidade de carga em Luta nem em Pontaria.
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { PERICIAS, type ChavePericia } from "@/lib/dados/pericias";

/** Penalidade nos testes das perícias afetadas por carga. */
export const PENALIDADE_CARGA_PERICIA = -5;

/** Perícias marcadas na coluna Carga da tabela 2.1. */
export const PERICIAS_AFETADAS_POR_CARGA: readonly ChavePericia[] = PERICIAS.filter(
  (pericia) => pericia.afetadaPorCarga
).map((pericia) => pericia.chave);

/** `true` quando a perícia sofre a penalidade de sobrecarga. */
export function periciaSofreCarga(chave: ChavePericia): boolean {
  return PERICIAS_AFETADAS_POR_CARGA.includes(chave);
}

/** Penalidade da perícia: `-5` nas afetadas quando sobrecarregado, senão `0`. */
export function penalidadeDeCargaNaPericia(chave: ChavePericia, sobrecarregado: boolean): number {
  return sobrecarregado && periciaSofreCarga(chave) ? PENALIDADE_CARGA_PERICIA : 0;
}
