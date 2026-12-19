import { describe, expect, it } from "vitest";

import { PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { recalcularFicha } from "@/lib/regras/motor";
import {
  calcularPenalidadeTranscender,
  validarNiveisTranscender,
} from "@/lib/regras/transcender";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { criarExemploFichaPadrao } from "@/schemas/ficha";

describe("validação de niveisTranscender", () => {
  it("rejeita 5% (criação inicial, não é aumento) com erro em PT-BR", () => {
    expect(() => validarNiveisTranscender([5])).toThrow(/criação inicial/);
  });

  it.each([12, 98, 100])(
    "rejeita valor fora da tabela de passos (%i) com erro em PT-BR",
    (nivel) => {
      expect(() => validarNiveisTranscender([nivel])).toThrow(/inválido/);
    }
  );

  it("rejeita valores repetidos ([15, 15]) com erro em PT-BR", () => {
    expect(() => validarNiveisTranscender([15, 15])).toThrow(/duplicado/);
  });

  it("aceita a lista válida [15, 30]", () => {
    expect(() => validarNiveisTranscender([15, 30])).not.toThrow();
  });
});

describe("penalidade de Transcender por classe (apenas níveis <= NEX atual)", () => {
  it("penalidade unitária por nível aplicado: Combatente -3, Especialista -4, Ocultista -5", () => {
    expect(calcularPenalidadeTranscender("combatente", 99, [10]).penalidadeAplicada).toBe(3);
    expect(calcularPenalidadeTranscender("especialista", 99, [10]).penalidadeAplicada).toBe(4);
    expect(calcularPenalidadeTranscender("ocultista", 99, [10]).penalidadeAplicada).toBe(5);
  });

  it("[30, 50] no NEX 35% desconta apenas o nível 30 (50 fica pendente)", () => {
    const r = calcularPenalidadeTranscender("especialista", 35, [30, 50]);
    expect(r.penalidadeAplicada).toBe(4); // -4 apenas do nível 30
    expect(r.niveisAplicados).toEqual([30]);
    expect(r.niveisPendentes).toEqual([50]);
  });

  it("[30, 50] no NEX 50% desconta os dois níveis", () => {
    const r = calcularPenalidadeTranscender("especialista", 50, [30, 50]);
    expect(r.penalidadeAplicada).toBe(8); // -4 do 30 e -4 do 50
    expect(r.niveisAplicados).toEqual([30, 50]);
    expect(r.niveisPendentes).toEqual([]);
  });

  it("níveis pendentes não alteram a Sanidade máxima (só os aplicados)", () => {
    const atributos = { agi: 1, for: 1, int: 2, pre: 1, vig: 2 };

    const no35 = calcularVitaisMaximos({
      classe: "especialista",
      atributos,
      nex: 35,
      niveisTranscender: [30, 50],
    });
    expect(no35.sanidade.maxEfetivo).toBe(36); // 40 - 4 (só o 30)

    const no50 = calcularVitaisMaximos({
      classe: "especialista",
      atributos,
      nex: 50,
      niveisTranscender: [30, 50],
    });
    expect(no50.sanidade.maxEfetivo).toBe(44); // 52 - 8 (16 + 9*4 = 52; -4 -4)
  });
});

describe("consistência no teto de Transcender (NEX 99% com todos os aumentos)", () => {
  it("todos os 19 aumentos (10% a 99%) não deixam a Sanidade cair abaixo da base inicial", () => {
    expect(PASSOS_TRANSCENDER).toHaveLength(19); // 10..95 (18) + 99

    const atributos = { agi: 1, for: 1, int: 1, pre: 1, vig: 1 };

    // A base inicial é a Sanidade no NEX 5% (G = 0): 12 / 16 / 20.
    const combatente = calcularVitaisMaximos({
      classe: "combatente",
      atributos,
      nex: 99,
      niveisTranscender: PASSOS_TRANSCENDER,
    });
    // 12 + 19*3 = 69 (base no 99%); 19 níveis * 3 = 57 → 69 - 57 = 12 (== base inicial)
    expect(combatente.sanidade.maxEfetivo).toBeGreaterThanOrEqual(12);

    const especialista = calcularVitaisMaximos({
      classe: "especialista",
      atributos,
      nex: 99,
      niveisTranscender: PASSOS_TRANSCENDER,
    });
    // 16 + 19*4 = 92; 19 * 4 = 76 → 92 - 76 = 16 (== base inicial)
    expect(especialista.sanidade.maxEfetivo).toBeGreaterThanOrEqual(16);

    const ocultista = calcularVitaisMaximos({
      classe: "ocultista",
      atributos,
      nex: 99,
      niveisTranscender: PASSOS_TRANSCENDER,
    });
    // 20 + 19*5 = 115; 19 * 5 = 95 → 115 - 95 = 20 (== base inicial)
    expect(ocultista.sanidade.maxEfetivo).toBeGreaterThanOrEqual(20);
  });

  it("aplica piso mínimo 0 na Sanidade (nunca fica negativa)", () => {
    const r = calcularVitaisMaximos({
      classe: "combatente",
      atributos: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 },
      nex: 35,
      // Dados inválidos (duplicados) simulam o caso limite; na aplicação real,
      // validarNiveisTranscender rejeita duplicados antes deste cálculo.
      niveisTranscender: Array<number>(11).fill(10),
    });
    // Base 12 + 6*3 = 30; 11 níveis * 3 = 33 → max(0, 30 - 33) = 0
    expect(r.sanidade.calculado).toBe(0);
    expect(r.sanidade.maxEfetivo).toBe(0);
  });
});

describe("overrides de máximo (sobrescreverMax) e temporario", () => {
  const base = {
    classe: "combatente" as const,
    atributos: { agi: 2, for: 1, int: 2, pre: 1, vig: 3 },
    nex: 35,
    niveisTranscender: [30],
  };

  it("sobrescreverMax substitui maxEfetivo mantendo calculado intacto e sobrescrito: true", () => {
    const r = calcularVitaisMaximos({ ...base, overrides: { pv: 100 } });
    expect(r.pv.calculado).toBe(65);
    expect(r.pv.maxEfetivo).toBe(100);
    expect(r.pv.sobrescrito).toBe(true);
    expect(r.pv.sobrescreverMax).toBe(100);
    // Os demais vitais não são afetados pelo override de pv
    expect(r.pe.maxEfetivo).toBe(21);
    expect(r.pe.sobrescrito).toBe(false);
    expect(r.sanidade.maxEfetivo).toBe(27);
    expect(r.sanidade.sobrescrito).toBe(false);
  });

  it("sobrescreverMax: 0 é respeitado (não tratado como null/falsy)", () => {
    const r = calcularVitaisMaximos({ ...base, overrides: { pv: 0, pe: 0 } });
    expect(r.pv.maxEfetivo).toBe(0); // 0 ?? 65 = 0 (nullish, não ||)
    expect(r.pv.sobrescrito).toBe(true);
    expect(r.pe.maxEfetivo).toBe(0);
    expect(r.pe.sobrescrito).toBe(true);
  });

  it("sobrescreverMax: null volta ao valor calculado com sobrescrito: false", () => {
    const r = calcularVitaisMaximos({ ...base, overrides: { pv: null } });
    expect(r.pv.maxEfetivo).toBe(65);
    expect(r.pv.sobrescrito).toBe(false);
    expect(r.pv.sobrescreverMax).toBeNull();
  });

  it("temporario não altera maxEfetivo nem sobrescreverMax (recálculo via motor)", () => {
    const ficha = criarExemploFichaPadrao();
    expect(ficha.vitais.pv.temporario).toBe(0);
    expect(ficha.vitais.pv.max).toBe(65);
    expect(ficha.vitais.pv.sobrescreverMax).toBeNull();

    // Dano/bônus temporário aplicado à ficha (não entra no cálculo do máximo)
    const comTemporario = {
      ...ficha,
      vitais: {
        ...ficha.vitais,
        pv: { ...ficha.vitais.pv, temporario: 50 },
      },
    };

    const recalculada = recalcularFicha(comTemporario);
    expect(recalculada.vitais.pv.max).toBe(65); // inalterado pelo temporario
    expect(recalculada.vitais.pv.sobrescreverMax).toBeNull();
    expect(recalculada.vitais.pv.temporario).toBe(50); // preservado, sem efeito no máximo
    expect(recalculada.vitais.pe.max).toBe(21);
    expect(recalculada.vitais.sanidade.max).toBe(27);
  });
});
