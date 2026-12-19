import { describe, expect, it } from "vitest";

import {
  aplicarMultiplicadorCritico,
  avaliarExpressao,
  parseExpressao,
} from "@/lib/regras/expressoes";
import { criarRngSequencia } from "@/lib/regras/rng";

describe("parse de expressões", () => {
  it("faz o parse de '2d6+4'", () => {
    const p = parseExpressao("2d6+4");
    expect(p.termos).toEqual([
      { tipo: "lancamento", quantidade: 2, faces: 6 },
      { tipo: "inteiro", valor: 4 },
    ]);
    expect(p.sinais).toEqual([1, 1]);
  });

  it("faz o parse de '1d8-1' com sinal negativo no termo fixo", () => {
    const p = parseExpressao("1d8-1");
    expect(p.termos).toHaveLength(2);
    expect(p.sinais).toEqual([1, -1]);
  });

  it("aceita 'd6+2' como 1d6+2", () => {
    const p = parseExpressao("d6+2");
    expect(p.termos[0]).toEqual({ tipo: "lancamento", quantidade: 1, faces: 6 });
  });

  it("ignora espaços em branco", () => {
    expect(parseExpressao(" 2d6 + 4 ").termos).toHaveLength(2);
  });

  it("rejeita entrada inválida com mensagem em PT-BR", () => {
    expect(() => parseExpressao("2x6")).toThrow(/Expressão inválida: "2x6"/);
  });

  it("rejeita expressão vazia", () => {
    expect(() => parseExpressao("")).toThrow(/Expressão inválida/);
  });
});

describe("avaliação de expressões", () => {
  it("avalia '2d6+4' com RNG determinístico", () => {
    const r = avaliarExpressao("2d6+4", { rng: criarRngSequencia([6, 6]) });
    expect(r.total).toBe(16);
    expect(r.expressaoOriginal).toBe("2d6+4");
    expect(r.expressaoAvaliada).toBe("2d6+4");
  });

  it("avalia '1d8-1' subtraindo o termo fixo", () => {
    expect(avaliarExpressao("1d8-1", { rng: criarRngSequencia([8]) }).total).toBe(7);
  });

  it("avalia '3d6+1d4+2'", () => {
    const r = avaliarExpressao("3d6+1d4+2", { rng: criarRngSequencia([6, 6, 6, 4]) });
    expect(r.total).toBe(24); // 18 + 4 + 2
  });

  it("avalia 'd6+2'", () => {
    expect(avaliarExpressao("d6+2", { rng: criarRngSequencia([3]) }).total).toBe(5);
  });
});

describe("multiplicador crítico", () => {
  it("'2d6+4' x2 vira '4d6+4' sem multiplicar o +4", () => {
    const r = avaliarExpressao("2d6+4", {
      rng: criarRngSequencia([6, 6, 6, 6]),
      multiplicadorCritico: 2,
    });
    expect(r.expressaoAvaliada).toBe("4d6+4");
    expect(r.total).toBe(28); // 4d6 (24) + 4
  });

  it("'2d6+4' x3 vira '6d6+4' sem multiplicar o +4", () => {
    const termos = parseExpressao("2d6+4").termos;
    expect(aplicarMultiplicadorCritico(termos, 3)).toEqual([
      { tipo: "lancamento", quantidade: 6, faces: 6 },
      { tipo: "inteiro", valor: 4 },
    ]);
    const r = avaliarExpressao("2d6+4", {
      rng: criarRngSequencia([6, 6, 6, 6, 6, 6]),
      multiplicadorCritico: 3,
    });
    expect(r.expressaoAvaliada).toBe("6d6+4");
    expect(r.total).toBe(40); // 6d6 (36) + 4
  });

  it("rejeita multiplicador < 1 ou não inteiro com erro em PT-BR", () => {
    const termos = parseExpressao("1d6").termos;
    expect(() => aplicarMultiplicadorCritico(termos, 0)).toThrow(
      /Multiplicador crítico inválido/
    );
    expect(() => aplicarMultiplicadorCritico(termos, 1.5)).toThrow(
      /Multiplicador crítico inválido/
    );
  });

  it("erro quando o crítico ultrapassa 100 dados", () => {
    expect(() => avaliarExpressao("100d6", { multiplicadorCritico: 2 })).toThrow(
      /excede o limite/
    );
  });
});
