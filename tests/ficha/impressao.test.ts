import { describe, expect, it } from "vitest";

import { criarExemploFichaPadrao } from "@/schemas/ficha";
import {
  formatarParadaAtributo,
  formatarSinalNumero,
  montarLinhasPericiasImpressao,
  resumirVitaisImpressao,
} from "@/lib/ficha/resumoImpressao";

describe("formatação da impressão", () => {
  it("formata sinais numéricos", () => {
    expect(formatarSinalNumero(0)).toBe("+0");
    expect(formatarSinalNumero(5)).toBe("+5");
    expect(formatarSinalNumero(-2)).toBe("-2");
  });

  it("formata a parada de dados conforme o atributo", () => {
    expect(formatarParadaAtributo(0)).toBe("2d20 (menor)");
    expect(formatarParadaAtributo(3)).toBe("3d20 (maior)");
  });
});

describe("resumo de impressão da ficha", () => {
  it("retorna as 28 perícias, atributo alterado, bônus somado e somente treinada", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.pericias = {
      ...ficha.pericias,
      acrobacia: { grau: "treinado", atributo: "for", bonus: 7 },
      crime: { grau: "destreinado", atributo: "agi", bonus: 2 },
    };

    const linhas = montarLinhasPericiasImpressao(ficha);
    const acrobacia = linhas.find((linha) => linha.chave === "acrobacia");
    const crime = linhas.find((linha) => linha.chave === "crime");

    expect(linhas).toHaveLength(28);
    expect(linhas.map((linha) => linha.nome)).toEqual(
      [...linhas.map((linha) => linha.nome)].sort((a, b) => a.localeCompare(b, "pt-BR"))
    );
    expect(acrobacia).toMatchObject({
      atributoAlterado: true,
      bonusGrau: 5,
      bonusExtra: 7,
      bonusTotal: 12,
    });
    expect(crime).toMatchObject({ somenteTreinada: true, bonusTotal: 2 });
  });

  it("zera as penalidades de carga e kit quando as regras opcionais as ignoram", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.atributos.for = 0;
    ficha.inventario.itens = [
      { id: "peso", nome: "Carga de teste", espacos: 8, categoria: "geral", observacao: "" },
    ];

    const semRegras = montarLinhasPericiasImpressao(ficha);
    expect(semRegras.find((linha) => linha.chave === "acrobacia")?.penalidadeCarga).toBe(-5);
    expect(semRegras.find((linha) => linha.chave === "crime")?.penalidadeKit).toBe(-5);

    const comRegras = montarLinhasPericiasImpressao(ficha, {
      ignorarPenalidadeDeCarga: true,
      ignorarPenalidadeDeKit: true,
    });
    expect(comRegras.find((linha) => linha.chave === "acrobacia")?.penalidadeCarga).toBe(0);
    expect(comRegras.find((linha) => linha.chave === "crime")?.penalidadeKit).toBe(0);
  });

  it("mantém o temporário separado do máximo e identifica máximo sobrescrito", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.vitais.pv = { atual: 30, max: 99, temporario: 8, sobrescreverMax: 99 };

    const vitais = resumirVitaisImpressao(ficha);
    expect(vitais.pv).toMatchObject({
      atual: 30,
      maxEfetivo: 99,
      temporario: 8,
      sobrescrito: true,
    });
    expect(vitais.pv.maxEfetivo).not.toBe(107);
  });
});
