import { describe, expect, it } from "vitest";

import {
  alternarModificacaoMunicao,
  baseDaMunicao,
  categoriaComMunicao,
  derivarMunicao,
  modificacoesDaMunicao,
  normalizarModificacoesMunicao,
  resumoMunicao,
  tipoMunicaoDoItem,
  tipoMunicaoPeloNome,
} from "@/lib/regras/municoes";

/**
 * Munições (tabelas 3.3 e 3.5): Dum Dum (+1 multiplicador) e Explosiva (+2d6)
 * só entram em balas curtas e longas, e cada uma sobe I na categoria.
 */
describe("tipo de munição", () => {
  it("reconhece pelo nome e pelo bloco salvo", () => {
    expect(tipoMunicaoPeloNome("Balas curtas")).toBe("balas-curtas");
    expect(tipoMunicaoPeloNome("balas longas")).toBe("balas-longas");
    expect(tipoMunicaoPeloNome("Flechas")).toBe("flechas");
    expect(tipoMunicaoPeloNome("Munição especial")).toBeNull();
    expect(tipoMunicaoDoItem({ nome: "Balas curtas" })).toBe("balas-curtas");
    expect(
      tipoMunicaoDoItem({ nome: "Munição especial", municao: { tipo: "balas-longas" } })
    ).toBe("balas-longas");
  });

  it("só balas curtas e longas aceitam as modificações", () => {
    expect(modificacoesDaMunicao("balas-curtas")).toEqual(["dum-dum", "explosiva"]);
    expect(modificacoesDaMunicao("balas-longas")).toHaveLength(2);
    expect(modificacoesDaMunicao("flechas")).toEqual([]);
    expect(modificacoesDaMunicao(null)).toEqual([]);
  });

  it("não acumula e descarta o que o tipo não aceita", () => {
    expect(alternarModificacaoMunicao("balas-curtas", [], "dum-dum")).toEqual(["dum-dum"]);
    expect(alternarModificacaoMunicao("balas-curtas", ["dum-dum"], "dum-dum")).toEqual([]);
    expect(alternarModificacaoMunicao("flechas", [], "dum-dum")).toEqual([]);
    expect(
      normalizarModificacoesMunicao("balas-longas", ["dum-dum", "explosiva", "dum-dum"])
    ).toEqual(["dum-dum", "explosiva"]);
    expect(normalizarModificacoesMunicao("cartuchos", ["explosiva"])).toEqual([]);
  });
});

describe("efeitos e categoria da munição", () => {
  it("Dum Dum dá +1 multiplicador e Explosiva dá +2d6", () => {
    const soDumDum = derivarMunicao({
      nome: "Balas curtas",
      municao: { tipo: "balas-curtas", modificacoes: ["dum-dum"] },
    });
    expect(soDumDum).toMatchObject({ multiplicadorExtra: 1, danoExtra: null, quantidade: 1 });

    const explosiva = derivarMunicao({
      nome: "Balas longas",
      municao: { tipo: "balas-longas", modificacoes: ["explosiva"] },
    });
    expect(explosiva).toMatchObject({ multiplicadorExtra: 0, danoExtra: "2d6", quantidade: 1 });
  });

  it("cada modificação sobe I na categoria e a base volta ao original", () => {
    const derivada = derivarMunicao({
      nome: "Balas curtas",
      municao: { tipo: "balas-curtas", modificacoes: ["dum-dum", "explosiva"] },
    });
    expect(derivada.quantidade).toBe(2);
    expect(categoriaComMunicao("0", derivada)).toBe("II");
    expect(
      baseDaMunicao({
        nome: "Balas curtas",
        categoria: "II",
        municao: { tipo: "balas-curtas", modificacoes: ["dum-dum", "explosiva"] },
      })
    ).toBe("0");
  });

  it("resumo lista os nomes das modificações", () => {
    expect(
      resumoMunicao({
        nome: "Balas curtas",
        municao: { tipo: "balas-curtas", modificacoes: ["dum-dum"] },
      })
    ).toBe("Dum Dum");
    expect(resumoMunicao({ nome: "Flechas" })).toBe("");
  });
});
