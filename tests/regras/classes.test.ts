import { describe, expect, it } from "vitest";

import { calcularBasesClasse, calcularPericiasIniciais } from "@/lib/regras/classes";
import { calcularDefesa, calcularDtRitual } from "@/lib/regras/defesa";
import { calcularCargaMaxima } from "@/lib/regras/inventario";
import { calcularProgressao } from "@/lib/regras/progressao";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";

describe("classes — exemplos validados à mão (RULES_SPEC §13)", () => {
  it("Exemplo A — Combatente NEX 5% (vig 2, pre 1, agi 1, int 1, for 1)", () => {
    const atributos = { agi: 1, for: 1, int: 1, pre: 1, vig: 2 };
    expect(calcularBasesClasse("combatente", atributos, 5)).toEqual({
      pvBase: 22,
      peBase: 3,
      sanidadeBase: 12,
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
    expect(calcularDefesa(1, 0)).toBe(11);
    expect(calcularDtRitual(limitePePorTurno, 1, 0)).toBe(12);
    expect(calcularCargaMaxima(1)).toBe(5);

    const pericias = calcularPericiasIniciais("combatente", 1);
    expect(pericias.escolhasLivres).toBe(2); // 1 + int
    expect(pericias.escolhasClasseTotal).toBe(4); // 2 grupos + 2 livres
    expect(pericias.escolhasOrigem).toBe(2);
  });

  it("Exemplo B — Especialista NEX 35% (int 2, vig 2, pre 1, agi 1, for 1)", () => {
    const atributos = { agi: 1, for: 1, int: 2, pre: 1, vig: 2 };
    expect(calcularBasesClasse("especialista", atributos, 35)).toEqual({
      pvBase: 48,
      peBase: 28,
      sanidadeBase: 40, // SAN final 36 é testado em transcender.test.ts
    });

    const { limitePePorTurno } = calcularProgressao(35);
    expect(limitePePorTurno).toBe(7);
    expect(calcularDefesa(1, 0)).toBe(11);
    expect(calcularDtRitual(limitePePorTurno, 1, 0)).toBe(18);
    expect(calcularCargaMaxima(1)).toBe(5);

    const pericias = calcularPericiasIniciais("especialista", 2);
    expect(pericias.escolhasLivres).toBe(9); // 7 + int
    expect(pericias.escolhasClasseTotal).toBe(9);
    expect(pericias.escolhasOrigem).toBe(2);
  });

  it("Exemplo C — Ocultista NEX 99% (vig 1, pre 3, int 2, agi 1, for 0)", () => {
    const atributos = { agi: 1, for: 0, int: 2, pre: 3, vig: 1 };
    expect(calcularBasesClasse("ocultista", atributos, 99)).toEqual({
      pvBase: 70,
      peBase: 140,
      sanidadeBase: 115, // SAN final 105 é testado em transcender.test.ts
    });

    const { limitePePorTurno } = calcularProgressao(99);
    expect(limitePePorTurno).toBe(20);
    expect(calcularDefesa(1, 0)).toBe(11);
    expect(calcularDtRitual(limitePePorTurno, 3, 0)).toBe(43);
    expect(calcularCargaMaxima(0)).toBe(2); // borda for === 0

    const pericias = calcularPericiasIniciais("ocultista", 2);
    expect(pericias.obrigatorias).toEqual(["ocultismo", "vontade"]);
    expect(pericias.escolhasLivres).toBe(5); // 3 + int
    expect(pericias.periciasTreinaveisTotal).toBe(9); // 2 + 5 + 2 origem
  });

  it("Exemplo D — Combatente NEX 35% (vig 3, pre 1, agi 2, int 2, for 1)", () => {
    const atributos = { agi: 2, for: 1, int: 2, pre: 1, vig: 3 };
    expect(calcularBasesClasse("combatente", atributos, 35)).toEqual({
      pvBase: 65,
      peBase: 21,
      sanidadeBase: 30, // SAN final 27 é testado em transcender.test.ts
    });
  });
});

describe("perícias iniciais", () => {
  it("parcela livre usa Math.max(0, ...) quando intelecto é 0", () => {
    expect(calcularPericiasIniciais("combatente", 0).escolhasLivres).toBe(1);
    expect(calcularPericiasIniciais("especialista", 0).escolhasLivres).toBe(7);
    expect(calcularPericiasIniciais("ocultista", 0).escolhasLivres).toBe(3);
  });

  it("rejeita classe desconhecida com erro em PT-BR", () => {
    expect(() =>
      calcularBasesClasse("mage" as "combatente", { agi: 1, for: 1, int: 1, pre: 1, vig: 1 }, 5)
    ).toThrow(/Classe inválida/);
  });
});
