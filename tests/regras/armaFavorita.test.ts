import { describe, expect, it } from "vitest";

import {
  alternarArmaFavorita,
  armaFavoritaDaMochila,
  categoriaComFavorita,
  categoriaNumerica,
  formatarCategoria,
  reducaoDaArmaFavorita,
  rotuloReducao,
} from "@/lib/regras/armaFavorita";
import { bonusVitaisDaTrilha } from "@/lib/regras/trilhas";
import { recalcularFicha } from "@/lib/regras/motor";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { ItemInventario } from "@/schemas/ficha";

function arma(id: string, categoria: string, favorita = false): ItemInventario {
  return {
    id,
    nome: `Arma ${id}`,
    espacos: 1,
    categoria,
    observacao: "",
    tipoItem: "arma",
    arma: {
      proficiencia: "taticas",
      tipoAtaque: "corpo_a_corpo",
      empunhadura: "uma_mao",
      dano: "1d8",
      margemCritico: 20,
      multiplicadorCritico: 2,
      ...(favorita ? { favorita: true } : {}),
    },
  };
}

describe("redução de categoria da arma favorita", () => {
  it("acompanha os poderes da trilha Aniquilador", () => {
    expect(reducaoDaArmaFavorita("combatente", null, 99)).toBe(0);
    expect(reducaoDaArmaFavorita("combatente", "aniquilador", 5)).toBe(0);
    expect(reducaoDaArmaFavorita("combatente", "aniquilador", 10)).toBe(1);
    expect(reducaoDaArmaFavorita("combatente", "aniquilador", 40)).toBe(2);
    expect(reducaoDaArmaFavorita("combatente", "aniquilador", 65)).toBe(2);
    expect(reducaoDaArmaFavorita("combatente", "aniquilador", 99)).toBe(3);
  });

  it("não vem de outra trilha nem de outra classe", () => {
    expect(reducaoDaArmaFavorita("combatente", "guerreiro", 99)).toBe(0);
    expect(reducaoDaArmaFavorita("especialista", "aniquilador", 99)).toBe(0);
  });
});

describe("categoria como número", () => {
  it("lê algarismos e dígitos", () => {
    expect(categoriaNumerica("0")).toBe(0);
    expect(categoriaNumerica("I")).toBe(1);
    expect(categoriaNumerica(" iii ")).toBe(3);
    expect(categoriaNumerica("IV")).toBe(4);
    expect(categoriaNumerica("—")).toBeNull();
    expect(categoriaNumerica("")).toBeNull();
  });

  it("escreve de volta em romano", () => {
    expect(formatarCategoria(0)).toBe("0");
    expect(formatarCategoria(2)).toBe("II");
    expect(formatarCategoria(3)).toBe("III");
  });

  it("mostra a redução como algarismo", () => {
    expect(rotuloReducao(0)).toBe("—");
    expect(rotuloReducao(2)).toBe("−II");
  });
});

describe("categoriaComFavorita", () => {
  it("reduz a categoria da favorita", () => {
    expect(categoriaComFavorita("II", 2, true)).toEqual({
      original: "II",
      efetiva: "0",
      reducao: 2,
      mudou: true,
    });
  });

  it("para em 0 quando a redução passa da categoria", () => {
    const lida = categoriaComFavorita("I", 3, true);
    expect(lida.efetiva).toBe("0");
    expect(lida.reducao).toBe(1);
  });

  it("não mexe no que não é favorita ou não é numérica", () => {
    expect(categoriaComFavorita("II", 2, false)).toEqual({
      original: "II",
      efetiva: "II",
      reducao: 0,
      mudou: false,
    });
    expect(categoriaComFavorita("Especial", 2, true).mudou).toBe(false);
  });
});

describe("escolha da arma favorita", () => {
  it("é uma só: marcar outra desmarca a anterior", () => {
    const itens = [arma("a", "I"), arma("b", "II")];
    const primeira = alternarArmaFavorita(itens, "a");
    expect(armaFavoritaDaMochila(primeira)?.id).toBe("a");

    const segunda = alternarArmaFavorita(primeira, "b");
    expect(armaFavoritaDaMochila(segunda)?.id).toBe("b");
    expect(segunda.filter((item) => item.arma?.favorita === true)).toHaveLength(1);
  });

  it("tocar de novo desmarca", () => {
    const marcada = alternarArmaFavorita([arma("a", "I")], "a");
    const desmarcada = alternarArmaFavorita(marcada, "a");
    expect(desmarcada[0].arma?.favorita).toBeUndefined();
  });

  it("não mexe em item sem arma", () => {
    const municao: ItemInventario = {
      id: "m",
      nome: "Balas",
      espacos: 0,
      categoria: "0",
      observacao: "",
      tipoItem: "municao",
    };
    const resultado = alternarArmaFavorita([municao, arma("a", "I")], "a");
    expect(resultado[0]).toEqual(municao);
  });
});

describe("Casca Grossa nos vitais", () => {
  it("soma +1 PV por 5% de NEX", () => {
    expect(bonusVitaisDaTrilha("combatente", "tropa-de-choque", 10)).toMatchObject({
      poder: "Casca Grossa",
      pv: 2,
    });
    expect(bonusVitaisDaTrilha("combatente", "tropa-de-choque", 99)?.pv).toBe(19);
  });

  it("não vale para outras trilhas nem antes do poder", () => {
    expect(bonusVitaisDaTrilha("combatente", "aniquilador", 99)).toBeNull();
    expect(bonusVitaisDaTrilha("combatente", "tropa-de-choque", 5)).toBeNull();
    expect(bonusVitaisDaTrilha("combatente", null, 99)).toBeNull();
  });

  it("entra no cálculo do máximo e na ficha recalculada", () => {
    const base = {
      classe: "combatente" as const,
      atributos: { agi: 2, for: 2, int: 2, pre: 2, vig: 2 },
      nex: 40,
      niveisTranscender: [],
    };
    const semTrilha = calcularVitaisMaximos(base);
    const comTrilha = calcularVitaisMaximos({ ...base, trilhaId: "tropa-de-choque" });

    expect(comTrilha.pv.calculado - semTrilha.pv.calculado).toBe(8);
    expect(comTrilha.trilha).toMatchObject({ id: "tropa-de-choque", pv: 8 });
    expect(semTrilha.trilha).toBeUndefined();

    const ficha = criarExemploFichaPadrao();
    ficha.classe = "combatente";
    ficha.trilhaId = "tropa-de-choque";
    ficha.progressao = { ...ficha.progressao, nex: 40 };
    const comTrilhaNaFicha = recalcularFicha(ficha);
    const semTrilhaNaFicha = recalcularFicha({ ...ficha, trilhaId: null });
    expect(comTrilhaNaFicha.vitais.pv.max - semTrilhaNaFicha.vitais.pv.max).toBe(8);
  });
});
