/**
 * Cálculo dos máximos de PV, PE e Sanidade (fórmulas §8, Transcender §9,
 * overrides §10) com os bônus automáticos da Origem (`op-1e`).
 * `temporario` não entra aqui: é campo separado da ficha e não altera `max`
 * nem `sobrescreverMax`.
 * Regras: docs/RULES_SPEC.md §8–§10.
 */
import type { ChaveAtributo } from "@/lib/dados/atributos";
import type { ChaveClasse } from "@/lib/dados/classes";

import { calcularBasesClasse } from "./classes";
import {
  bonusPeOrigem,
  buscarOrigemPorId,
  origemDescontaMetadeSanidadeInicial,
  origemSomaPassoAoPv,
  origemSomaPassoASanidade,
} from "./origens";
import { calcularProgressao } from "./progressao";
import { calcularPenalidadeTranscender } from "./transcender";
import { bonusVitaisDaTrilha, type BonusVitaisTrilha } from "./trilhas";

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
  /**
   * Origem da ficha (`op-1e`). Vazio, `"personalizada"` ou slug desconhecido
   * não aplica nenhum bônus e não lança erro.
   */
  origemId?: string | null;
  /**
   * Trilha oficial da ficha (`ficha.trilhaId`). Só **Casca Grossa**
   * (Tropa de Choque) muda número derivado: +1 PV por 5% de NEX.
   */
  trilhaId?: string | null;
}

/** Um recurso vital com todos os valores para exibição na UI. */
export interface VitalMaximo {
  /** Máximo calculado pelas fórmulas (Transcender e Origem já aplicados; piso 0 na Sanidade). */
  calculado: number;
  /** Override manual, se houver (`null` = sem override). */
  sobrescreverMax: number | null;
  /** Valor efetivo = `sobrescreverMax ?? calculado`. */
  maxEfetivo: number;
  /** `true` quando há override aplicado (marca "sobrescrito" na UI). */
  sobrescrito: boolean;
}

/** Impacto automático da Origem nos três recursos. */
export interface BonusOrigemVitais {
  id: string;
  nome: string;
  /** Parcela somada ao PV máximo (pode ser negativa). */
  pv: number;
  /** Parcela somada ao PE máximo. */
  pe: number;
  /** Parcela somada à Sanidade máxima (pode ser negativa). */
  sanidade: number;
}

/** Vitais máximos calculados. */
export interface VitaisMaximos {
  pv: VitalMaximo;
  pe: VitalMaximo;
  sanidade: VitalMaximo;
  /** Presente só quando a ficha tem uma Origem pronta do catálogo. */
  origem?: BonusOrigemVitais;
  /** Presente só quando a trilha concede bônus de vital (Casca Grossa). */
  trilha?: BonusVitaisTrilha;
}

export function calcularVitaisMaximos(params: ParamsVitaisMaximos): VitaisMaximos {
  const {
    classe,
    atributos,
    nex,
    niveisTranscender,
    overrides,
    desabilitarDescontoTranscender = false,
    origemId,
    trilhaId,
  } = params;
  const bases = calcularBasesClasse(classe, atributos, nex);
  const transcender = calcularPenalidadeTranscender(classe, nex, niveisTranscender, { desabilitarDesconto: desabilitarDescontoTranscender });

  const origem = buscarOrigemPorId(origemId);
  const { passo } = calcularProgressao(nex);

  // Sanidade inicial da classe = base no NEX 5% (G = 0, sem Transcender).
  const sanidadeInicialClasse = calcularBasesClasse(classe, atributos, 5).sanidadeBase;

  const bonusPv = origem && origemSomaPassoAoPv(origemId) ? passo : 0;
  const bonusTrilha = bonusVitaisDaTrilha(classe, trilhaId, nex);
  const bonusPe = bonusPeOrigem(origemId, passo);
  const bonusSanidade =
    (origem && origemSomaPassoASanidade(origemId) ? passo : 0) -
    (origem && origemDescontaMetadeSanidadeInicial(origemId)
      ? Math.floor(Math.max(0, sanidadeInicialClasse) / 2)
      : 0);

  // Piso mínimo 0: a Sanidade máxima nunca fica negativa (RULES_SPEC §9).
  const sanidadeCalculada = Math.max(
    0,
    bases.sanidadeBase - transcender.penalidadeAplicada + bonusSanidade
  );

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
    pv: montar(bases.pvBase + bonusPv + (bonusTrilha?.pv ?? 0), overrides?.pv),
    pe: montar(bases.peBase + bonusPe, overrides?.pe),
    sanidade: montar(sanidadeCalculada, overrides?.sanidade),
    ...(origem
      ? { origem: { id: origem.id, nome: origem.nome, pv: bonusPv, pe: bonusPe, sanidade: bonusSanidade } }
      : {}),
    ...(bonusTrilha ? { trilha: bonusTrilha } : {}),
  };
}
