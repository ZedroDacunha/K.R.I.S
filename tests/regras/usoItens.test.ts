import { describe, expect, it } from "vitest";

import { alternarUso, resumoDeUso, rotuloUso } from "@/lib/regras/usoItens";

/**
 * Limites de uso (cap. 3): no máximo dois itens empunhados; itens vestidos sem
 * limite (a proteção equipada conta como vestida). A ficha só avisa.
 */
describe("limites de uso", () => {
  it("conta empunhados e vestidos, incluindo a proteção equipada", () => {
    const resumo = resumoDeUso([
      { uso: "empunhado" },
      { uso: "empunhado" },
      { uso: "vestido" },
      { protecao: { equipada: true } },
      {},
    ]);
    expect(resumo).toEqual({
      empunhados: 2,
      vestidos: 2,
      limiteEmpunhados: 2,
      excedeEmpunhados: false,
    });
  });

  it("avisa quando passa de duas mãos", () => {
    expect(resumoDeUso([{ uso: "empunhado" }, { uso: "empunhado" }, { uso: "empunhado" }])).toMatchObject({
      empunhados: 3,
      excedeEmpunhados: true,
    });
  });

  it("alternar uso liga, troca e guarda", () => {
    expect(alternarUso(undefined, "empunhado")).toBe("empunhado");
    expect(alternarUso("empunhado", "vestido")).toBe("vestido");
    expect(alternarUso("empunhado", "empunhado")).toBeUndefined();
    expect(rotuloUso("empunhado")).toBe("Empunhado");
    expect(rotuloUso(undefined)).toBe("");
  });
});
