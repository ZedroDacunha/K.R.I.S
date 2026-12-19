import { describe, expect, it } from "vitest";

import { criarRngSequencia } from "@/lib/regras/rng";
import {
  bonusGrauTreinamento,
  calcularResultadoTeste,
  grauLiberadoParaNex,
  rolarDadosAtributo,
} from "@/lib/regras/teste";

describe("grau liberado por NEX", () => {
  it("Veterano exige NEX >= 35%", () => {
    expect(grauLiberadoParaNex("veterano", 35)).toBe(true);
    expect(grauLiberadoParaNex("veterano", 30)).toBe(false);
  });

  it("Expert exige NEX >= 70%", () => {
    expect(grauLiberadoParaNex("expert", 70)).toBe(true);
    expect(grauLiberadoParaNex("expert", 65)).toBe(false);
  });

  it("Destreinado e Treinado valem desde o NEX 5%", () => {
    expect(grauLiberadoParaNex("destreinado", 5)).toBe(true);
    expect(grauLiberadoParaNex("treinado", 5)).toBe(true);
  });

  it("bônus dos graus são +0, +5, +10 e +15", () => {
    expect(bonusGrauTreinamento("destreinado")).toBe(0);
    expect(bonusGrauTreinamento("treinado")).toBe(5);
    expect(bonusGrauTreinamento("veterano")).toBe(10);
    expect(bonusGrauTreinamento("expert")).toBe(15);
  });
});

describe("rolagem de dados de atributo", () => {
  it("atributo 3 → 3d20kh1, mantém o maior", () => {
    const r = rolarDadosAtributo(3, criarRngSequencia([20, 7, 14]));
    expect(r.notacao).toBe("3d20kh1");
    expect(r.rolados).toEqual([20, 7, 14]);
    expect(r.mantido).toBe(20);
    expect(r.descartados).toEqual([7, 14]);
  });

  it("atributo 0 → 2d20kl1, mantém o menor", () => {
    const r = rolarDadosAtributo(0, criarRngSequencia([4, 17]));
    expect(r.notacao).toBe("2d20kl1");
    expect(r.rolados).toEqual([4, 17]);
    expect(r.mantido).toBe(4);
    expect(r.descartados).toEqual([17]);
  });

  it("rejeita atributo negativo ou não inteiro com erro em PT-BR", () => {
    expect(() => rolarDadosAtributo(-1)).toThrow(/Atributo inválido/);
    expect(() => rolarDadosAtributo(2.5)).toThrow(/Atributo inválido/);
  });
});

describe("cálculo completo do teste", () => {
  it("atributo 3 + Treinado (+5) + bônus (+2) = 27", () => {
    const r = calcularResultadoTeste({
      atributo: 3,
      grau: "treinado",
      nex: 50,
      bonusExtras: 2,
      rng: criarRngSequencia([20, 7, 14]),
    });
    expect(r.mantido).toBe(20);
    expect(r.bonusGrau).toBe(5);
    expect(r.bonusExtras).toBe(2);
    expect(r.total).toBe(27);
    expect(r.notacao).toBe("3d20kh1");
  });

  it("atributo 0 + Destreinado = 4", () => {
    const r = calcularResultadoTeste({
      atributo: 0,
      grau: "destreinado",
      nex: 5,
      rng: criarRngSequencia([4, 17]),
    });
    expect(r.mantido).toBe(4);
    expect(r.total).toBe(4);
    expect(r.notacao).toBe("2d20kl1");
  });

  it("trava Veterano antes do NEX 35%", () => {
    expect(() =>
      calcularResultadoTeste({ atributo: 2, grau: "veterano", nex: 30 })
    ).toThrow(/não está liberado para NEX 30%/);
  });

  it("trava Expert antes do NEX 70%", () => {
    expect(() =>
      calcularResultadoTeste({ atributo: 2, grau: "expert", nex: 65 })
    ).toThrow(/não está liberado para NEX 65%/);
  });

  it("rejeita perícia somente treinada com grau Destreinado", () => {
    expect(() =>
      calcularResultadoTeste({
        chavePericia: "crime",
        somenteTreinada: true,
        atributo: 2,
        grau: "destreinado",
        nex: 50,
      })
    ).toThrow(/somente treinada/);
  });
});
