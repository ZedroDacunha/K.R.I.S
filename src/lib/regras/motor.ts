/**
 * Fachada do motor: garante a edição padrão registrada e recalcula derivados
 * de uma ficha pelo adaptador da edição correspondente.
 * Regras: docs/ARCHITECTURE.md §8. Funções puras — sem IO, DOM, React,
 * Zustand, Dexie nem Supabase; o registro da edição vem de import de efeito
 * colateral (`@/lib/edicoes/op-1e`), carregado uma única vez.
 */
import type { EstadoCarga } from "@/lib/edicoes/registro";
import { resolverEdicao } from "@/lib/edicoes/registro";
import type { Ficha } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

import "@/lib/edicoes/op-1e"; // garante "op-1e" registrada em qualquer ponto de entrada

import { calcularDeslocamento } from "./defesa";
import { calcularEstadoCarga } from "./inventario";

/**
 * Retorna uma **cópia** da ficha com `passo`, `g`, `limitePePorTurno` e
 * `vitais.*.max` recalculados pelo adaptador da edição da ficha.
 * `atual`, `temporario` e `sobrescreverMax` não são alterados.
 */
export function recalcularFicha(ficha: Ficha, opcionais?: Partial<RegrasOpcionais>): Ficha {
  const edicao = resolverEdicao(ficha.edicaoId);
  const progressao = edicao.progressao.calcular(ficha.progressao.nex);
  const vitais = edicao.vitais.calcular({
    classe: ficha.classe,
    atributos: ficha.atributos,
    nex: ficha.progressao.nex,
    niveisTranscender: ficha.progressao.niveisTranscender,
    desabilitarDescontoTranscender: opcionais?.desabilitarDescontoTranscender,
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
      limitePePorTurno: progressao.limitePePorTurno,
    },
    vitais: {
      pv: { ...ficha.vitais.pv, max: vitais.pv },
      pe: { ...ficha.vitais.pe, max: vitais.pe },
      sanidade: { ...ficha.vitais.sanidade, max: vitais.sanidade },
    },
  };
}

/** Resumo dos derivados exibidos na ficha. */
export interface ResumoDerivados {
  defesa: number;
  dtRitual: number;
  deslocamento: { metros: number; quadrados: number };
  carga: { usado: number; espacosMax: number; estado: EstadoCarga };
}

/**
 * Resumo dos derivados da ficha: Defesa, DT de Rituais, Deslocamento
 * (base da ficha + modificador) e Carga (inventário atual).
 */
export function calcularResumoDerivados(ficha: Ficha, opcionais?: Partial<RegrasOpcionais>): ResumoDerivados {
  const edicao = resolverEdicao(ficha.edicaoId);
  const progressao = edicao.progressao.calcular(ficha.progressao.nex);
  const { defesa, dtRitual } = edicao.defesa.calcular({
    agi: ficha.atributos.agi,
    pre: ficha.atributos.pre,
    limitePePorTurno: progressao.limitePePorTurno,
    modificadores: ficha.modificadores,
  });
  const deslocamento = calcularDeslocamento(
    ficha.deslocamento,
    ficha.modificadores.deslocamento
  );
  const carga = calcularEstadoCarga(
    ficha.inventario.itens,
    ficha.atributos.for,
    ficha.modificadores.cargaBonus,
    { ignorarAlertasSobrecarga: opcionais?.ignorarAlertasSobrecarga }
  );
  return { defesa, dtRitual, deslocamento, carga };
}
