import { describe, expect, it } from "vitest";

import {
  aplicarMultiplicadorCritico,
  avaliarExpressao,
  parseExpressao,
} from "@/lib/regras/expressoes";
import { criarRngSequencia } from "@/lib/regras/rng";

describe("parse de expressões válidas", () => {
  it("'2d6+4' → termos [2d6, +4] com sinais [+1, +1]", () => {
    const p = parseExpressao("2d6+4");
    expect(p.termos).toEqual([
      { tipo: "lancamento", quantidade: 2, faces: 6 },
      { tipo: "inteiro", valor: 4 },
    ]);
    expect(p.sinais).toEqual([1, 1]);
  });

  it("'1d8-1' → termos [1d8, 1] com sinais [+1, -1]", () => {
    const p = parseExpressao("1d8-1");
    expect(p.termos).toEqual([
      { tipo: "lancamento", quantidade: 1, faces: 8 },
      { tipo: "inteiro", valor: 1 },
    ]);
    expect(p.sinais).toEqual([1, -1]);
  });

  it("'3d6+1d4+2' → três termos com sinais [+1, +1, +1]", () => {
    const p = parseExpressao("3d6+1d4+2");
    expect(p.termos).toEqual([
      { tipo: "lancamento", quantidade: 3, faces: 6 },
      { tipo: "lancamento", quantidade: 1, faces: 4 },
      { tipo: "inteiro", valor: 2 },
    ]);
    expect(p.sinais).toEqual([1, 1, 1]);
  });

  it("'d6+2' equivale a '1d6+2'", () => {
    const p = parseExpressao("d6+2");
    expect(p.termos[0]).toEqual({ tipo: "lancamento", quantidade: 1, faces: 6 });
    expect(p.sinais).toEqual([1, 1]);
  });

  it("espaços extras são ignorados (' 2d6 + 4 ')", () => {
    const p = parseExpressao(" 2d6 + 4 ");
    expect(p.termos).toHaveLength(2);
    expect(p.sinais).toEqual([1, 1]);
  });

  it("'−1d4+5' com primeiro termo negativo → sinais [-1, +1]", () => {
    const p = parseExpressao("-1d4+5");
    expect(p.termos).toEqual([
      { tipo: "lancamento", quantidade: 1, faces: 4 },
      { tipo: "inteiro", valor: 5 },
    ]);
    expect(p.sinais).toEqual([-1, 1]);
  });
});

describe("avaliação de expressões com RNG determinístico", () => {
  it("'2d6+4' com [6, 6] → total 16", () => {
    const r = avaliarExpressao("2d6+4", { rng: criarRngSequencia([6, 6]) });
    expect(r.total).toBe(16);
    expect(r.expressaoOriginal).toBe("2d6+4");
    expect(r.expressaoAvaliada).toBe("2d6+4");
  });

  it("'1d8-1' com [8] → total 7 (subtrai o termo fixo)", () => {
    const r = avaliarExpressao("1d8-1", { rng: criarRngSequencia([8]) });
    expect(r.total).toBe(7);
  });

  it("'3d6+1d4+2' com [6, 6, 6, 4] → total 24", () => {
    const r = avaliarExpressao("3d6+1d4+2", { rng: criarRngSequencia([6, 6, 6, 4]) });
    expect(r.total).toBe(24); // 18 + 4 + 2
  });

  it("'d6+2' com [3] → total 5", () => {
    const r = avaliarExpressao("d6+2", { rng: criarRngSequencia([3]) });
    expect(r.total).toBe(5);
  });

  it("' 2d6 + 4 ' com espaços → total 16", () => {
    const r = avaliarExpressao(" 2d6 + 4 ", { rng: criarRngSequencia([6, 6]) });
    expect(r.total).toBe(16); // 6 + 6 + 4
  });

  it("primeiro termo negativo '-1d4+5' com [4] → total 1", () => {
    const r = avaliarExpressao("-1d4+5", { rng: criarRngSequencia([4]) });
    expect(r.total).toBe(1); // -4 + 5
  });
});

describe("multiplicador crítico (multiplica só o N dos dados, nunca os fixos)", () => {
  it("'2d6+4' x2 → '4d6+4' (o +4 permanece)", () => {
    const termos = parseExpressao("2d6+4").termos;
    expect(aplicarMultiplicadorCritico(termos, 2)).toEqual([
      { tipo: "lancamento", quantidade: 4, faces: 6 },
      { tipo: "inteiro", valor: 4 },
    ]);

    const r = avaliarExpressao("2d6+4", {
      rng: criarRngSequencia([6, 6, 6, 6]),
      multiplicadorCritico: 2,
    });
    expect(r.expressaoAvaliada).toBe("4d6+4");
    expect(r.total).toBe(28); // 24 + 4
  });

  it("'2d6+4' x3 → '6d6+4' (o +4 permanece)", () => {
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
    expect(r.total).toBe(40); // 36 + 4
  });

  it("multiplicador padrão 1 não altera a expressão", () => {
    const r = avaliarExpressao("2d6+4", { rng: criarRngSequencia([3, 4]) });
    expect(r.expressaoAvaliada).toBe("2d6+4");
    expect(r.total).toBe(11);
  });

  it("rejeita multiplicador < 1 ou não inteiro com erro em PT-BR", () => {
    const termos = parseExpressao("1d6").termos;
    expect(() => aplicarMultiplicadorCritico(termos, 0)).toThrow(
      /Multiplicador crítico inválido/
    );
    expect(() => aplicarMultiplicadorCritico(termos, -2)).toThrow(
      /Multiplicador crítico inválido/
    );
    expect(() => aplicarMultiplicadorCritico(termos, 1.5)).toThrow(
      /Multiplicador crítico inválido/
    );
  });

  it("erro quando o crítico ultrapassa 100 dados (limite por termo)", () => {
    expect(() => avaliarExpressao("100d6", { multiplicadorCritico: 2 })).toThrow(
      /excede o limite/
    );
    expect(() => aplicarMultiplicadorCritico([{ tipo: "lancamento", quantidade: 60, faces: 8 }], 2)).toThrow(
      /excede o limite/
    );
  });
});

describe("expressões inválidas lançam erro em PT-BR", () => {
  it("'2x6' → caractere inesperado", () => {
    expect(() => parseExpressao("2x6")).toThrow(/Expressão inválida: "2x6"/);
    expect(() => parseExpressao("2x6")).toThrow(/Caractere inesperado/);
  });

  it("string vazia ou só espaços → erro", () => {
    expect(() => parseExpressao("")).toThrow(/Expressão inválida/);
    expect(() => parseExpressao("   ")).toThrow(/Expressão inválida/);
  });

  it("'2d6+' → trecho não reconhecido (sinal sem termo)", () => {
    expect(() => parseExpressao("2d6+")).toThrow(/Expressão inválida/);
  });

  it("'0d6' → quantidade de dados inválida (mínimo 1)", () => {
    expect(() => parseExpressao("0d6")).toThrow(/Quantidade de dados inválida/);
  });

  it("'101d6' → quantidade de dados acima do limite 100", () => {
    expect(() => parseExpressao("101d6")).toThrow(/Quantidade de dados inválida/);
  });

  it("'2d1' → número de faces abaixo do mínimo 2", () => {
    expect(() => parseExpressao("2d1")).toThrow(/Número de faces inválido/);
  });

  it("'2d1001' → número de faces acima do máximo 1000", () => {
    expect(() => parseExpressao("2d1001")).toThrow(/Número de faces inválido/);
  });

  it("mais de 20 termos → erro de limite", () => {
    const muitos = Array.from({ length: 21 }, () => "1").join("+");
    expect(() => parseExpressao(muitos)).toThrow(/Máximo de 20 termos/);
  });

  it("erro sempre menciona a expressão original (mensagem em PT-BR)", () => {
    // Mensagens do parser são todas em português do Brasil (domínio Opção B).
    expect(() => parseExpressao("2x6")).toThrow(/Expressão inválida: "2x6"/);
    expect(() => parseExpressao("2x6")).toThrow(/Caractere inesperado/);
  });
});

describe("detalhes por termo (Roll Drawer)", () => {
  it("guarda dados individuais, sinal e subtotal de cada termo", () => {
    const r = avaliarExpressao("3d6+1d4+2", { rng: criarRngSequencia([6, 6, 6, 4]) });

    expect(r.detalhes).toEqual([
      { rotulo: "3d6", sinal: 1, rolados: [6, 6, 6], subtotal: 18 },
      { rotulo: "1d4", sinal: 1, rolados: [4], subtotal: 4 },
      { rotulo: "2", sinal: 1, rolados: [], subtotal: 2 },
    ]);
    expect(r.total).toBe(24);
  });

  it("aplica o crítico ao rótulo/dados e preserva o sinal negativo do termo fixo", () => {
    const r = avaliarExpressao("1d8-1", {
      rng: criarRngSequencia([8, 5]),
      multiplicadorCritico: 2,
    });

    expect(r.expressaoAvaliada).toBe("2d8-1");
    expect(r.detalhes.map((detalhe) => detalhe.rotulo)).toEqual(["2d8", "1"]);
    expect(r.detalhes[0].rolados).toEqual([8, 5]);
    expect(r.detalhes[1].sinal).toBe(-1);
    expect(r.detalhes[1].rolados).toEqual([]);
    expect(r.total).toBe(12); // 13 - 1 (o bônus fixo não é multiplicado)
  });
});
