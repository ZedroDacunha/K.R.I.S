import { describe, expect, it } from "vitest";

import {
  aumentosDeAtributoAplicados,
  aumentosDeAtributoConcedidos,
  concedeVersatilidade,
  grausDeTreinamentoConcedidos,
  grausDeTreinamentoUsados,
  periciasPorGrauDeTreinamento,
  proximoAumentoDeAtributo,
  proximoGrauDeTreinamento,
  resumoConcessoesNex,
} from "@/lib/regras/concessoesNex";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Ficha base com NEX, atributos e graus controlados. */
function ficha(parcial: Partial<Ficha> = {}): Ficha {
  return { ...criarExemploFichaPadrao(), ...parcial };
}

function comNex(nex: number): Ficha {
  const base = criarExemploFichaPadrao();
  return { ...base, progressao: { ...base.progressao, nex } };
}

function comGraus(nex: number, graus: Record<string, "treinado" | "veterano" | "expert">): Ficha {
  const base = comNex(nex);
  const pericias = { ...base.pericias } as Record<string, { grau: string; atributo: string; bonus: number }>;
  for (const [chave, grau] of Object.entries(graus)) {
    pericias[chave] = { ...(pericias[chave] ?? { atributo: "int", bonus: 0 }), grau };
  }
  return { ...base, pericias: pericias as Ficha["pericias"] };
}

describe("aumentos de atributo", () => {
  it("concede um em NEX 20% e mais um em 50%, 80% e 95%", () => {
    expect(aumentosDeAtributoConcedidos(5)).toBe(0);
    expect(aumentosDeAtributoConcedidos(19)).toBe(0);
    expect(aumentosDeAtributoConcedidos(20)).toBe(1);
    expect(aumentosDeAtributoConcedidos(50)).toBe(2);
    expect(aumentosDeAtributoConcedidos(80)).toBe(3);
    expect(aumentosDeAtributoConcedidos(95)).toBe(4);
    expect(aumentosDeAtributoConcedidos(99)).toBe(4);
  });

  it("aponta o próximo marco de aumento", () => {
    expect(proximoAumentoDeAtributo(5)).toBe(20);
    expect(proximoAumentoDeAtributo(20)).toBe(50);
    expect(proximoAumentoDeAtributo(99)).toBeNull();
  });

  it("conta os aumentos aplicados pela soma acima dos 9 pontos da criação", () => {
    const base = criarExemploFichaPadrao();
    expect(aumentosDeAtributoAplicados(base)).toBe(0);

    const comUm = { ...base, atributos: { ...base.atributos, for: base.atributos.for + 1 } };
    expect(aumentosDeAtributoAplicados(comUm)).toBe(1);

    const comDois = { ...base, atributos: { ...base.atributos, agi: base.atributos.agi + 1, for: base.atributos.for + 1 } };
    expect(aumentosDeAtributoAplicados(comDois)).toBe(2);
  });
});

describe("graus de treinamento", () => {
  it("concede uma rodada em NEX 35% e outra em 70%", () => {
    expect(grausDeTreinamentoConcedidos(34)).toBe(0);
    expect(grausDeTreinamentoConcedidos(35)).toBe(1);
    expect(grausDeTreinamentoConcedidos(70)).toBe(2);
    expect(proximoGrauDeTreinamento(60)).toBe(70);
    expect(proximoGrauDeTreinamento(70)).toBeNull();
  });

  it("cada rodada alcança 2 + Intelecto perícias", () => {
    expect(periciasPorGrauDeTreinamento(0)).toBe(2);
    expect(periciasPorGrauDeTreinamento(2)).toBe(4);
    expect(periciasPorGrauDeTreinamento(5)).toBe(7);
  });

  it("veterano custa 1 rodada e expert custa 2", () => {
    expect(grausDeTreinamentoUsados(comGraus(70, { pontaria: "veterano" }))).toBe(1);
    expect(grausDeTreinamentoUsados(comGraus(70, { pontaria: "veterano", luta: "veterano" }))).toBe(2);
    expect(grausDeTreinamentoUsados(comGraus(70, { pontaria: "expert" }))).toBe(2);
    expect(grausDeTreinamentoUsados(criarExemploFichaPadrao())).toBe(0);
  });
});

describe("versatilidade", () => {
  it("chega no NEX 50%", () => {
    expect(concedeVersatilidade(45)).toBe(false);
    expect(concedeVersatilidade(50)).toBe(true);
  });
});

describe("resumo das concessões", () => {
  it("mantém a ficha de exemplo dentro do permitido", () => {
    const resumo = resumoConcessoesNex(criarExemploFichaPadrao());
    expect(resumo.aumentos).toEqual({ concedidos: 1, aplicados: 0, excedente: 0 });
    expect(resumo.graus).toEqual({ concedidos: 1, porMarco: 4, vagas: 4, usados: 0, excedente: 0 });
    expect(resumo.versatilidade).toBe(false);
    expect(resumo.avisos).toEqual([]);
  });

  it("avisa quando há mais aumentos do que o NEX concede", () => {
    const base = comNex(20);
    const comDois = {
      ...base,
      atributos: { ...base.atributos, for: 2, vig: 4 },
    };
    const resumo = resumoConcessoesNex(comDois);
    expect(resumo.aumentos).toEqual({ concedidos: 1, aplicados: 2, excedente: 1 });
    expect(resumo.avisos[0]).toContain("o NEX 20% concede 1");
    expect(resumo.avisos[0]).toContain("NEX 50%");
  });

  it("avisa quando um atributo passa de 5", () => {
    const base = criarExemploFichaPadrao();
    const resumo = resumoConcessoesNex({ ...base, atributos: { ...base.atributos, vig: 6 } });
    expect(resumo.avisos.some((aviso) => aviso.includes("Vigor está em 6"))).toBe(true);
  });

  it("avisa quando os graus de treinamento passam do orçamento", () => {
    // NEX 35% e Int 2 → 4 perícias; 5 graus usados estouram o limite.
    const resumo = resumoConcessoesNex(
      comGraus(35, {
        pontaria: "veterano",
        luta: "veterano",
        reflexos: "veterano",
        vontade: "veterano",
        percepcao: "veterano",
      })
    );
    expect(resumo.graus.usados).toBe(5);
    expect(resumo.graus.vagas).toBe(4);
    expect(resumo.avisos[0]).toContain("5 graus de treinamento usados");
  });

  it("não avisa com orçamento suficiente no NEX 70%", () => {
    const resumo = resumoConcessoesNex(
      comGraus(70, {
        pontaria: "veterano",
        luta: "expert",
        reflexos: "veterano",
        vontade: "veterano",
      })
    );
    expect(resumo.graus).toEqual({ concedidos: 2, porMarco: 4, vagas: 8, usados: 5, excedente: 0 });
    expect(resumo.versatilidade).toBe(true);
    expect(resumo.avisos).toEqual([]);
  });

  it("usa a ficha recebida como fonte (não aplica nada)", () => {
    const base = ficha();
    const antes = JSON.stringify(base);
    resumoConcessoesNex(base);
    expect(JSON.stringify(base)).toBe(antes);
  });
});
