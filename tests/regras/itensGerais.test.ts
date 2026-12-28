import { describe, expect, it } from "vitest";

import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import { EQUIPAMENTOS_GERAIS } from "@/lib/dados/equipamentosGerais";
import {
  CATALOGO_EQUIPAMENTOS,
  CATALOGO_ITENS,
  filtrarCatalogoItens,
} from "@/lib/regras/catalogoItens";
import {
  BONUS_ACESSORIO,
  MAX_VESTIMENTAS,
  PENALIDADE_SEM_KIT,
  avisoUsoAcessorio,
  bonusDeItensNaPericia,
  penalidadeDeKit,
  periciaAceitaAcessorio,
  resumoAcessorios,
  temKitDaPericia,
} from "@/lib/regras/itensGerais";
import { PERICIAS } from "@/lib/dados/pericias";
import { montarLinhasPericiasImpressao } from "@/lib/ficha/resumoImpressao";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * Tabela 3.8: itens gerais com categoria/espaços e as regras dos três
 * acessórios (kit −5 sem ele, utensílio/vestimenta +2 não cumulativo, no máximo
 * duas vestimentas).
 */
describe("catálogo da tabela 3.8", () => {
  it("traz os 27 itens do material, na ordem dos grupos", () => {
    expect(EQUIPAMENTOS_GERAIS).toHaveLength(27);
    expect(CATALOGO_EQUIPAMENTOS).toHaveLength(27);
    expect(EQUIPAMENTOS_GERAIS.filter((item) => item.grupo === "acessorios")).toHaveLength(3);
    expect(EQUIPAMENTOS_GERAIS.filter((item) => item.grupo === "explosivos")).toHaveLength(5);
    expect(EQUIPAMENTOS_GERAIS.filter((item) => item.grupo === "operacionais")).toHaveLength(19);
  });

  it("respeita categoria e espaços da tabela", () => {
    const porNome = new Map(EQUIPAMENTOS_GERAIS.map((item) => [item.nome, item]));
    expect(porNome.get("Kit de perícia")).toMatchObject({ categoria: "0", espacos: 1 });
    expect(porNome.get("Utensílio")).toMatchObject({ categoria: "I", espacos: 1 });
    expect(porNome.get("Vestimenta")).toMatchObject({ categoria: "I", espacos: 1 });
    expect(porNome.get("Granada de atordoamento")).toMatchObject({ categoria: "0", espacos: 1 });
    expect(porNome.get("Granada de fragmentação")).toMatchObject({ categoria: "I", espacos: 1 });
    expect(porNome.get("Mina antipessoal")).toMatchObject({ categoria: "I", espacos: 1 });
    expect(porNome.get("Equipamento de sobrevivência")).toMatchObject({ categoria: "0", espacos: 2 });
    expect(porNome.get("Traje hazmat")).toMatchObject({ categoria: "I", espacos: 2 });
    // A mochila militar não ocupa espaço e dá +2 de capacidade de carga.
    expect(porNome.get("Mochila militar")).toMatchObject({
      categoria: "I",
      espacos: 0,
      capacidadeExtra: 2,
    });
    const mochila = CATALOGO_EQUIPAMENTOS.find((item) => item.nome === "Mochila militar");
    expect(mochila).toMatchObject({ espacos: 0, capacidadeExtra: 2 });
  });

  it("todos os itens têm descrição oficial transcrita", () => {
    expect(CATALOGO_EQUIPAMENTOS.every((item) => (item.descricaoOficial ?? "").length > 20)).toBe(
      true
    );
    const granada = CATALOGO_EQUIPAMENTOS.find((item) => item.nome === "Granada de fumaça");
    expect(granada?.descricaoOficial).toContain("ação padrão para arremessá-la");
    const mochila = CATALOGO_EQUIPAMENTOS.find((item) => item.nome === "Mochila militar");
    expect(mochila?.descricaoOficial).toContain("aumenta sua capacidade de carga em 2 espaços");
  });

  it("a mochila militar soma +2 na capacidade de carga", () => {
    const ficha: Ficha = criarExemploFichaPadrao();
    ficha.atributos = { ...ficha.atributos, for: 3 };
    const semMochila = calcularResumoDerivados(ficha).carga.espacosMax;
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        {
          id: "mochila",
          nome: "Mochila militar",
          espacos: 0,
          categoria: "I",
          observacao: "",
          tipoItem: "equipamento",
          capacidadeExtra: 2,
        },
      ],
    };
    expect(calcularResumoDerivados(ficha).carga.espacosMax).toBe(semMochila + 2);
  });

  it("entra no catálogo como equipamento e é filtrável", () => {
    expect(CATALOGO_EQUIPAMENTOS.every((item) => item.tipoItem === "equipamento")).toBe(true);
    expect(CATALOGO_ITENS).toContainEqual(
      expect.objectContaining({ nome: "Lanterna tática", tipoItem: "equipamento" })
    );
    const filtrados = filtrarCatalogoItens({ tipoItem: "equipamento", busca: "granada" }, CATALOGO_ITENS);
    expect(filtrados.map((item) => item.nome)).toEqual([
      "Granada de atordoamento",
      "Granada de fragmentação",
      "Granada de fumaça",
      "Granada incendiária",
    ]);
  });
});

describe("acessórios", () => {
  it("utensílio e vestimenta em uso dão +2, sem acumular", () => {
    const utensilio = {
      acessorio: { tipo: "utensilio" as const, pericia: "furtividade" as const },
      uso: "empunhado" as const,
    };
    const vestimenta = {
      acessorio: { tipo: "vestimenta" as const, pericia: "furtividade" as const },
      uso: "vestido" as const,
    };
    expect(bonusDeItensNaPericia([utensilio], "furtividade")).toBe(BONUS_ACESSORIO);
    expect(bonusDeItensNaPericia([utensilio, vestimenta], "furtividade")).toBe(BONUS_ACESSORIO);
    expect(bonusDeItensNaPericia([utensilio], "atletismo")).toBe(0);
  });

  it("só conta o acessório em uso (utensílio na mão, vestimenta vestida)", () => {
    const utensilio = { acessorio: { tipo: "utensilio" as const, pericia: "furtividade" as const } };
    const vestimenta = {
      acessorio: { tipo: "vestimenta" as const, pericia: "furtividade" as const },
    };
    expect(bonusDeItensNaPericia([utensilio], "furtividade")).toBe(0);
    expect(bonusDeItensNaPericia([{ ...utensilio, uso: "vestido" }], "furtividade")).toBe(0);
    expect(bonusDeItensNaPericia([vestimenta], "furtividade")).toBe(0);
    expect(
      bonusDeItensNaPericia([{ ...vestimenta, uso: "empunhado" }], "furtividade")
    ).toBe(0);
  });

  it("Luta e Pontaria não aceitam acessório; kit não dá bônus", () => {
    expect(periciaAceitaAcessorio("luta")).toBe(false);
    expect(periciaAceitaAcessorio("pontaria")).toBe(false);
    expect(
      bonusDeItensNaPericia(
        [{ acessorio: { tipo: "utensilio", pericia: "luta" }, uso: "empunhado" }],
        "luta"
      )
    ).toBe(0);
    expect(
      bonusDeItensNaPericia(
        [{ acessorio: { tipo: "kit", pericia: "medicina" }, uso: "empunhado" }],
        "medicina"
      )
    ).toBe(0);
    expect(temKitDaPericia([{ acessorio: { tipo: "kit", pericia: "medicina" } }], "medicina")).toBe(
      true
    );
  });

  it("a tabela 2.1 marca kit em Crime, Enganação, Medicina e Tecnologia", () => {
    const comKit = PERICIAS.filter((pericia) => pericia.usaKit).map((pericia) => pericia.chave);
    expect(comKit.sort()).toEqual(["crime", "enganacao", "medicina", "tecnologia"]);
    expect(penalidadeDeKit(true, false)).toBe(-PENALIDADE_SEM_KIT);
    expect(penalidadeDeKit(true, true)).toBe(0);
    expect(penalidadeDeKit(false, false)).toBe(0);
  });

  it("conta kits, utensílios e vestimentas e avisa acima de duas vestimentas em uso", () => {
    const itens = [
      { acessorio: { tipo: "kit" as const, pericia: "medicina" as const } },
      { acessorio: { tipo: "utensilio" as const, pericia: "furtividade" as const } },
      { acessorio: { tipo: "vestimenta" as const, pericia: "diplomacia" as const }, uso: "vestido" as const },
      { acessorio: { tipo: "vestimenta" as const, pericia: "intimidacao" as const }, uso: "vestido" as const },
      { acessorio: { tipo: "vestimenta" as const, pericia: "enganacao" as const }, uso: "vestido" as const },
    ];
    expect(resumoAcessorios(itens)).toEqual({
      kits: 1,
      utensilios: 1,
      vestimentas: 3,
      vestimentasEmUso: 3,
      vestimentasAcimaDoLimite: true,
    });
    expect(
      resumoAcessorios([
        { acessorio: { tipo: "vestimenta" as const, pericia: "diplomacia" as const }, uso: "vestido" as const },
        { acessorio: { tipo: "vestimenta" as const, pericia: "intimidacao" as const } },
        { acessorio: { tipo: "vestimenta" as const, pericia: "enganacao" as const } },
      ])
    ).toMatchObject({ vestimentas: 3, vestimentasEmUso: 1, vestimentasAcimaDoLimite: false });
    expect(MAX_VESTIMENTAS).toBe(2);
    expect(PENALIDADE_SEM_KIT).toBe(5);
  });

  it("lembra o uso de utensílio e vestimenta", () => {
    expect(avisoUsoAcessorio({ acessorio: { tipo: "utensilio" } })).toContain("empunhado");
    expect(avisoUsoAcessorio({ acessorio: { tipo: "utensilio" }, uso: "empunhado" })).toBeNull();
    expect(avisoUsoAcessorio({ acessorio: { tipo: "vestimenta" } })).toContain("vestida");
    expect(avisoUsoAcessorio({ acessorio: { tipo: "vestimenta" }, uso: "vestido" })).toBeNull();
    expect(avisoUsoAcessorio({})).toBeNull();
  });

  it("a ficha impressa soma o bônus do acessório", () => {
    const ficha: Ficha = criarExemploFichaPadrao();
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        {
          id: "kit-medicina",
          nome: "Kit de perícia",
          espacos: 1,
          categoria: "0",
          observacao: "",
          tipoItem: "equipamento",
          acessorio: { tipo: "kit", pericia: "medicina" },
        },
        {
          id: "utensilio-furtividade",
          nome: "Utensílio",
          espacos: 1,
          categoria: "I",
          observacao: "",
          tipoItem: "equipamento",
          acessorio: { tipo: "utensilio", pericia: "furtividade" },
          uso: "empunhado",
        },
      ],
    };
    const linhas = montarLinhasPericiasImpressao(ficha);
    const furtividade = linhas.find((linha) => linha.chave === "furtividade");
    expect(furtividade).toMatchObject({ bonusItens: 2 });
    // Bônus de grau + bônus digitado + os 2 do utensílio.
    expect(furtividade?.bonusTotal).toBe((furtividade?.bonusGrau ?? 0) + 2);
    expect(linhas.find((linha) => linha.chave === "medicina")?.bonusItens).toBe(0);
    // Medicina exige kit; com o kit na mochila não há penalidade.
    expect(linhas.find((linha) => linha.chave === "medicina")?.penalidadeKit).toBe(0);
    // Furtividade não exige kit.
    expect(furtividade?.penalidadeKit).toBe(0);
    // Crime exige kit e não há kit de Crime na mochila: −5.
    expect(linhas.find((linha) => linha.chave === "crime")?.penalidadeKit).toBe(-5);
    expect(PERICIAS_POR_CHAVE.furtividade.nome).toBe("Furtividade");
  });
});
