import { describe, expect, it } from "vitest";

import { fichaSchema, criarExemploFichaPadrao } from "@/schemas/ficha";
import { avaliarExpressao, parseExpressao } from "@/lib/regras/expressoes";
import { calcularEstadoCarga } from "@/lib/regras/inventario";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import {
  contarRegrasOpcionaisAtivas,
  REGRAS_OPCIONAIS_PADRAO,
  resolverRegrasOpcionaisEfetivas,
  validarRegrasOpcionais,
} from "@/lib/regras/opcionais";
import { calcularResultadoTeste, grauLiberadoParaNex } from "@/lib/regras/teste";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";

describe("regras opcionais", () => {
  it("mantém todas as variantes desligadas por padrão", () => {
    expect(REGRAS_OPCIONAIS_PADRAO).toEqual({
      criticoMultiplicaBonusFixo: false,
      desabilitarDescontoTranscender: false,
      liberarGrausTreinamentoSemNex: false,
      permitirPericiaSomenteTreinadaSemTreino: false,
      ignorarAlertasSobrecarga: false,
      ignorarPenalidadeDeCarga: false,
      ignorarPenalidadeDeKit: false,
      exibirModoReservaAlternativa: false,
    });
    expect(contarRegrasOpcionaisAtivas(REGRAS_OPCIONAIS_PADRAO)).toBe(0);
  });

  it("preenche valores ausentes ou inválidos sem lançar exceção", () => {
    expect(validarRegrasOpcionais(null)).toEqual(REGRAS_OPCIONAIS_PADRAO);
    expect(validarRegrasOpcionais({ criticoMultiplicaBonusFixo: "sim" })).toEqual(REGRAS_OPCIONAIS_PADRAO);
    expect(validarRegrasOpcionais({ criticoMultiplicaBonusFixo: true }).criticoMultiplicaBonusFixo).toBe(true);
  });

  it("herda as regras globais quando não há substituição e aplica substituição parcial", () => {
    const globais = validarRegrasOpcionais({ ignorarAlertasSobrecarga: true });
    expect(resolverRegrasOpcionaisEfetivas(globais, null)).toEqual(globais);
    expect(resolverRegrasOpcionaisEfetivas(globais, { ignorarAlertasSobrecarga: false, criticoMultiplicaBonusFixo: true })).toEqual({
      ...REGRAS_OPCIONAIS_PADRAO,
      criticoMultiplicaBonusFixo: true,
      ignorarAlertasSobrecarga: false,
    });
  });

  it("multiplica bônus fixos somente quando a variante está ativa", () => {
    const padrao = avaliarExpressao("2d6+4", { multiplicadorCritico: 2, rng: () => 1 });
    const opcional = avaliarExpressao("2d6+4", { multiplicadorCritico: 2, multiplicarBonusFixo: true, rng: () => 1 });
    expect(padrao.expressaoAvaliada).toBe("4d6+4");
    expect(opcional.expressaoAvaliada).toBe("4d6+8");
    expect(avaliarExpressao("1d8-1", { multiplicadorCritico: 2, multiplicarBonusFixo: true, rng: () => 1 }).expressaoAvaliada).toBe("2d8-2");
    expect(parseExpressao("2d6+4").termos).toHaveLength(2);
  });

  it("desativa o desconto de Transcender sem apagar o histórico", () => {
    const parametros = {
      classe: "especialista" as const,
      atributos: { agi: 0, for: 0, int: 0, pre: 0, vig: 0 },
      nex: 35,
      niveisTranscender: [30],
    };
    expect(calcularVitaisMaximos(parametros).sanidade.maxEfetivo).toBe(36);
    expect(calcularVitaisMaximos({ ...parametros, desabilitarDescontoTranscender: true }).sanidade.maxEfetivo).toBe(40);

    const ficha = {
      ...criarExemploFichaPadrao(),
      classe: "especialista" as const,
      progressao: { ...criarExemploFichaPadrao().progressao, niveisTranscender: [30] },
    };
    expect(recalcularFicha(ficha).vitais.sanidade.max).toBe(36);
    expect(recalcularFicha(ficha, { desabilitarDescontoTranscender: true }).vitais.sanidade.max).toBe(40);
  });

  it("libera graus Veterano e Expert sem requisito de NEX somente quando ativado", () => {
    expect(grauLiberadoParaNex("veterano", 5)).toBe(false);
    expect(grauLiberadoParaNex("expert", 5)).toBe(false);
    expect(grauLiberadoParaNex("veterano", 5, { liberarGrausSemNex: true })).toBe(true);
    expect(grauLiberadoParaNex("expert", 5, { liberarGrausSemNex: true })).toBe(true);
  });

  it("permite rolar perícia somente treinada destreinada com aviso opcional", () => {
    const parametros = {
      chavePericia: "ocultismo" as const,
      somenteTreinada: true,
      atributo: 1,
      grau: "destreinado" as const,
      nex: 5,
      rng: () => 12,
    };
    expect(() => calcularResultadoTeste(parametros)).toThrow(/somente treinada/i);
    const resultado = calcularResultadoTeste({ ...parametros, permitirSomenteTreinadaSemTreino: true });
    expect(resultado.total).toBe(12);
    expect(resultado.aviso).toMatch(/regra opcional/i);
  });

  it("mantém os valores reais de carga ao ocultar o estado de sobrecarga", () => {
    const itens = [{ id: "item-sobrecarga", nome: "Item de teste", espacos: 15, categoria: "geral", observacao: "" }];
    expect(calcularEstadoCarga(itens, 1)).toEqual({ usado: 15, espacosMax: 5, estado: "excedido" });
    expect(calcularEstadoCarga(itens, 1, 0, { ignorarAlertasSobrecarga: true })).toEqual({
      usado: 15, espacosMax: 5, estado: "normal",
    });
    const ficha = criarExemploFichaPadrao();
    const resumo = calcularResumoDerivados({ ...ficha, inventario: { ...ficha.inventario, itens } }, { ignorarAlertasSobrecarga: true });
    expect(resumo.carga).toMatchObject({ usado: 15, espacosMax: 5, estado: "normal" });
    // O alerta mascarado não desliga as penalidades de sobrecarga.
    expect(resumo.carga.penalidades).toMatchObject({ sobrecarregado: true, defesa: -5 });
  });

  it("preserva o contrato estrito da ficha na versão 1.0.0", () => {
    const recalculada = recalcularFicha(criarExemploFichaPadrao(), { desabilitarDescontoTranscender: true });
    expect(fichaSchema.safeParse(recalculada).success).toBe(true);
    expect(recalculada.versaoSchema).toBe("1.0.0");
  });
});
