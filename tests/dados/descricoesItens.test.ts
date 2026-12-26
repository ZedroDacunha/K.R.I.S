import { describe, expect, it } from "vitest";

import {
  DESCRICOES_ARMAS,
  DESCRICOES_MUNICOES,
  descricaoDaArma,
  descricaoDaMunicao,
} from "@/lib/dados/descricoesItens";
import { CATALOGO_ARMAS, CATALOGO_MUNICOES, descricaoOficialDoItem } from "@/lib/regras/catalogoItens";

describe("descrições oficiais da tabela 3.3", () => {
  it("transcreve uma descrição por arma e por munição da tabela", () => {
    expect(Object.keys(DESCRICOES_ARMAS)).toHaveLength(34);
    expect(Object.keys(DESCRICOES_MUNICOES)).toHaveLength(6);
  });

  it("liga cada arma e munição do catálogo à sua descrição", () => {
    for (const arma of CATALOGO_ARMAS) {
      // A tabela 3.3 não traz descrição de leitura para a coronhada.
      if (arma.nome === "Coronhada") {
        expect(descricaoDaArma(arma.nome)).toBeNull();
        continue;
      }
      expect(descricaoDaArma(arma.nome), arma.nome).toBeTruthy();
    }

    for (const municao of CATALOGO_MUNICOES) {
      expect(descricaoDaMunicao(municao.nome), municao.nome).toBeTruthy();
    }
  });

  it("acha a descrição sem acento e sem diferenciar caixa", () => {
    expect(descricaoDaArma("LANÇA")).toBe(descricaoDaArma("lanca"));
    expect(descricaoDaMunicao("Combustivel")).toBe(descricaoDaMunicao("Combustível"));
    expect(descricaoDaArma("armeiro")).toBeNull();
  });

  it("não deixa hifenização quebrada do PDF", () => {
    const textos = [...Object.values(DESCRICOES_ARMAS), ...Object.values(DESCRICOES_MUNICOES)];
    for (const texto of textos) {
      expect(texto).not.toMatch(/\b(dis paro|cozi nha|me tálica|lenha dores|re carregada)\b/i);
      expect(texto.trim()).toBe(texto);
      expect(texto.endsWith(".")).toBe(true);
    }
  });

  it("expõe a descrição por id do catálogo", () => {
    expect(descricaoOficialDoItem("arma:bazuca")).toContain("lança-foguetes");
    expect(descricaoOficialDoItem("arma:arco")).toContain("tiro ao alvo");
    expect(descricaoOficialDoItem("municao:flechas")).toContain("reaproveitadas");
    expect(descricaoOficialDoItem("arma:coronhada")).toBeNull();
    expect(descricaoOficialDoItem("item:qualquer")).toBeNull();
  });
});
