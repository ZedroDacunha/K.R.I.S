import { describe, expect, it } from "vitest";

import { calcularBasesClasse, calcularPericiasIniciais } from "@/lib/regras/classes";
import { calcularDefesa, calcularDeslocamento, calcularDtRitual } from "@/lib/regras/defesa";
import { calcularCargaMaxima } from "@/lib/regras/inventario";
import { calcularProgressao } from "@/lib/regras/progressao";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";

/**
 * Nota: os Exemplos A (soma = 6), B (soma = 7) e C (soma = 7) usam atributos
 * dos documentos de arquitetura/especificação para testar apenas fórmulas de
 * vitais e derivados — NÃO validam a regra de criação `soma === 9`
 * (que é coberta em tests/regras/atributos.test.ts).
 */
describe("classes — vitais base, derivados e perícias (exemplos validados à mão)", () => {
  it("Exemplo A — Combatente NEX 5% (vig 2, pre 1, agi 1, int 1, for 1), sem Transcender", () => {
    const atributos = { agi: 1, for: 1, int: 1, pre: 1, vig: 2 };

    expect(calcularBasesClasse("combatente", atributos, 5)).toEqual({
      pvBase: 22, // (20 + 2) + 0 * (4 + 2)
      peBase: 3, // (2 + 1) + 0 * (2 + 1)
      sanidadeBase: 12, // 12 + 0 * 3
    });

    const vitais = calcularVitaisMaximos({
      classe: "combatente",
      atributos,
      nex: 5,
      niveisTranscender: [],
    });
    expect(vitais.pv.maxEfetivo).toBe(22);
    expect(vitais.pe.maxEfetivo).toBe(3);
    expect(vitais.sanidade.maxEfetivo).toBe(12);

    const { limitePePorTurno } = calcularProgressao(5);
    expect(calcularDefesa(1, 0)).toBe(11); // 10 + 1
    expect(calcularDtRitual(limitePePorTurno, 1, 0)).toBe(12); // 10 + 1 + 1
    expect(calcularDeslocamento()).toEqual({ metros: 9, quadrados: 6 });
    expect(calcularCargaMaxima(1)).toBe(5); // 5 * 1

    const pericias = calcularPericiasIniciais("combatente", 1);
    expect(pericias.gruposEscolhaUnica).toEqual([
      ["luta", "pontaria"],
      ["fortitude", "reflexos"],
    ]);
    expect(pericias.escolhasLivres).toBe(2); // 1 + int
    expect(pericias.escolhasClasseTotal).toBe(4); // 2 grupos + 2 livres
    expect(pericias.escolhasOrigem).toBe(2);
    expect(pericias.periciasTreinaveisTotal).toBe(6); // 4 de classe + 2 da Origem
  });

  it("Exemplo B — Especialista NEX 35% (int 2, vig 2, pre 1, agi 1, for 1), niveis [30]", () => {
    const atributos = { agi: 1, for: 1, int: 2, pre: 1, vig: 2 };

    expect(calcularBasesClasse("especialista", atributos, 35)).toEqual({
      pvBase: 48, // (16 + 2) + 6 * (3 + 2)
      peBase: 28, // (3 + 1) + 6 * (3 + 1)
      sanidadeBase: 40, // 16 + 6 * 4 (antes do desconto de Transcender)
    });

    const vitais = calcularVitaisMaximos({
      classe: "especialista",
      atributos,
      nex: 35,
      niveisTranscender: [30],
    });
    expect(vitais.pv.maxEfetivo).toBe(48);
    expect(vitais.pe.maxEfetivo).toBe(28);
    expect(vitais.sanidade.calculado).toBe(36); // 40 - 4 (penalidade do nível 30)
    expect(vitais.sanidade.maxEfetivo).toBe(36);

    const { limitePePorTurno } = calcularProgressao(35); // 7
    expect(calcularDefesa(1, 0)).toBe(11);
    expect(calcularDtRitual(limitePePorTurno, 1, 0)).toBe(18); // 10 + 7 + 1
    expect(calcularCargaMaxima(1)).toBe(5);

    const pericias = calcularPericiasIniciais("especialista", 2);
    expect(pericias.obrigatorias).toEqual([]);
    expect(pericias.gruposEscolhaUnica).toEqual([]);
    expect(pericias.escolhasLivres).toBe(9); // 7 + int
    expect(pericias.escolhasClasseTotal).toBe(9);
    expect(pericias.periciasTreinaveisTotal).toBe(11); // 9 de classe + 2 da Origem
  });

  it("Exemplo C — Ocultista NEX 99% (vig 1, pre 3, int 2, agi 1, for 0), niveis [15, 30]", () => {
    const atributos = { agi: 1, for: 0, int: 2, pre: 3, vig: 1 };

    expect(calcularBasesClasse("ocultista", atributos, 99)).toEqual({
      pvBase: 70, // (12 + 1) + 19 * (2 + 1)
      peBase: 140, // (4 + 3) + 19 * (4 + 3)
      sanidadeBase: 115, // 20 + 19 * 5 (antes dos descontos)
    });

    const vitais = calcularVitaisMaximos({
      classe: "ocultista",
      atributos,
      nex: 99,
      niveisTranscender: [15, 30],
    });
    expect(vitais.pv.maxEfetivo).toBe(70);
    expect(vitais.pe.maxEfetivo).toBe(140);
    expect(vitais.sanidade.calculado).toBe(105); // 115 - 5 - 5
    expect(vitais.sanidade.maxEfetivo).toBe(105);

    const { limitePePorTurno } = calcularProgressao(99); // 20 (borda)
    expect(calcularDefesa(1, 0)).toBe(11);
    // Divergência reportada: RULES_SPEC §13 Exemplo C escreve "10 + 20 + 3 = 43",
    // mas a conta dá 33. A fórmula normativa §6 (10 + limitePe + pre + mods)
    // é a fonte da verdade e os Exemplos A (12) e B (18) a confirmam.
    expect(calcularDtRitual(limitePePorTurno, 3, 0)).toBe(33); // 10 + 20 + 3
    expect(calcularCargaMaxima(0)).toBe(2); // borda for === 0

    const pericias = calcularPericiasIniciais("ocultista", 2);
    expect(pericias.obrigatorias).toEqual(["ocultismo", "vontade"]);
    expect(pericias.escolhasLivres).toBe(5); // 3 + int
    expect(pericias.escolhasClasseTotal).toBe(7); // 2 obrigatórias + 5 livres
    expect(pericias.periciasTreinaveisTotal).toBe(9); // 7 + 2 da Origem
  });

  it("Exemplo do ARCHITECTURE.md §4 — Combatente NEX 35% (vig 3, pre 1, agi 2, int 2, for 1), niveis [30]", () => {
    const atributos = { agi: 2, for: 1, int: 2, pre: 1, vig: 3 };

    expect(calcularBasesClasse("combatente", atributos, 35)).toEqual({
      pvBase: 65, // (20 + 3) + 6 * (4 + 3)
      peBase: 21, // (2 + 1) + 6 * (2 + 1)
      sanidadeBase: 30, // 12 + 6 * 3 (antes do desconto)
    });

    const vitais = calcularVitaisMaximos({
      classe: "combatente",
      atributos,
      nex: 35,
      niveisTranscender: [30],
    });
    expect(vitais.pv.maxEfetivo).toBe(65);
    expect(vitais.pe.maxEfetivo).toBe(21);
    expect(vitais.sanidade.maxEfetivo).toBe(27); // 30 - 3
  });

  it("perícias iniciais com int = 0: Combatente 1, Especialista 7, Ocultista 3 livres", () => {
    expect(calcularPericiasIniciais("combatente", 0).escolhasLivres).toBe(1);
    expect(calcularPericiasIniciais("especialista", 0).escolhasLivres).toBe(7);
    expect(calcularPericiasIniciais("ocultista", 0).escolhasLivres).toBe(3);
  });

  it("rejeita classe desconhecida com erro em PT-BR", () => {
    expect(() =>
      calcularBasesClasse(
        "mage" as "combatente",
        { agi: 1, for: 1, int: 1, pre: 1, vig: 1 },
        5
      )
    ).toThrow(/Classe inválida/);
    expect(() =>
      calcularPericiasIniciais("mage" as "combatente", 1)
    ).toThrow(/Classe inválida/);
  });
});

describe("derivados com modificadores positivos e negativos", () => {
  it("calcularDefesa aplica modificador positivo e negativo", () => {
    expect(calcularDefesa(2, 0)).toBe(12);
    expect(calcularDefesa(2, 3)).toBe(15);
    expect(calcularDefesa(2, -1)).toBe(11);
  });

  it("calcularDtRitual aplica modificador positivo e negativo", () => {
    expect(calcularDtRitual(7, 1, 0)).toBe(18);
    expect(calcularDtRitual(7, 1, 4)).toBe(22);
    expect(calcularDtRitual(7, 1, -3)).toBe(15);
  });

  it("calcularDeslocamento aplica modificador positivo e negativo (base 9 m)", () => {
    expect(calcularDeslocamento(9, 0)).toEqual({ metros: 9, quadrados: 6 });
    expect(calcularDeslocamento(9, 3)).toEqual({ metros: 12, quadrados: 8 });
    expect(calcularDeslocamento(9, -3)).toEqual({ metros: 6, quadrados: 4 });
    // quadrados = metros / 1,5 (aritmética exata)
    expect(calcularDeslocamento(9, 1.5)).toEqual({ metros: 10.5, quadrados: 7 });
  });

  it("calcularCargaMaxima aplica cargaBonus positivo e negativo com piso 0", () => {
    expect(calcularCargaMaxima(2, 0)).toBe(10);
    expect(calcularCargaMaxima(2, 5)).toBe(15);
    expect(calcularCargaMaxima(2, -3)).toBe(7);
    expect(calcularCargaMaxima(0, -5)).toBe(0); // piso 0 na borda for === 0
  });
});
