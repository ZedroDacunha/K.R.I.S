/**
 * Cálculo dos máximos de PV, PE e Sanidade (fórmulas §8, Transcender §9,
 * overrides §10). `temporario` não entra aqui: é campo separado da ficha e
 * não altera `max` nem `sobrescreverMax`.
 * Regras: docs/RULES_SPEC.md §8–§10.
 */
import type { ChaveAtributo } from "@/lib/dados/atributos";
import type { ChaveClasse } from "@/lib/dados/classes";

import { calcularBasesClasse } from "./classes";
import { calcularPenalidadeTranscender } from "./transcender";

/** Parâmetros do cálculo dos vitais máximos. */
export interface ParamsVitaisMaximos {
  classe: ChaveClasse;
  atributos: Record<ChaveAtributo, number>;
  nex: number;
  niveisTranscender: readonly number[];
  /** Overrides manuais de máximo (homebrew/poderes); `null`/ausente = sem override. */
  overrides?: {
    pv?: number | null;
    pe?: number | null;
    sanidade?: number | null;
  };
  desabilitarDescontoTranscender?: boolean;
}

/** Um recurso vital com todos os valores para exibição na UI. */
export interface VitalMaximo {
  /** Máximo calculado pelas fórmulas (Transcender já descontado; piso 0 na Sanidade). */
  calculado: number;
  /** Override manual, se houver (`null` = sem override). */
  sobrescreverMax: number | null;
  /** Valor efetivo = `sobrescreverMax ?? calculado`. */
  maxEfetivo: number;
  /** `true` quando há override aplicado (marca "sobrescrito" na UI). */
  sobrescrito: boolean;
}

/** Vitais máximos calculados. */
export interface VitaisMaximos {
  pv: VitalMaximo;
  pe: VitalMaximo;
  sanidade: VitalMaximo;
}

export function calcularVitaisMaximos(params: ParamsVitaisMaximos): VitaisMaximos {
  const { classe, atributos, nex, niveisTranscender, overrides, desabilitarDescontoTranscender = false } = params;
  const bases = calcularBasesClasse(classe, atributos, nex);
  const transcender = calcularPenalidadeTranscender(classe, nex, niveisTranscender, { desabilitarDesconto: desabilitarDescontoTranscender });

  // Piso mínimo 0: a Sanidade máxima nunca fica negativa (RULES_SPEC §9).
  const sanidadeCalculada = Math.max(0, bases.sanidadeBase - transcender.penalidadeAplicada);

  const montar = (calculado: number, sobrescrever: number | null | undefined): VitalMaximo => {
    const sobrescreverMax = sobrescrever ?? null;
    const maxEfetivo = sobrescreverMax ?? calculado;
    return {
      calculado,
      sobrescreverMax,
      maxEfetivo,
      sobrescrito: sobrescreverMax !== null,
    };
  };

  return {
    pv: montar(bases.pvBase, overrides?.pv),
    pe: montar(bases.peBase, overrides?.pe),
    sanidade: montar(sanidadeCalculada, overrides?.sanidade),
  };
}
