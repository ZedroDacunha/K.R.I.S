/**
 * Fachada do motor: garante a edição padrão registrada e recalcula derivados
 * de uma ficha pelo adaptador da edição correspondente.
 * Regras: docs/ARCHITECTURE.md §8. Funções puras — sem IO, DOM, React,
 * Zustand, Dexie nem Supabase; o registro da edição vem de import de efeito
 * colateral (`@/lib/edicoes/op-1e`), carregado uma única vez.
 *
 * Origem (`progressao.origemId`): os bônus automáticos vêm **sempre** do
 * catálogo `./origens` e são aplicados aqui de forma aditiva:
 * - PV/PE/Sanidade → `calcularVitaisMaximos`;
 * - Defesa → adaptador da edição (`bonusDefesaOrigem`);
 * - limite de PE por turno **exibido** → soma em `progressao.limitePePorTurno`,
 *   enquanto a DT de Rituais continua usando o limite base (sem o bônus).
 */
import type { EstadoCarga } from "@/lib/edicoes/registro";
import { resolverEdicao } from "@/lib/edicoes/registro";
import type { Ficha } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

import "@/lib/edicoes/op-1e"; // garante "op-1e" registrada em qualquer ponto de entrada

import { calcularBasesClasse } from "./classes";
import { calcularDeslocamento } from "./defesa";
import { penalidadesDeCarga, type PenalidadesCarga } from "./inventario";
import { espacosEfetivos, resumoProtecoes, type ResumoProtecoes } from "./protecoes";
import { calcularEstadoCarga, capacidadeExtraDosItens } from "./inventario";
import {
  bonusDtRitualDaTrilha,
  bonusForcaCargaDaTrilha,
  bonusLimitePeDaTrilha,
} from "./trilhas";
import {
  bonusDefesaOrigem,
  bonusLimitePePorTurnoOrigem,
  buscarOrigemPorId,
  descreverBonusOrigem,
  resistenciaMentalOrigem,
} from "./origens";

/**
 * Retorna uma **cópia** da ficha com `passo`, `g`, `limitePePorTurno` e
 * `vitais.*.max` recalculados pelo adaptador da edição da ficha.
 * `atual`, `temporario` e `sobrescreverMax` não são alterados.
 */
export function recalcularFicha(ficha: Ficha, opcionais?: Partial<RegrasOpcionais>): Ficha {
  const edicao = resolverEdicao(ficha.edicaoId);
  const origemId = ficha.progressao.origemId;
  const progressao = edicao.progressao.calcular(ficha.progressao.nex);
  const vitais = edicao.vitais.calcular({
    classe: ficha.classe,
    atributos: ficha.atributos,
    nex: ficha.progressao.nex,
    niveisTranscender: ficha.progressao.niveisTranscender,
    desabilitarDescontoTranscender: opcionais?.desabilitarDescontoTranscender,
    perdaSanidadePermanente: ficha.vitais.sanidade.perdaPermanente,
    origemId,
    trilhaId: ficha.trilhaId,
    sobrescrever: {
      pv: ficha.vitais.pv.sobrescreverMax,
      pe: ficha.vitais.pe.sobrescreverMax,
      sanidade: ficha.vitais.sanidade.sobrescreverMax,
    },
  });

  return {
    ...ficha,
    progressao: {
      ...ficha.progressao,
      passo: progressao.passo,
      g: progressao.g,
      // Limite exibido = base + bônus da origem (Universitário +1) + trilha
      // (Presença Poderosa soma a Presença, só para conjurar rituais).
      limitePePorTurno:
        progressao.limitePePorTurno +
        bonusLimitePePorTurnoOrigem(origemId) +
        bonusLimitePeDaTrilha(ficha.classe, ficha.trilhaId, ficha.progressao.nex, ficha.atributos.pre),
    },
    vitais: {
      pv: { ...ficha.vitais.pv, max: vitais.pv },
      pe: { ...ficha.vitais.pe, max: vitais.pe },
      sanidade: { ...ficha.vitais.sanidade, max: vitais.sanidade },
    },
  };
}

/** Impacto automático da Origem nos derivados (para tooltip e leitura rápida). */
export interface OrigemDerivados {
  id: string;
  nome: string;
  /** Linhas curtas em PT-BR (ex.: `"Policial: +2 Defesa"`). */
  bonus: string[];
  /** Bônus fixo aplicado à Defesa. */
  bonusDefesa: number;
  /** `RD Mental` (`max(0, INT)`) ou `null` quando a origem não concede. */
  resistenciaMental: number | null;
}

/** Resumo dos derivados exibidos na ficha. */
export interface ResumoDerivados {
  defesa: number;
  dtRitual: number;
  deslocamento: { metros: number; quadrados: number };
  carga: {
    usado: number;
    espacosMax: number;
    estado: EstadoCarga;
    /** Penalidades da sobrecarga (já aplicadas em Defesa e deslocamento). */
    penalidades: PenalidadesCarga;
  };
  /** Proteções vestidas (Defesa somada, RD e slots). Sempre presente. */
  protecao: ResumoProtecoes;
  /** Presente só quando a ficha tem uma Origem pronta do catálogo. */
  origem?: OrigemDerivados;
}

/**
 * Resumo dos derivados da ficha: Defesa, DT de Rituais, Deslocamento
 * (base da ficha + modificador) e Carga (inventário atual).
 *
 * A Defesa soma o modificador manual, o bônus da Origem (feito pela edição) e
 * a proteção equipada (feito aqui, via `resumoProtecoes`).
 *
 * A DT de Rituais usa o limite de PE por turno **base** — o +1 do Universitário
 * vale só para o limite exibido, nunca para a DT.
 */
export function calcularResumoDerivados(ficha: Ficha, opcionais?: Partial<RegrasOpcionais>): ResumoDerivados {
  const edicao = resolverEdicao(ficha.edicaoId);
  const origemId = ficha.progressao.origemId;
  const progressao = edicao.progressao.calcular(ficha.progressao.nex);
  // A proteção equipada entra como modificador de Defesa: a fórmula
  // (`10 + agi + modificadores`) continua sendo a de `defesa.ts`.
  const protecao = resumoProtecoes(ficha.inventario.itens);
  // Carga primeiro: a sobrecarga entra como modificador de Defesa e de
  // deslocamento (manual, cap. 3).
  const cargaCalculada = calcularEstadoCarga(
    // A proteção ocupa os espaços já com as modificações aplicadas.
    ficha.inventario.itens.map((item) => ({ espacos: espacosEfetivos(item) })),
    // Técnico (Inventário Otimizado) soma o Intelecto à Força na carga.
    ficha.atributos.for + bonusForcaCargaDaTrilha(
      ficha.classe,
      ficha.trilhaId,
      ficha.progressao.nex,
      ficha.atributos.int
    ),
    // Mochila militar e itens parecidos aumentam a capacidade de carga.
    ficha.modificadores.cargaBonus + capacidadeExtraDosItens(ficha.inventario.itens),
    { ignorarAlertasSobrecarga: opcionais?.ignorarAlertasSobrecarga }
  );
  const penalidades = penalidadesDeCarga(cargaCalculada.usado, cargaCalculada.espacosMax);
  const carga = { ...cargaCalculada, penalidades };

  const { defesa, dtRitual } = edicao.defesa.calcular({
    agi: ficha.atributos.agi,
    pre: ficha.atributos.pre,
    limitePePorTurno: progressao.limitePePorTurno,
    modificadores: {
      ...ficha.modificadores,
      defesa: ficha.modificadores.defesa + protecao.defesa + penalidades.defesa,
    },
    origemId,
  });
  const deslocamento = calcularDeslocamento(
    ficha.deslocamento,
    ficha.modificadores.deslocamento + penalidades.deslocamentoMetros
  );

  const origemDefinida = buscarOrigemPorId(origemId);
  // Sanidade inicial da classe = base no NEX 5% (G = 0).
  const sanidadeInicialClasse = calcularBasesClasse(ficha.classe, ficha.atributos, 5).sanidadeBase;

  // Rituais Eficientes (Graduado) soma +5 na DT para resistir aos rituais.
  const dtRitualComTrilha =
    dtRitual + bonusDtRitualDaTrilha(ficha.classe, ficha.trilhaId, ficha.progressao.nex);

  const resumoBase: ResumoDerivados = {
    defesa,
    dtRitual: dtRitualComTrilha,
    deslocamento,
    carga,
    protecao,
  };

  if (!origemDefinida) return resumoBase;

  const bonusDefesa = bonusDefesaOrigem(origemId);
  const resistenciaMental = resistenciaMentalOrigem(origemId, ficha.atributos.int);

  return {
    ...resumoBase,
    origem: {
      id: origemDefinida.id,
      nome: origemDefinida.nome,
      bonus: descreverBonusOrigem(origemId, {
        passo: progressao.passo,
        sanidadeInicialClasse,
        defesaExtra: bonusDefesa,
        resistenciaMental,
      }),
      bonusDefesa,
      resistenciaMental,
    },
  };
}
