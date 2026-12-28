import { describe, expect, it } from "vitest";

import { calcularResumoDerivados } from "@/lib/regras/motor";
import {
  PENALIDADE_SOBRECARGA,
  calcularCargaMaxima,
  penalidadesDeCarga,
} from "@/lib/regras/inventario";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * Capacidade de carga e sobrecarga (manual, cap. 3): 5 espaços por ponto de
 * Força (Força 0 → 2), teto no dobro e penalidades de -5 Defesa e -3 m.
 */
function comEspacos(espacos: readonly number[]): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.atributos = { ...ficha.atributos, for: 2 };
  ficha.modificadores = { ...ficha.modificadores, defesa: 0, deslocamento: 0 };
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

describe("penalidades de carga", () => {
  it("normal não penaliza", () => {
    expect(penalidadesDeCarga(10, 10)).toEqual({
      sobrecarregado: false,
      acimaDoDobro: false,
      defesa: 0,
      deslocamentoMetros: 0,
    });
  });

  it("sobrecarregado: -5 Defesa e -3 m, com o dobro como teto", () => {
    expect(penalidadesDeCarga(15, 10)).toMatchObject({
      sobrecarregado: true,
      acimaDoDobro: false,
      defesa: PENALIDADE_SOBRECARGA.defesa,
      deslocamentoMetros: PENALIDADE_SOBRECARGA.deslocamentoMetros,
    });
    expect(penalidadesDeCarga(20, 10)).toMatchObject({ sobrecarregado: true, acimaDoDobro: false });
    expect(penalidadesDeCarga(21, 10)).toMatchObject({ sobrecarregado: true, acimaDoDobro: true });
  });

  it("a Força 0 carrega 2 espaços", () => {
    expect(calcularCargaMaxima(0)).toBe(2);
    expect(penalidadesDeCarga(3, calcularCargaMaxima(0)).sobrecarregado).toBe(true);
  });
});

describe("sobrecarga no resumo derivado", () => {
  it("Força 2 com 10 espaços fica normal e sem penalidade", () => {
    const ficha = comEspacos([5, 5]);
    const resumo = calcularResumoDerivados(ficha);
    expect(resumo.carga).toMatchObject({ usado: 10, espacosMax: 10, estado: "normal" });
    expect(resumo.carga.penalidades.sobrecarregado).toBe(false);
    expect(resumo.defesa).toBe(10 + ficha.atributos.agi + ficha.modificadores.defesa);
    expect(resumo.deslocamento.metros).toBe(9);
  });

  it("11 espaços: -5 Defesa e -3 m de deslocamento", () => {
    const ficha = comEspacos([5, 5, 1]);
    const normal = calcularResumoDerivados(comEspacos([5, 5]));
    const sobrecarregada = calcularResumoDerivados(ficha);

    expect(sobrecarregada.carga).toMatchObject({ usado: 11, espacosMax: 10, estado: "sobrecarga" });
    expect(sobrecarregada.carga.penalidades).toMatchObject({
      sobrecarregado: true,
      acimaDoDobro: false,
      defesa: -5,
      deslocamentoMetros: -3,
    });
    expect(sobrecarregada.defesa).toBe(normal.defesa - 5);
    expect(sobrecarregada.deslocamento.metros).toBe(normal.deslocamento.metros - 3);
    expect(sobrecarregada.deslocamento.quadrados).toBe(4);
  });

  it("acima do dobro continua penalizado e é sinalizado", () => {
    const resumo = calcularResumoDerivados(comEspacos([10, 10, 1]));
    expect(resumo.carga).toMatchObject({ usado: 21, espacosMax: 10, estado: "excedido" });
    expect(resumo.carga.penalidades).toMatchObject({ sobrecarregado: true, acimaDoDobro: true });
    expect(resumo.carga.penalidades.defesa).toBe(-5);
  });

  it("o alerta mascarado não devolve Defesa nem deslocamento", () => {
    const resumo = calcularResumoDerivados(comEspacos([5, 5, 1]), {
      ignorarAlertasSobrecarga: true,
    });
    expect(resumo.carga.estado).toBe("normal");
    expect(resumo.carga.penalidades.sobrecarregado).toBe(true);
    expect(resumo.defesa).toBe(10 + 2 - 5);
    expect(resumo.deslocamento.metros).toBe(6);
  });
});
