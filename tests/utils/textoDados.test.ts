import { describe, expect, it } from "vitest";

import { PODERES_COMBATE } from "@/lib/dados/habilidades/poderesCombate";
import {
  segmentosComDados,
  temMarcadorDeDado,
  textoPlanoComDados,
} from "@/lib/utils/textoDados";

describe("marcadores de d20 no texto de regra", () => {
  it("quebra a frase em texto e ícone, preservando a ordem", () => {
    const segmentos = segmentosComDados("sofre {d20-} em todos os testes de ataque");
    expect(segmentos).toEqual([
      { tipo: "texto", valor: "sofre " },
      { tipo: "dado", variante: "penalidade" },
      { tipo: "texto", valor: " em todos os testes de ataque" },
    ]);
  });

  it("reconhece as três variantes", () => {
    const variantes = segmentosComDados("{d20}{d20+}{d20-}")
      .filter((segmento) => segmento.tipo === "dado")
      .map((segmento) => (segmento.tipo === "dado" ? segmento.variante : ""));
    expect(variantes).toEqual(["neutro", "bonus", "penalidade"]);
  });

  it("tolera maiúsculas e texto sem marcador", () => {
    expect(temMarcadorDeDado("recebe {D20+} no teste")).toBe(true);
    expect(temMarcadorDeDado("sem dado nenhum")).toBe(false);
    expect(segmentosComDados("texto puro")).toEqual([{ tipo: "texto", valor: "texto puro" }]);
  });

  it("mantém marcador inválido como texto (nada desaparece)", () => {
    expect(segmentosComDados("sofre {d20x} no teste")).toEqual([
      { tipo: "texto", valor: "sofre {d20x} no teste" },
    ]);
  });

  it("gera texto plano para busca e title", () => {
    expect(textoPlanoComDados("sofre {d20-} e recebe {d20+}")).toBe("sofre d20 e recebe d20");
  });
});

describe("textos de poder de combatente", () => {
  const comDado = (chave: string) =>
    PODERES_COMBATE.find((poder) => poder.chave === chave)?.descricao ?? "";

  it("usa o ícone do d20 em vez do número 2 nas três descrições do material", () => {
    expect(comDado("combater_com_duas_armas")).toContain("{d20-}");
    expect(comDado("combate_defensivo")).toContain("{d20-}");
    expect(comDado("presteza_atletica")).toContain("{d20+}");
  });

  it("não deixou o “–2”/“+2” de OCR nas três descrições do material", () => {
    // Reflexos Defensivos tem "+2" de verdade (+2 em Defesa e resistências).
    for (const chave of ["combater_com_duas_armas", "combate_defensivo", "presteza_atletica"]) {
      const descricao = comDado(chave);
      expect(descricao).not.toContain("–2");
      expect(descricao).not.toContain("+2");
    }
  });
});
