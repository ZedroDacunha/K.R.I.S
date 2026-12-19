import { describe, expect, it } from "vitest";

import { calcularProgressao, ehPassoNexValido } from "@/lib/regras/progressao";

describe("progressão de NEX", () => {
  it("NEX 5% → passo 1, G 0, PE 1", () => {
    expect(calcularProgressao(5)).toEqual({
      nex: 5,
      passo: 1,
      g: 0,
      limitePePorTurno: 1,
    });
  });

  it("NEX 35% → passo 7, G 6, PE 7", () => {
    expect(calcularProgressao(35)).toEqual({
      nex: 35,
      passo: 7,
      g: 6,
      limitePePorTurno: 7,
    });
  });

  it("NEX 50% → passo 10, G 9, PE 10", () => {
    expect(calcularProgressao(50)).toEqual({
      nex: 50,
      passo: 10,
      g: 9,
      limitePePorTurno: 10,
    });
  });

  it("NEX 70% → passo 14, G 13, PE 14", () => {
    expect(calcularProgressao(70)).toEqual({
      nex: 70,
      passo: 14,
      g: 13,
      limitePePorTurno: 14,
    });
  });

  it("NEX 95% → passo 19, G 18, PE 19", () => {
    expect(calcularProgressao(95)).toEqual({
      nex: 95,
      passo: 19,
      g: 18,
      limitePePorTurno: 19,
    });
  });

  it("borda NEX 99% → passo 20, G 19, PE 20 (sem usar 99/5)", () => {
    expect(calcularProgressao(99)).toEqual({
      nex: 99,
      passo: 20,
      g: 19,
      limitePePorTurno: 20,
    });
  });

  it("rejeita NEX fora da lista com erro em PT-BR", () => {
    expect(() => calcularProgressao(0)).toThrow(/NEX inválido: "0"/);
    expect(() => calcularProgressao(12)).toThrow(/NEX inválido: "12"/);
    expect(() => calcularProgressao(100)).toThrow(/NEX inválido: "100"/);
  });

  it("ehPassoNexValido reconhece apenas os passos da tabela", () => {
    expect(ehPassoNexValido(5)).toBe(true);
    expect(ehPassoNexValido(99)).toBe(true);
    expect(ehPassoNexValido(12)).toBe(false);
    expect(ehPassoNexValido(100)).toBe(false);
  });
});
