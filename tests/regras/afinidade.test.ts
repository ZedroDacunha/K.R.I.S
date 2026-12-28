import { describe, expect, it } from "vitest";

import {
  afinidadeDisponivel,
  definirAfinidade,
  ELEMENTOS_AFINIDADE,
  NEX_MINIMO_AFINIDADE,
  podeEscolherAfinidade,
  rotuloAfinidade,
  temAfinidadeComElemento,
} from "@/lib/regras/afinidade";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Progressao } from "@/schemas/ficha";

function progressao(parcial: Partial<Progressao> = {}): Progressao {
  return { ...criarExemploFichaPadrao().progressao, ...parcial };
}

describe("Afinidade Paranormal", () => {
  it("só fica disponível a partir de NEX 50%", () => {
    expect(NEX_MINIMO_AFINIDADE).toBe(50);
    expect(podeEscolherAfinidade(45)).toBe(false);
    expect(podeEscolherAfinidade(50)).toBe(true);
    expect(podeEscolherAfinidade(99)).toBe(true);
    expect(afinidadeDisponivel(progressao({ nex: 50 }))).toBe(true);
    expect(afinidadeDisponivel(progressao({ nex: 50, afinidadeElemento: "morte" }))).toBe(false);
  });

  it("define uma única vez e aceita apenas os quatro elementos", () => {
    const definida = definirAfinidade(progressao({ nex: 50 }), "sangue");
    expect(definida.afinidadeElemento).toBe("sangue");

    // Idempotente com a mesma escolha.
    expect(definirAfinidade(definida, "sangue")).toEqual(definida);

    expect(() => definirAfinidade(definida, "morte")).toThrow(/não pode ser alterada/);
    expect(() => definirAfinidade(progressao({ nex: 45 }), "morte")).toThrow(/NEX 50%/);
    expect(() =>
      definirAfinidade(progressao({ nex: 50 }), "medo" as (typeof ELEMENTOS_AFINIDADE)[number])
    ).toThrow(/inválido/);
  });

  it("compara o elemento do ritual e devolve o rótulo", () => {
    const comSangue = progressao({ nex: 50, afinidadeElemento: "sangue" });
    expect(temAfinidadeComElemento(comSangue, "sangue")).toBe(true);
    expect(temAfinidadeComElemento(comSangue, "morte")).toBe(false);
    expect(temAfinidadeComElemento(progressao({ nex: 50 }), "sangue")).toBe(false);
    expect(rotuloAfinidade(comSangue)).toBe("Sangue");
    expect(rotuloAfinidade(progressao({ nex: 50 }))).toBeNull();
  });
});
