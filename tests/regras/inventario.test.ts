import { describe, expect, it } from "vitest";

import {
  calcularCargaMaxima,
  calcularEstadoCarga,
  classificarEstadoCarga,
} from "@/lib/regras/inventario";

describe("carga máxima", () => {
  it("for = 1 → espacosMax = 5 (5 * for)", () => {
    expect(calcularCargaMaxima(1)).toBe(5);
    expect(calcularCargaMaxima(3)).toBe(15);
  });

  it("borda for = 0 → espacosMax = 2", () => {
    expect(calcularCargaMaxima(0)).toBe(2);
  });

  it("cargaBonus positivo soma normalmente", () => {
    expect(calcularCargaMaxima(1, 3)).toBe(8); // 5 + 3
    expect(calcularCargaMaxima(0, 1)).toBe(3); // 2 + 1 (borda)
  });

  it("cargaBonus negativo desconta com piso 0", () => {
    expect(calcularCargaMaxima(2, -3)).toBe(7); // 10 - 3
    expect(calcularCargaMaxima(0, -10)).toBe(0); // piso 0
    expect(calcularCargaMaxima(1, -50)).toBe(0); // piso 0
  });
});

describe("soma de espaços decimais (sem erro de ponto flutuante)", () => {
  it("0.1 + 0.2 soma exatamente 0.3 (arredondado a 3 casas)", () => {
    const r = calcularEstadoCarga([{ espacos: 0.1 }, { espacos: 0.2 }], 1);
    expect(r.usado).toBe(0.3);
    expect(0.1 + 0.2).not.toBe(0.3); // o erro bruto existe; a função o corrige
  });

  it("soma itens com espaços 0, 0.5, 0.1 e 0.2", () => {
    const r = calcularEstadoCarga(
      [{ espacos: 0 }, { espacos: 0.5 }, { espacos: 0.1 }, { espacos: 0.2 }],
      1
    );
    expect(r.usado).toBe(0.8); // 0 + 0.5 + 0.1 + 0.2
    expect(r.espacosMax).toBe(5);
    expect(r.estado).toBe("normal");
  });

  it("itens de espaço 0 não alteram a soma", () => {
    const r = calcularEstadoCarga([{ espacos: 1 }, { espacos: 0 }, { espacos: 0 }], 1);
    expect(r.usado).toBe(1);
  });
});

describe("estados de carga (nunca trava nem lança erro ao adicionar itens)", () => {
  it("usado === espacosMax → normal", () => {
    const itens = [{ espacos: 1 }, { espacos: 1 }, { espacos: 1 }, { espacos: 1 }, { espacos: 1 }];
    const r = calcularEstadoCarga(itens, 1); // usado 5, max 5
    expect(r.usado).toBe(5);
    expect(r.espacosMax).toBe(5);
    expect(r.estado).toBe("normal");
    expect(classificarEstadoCarga(5, 5)).toBe("normal");
  });

  it("espacosMax < usado <= 2 * espacosMax → sobrecarga (max + 0.5 e exatamente o dobro)", () => {
    expect(classificarEstadoCarga(5.5, 5)).toBe("sobrecarga"); // max + 0.5
    expect(classificarEstadoCarga(10, 5)).toBe("sobrecarga"); // exatamente 2 * max

    // Integração: 11 itens de 0.5 com for 1 → usado 5.5 > max 5
    const r = calcularEstadoCarga(Array.from({ length: 11 }, () => ({ espacos: 0.5 })), 1);
    expect(r.usado).toBe(5.5);
    expect(r.estado).toBe("sobrecarga");
  });

  it("usado > 2 * espacosMax → excedido (2 * max + 0.5)", () => {
    expect(classificarEstadoCarga(10.5, 5)).toBe("excedido"); // 2 * max + 0.5

    const r = calcularEstadoCarga(
      [{ espacos: 10 }, { espacos: 0.5 }],
      1
    );
    expect(r.usado).toBe(10.5);
    expect(r.estado).toBe("excedido");
  });

  it("borda for = 0 nos três estados (max 2, dobro 4)", () => {
    expect(calcularEstadoCarga([{ espacos: 1 }, { espacos: 1 }], 0).estado).toBe("normal"); // 2 <= 2
    expect(calcularEstadoCarga([{ espacos: 3 }], 0).estado).toBe("sobrecarga"); // 2 < 3 <= 4
    expect(calcularEstadoCarga([{ espacos: 5 }], 0).estado).toBe("excedido"); // 5 > 4
  });

  it("adicionar itens além do máximo apenas muda o estado (não lança erro)", () => {
    // 30 itens de 1 com for 1: usado 30 >> max 5 — só classifica, nunca bloqueia
    expect(() =>
      calcularEstadoCarga(Array.from({ length: 30 }, () => ({ espacos: 1 })), 1)
    ).not.toThrow();
    const r = calcularEstadoCarga(
      Array.from({ length: 30 }, () => ({ espacos: 1 })),
      1
    );
    expect(r.estado).toBe("excedido");
    expect(r.usado).toBe(30);
    expect(r.espacosMax).toBe(5);
  });
});
