import { describe, expect, it } from "vitest";

import { CATALOGO_ARMAS } from "@/lib/regras/catalogoItens";
import {
  MUNICAO_CALIBRE_GROSSO,
  aceitaCalibreGrosso,
  armasQueUsamMunicao,
  avisosDeMunicao,
  municaoDaArma,
  municoesNaMochila,
  resumoMunicaoDaArma,
  temMunicaoDaArma,
} from "@/lib/regras/municaoArma";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AbaInventario } from "@/components/ficha/AbaInventario";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ficha, ItemInventario } from "@/schemas/ficha";

/** Item mínimo de inventário. */
function item(parcial: Partial<ItemInventario> & { id: string }): ItemInventario {
  return {
    nome: `Item ${parcial.id}`,
    espacos: 1,
    categoria: "0",
    observacao: "",
    ...parcial,
  };
}

/**
 * Tabela 3.3: cada arma de disparo/fogo consome um tipo de munição. O Calibre
 * Grosso (3.5) só rende o dado extra com munição de calibre grosso (balas
 * longas).
 */
describe("munição por arma", () => {
  it("liga cada arma do catálogo à munição da tabela 3.3", () => {
    for (const entrada of CATALOGO_ARMAS) {
      const tipo = municaoDaArma(entrada.nome);
      if (entrada.arma.subtipoDistancia === "disparo" || entrada.arma.subtipoDistancia === "fogo") {
        expect(tipo, entrada.nome).not.toBeNull();
      } else {
        expect(tipo, entrada.nome).toBeNull();
      }
    }
    expect(municaoDaArma("Arco composto")).toBe("flechas");
    expect(municaoDaArma("Besta")).toBe("flechas");
    expect(municaoDaArma("Pistola")).toBe("balas-curtas");
    expect(municaoDaArma("Revólver")).toBe("balas-curtas");
    expect(municaoDaArma("Submetralhadora")).toBe("balas-curtas");
    expect(municaoDaArma("Fuzil de caça")).toBe("balas-longas");
    expect(municaoDaArma("Fuzil de assalto")).toBe("balas-longas");
    expect(municaoDaArma("Fuzil de precisão")).toBe("balas-longas");
    expect(municaoDaArma("Espingarda")).toBe("cartuchos");
    expect(municaoDaArma("Bazuca")).toBe("foguete");
    expect(municaoDaArma("Lança-chamas")).toBe("combustivel");
    expect(municaoDaArma("Espada")).toBeNull();
    expect(municaoDaArma("")).toBeNull();
  });

  it("reconhece armas digitadas à mão", () => {
    expect(municaoDaArma("Pistola .40")).toBe("balas-curtas");
    expect(municaoDaArma("Fuzil de precisão caseiro")).toBe("balas-longas");
    expect(municaoDaArma("Metralhadora leve")).toBe("balas-longas");
    expect(municaoDaArma("Besta de caça")).toBe("flechas");
    expect(resumoMunicaoDaArma("Fuzil de assalto")).toBe("Balas longas");
    expect(resumoMunicaoDaArma("Espada")).toBeNull();
  });

  it("conta as munições e diz se a arma tem a sua", () => {
    const itens: ItemInventario[] = [
      item({ id: "curtas", nome: "Balas curtas", tipoItem: "municao" }),
      item({ id: "longas", nome: "Balas longas", tipoItem: "municao" }),
      item({ id: "longas2", nome: "Balas longas", tipoItem: "municao" }),
      item({ id: "flechas", nome: "Flechas", tipoItem: "municao" }),
      item({ id: "fuzil", nome: "Fuzil de assalto", tipoItem: "arma", arma: { tipoAtaque: "distancia", subtipoDistancia: "fogo", proficiencia: "taticas", empunhadura: "duas_maos", dano: "2d8", margemCritico: 20, multiplicadorCritico: 4 } }),
      item({ id: "pistola", nome: "Pistola", tipoItem: "arma", arma: { tipoAtaque: "distancia", subtipoDistancia: "fogo", proficiencia: "simples", empunhadura: "uma_mao", dano: "1d8", margemCritico: 20, multiplicadorCritico: 3 } }),
    ];
    expect(municoesNaMochila(itens)).toMatchObject({
      flechas: 1,
      "balas-curtas": 1,
      "balas-longas": 2,
      cartuchos: 0,
    });
    expect(temMunicaoDaArma("Fuzil de assalto", itens)).toBe(true);
    expect(temMunicaoDaArma("Espingarda", itens)).toBe(false);
    // Arma sem munição (corpo a corpo) não pede nada.
    expect(temMunicaoDaArma("Espada", itens)).toBe(true);
    expect(armasQueUsamMunicao(itens, "balas-longas")).toEqual(["Fuzil de assalto"]);
    expect(armasQueUsamMunicao(itens, "cartuchos")).toEqual([]);
  });

  it("avisa quando falta munição e quando o Calibre Grosso não se aplica", () => {
    const itens = [item({ id: "longas", nome: "Balas longas", tipoItem: "municao" })];
    expect(avisosDeMunicao({ nome: "Fuzil de assalto" }, itens)).toEqual([]);
    expect(avisosDeMunicao({ nome: "Fuzil de assalto" }, [])).toContainEqual({
      tipo: "sem-municao",
      texto: "Sem Balas longas na mochila.",
    });

    const comCalibre = { nome: "Fuzil de assalto", modificacoes: ["calibre-grosso"] };
    expect(avisosDeMunicao(comCalibre, itens)).toEqual([]);
    expect(aceitaCalibreGrosso("Fuzil de assalto")).toBe(true);

    const pistolaComCalibre = { nome: "Pistola", modificacoes: ["calibre-grosso"] };
    expect(avisosDeMunicao(pistolaComCalibre, itens)).toContainEqual({
      tipo: "calibre-grosso",
      texto:
        "Calibre Grosso só rende o dado extra com munição de calibre grosso (Balas longas).",
    });
    expect(aceitaCalibreGrosso("Pistola")).toBe(false);
    expect(MUNICAO_CALIBRE_GROSSO).toBe("balas-longas");
    // Arma sem munição não gera aviso.
    expect(avisosDeMunicao({ nome: "Espada" }, [])).toEqual([]);
  });

  it("o card mostra a munição da arma e a compatibilidade da munição", () => {
    const ficha: Ficha = criarExemploFichaPadrao();
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        item({
          id: "fuzil",
          nome: "Fuzil de assalto",
          espacos: 1,
          categoria: "I",
          tipoItem: "arma",
          arma: {
            tipoAtaque: "distancia",
            subtipoDistancia: "fogo",
            proficiencia: "taticas",
            empunhadura: "duas_maos",
            dano: "2d8",
            margemCritico: 20,
            multiplicadorCritico: 4,
            modificacoes: ["calibre-grosso"],
          },
        }),
        item({
          id: "balas",
          nome: "Balas longas",
          espacos: 1,
          categoria: "I",
          tipoItem: "municao",
          municao: { tipo: "balas-longas" },
        }),
      ],
    };
    const html = renderToStaticMarkup(
      createElement(AbaInventario, {
        ficha,
        onAtualizar: () => undefined,
        resumoDerivados: calcularResumoDerivados(ficha),
      })
    );
    expect(html).toContain("Munição");
    expect(html).toContain("Balas longas");
    expect(html).toContain("(na mochila)");
    expect(html).toContain("Compatível com");
    expect(html).toContain("Fuzil de assalto");
  });

  it("a ficha continua válida com arma e munição vinculadas", () => {
    const ficha: Ficha = criarExemploFichaPadrao();
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        item({
          id: "fuzil",
          nome: "Fuzil de assalto",
          espacos: 1,
          categoria: "I",
          tipoItem: "arma",
          arma: {
            tipoAtaque: "distancia",
            subtipoDistancia: "fogo",
            proficiencia: "taticas",
            empunhadura: "duas_maos",
            dano: "2d8",
            margemCritico: 20,
            multiplicadorCritico: 4,
            modificacoes: ["calibre-grosso"],
          },
        }),
        item({ id: "balas", nome: "Balas longas", espacos: 1, categoria: "I", tipoItem: "municao", municao: { tipo: "balas-longas" } }),
      ],
    };
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
    expect(avisosDeMunicao({ nome: "Fuzil de assalto", modificacoes: ["calibre-grosso"] }, ficha.inventario.itens)).toEqual([]);
  });
});
