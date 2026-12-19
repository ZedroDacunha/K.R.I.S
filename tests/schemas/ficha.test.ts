import { describe, expect, it } from "vitest";

import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";

describe("schema da ficha (versaoSchema 1.0.0)", () => {
  it("valida o exemplo padrão coerente", () => {
    const exemplo = criarExemploFichaPadrao();
    expect(fichaSchema.safeParse(exemplo).success).toBe(true);
    expect(exemplo.progressao.niveisTranscender).toEqual([30]);
    expect(exemplo.vitais.pv.max).toBe(65);
    expect(exemplo.vitais.pe.max).toBe(21);
    expect(exemplo.vitais.sanidade.max).toBe(27);
  });

  it("rejeita versaoSchema desconhecido com erro em PT-BR", () => {
    const exemplo = criarExemploFichaPadrao();
    const r = fichaSchema.safeParse({ ...exemplo, versaoSchema: "9.9.9" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(JSON.stringify(r.error.issues)).toContain("versaoSchema");
    }
  });

  it("rejeita niveisTranscender com o passo 5 (criação)", () => {
    const exemplo = criarExemploFichaPadrao();
    const r = fichaSchema.safeParse({
      ...exemplo,
      progressao: { ...exemplo.progressao, niveisTranscender: [5] },
    });
    expect(r.success).toBe(false);
  });

  it("aceita espacos 0.5 (item leve) no inventário", () => {
    const exemplo = criarExemploFichaPadrao();
    const comItemLeve = {
      ...exemplo,
      inventario: {
        ...exemplo.inventario,
        itens: [{ ...exemplo.inventario.itens[0], espacos: 0.5 }],
      },
    };
    expect(fichaSchema.safeParse(comItemLeve).success).toBe(true);
  });

  it("aceita sobrescreverMax null (sem override)", () => {
    const exemplo = criarExemploFichaPadrao();
    expect(exemplo.vitais.pv.sobrescreverMax).toBeNull();
    expect(exemplo.vitais.pe.sobrescreverMax).toBeNull();
    expect(exemplo.vitais.sanidade.sobrescreverMax).toBeNull();
    expect(fichaSchema.safeParse(exemplo).success).toBe(true);
  });
});
