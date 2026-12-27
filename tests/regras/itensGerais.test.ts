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
  periciaAceitaAcessorio,
  resumoAcessorios,
  temKitDaPericia,
} from "@/lib/regras/itensGerais";
import { montarLinhasPericiasImpressao } from "@/lib/ficha/resumoImpressao";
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
    // A mochila militar vem com * na coluna de espaços.
    expect(porNome.get("Mochila militar")).toMatchObject({ categoria: "I", espacos: null });
    const mochila = CATALOGO_EQUIPAMENTOS.find((item) => item.nome === "Mochila militar");
    expect(mochila).toMatchObject({ espacos: 0, espacosVariavel: true });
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
  it("utensílio e vestimenta dão +2, sem acumular", () => {
    const utensilio = { acessorio: { tipo: "utensilio" as const, pericia: "furtividade" as const } };
    const vestimenta = { acessorio: { tipo: "vestimenta" as const, pericia: "furtividade" as const } };
    expect(bonusDeItensNaPericia([utensilio], "furtividade")).toBe(BONUS_ACESSORIO);
    expect(bonusDeItensNaPericia([utensilio, vestimenta], "furtividade")).toBe(BONUS_ACESSORIO);
    expect(bonusDeItensNaPericia([utensilio], "atletismo")).toBe(0);
  });

  it("Luta e Pontaria não aceitam acessório; kit não dá bônus", () => {
    expect(periciaAceitaAcessorio("luta")).toBe(false);
    expect(periciaAceitaAcessorio("pontaria")).toBe(false);
    expect(
      bonusDeItensNaPericia(
        [{ acessorio: { tipo: "utensilio", pericia: "luta" } }],
        "luta"
      )
    ).toBe(0);
    expect(
      bonusDeItensNaPericia([{ acessorio: { tipo: "kit", pericia: "medicina" } }], "medicina")
    ).toBe(0);
    expect(temKitDaPericia([{ acessorio: { tipo: "kit", pericia: "medicina" } }], "medicina")).toBe(
      true
    );
  });

  it("conta kits, utensílios e vestimentas e avisa acima de duas vestimentas", () => {
    const itens = [
      { acessorio: { tipo: "kit" as const, pericia: "medicina" as const } },
      { acessorio: { tipo: "utensilio" as const, pericia: "furtividade" as const } },
      { acessorio: { tipo: "vestimenta" as const, pericia: "diplomacia" as const } },
      { acessorio: { tipo: "vestimenta" as const, pericia: "intimidacao" as const } },
      { acessorio: { tipo: "vestimenta" as const, pericia: "enganacao" as const } },
    ];
    expect(resumoAcessorios(itens)).toEqual({
      kits: 1,
      utensilios: 1,
      vestimentas: 3,
      vestimentasAcimaDoLimite: true,
    });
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
        },
      ],
    };
    const linhas = montarLinhasPericiasImpressao(ficha);
    const furtividade = linhas.find((linha) => linha.chave === "furtividade");
    expect(furtividade).toMatchObject({ bonusItens: 2 });
    // Bônus de grau + bônus digitado + os 2 do utensílio.
    expect(furtividade?.bonusTotal).toBe((furtividade?.bonusGrau ?? 0) + 2);
    expect(linhas.find((linha) => linha.chave === "medicina")?.bonusItens).toBe(0);
    expect(PERICIAS_POR_CHAVE.furtividade.nome).toBe("Furtividade");
  });
});
