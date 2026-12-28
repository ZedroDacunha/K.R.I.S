import { describe, expect, it } from "vitest";

import { criarExemploFichaPadrao } from "@/schemas/ficha";
import {
  acertaODefesa,
  ameacaDeCritico,
  bonusDeAtaqueNaPericia,
  danoEfetivoDoAtaque,
  margemDeCriticoDoAtaque,
  margemDoTextoCritico,
  periciaDoAtaque,
} from "@/lib/regras/combate";

describe("estatísticas de combate", () => {
  it("escolhe Luta no corpo a corpo e Pontaria nas armas à distância", () => {
    expect(periciaDoAtaque({ tipoAtaque: "corpo_a_corpo", alcance: "" })).toBe("luta");
    expect(
      periciaDoAtaque({ tipoAtaque: "distancia", subtipoDistancia: "disparo", alcance: "" } as never)
    ).toBe("pontaria");
    expect(periciaDoAtaque({ alcance: "Corpo a corpo" })).toBe("luta");
    expect(periciaDoAtaque({ alcance: "Médio" })).toBe("pontaria");
    expect(periciaDoAtaque({ alcance: "" })).toBe("luta");
  });

  it("lê a margem de ameaça do texto e cai para 20 quando não há número", () => {
    expect(margemDoTextoCritico("19-20")).toBe(19);
    expect(margemDoTextoCritico("18-20")).toBe(18);
    expect(margemDoTextoCritico("20")).toBe(20);
    expect(margemDoTextoCritico("19-20/x3")).toBe(19);
    expect(margemDoTextoCritico("")).toBeNull();
    expect(margemDoTextoCritico("30")).toBeNull();
    expect(margemDeCriticoDoAtaque({ critico: "19-20", margemCritico: 18 })).toBe(18);
    expect(margemDeCriticoDoAtaque({ critico: "19-20" })).toBe(19);
    expect(margemDeCriticoDoAtaque({ critico: "" })).toBe(20);
  });

  it("soma Força em corpo a corpo e arremesso, mas não em disparo ou fogo", () => {
    expect(danoEfetivoDoAtaque({ dano: "1d8", tipoAtaque: "corpo_a_corpo" }, 2)).toEqual({
      expressao: "1d8+2",
      somaForca: 2,
    });
    expect(
      danoEfetivoDoAtaque(
        { dano: "1d6", tipoAtaque: "distancia", subtipoDistancia: "arremesso" },
        3
      ).expressao
    ).toBe("1d6+3");
    expect(
      danoEfetivoDoAtaque(
        { dano: "1d10", tipoAtaque: "distancia", subtipoDistancia: "disparo" },
        3
      ).expressao
    ).toBe("1d10");
    expect(
      danoEfetivoDoAtaque(
        { dano: "2d6", tipoAtaque: "distancia", subtipoDistancia: "fogo" },
        3
      ).somaForca
    ).toBe(0);
    expect(danoEfetivoDoAtaque({ dano: "1d8+1d4", tipoAtaque: "corpo_a_corpo" }, 2).expressao).toBe(
      "1d8+1d4+2"
    );
    expect(danoEfetivoDoAtaque({ dano: "1d8", tipoAtaque: "corpo_a_corpo" }, 0).expressao).toBe("1d8");
  });

  it("soma acessório, modificação da arma, carga e kit no teste de ataque", () => {
    const ficha = criarExemploFichaPadrao();
    expect(bonusDeAtaqueNaPericia(ficha, "luta", undefined, 2)).toBe(2);

    ficha.atributos.for = 0;
    ficha.inventario.itens = [
      { id: "peso", nome: "Carga de teste", espacos: 8, categoria: "geral", observacao: "" },
    ];
    expect(bonusDeAtaqueNaPericia(ficha, "acrobacia")).toBe(-5);
    expect(bonusDeAtaqueNaPericia(ficha, "acrobacia", { ignorarPenalidadeDeCarga: true })).toBe(0);
    expect(bonusDeAtaqueNaPericia(ficha, "crime")).toBe(-10);
    expect(bonusDeAtaqueNaPericia(ficha, "crime", { ignorarPenalidadeDeKit: true })).toBe(-5);
    expect(bonusDeAtaqueNaPericia(ficha, "crime", { ignorarPenalidadeDeCarga: true })).toBe(-5);
    expect(
      bonusDeAtaqueNaPericia(ficha, "crime", {
        ignorarPenalidadeDeKit: true,
        ignorarPenalidadeDeCarga: true,
      })
    ).toBe(0);
  });

  it("compara o total com a Defesa e detecta ameaça de crítico", () => {
    expect(acertaODefesa(15, 15)).toBe(true);
    expect(acertaODefesa(14, 15)).toBe(false);
    expect(ameacaDeCritico(19, 19)).toBe(true);
    expect(ameacaDeCritico(18, 19)).toBe(false);
    expect(ameacaDeCritico(20, 20)).toBe(true);
  });
});
