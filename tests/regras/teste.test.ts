import { describe, expect, it } from "vitest";

import {
  bonusGrauTreinamento,
  calcularResultadoTeste,
  grauLiberadoParaNex,
  grauPermitidoParaNex,
  rolarDadosAtributo,
} from "@/lib/regras/teste";
import { criarRngSequencia, rngCriptografico } from "@/lib/regras/rng";

describe("grau liberado por NEX", () => {
  it("Veterano (+10) exige NEX >= 35%", () => {
    expect(grauLiberadoParaNex("veterano", 30)).toBe(false);
    expect(grauLiberadoParaNex("veterano", 35)).toBe(true);
  });

  it("Expert (+15) exige NEX >= 70%", () => {
    expect(grauLiberadoParaNex("expert", 65)).toBe(false);
    expect(grauLiberadoParaNex("expert", 70)).toBe(true);
    expect(grauLiberadoParaNex("expert", 99)).toBe(true);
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

describe("rolagem de dados de atributo (RNG determinístico)", () => {
  it("atributo 3 com [20, 7, 14] → 3d20kh1, mantém 20, descarta [7, 14]", () => {
    const r = rolarDadosAtributo(3, criarRngSequencia([20, 7, 14]));
    expect(r.notacao).toBe("3d20kh1");
    expect(r.rolados).toEqual([20, 7, 14]);
    expect(r.mantido).toBe(20);
    expect(r.descartados).toEqual([7, 14]);
  });

  it("atributo 1 com [11] → 1d20kh1, mantém 11, descarta nada", () => {
    const r = rolarDadosAtributo(1, criarRngSequencia([11]));
    expect(r.notacao).toBe("1d20kh1");
    expect(r.rolados).toEqual([11]);
    expect(r.mantido).toBe(11);
    expect(r.descartados).toEqual([]);
  });

  it("atributo 0 com [4, 17] → 2d20kl1, mantém 4 (o menor), descarta [17]", () => {
    const r = rolarDadosAtributo(0, criarRngSequencia([4, 17]));
    expect(r.notacao).toBe("2d20kl1");
    expect(r.rolados).toEqual([4, 17]);
    expect(r.mantido).toBe(4);
    expect(r.descartados).toEqual([17]);
  });

  it("atributo 0 com valores invertidos [17, 4] também mantém o menor", () => {
    const r = rolarDadosAtributo(0, criarRngSequencia([17, 4]));
    expect(r.mantido).toBe(4);
    expect(r.descartados).toEqual([17]);
  });

  it("rejeita atributo negativo ou não inteiro com erro em PT-BR", () => {
    expect(() => rolarDadosAtributo(-1)).toThrow(/Atributo inválido/);
    expect(() => rolarDadosAtributo(2.5)).toThrow(/Atributo inválido/);
  });
});

describe("cálculo completo do teste", () => {
  it("atributo 3 + Treinado (+5) + bônus extra (+2) = 27", () => {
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
    expect(r.rolados).toEqual([20, 7, 14]);
    expect(r.descartados).toEqual([7, 14]);
  });

  it("atributo 1 + Destreinado = 11 (sem bônus)", () => {
    const r = calcularResultadoTeste({
      atributo: 1,
      grau: "destreinado",
      nex: 5,
      rng: criarRngSequencia([11]),
    });
    expect(r.mantido).toBe(11);
    expect(r.bonusGrau).toBe(0);
    expect(r.total).toBe(11);
  });

  it("atributo 0 + Destreinado (+0) = 4", () => {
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

  it("bônus extra negativo desconta normalmente (-2)", () => {
    const r = calcularResultadoTeste({
      atributo: 2,
      grau: "treinado",
      nex: 50,
      bonusExtras: -2,
      rng: criarRngSequencia([15, 9]),
    });
    expect(r.mantido).toBe(15);
    expect(r.bonusGrau).toBe(5);
    expect(r.bonusExtras).toBe(-2);
    expect(r.total).toBe(18); // 15 + 5 - 2
  });

  it("trava Veterano (+10) no NEX 30% e libera no NEX 35%", () => {
    expect(() =>
      calcularResultadoTeste({ atributo: 2, grau: "veterano", nex: 30 })
    ).toThrow(/não está liberado para NEX 30%/);

    const r = calcularResultadoTeste({
      atributo: 2,
      grau: "veterano",
      nex: 35,
      rng: criarRngSequencia([14, 6]),
    });
    expect(r.bonusGrau).toBe(10);
    expect(r.total).toBe(24); // 14 + 10
  });

  it("trava Expert (+15) no NEX 65% e libera nos NEX 70% e 99%", () => {
    expect(() =>
      calcularResultadoTeste({ atributo: 2, grau: "expert", nex: 65 })
    ).toThrow(/não está liberado para NEX 65%/);

    const no70 = calcularResultadoTeste({
      atributo: 1,
      grau: "expert",
      nex: 70,
      rng: criarRngSequencia([9]),
    });
    expect(no70.total).toBe(24); // 9 + 15

    const no99 = calcularResultadoTeste({
      atributo: 1,
      grau: "expert",
      nex: 99,
      rng: criarRngSequencia([3]),
    });
    expect(no99.total).toBe(18); // 3 + 15
  });

  it("rejeita perícia somente treinada com grau Destreinado (erro em PT-BR)", () => {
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

  it("perícia somente treinada com grau Treinado calcula normalmente", () => {
    const r = calcularResultadoTeste({
      chavePericia: "crime",
      somenteTreinada: true,
      atributo: 2,
      grau: "treinado",
      nex: 50,
      rng: criarRngSequencia([12, 8]),
    });
    expect(r.total).toBe(17); // 12 + 5
    expect(r.chavePericia).toBe("crime");
    expect(r.somenteTreinada).toBe(true);
  });
});

describe("rngCriptografico (PRNG real, sem aleatoriedade nos testes)", () => {
  it("rejeita faces < 2 ou não inteiras com erro em PT-BR", () => {
    expect(() => rngCriptografico(1)).toThrow(/Número de faces inválido/);
    expect(() => rngCriptografico(0)).toThrow(/Número de faces inválido/);
    expect(() => rngCriptografico(-6)).toThrow(/Número de faces inválido/);
    expect(() => rngCriptografico(6.5)).toThrow(/Número de faces inválido/);
  });

  it("amostra de 50 chamadas com faces = 20 retorna apenas inteiros em [1, 20]", () => {
    for (let i = 0; i < 50; i += 1) {
      const valor = rngCriptografico(20);
      expect(Number.isInteger(valor)).toBe(true);
      expect(valor).toBeGreaterThanOrEqual(1);
      expect(valor).toBeLessThanOrEqual(20);
    }
  });
});

describe("grau permitido para um NEX (reajuste de perícias)", () => {
  it("devolve o maior grau liberado pela tabela", () => {
    expect(grauPermitidoParaNex(5)).toBe("treinado");
    expect(grauPermitidoParaNex(34)).toBe("treinado");
    expect(grauPermitidoParaNex(35)).toBe("veterano");
    expect(grauPermitidoParaNex(69)).toBe("veterano");
    expect(grauPermitidoParaNex(70)).toBe("expert");
    expect(grauPermitidoParaNex(99)).toBe("expert");
  });

  it("nunca devolve um grau acima do liberado para o mesmo NEX", () => {
    for (const nex of [5, 20, 35, 50, 70, 99]) {
      expect(grauLiberadoParaNex(grauPermitidoParaNex(nex), nex)).toBe(true);
    }
  });
});
