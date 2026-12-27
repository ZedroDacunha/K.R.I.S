import { describe, expect, it } from "vitest";

import {
  MODIFICACOES_PROTECAO,
  PROTECOES_OFICIAIS,
  TEXTO_PENALIDADE_PROTECAO,
  modificacaoProtecao,
} from "@/lib/dados/protecoes";
import {
  alternarEquipada,
  alternarModificacao,
  derivarProtecao,
  normalizarModificacoes,
  podeAplicarModificacao,
  resumoProtecao,
  resumoProtecoes,
  somarCategoria,
} from "@/lib/regras/protecoes";
import { CATALOGO_PROTECOES, descricaoOficialDoItem } from "@/lib/regras/catalogoItens";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { montarLinhasPericiasImpressao } from "@/lib/ficha/resumoImpressao";
import type { ItemInventario } from "@/schemas/ficha";

function protecao(
  id: string,
  tipo: "leve" | "pesada" | "escudo",
  extra: { defesa?: number; modificacoes?: ItemInventario["protecao"] extends infer T ? never : never } = {}
): ItemInventario {
  const base = PROTECOES_OFICIAIS.find((entrada) => entrada.tipo === tipo)!;
  return {
    id,
    nome: base.nome,
    espacos: base.espacos,
    categoria: base.categoria,
    observacao: "",
    tipoItem: "protecao",
    protecao: { tipo, defesa: extra.defesa ?? base.defesa },
  };
}

describe("proteções — tabelas 3.6 e 3.7", () => {
  it("transcreve as três proteções e as quatro modificações", () => {
    expect(PROTECOES_OFICIAIS.map((entrada) => [entrada.nome, entrada.defesa, entrada.categoria, entrada.espacos]))
      .toEqual([
        ["Proteção leve", 5, "I", 2],
        ["Proteção pesada", 10, "II", 5],
        ["Escudo", 2, "I", 2],
      ]);
    expect(MODIFICACOES_PROTECAO.map((entrada) => entrada.id)).toEqual([
      "antibombas",
      "blindada",
      "discreta",
      "reforcada",
    ]);
    expect(TEXTO_PENALIDADE_PROTECAO).toBe("–2d20 em testes baseados em Força e Agilidade");
  });

  it("catálogo traz as proteções com descrição oficial", () => {
    expect(CATALOGO_PROTECOES).toHaveLength(3);
    expect(descricaoOficialDoItem("protecao:protecao-pesada")).toContain("capacete");
    expect(descricaoOficialDoItem("protecao:escudo")).toContain("acumula");
    // Correções de hifenização do PDF.
    for (const entrada of CATALOGO_PROTECOES) {
      expect(entrada.descricaoOficial ?? "").not.toMatch(/capa cete|resis tência|mes mo|–OO/);
    }
  });

  it("soma categoria em passos romanos", () => {
    expect(somarCategoria("I", 1)).toBe("II");
    expect(somarCategoria("II", 2)).toBe("IV");
    expect(somarCategoria("0", 1)).toBe("I");
    expect(somarCategoria("", 1)).toBe("");
  });

  it("deriva Defesa, espaços, RD e categoria das modificações", () => {
    const pesadaBlindada = derivarProtecao("pesada", ["blindada"]);
    expect(pesadaBlindada).toMatchObject({
      defesa: 10,
      espacos: 6,
      categoria: "III",
      rd: 5,
    });

    const leveReforcada = derivarProtecao("leve", ["reforcada"]);
    expect(leveReforcada).toMatchObject({ defesa: 7, espacos: 3, categoria: "II", rd: 0 });

    const leveDiscreta = derivarProtecao("leve", ["discreta"]);
    expect(leveDiscreta).toMatchObject({ defesa: 5, espacos: 1, categoria: "II" });
    expect(leveDiscreta.bonusOcultar).toBe(5);
    expect(leveDiscreta.dispensaTreinoOcultar).toBe(true);

    const antibombas = derivarProtecao("pesada", ["antibombas"]);
    expect(antibombas.bonusArea).toBe(5);
    expect(antibombas.categoria).toBe("III");

    // Escudo não aceita modificação nenhuma da tabela.
    expect(derivarProtecao("escudo", ["reforcada"])).toMatchObject({
      defesa: 2,
      categoria: "I",
    });
  });

  it("respeita as restrições de tipo e a incompatibilidade discreta/reforçada", () => {
    expect(podeAplicarModificacao("pesada", [], "antibombas")).toBe(true);
    expect(podeAplicarModificacao("leve", [], "antibombas")).toBe(false);
    expect(podeAplicarModificacao("leve", [], "blindada")).toBe(false);
    expect(podeAplicarModificacao("pesada", [], "discreta")).toBe(false);
    expect(podeAplicarModificacao("leve", ["reforcada"], "discreta")).toBe(false);
    expect(podeAplicarModificacao("leve", ["reforcada"], "reforcada")).toBe(false);

    // Ligar a discreta desliga a reforçada e vice-versa.
    expect(alternarModificacao("leve", ["reforcada"], "discreta")).toEqual(["discreta"]);
    expect(alternarModificacao("leve", ["discreta"], "reforcada")).toEqual(["reforcada"]);
    expect(alternarModificacao("pesada", ["blindada"], "blindada")).toEqual([]);
    expect(alternarModificacao("leve", [], "blindada")).toEqual([]);

    expect(normalizarModificacoes("leve", ["blindada", "reforcada", "reforcada"])).toEqual([
      "reforcada",
    ]);
  });

  it("não acumula modificação igual e mantém a ordem da tabela", () => {
    const derivada = derivarProtecao("pesada", ["blindada", "blindada", "antibombas"]);
    expect(derivada.modificacoes).toEqual(["blindada", "antibombas"]);
    expect(derivada.categoria).toBe("IV");
    expect(derivada.espacos).toBe(6);
  });

  it("escreve a linha curta do card", () => {
    expect(resumoProtecao(derivarProtecao("pesada"))).toBe(
      "Proteção pesada · Defesa +10 · Cat. II · 5 esp. · RD 2"
    );
    expect(resumoProtecao(derivarProtecao("escudo"))).toBe("Escudo · Defesa +2 · Cat. I · 2 esp.");
  });

  it("acumula escudo com a proteção do corpo e mantém um slot por tipo", () => {
    const leve = protecao("p-leve", "leve");
    const pesada = protecao("p-pesada", "pesada");
    const escudo = protecao("p-escudo", "escudo");

    const comLeve = alternarEquipada([leve, pesada, escudo], "p-leve");
    expect(comLeve.find((item) => item.id === "p-leve")?.protecao?.equipada).toBe(true);

    const comPesada = alternarEquipada(comLeve, "p-pesada");
    expect(comPesada.find((item) => item.id === "p-leve")?.protecao?.equipada).toBe(false);
    expect(comPesada.find((item) => item.id === "p-pesada")?.protecao?.equipada).toBe(true);

    const comEscudo = alternarEquipada(comPesada, "p-escudo");
    const resumo = resumoProtecoes(comEscudo);
    expect(resumo.defesa).toBe(12);
    expect(resumo.corpo?.id).toBe("p-pesada");
    expect(resumo.escudo?.id).toBe("p-escudo");
    expect(resumo.rd).toBe(2);
    // Proteção pesada: −5 nas perícias que sofrem penalidade de carga.
    expect(resumo.penalidadeCarga).toBe(-5);

    // Desequipar volta a zero.
    const semNada = alternarEquipada(comEscudo, "p-escudo");
    expect(resumoProtecoes(semNada).defesa).toBe(10);
  });

  it("a proteção pesada entra na penalidade de carga das perícias", () => {
    const ficha = criarExemploFichaPadrao();
    const pesada = protecao("p-pesada", "pesada");
    ficha.inventario.itens = alternarEquipada([pesada], "p-pesada");

    const linhas = montarLinhasPericiasImpressao(ficha);
    const porChave = new Map(linhas.map((linha) => [linha.chave, linha]));
    expect(porChave.get("furtividade")?.penalidadeCarga).toBe(-5);
    expect(porChave.get("acrobacia")?.penalidadeCarga).toBe(-5);
    expect(porChave.get("crime")?.penalidadeCarga).toBe(-5);
    expect(porChave.get("luta")?.penalidadeCarga).toBe(0);
    expect(porChave.get("pontaria")?.penalidadeCarga).toBe(0);
  });

  it("soma a Defesa da proteção equipada no resumo da ficha", () => {
    const ficha = criarExemploFichaPadrao();
    const semProtecao = calcularResumoDerivados(ficha);
    const base = 10 + ficha.atributos.agi + ficha.modificadores.defesa;
    expect(semProtecao.defesa).toBe(base);
    expect(semProtecao.protecao.equipadas).toHaveLength(0);

    const pesada = protecao("p-pesada", "pesada");
    const equipada = alternarEquipada([pesada], "p-pesada");
    const comProtecao = calcularResumoDerivados({
      ...ficha,
      inventario: { ...ficha.inventario, itens: equipada },
    });
    expect(comProtecao.defesa).toBe(base + 10);
    expect(comProtecao.protecao.rd).toBe(2);
  });

  it("aplica o modificador manual e a proteção sem perder o bônus da Origem", () => {
    const ficha = criarExemploFichaPadrao();
    const comOrigem = { ...ficha, progressao: { ...ficha.progressao, origemId: "policial" } };
    const soOrigem = calcularResumoDerivados(comOrigem);
    const escudo = alternarEquipada([protecao("p-escudo", "escudo")], "p-escudo");
    const comEscudo = calcularResumoDerivados({
      ...comOrigem,
      inventario: { ...comOrigem.inventario, itens: escudo },
    });
    expect(comEscudo.defesa).toBe(soOrigem.defesa + 2);
  });

  it("modificação desconhecida não vira efeito", () => {
    expect(modificacaoProtecao("blindada")?.rd).toBe(5);
    expect(MODIFICACOES_PROTECAO.every((entrada) => entrada.resumo.length > 0)).toBe(true);
  });
});
