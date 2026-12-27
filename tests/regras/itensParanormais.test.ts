import { describe, expect, it } from "vitest";

import { ITENS_PARANORMAIS } from "@/lib/dados/equipamentosParanormais";
import {
  CATALOGO_ITENS,
  CATALOGO_ITENS_PARANORMAIS,
  filtrarCatalogoItens,
} from "@/lib/regras/catalogoItens";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";
import {
  ELEMENTOS,
  ELEMENTOS_COM_COMPONENTES,
  elementosDoItem,
  itemPedeElemento,
  nomeComElemento,
} from "@/lib/dados/elementos";
import { descricaoOficialDoItemPorNome } from "@/lib/regras/catalogoItens";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AbaInventario } from "@/components/ficha/AbaInventario";

/**
 * Tabela 3.10: seis itens paranormais, com categoria e espaços do material e a
 * descrição de leitura transcrita.
 */
describe("catálogo da tabela 3.10", () => {
  it("traz os seis itens na ordem do material", () => {
    expect(ITENS_PARANORMAIS.map((item) => item.nome)).toEqual([
      "Amarras de (elemento)",
      "Câmera de aura paranormal",
      "Componentes ritualísticos de (elemento)",
      "Emissor de pulsos paranormais",
      "Escuta de ruídos paranormais",
      "Medidor de estabilidade da membrana",
      "Scanner de manifestação paranormal de (elemento)",
    ]);
    expect(CATALOGO_ITENS_PARANORMAIS).toHaveLength(7);
  });

  it("respeita categoria e espaços da tabela", () => {
    const porNome = new Map(CATALOGO_ITENS_PARANORMAIS.map((item) => [item.nome, item]));
    expect(porNome.get("Amarras de (elemento)")).toMatchObject({ categoria: "II", espacos: 1 });
    expect(porNome.get("Componentes ritualísticos de (elemento)")).toMatchObject({
      categoria: "0",
      espacos: 1,
    });
    expect(
      porNome.get("Scanner de manifestação paranormal de (elemento)")
    ).toMatchObject({ categoria: "II", espacos: 1 });
    const medidor = porNome.get("Medidor de estabilidade da membrana");
    expect(medidor).toMatchObject({ categoria: "II", espacos: 1 });
    expect(medidor?.descricaoOficial).toContain("estado da Membrana");
    expect(CATALOGO_ITENS_PARANORMAIS.every((item) => item.tipoItem === "paranormal")).toBe(true);
  });

  it("transcreve as descrições oficiais", () => {
    expect(
      CATALOGO_ITENS_PARANORMAIS.every((item) => (item.descricaoOficial ?? "").length > 40)
    ).toBe(true);
    const amarras = CATALOGO_ITENS_PARANORMAIS.find(
      (item) => item.nome === "Amarras de (elemento)"
    );
    expect(amarras?.descricaoOficial).toContain("armadilha de 3x3m");
    expect(descricaoOficialDoItemPorNome("Medidor de estabilidade da membrana")).toContain(
      "não fornece respostas definitivas"
    );
    const componentes = CATALOGO_ITENS_PARANORMAIS.find((item) =>
      item.nome.startsWith("Componentes")
    );
    expect(componentes?.descricaoOficial).toContain("não existem componentes ritualísticos de Medo");
  });

  it("entra no catálogo e é filtrável pela busca", () => {
    expect(CATALOGO_ITENS).toContainEqual(
      expect.objectContaining({ nome: "Câmera de aura paranormal", tipoItem: "paranormal" })
    );
    const filtrados = filtrarCatalogoItens(
      { tipoItem: "paranormal", busca: "elemento" },
      CATALOGO_ITENS
    );
    expect(filtrados.map((item) => item.nome)).toEqual([
      "Amarras de (elemento)",
      "Componentes ritualísticos de (elemento)",
      "Scanner de manifestação paranormal de (elemento)",
    ]);
  });

  it("o elemento completa o nome e os componentes não têm Medo", () => {
    expect(ELEMENTOS).toEqual(["sangue", "morte", "conhecimento", "energia", "medo"]);
    expect(ELEMENTOS_COM_COMPONENTES).toEqual(["sangue", "morte", "conhecimento", "energia"]);
    expect(itemPedeElemento("Amarras de (elemento)")).toBe(true);
    expect(itemPedeElemento("Câmera de aura paranormal")).toBe(false);
    expect(nomeComElemento("Amarras de (elemento)", "sangue")).toBe("Amarras de Sangue");
    expect(nomeComElemento("Amarras de (elemento)", "")).toBe("Amarras de (elemento)");
    expect(nomeComElemento("Câmera de aura paranormal", "energia")).toBe(
      "Câmera de aura paranormal"
    );
    expect(elementosDoItem("Componentes ritualísticos de (elemento)")).not.toContain("medo");
    expect(elementosDoItem("Amarras de (elemento)")).toContain("medo");
  });

  it("o card mostra o elemento escolhido", () => {
    const ficha: Ficha = criarExemploFichaPadrao();
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        {
          id: "paranormal:amarras-de-elemento",
          nome: "Amarras de (elemento)",
          espacos: 1,
          categoria: "II",
          observacao: "",
          tipoItem: "paranormal",
          elemento: "sangue",
        },
      ],
    };
    expect(fichaSchema.safeParse(ficha).success).toBe(true);

    const html = renderToStaticMarkup(
      createElement(AbaInventario, {
        ficha,
        onAtualizar: () => undefined,
        resumoDerivados: calcularResumoDerivados(ficha),
      })
    );
    expect(html).toContain("Amarras de Sangue");
    expect(html).toContain("Elemento");
    expect(html).toContain("Sangue");
    expect(descricaoOficialDoItemPorNome("Amarras de Sangue")).toBeNull();
    expect(descricaoOficialDoItemPorNome("Amarras de (elemento)")).toContain("armadilha de 3x3m");
  });

  it("a ficha aceita o item paranormal no inventário", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        {
          id: "paranormal:camera-de-aura-paranormal",
          nome: "Câmera de aura paranormal",
          espacos: 1,
          categoria: "II",
          observacao: "",
          tipoItem: "paranormal",
        },
      ],
    };
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
  });
});
