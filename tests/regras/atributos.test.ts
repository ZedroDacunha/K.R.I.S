import { describe, expect, it } from "vitest";

import { validarCriacaoAtributos } from "@/lib/regras/atributos";

describe("validação de criação de atributos (inteiros [0, 3] e soma exatamente 9)", () => {
  // ---------------------------------------------------------------- válidos
  it("[3, 2, 2, 1, 1] é válido: soma 9, 0 reduções", () => {
    const r = validarCriacaoAtributos({ agi: 3, for: 2, int: 2, pre: 1, vig: 1 });
    expect(r.valido).toBe(true);
    expect(r.soma).toBe(9);
    expect(r.pontosRestantes).toBe(0);
    expect(r.reducoes).toBe(0);
    expect(r.erros).toEqual([]);
  });

  it("[3, 3, 2, 1, 0] é válido: soma 9 com 1 redução (1 → 0, efeito líquido zero)", () => {
    const r = validarCriacaoAtributos({ agi: 3, for: 3, int: 2, pre: 1, vig: 0 });
    expect(r.valido).toBe(true);
    expect(r.soma).toBe(9);
    expect(r.pontosRestantes).toBe(0);
    expect(r.reducoes).toBe(1);
    expect(r.erros).toEqual([]);
  });

  it("[3, 3, 3, 0, 0] é válido: soma 9 com 2 reduções", () => {
    const r = validarCriacaoAtributos({ agi: 3, for: 3, int: 3, pre: 0, vig: 0 });
    expect(r.valido).toBe(true);
    expect(r.soma).toBe(9);
    expect(r.pontosRestantes).toBe(0);
    expect(r.reducoes).toBe(2);
    expect(r.erros).toEqual([]);
  });

  it("[2, 1, 2, 1, 3] é válido: soma 9 (mesmos atributos do exemplo do ARCHITECTURE.md)", () => {
    const r = validarCriacaoAtributos({ agi: 2, for: 1, int: 2, pre: 1, vig: 3 });
    expect(r.valido).toBe(true);
    expect(r.soma).toBe(9);
    expect(r.reducoes).toBe(0);
    expect(r.erros).toEqual([]);
  });

  // -------------------------------------------------------------- inválidos
  it("atributo 4 é inválido: acima do máximo inicial 3", () => {
    const r = validarCriacaoAtributos({ agi: 4, for: 2, int: 1, pre: 1, vig: 1 });
    expect(r.valido).toBe(false);
    expect(r.erros.some((e) => e.includes("entre 0 e 3"))).toBe(true);
  });

  it("[2, 2, 2, 2, 2] é inválido: soma 10 (pontos restantes negativos)", () => {
    const r = validarCriacaoAtributos({ agi: 2, for: 2, int: 2, pre: 2, vig: 2 });
    expect(r.valido).toBe(false);
    expect(r.soma).toBe(10);
    expect(r.pontosRestantes).toBe(-1);
    expect(r.erros.some((e) => e.includes("soma dos atributos"))).toBe(true);
  });

  it("[3, 3, 2, 0, 0] é inválido: soma 8 (2 reduções a menos que o necessário)", () => {
    const r = validarCriacaoAtributos({ agi: 3, for: 3, int: 2, pre: 0, vig: 0 });
    expect(r.valido).toBe(false);
    expect(r.soma).toBe(8);
    expect(r.pontosRestantes).toBe(1);
    expect(r.reducoes).toBe(2);
    expect(r.erros.some((e) => e.includes("soma dos atributos"))).toBe(true);
  });

  it("valor negativo (-1) é inválido", () => {
    const r = validarCriacaoAtributos({ agi: -1, for: 2, int: 2, pre: 2, vig: 2 });
    expect(r.valido).toBe(false);
    expect(r.erros.some((e) => e.includes("entre 0 e 3"))).toBe(true);
  });

  it("valor não inteiro (1.5) é inválido", () => {
    const r = validarCriacaoAtributos({ agi: 1.5, for: 2, int: 2, pre: 2, vig: 2 });
    expect(r.valido).toBe(false);
    expect(r.erros.some((e) => e.includes("número inteiro"))).toBe(true);
  });
});
