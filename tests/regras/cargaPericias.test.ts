import { describe, expect, it } from "vitest";

import { PERICIAS } from "@/lib/dados/pericias";
import {
  PENALIDADE_CARGA_PERICIA,
  PERICIAS_AFETADAS_POR_CARGA,
  penalidadeDeCargaNaPericia,
  periciaSofreCarga,
} from "@/lib/regras/cargaPericias";
import { montarLinhasPericiasImpressao } from "@/lib/ficha/resumoImpressao";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * Tabela 2.1: a coluna Carga marca Acrobacia, Crime e Furtividade. Com
 * sobrecarga, os testes dessas perícias sofrem −5; as demais não.
 */
describe("perícias afetadas por carga", () => {
  it("lista exatamente as três da tabela 2.1", () => {
    expect([...PERICIAS_AFETADAS_POR_CARGA].sort()).toEqual(["acrobacia", "crime", "furtividade"]);
    expect(PERICIAS.filter((pericia) => pericia.afetadaPorCarga)).toHaveLength(3);
    expect(periciaSofreCarga("atletismo")).toBe(false);
    expect(periciaSofreCarga("luta")).toBe(false);
    expect(periciaSofreCarga("pontaria")).toBe(false);
  });

  it("Fortitude não é somente treinada, não usa kit e não sofre carga", () => {
    const fortitude = PERICIAS.find((pericia) => pericia.chave === "fortitude");
    expect(fortitude).toMatchObject({ somenteTreinada: false, afetadaPorCarga: false });
  });

  it("aplica -5 só nas afetadas e só sobrecarregado", () => {
    expect(penalidadeDeCargaNaPericia("furtividade", true)).toBe(PENALIDADE_CARGA_PERICIA);
    expect(penalidadeDeCargaNaPericia("furtividade", false)).toBe(0);
    expect(penalidadeDeCargaNaPericia("atletismo", true)).toBe(0);
  });
});

describe("impressão com sobrecarga", () => {
  function comForca(forca: number, espacos: number[] = []): Ficha {
    const ficha = criarExemploFichaPadrao();
    ficha.atributos = { ...ficha.atributos, for: forca };
    ficha.inventario = {
      ...ficha.inventario,
      itens: espacos.map((valor, indice) => ({
        id: `item-${indice}`,
        nome: `Item ${indice}`,
        espacos: valor,
        categoria: "I",
        observacao: "",
      })),
    };
    return ficha;
  }

  it("marca a penalidade nas três perícias quando passa do limite", () => {
    const linhas = montarLinhasPericiasImpressao(comForca(1, [6])); // 5 espaços e 6 usados
    const porChave = new Map(linhas.map((linha) => [linha.chave, linha]));
    expect(porChave.get("acrobacia")?.penalidadeCarga).toBe(-5);
    expect(porChave.get("crime")?.penalidadeCarga).toBe(-5);
    expect(porChave.get("furtividade")?.penalidadeCarga).toBe(-5);
    expect(porChave.get("atletismo")?.penalidadeCarga).toBe(0);
  });

  it("sem sobrecarga não há penalidade", () => {
    const linhas = montarLinhasPericiasImpressao(comForca(3, [6])); // 15 espaços
    expect(linhas.every((linha) => linha.penalidadeCarga === 0)).toBe(true);
  });
});
