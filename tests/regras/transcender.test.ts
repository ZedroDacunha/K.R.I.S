import { describe, expect, it } from "vitest";

import {
  calcularPenalidadeTranscender,
  validarNiveisTranscender,
} from "@/lib/regras/transcender";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";

describe("validação de niveisTranscender", () => {
  it("rejeita o passo 5 (criação, não é aumento) com erro em PT-BR", () => {
    expect(() => validarNiveisTranscender([5])).toThrow(/criação inicial/);
  });

  it("rejeita valores fora da tabela de passos", () => {
    expect(() => validarNiveisTranscender([12])).toThrow(/inválido/);
  });

  it("rejeita valores duplicados", () => {
    expect(() => validarNiveisTranscender([30, 30])).toThrow(/duplicado/);
  });

  it("aceita a lista válida [15, 30]", () => {
    expect(() => validarNiveisTranscender([15, 30])).not.toThrow();
  });
});

describe("penalidade de Transcender", () => {
  it("desconta apenas níveis <= NEX atual (ex.: [30, 50] no NEX 35%)", () => {
    const r = calcularPenalidadeTranscender("especialista", 35, [30, 50]);
    expect(r.penalidadeAplicada).toBe(4); // -4 apenas do nível 30
    expect(r.niveisAplicados).toEqual([30]);
    expect(r.niveisPendentes).toEqual([50]);
  });

  it("aplica a penalidade da classe: -3 combatente, -4 especialista, -5 ocultista", () => {
    expect(calcularPenalidadeTranscender("combatente", 99, [15, 30]).penalidadeAplicada).toBe(6);
    expect(calcularPenalidadeTranscender("especialista", 99, [15, 30]).penalidadeAplicada).toBe(8);
    expect(calcularPenalidadeTranscender("ocultista", 99, [15, 30]).penalidadeAplicada).toBe(10);
  });
});

describe("vitais — exemplos validados à mão (RULES_SPEC §13)", () => {
  it("Exemplo A — Combatente NEX 5%: SAN 12", () => {
    const r = calcularVitaisMaximos({
      classe: "combatente",
      atributos: { agi: 1, for: 1, int: 1, pre: 1, vig: 2 },
      nex: 5,
      niveisTranscender: [],
    });
    expect(r.sanidade.maxEfetivo).toBe(12);
  });

  it("Exemplo B — Especialista NEX 35% com [30]: PV 48, PE 28, SAN 36", () => {
    const r = calcularVitaisMaximos({
      classe: "especialista",
      atributos: { agi: 1, for: 1, int: 2, pre: 1, vig: 2 },
      nex: 35,
      niveisTranscender: [30],
    });
    expect(r.pv.maxEfetivo).toBe(48);
    expect(r.pe.maxEfetivo).toBe(28);
    expect(r.sanidade.calculado).toBe(40); // 16 + 6 * 4, antes do desconto
    expect(r.sanidade.maxEfetivo).toBe(36); // 40 - 4
  });

  it("Exemplo C — Ocultista NEX 99% com [15, 30]: PV 70, PE 140, SAN 105", () => {
    const r = calcularVitaisMaximos({
      classe: "ocultista",
      atributos: { agi: 1, for: 0, int: 2, pre: 3, vig: 1 },
      nex: 99,
      niveisTranscender: [15, 30],
    });
    expect(r.pv.maxEfetivo).toBe(70);
    expect(r.pe.maxEfetivo).toBe(140);
    expect(r.sanidade.calculado).toBe(105); // 115 - 5 - 5
    expect(r.sanidade.maxEfetivo).toBe(105);
  });

  it("Exemplo D — Combatente NEX 35% com [30]: PV 65, PE 21, SAN 27", () => {
    const r = calcularVitaisMaximos({
      classe: "combatente",
      atributos: { agi: 2, for: 1, int: 2, pre: 1, vig: 3 },
      nex: 35,
      niveisTranscender: [30],
    });
    expect(r.pv.maxEfetivo).toBe(65);
    expect(r.pe.maxEfetivo).toBe(21);
    expect(r.sanidade.maxEfetivo).toBe(27); // (12 + 6 * 3) - 3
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
    expect(r.sanidade.calculado).toBe(0);
    expect(r.sanidade.maxEfetivo).toBe(0);
  });

  it("sobrescreverMax substitui apenas o maxEfetivo (sem tocar nos demais)", () => {
    const base = {
      classe: "combatente" as const,
      atributos: { agi: 2, for: 1, int: 2, pre: 1, vig: 3 },
      nex: 35,
      niveisTranscender: [30],
    };

    const comOverride = calcularVitaisMaximos({ ...base, overrides: { pv: 100 } });
    expect(comOverride.pv.calculado).toBe(65);
    expect(comOverride.pv.maxEfetivo).toBe(100);
    expect(comOverride.pv.sobrescrito).toBe(true);
    expect(comOverride.pv.sobrescreverMax).toBe(100);
    expect(comOverride.pe.maxEfetivo).toBe(21);
    expect(comOverride.pe.sobrescrito).toBe(false);
    expect(comOverride.sanidade.maxEfetivo).toBe(27);
    // `temporario` é campo separado da ficha: este cálculo não o recebe nem o altera
    expect(comOverride.pv).not.toHaveProperty("temporario");

    const semOverride = calcularVitaisMaximos({ ...base, overrides: { pv: null } });
    expect(semOverride.pv.maxEfetivo).toBe(65);
    expect(semOverride.pv.sobrescrito).toBe(false);
  });
});
