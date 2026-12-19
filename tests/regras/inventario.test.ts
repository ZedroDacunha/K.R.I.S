import { describe, expect, it } from "vitest";

import {
  calcularCargaMaxima,
  calcularEstadoCarga,
  classificarEstadoCarga,
} from "@/lib/regras/inventario";

describe("carga máxima", () => {
  it("usa 5 * for quando for >= 1", () => {
    expect(calcularCargaMaxima(1)).toBe(5);
    expect(calcularCargaMaxima(3)).toBe(15);
  });

  it("borda for === 0: 2 espaços", () => {
    expect(calcularCargaMaxima(0)).toBe(2);
  });

  it("soma cargaBonus e respeita o piso 0", () => {
    expect(calcularCargaMaxima(1, 3)).toBe(8);
    expect(calcularCargaMaxima(0, 1)).toBe(3);
    expect(calcularCargaMaxima(0, -10)).toBe(0);
  });
});

describe("estado de carga", () => {
  it("soma espaços decimais com arredondamento a 3 casas (0.5 + 0.5 + 0.1 + 0.2 = 1.3)", () => {
    const itens = [{ espacos: 0.5 }, { espacos: 0.5 }, { espacos: 0.1 }, { espacos: 0.2 }];
    const r = calcularEstadoCarga(itens, 1);
    expect(r.usado).toBe(1.3);
    expect(r.espacosMax).toBe(5);
    expect(r.estado).toBe("normal");
  });

  it("normal quando usado <= máximo", () => {
    const itens = [
      { espacos: 1 },
      { espacos: 1 },
      { espacos: 1 },
      { espacos: 1 },
      { espacos: 1 },
    ];
    expect(calcularEstadoCarga(itens, 1).estado).toBe("normal");
  });

  it("sobrecarga entre máximo+1 e o dobro (inclusive)", () => {
    expect(classificarEstadoCarga(6, 5)).toBe("sobrecarga");
    expect(classificarEstadoCarga(10, 5)).toBe("sobrecarga"); // até o dobro
  });

  it("excedido acima do dobro", () => {
    expect(classificarEstadoCarga(11, 5)).toBe("excedido");
  });

  it("borda for === 0 nos estados de carga", () => {
    expect(calcularEstadoCarga([{ espacos: 1 }, { espacos: 1 }], 0).estado).toBe("normal"); // max 2
    expect(calcularEstadoCarga([{ espacos: 3 }], 0).estado).toBe("sobrecarga"); // 2 < 3 <= 4
    expect(calcularEstadoCarga([{ espacos: 5 }], 0).estado).toBe("excedido"); // 5 > 4
  });
});
