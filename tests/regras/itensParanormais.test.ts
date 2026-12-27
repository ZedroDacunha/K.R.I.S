import { describe, expect, it } from "vitest";

import { ITENS_PARANORMAIS } from "@/lib/dados/equipamentosParanormais";
import {
  CATALOGO_ITENS,
  CATALOGO_ITENS_PARANORMAIS,
  filtrarCatalogoItens,
} from "@/lib/regras/catalogoItens";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";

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
      "Scanner de manifestação paranormal de (elemento)",
    ]);
    expect(CATALOGO_ITENS_PARANORMAIS).toHaveLength(6);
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
