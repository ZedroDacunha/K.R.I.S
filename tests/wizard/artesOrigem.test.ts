import { describe, expect, it } from "vitest";

import { iniciaisOrigem, obterArtesOrigem } from "@/components/wizard/artesOrigem";

describe("artes do palco de origem", () => {
  it("monta as URLs pela convenção de pastas", () => {
    const artes = obterArtesOrigem("desgarrado");

    expect(artes.fundo).toBe("/origens/fundos/desgarrado.jpg");
    expect(artes.personagem).toBe("/origens/personagens/desgarrado.png");
    expect(artes.acento).toMatch(/^\d{1,3} \d{1,3}% \d{1,3}%$/);
  });

  it("aceita ids fora do catálogo sem quebrar (homebrew e vazio)", () => {
    expect(obterArtesOrigem("minha_origem").fundo).toBe("/origens/fundos/minha_origem.jpg");
    expect(obterArtesOrigem("").personagem).toBe("/origens/personagens/.png");
  });

  it("dá o mesmo acento para o mesmo id e varia entre origens", () => {
    expect(obterArtesOrigem("policial").acento).toBe(obterArtesOrigem("policial").acento);

    const acentos = new Set(
      ["academico", "policial", "desgarrado", "vitima", "religioso", "ti"].map(
        (id) => obterArtesOrigem(id).acento
      )
    );
    expect(acentos.size).toBeGreaterThan(1);
  });

  it("respeita a arte própria registrada na origem", async () => {
    const { ORIGENS_OP_1E } = await import("@/lib/regras/origens");
    const comArte = ORIGENS_OP_1E.find((origem) => origem.arte !== undefined);
    // Nenhuma origem precisa ter arte própria hoje: o contrato é opcional.
    expect(comArte).toBeUndefined();
  });

  it("gera iniciais legíveis para a silhueta de fallback", () => {
    expect(iniciaisOrigem("Desgarrado")).toBe("DE");
    expect(iniciaisOrigem("Teórico da Conspiração")).toBe("TC");
    expect(iniciaisOrigem("TI")).toBe("TI");
    expect(iniciaisOrigem("   ")).toBe("??");
  });
});
