import { describe, expect, it } from "vitest";

import { calcularProgressao, ehPassoNexValido } from "@/lib/regras/progressao";

/**
 * Tabela completa dos passos 5..95 (de 5 em 5) validada à mão:
 * [nex, passo, g, limitePePorTurno] — passo = nex/5, g = passo - 1,
 * limitePePorTurno = floor(nex/5).
 * São 19 passos de 5% a 95%; o 20º valor da tabela (99%) é caso de borda,
 * testado separadamente abaixo (nunca usa 99/5).
 */
const PASSOS_5_A_95: ReadonlyArray<readonly [number, number, number, number]> = [
  [5, 1, 0, 1],
  [10, 2, 1, 2],
  [15, 3, 2, 3],
  [20, 4, 3, 4],
  [25, 5, 4, 5],
  [30, 6, 5, 6],
  [35, 7, 6, 7],
  [40, 8, 7, 8],
  [45, 9, 8, 9],
  [50, 10, 9, 10],
  [55, 11, 10, 11],
  [60, 12, 11, 12],
  [65, 13, 12, 13],
  [70, 14, 13, 14],
  [75, 15, 14, 15],
  [80, 16, 15, 16],
  [85, 17, 16, 17],
  [90, 18, 17, 18],
  [95, 19, 18, 19],
];

describe("progressão de NEX", () => {
  it.each(PASSOS_5_A_95)(
    "NEX %i%% → passo %i, G %i, limitePePorTurno %i",
    (nex, passo, g, limitePePorTurno) => {
      expect(calcularProgressao(nex)).toEqual({
        nex,
        passo,
        g,
        limitePePorTurno,
      });
    }
  );

  it("casos exigidos da spec: 5%, 35%, 50%, 70% e 95%", () => {
    expect(calcularProgressao(5)).toEqual({ nex: 5, passo: 1, g: 0, limitePePorTurno: 1 });
    expect(calcularProgressao(35)).toEqual({ nex: 35, passo: 7, g: 6, limitePePorTurno: 7 });
    expect(calcularProgressao(50)).toEqual({ nex: 50, passo: 10, g: 9, limitePePorTurno: 10 });
    expect(calcularProgressao(70)).toEqual({ nex: 70, passo: 14, g: 13, limitePePorTurno: 14 });
    expect(calcularProgressao(95)).toEqual({ nex: 95, passo: 19, g: 18, limitePePorTurno: 19 });
  });

  it("borda NEX 99% → passo 20, G 19, limitePePorTurno 20 (nunca usa 99/5)", () => {
    // 99 / 5 = 19.8 — a spec exige tratar 99 como passo final 20.
    expect(99 / 5).not.toBe(20);
    expect(calcularProgressao(99)).toEqual({
      nex: 99,
      passo: 20,
      g: 19,
      limitePePorTurno: 20,
    });
  });

  it.each([0, -5, 12, 96, 98, 100, NaN])(
    "rejeita NEX inválido %s com erro em PT-BR",
    (nexInvalido) => {
      expect(() => calcularProgressao(nexInvalido)).toThrow(/NEX inválido/);
    }
  );

  it("ehPassoNexValido reconhece apenas os passos da tabela", () => {
    expect(ehPassoNexValido(5)).toBe(true);
    expect(ehPassoNexValido(35)).toBe(true);
    expect(ehPassoNexValido(99)).toBe(true);
    expect(ehPassoNexValido(0)).toBe(false);
    expect(ehPassoNexValido(12)).toBe(false);
    expect(ehPassoNexValido(100)).toBe(false);
  });
});
