import { describe, expect, it } from "vitest";

import {
  MODIFICACOES_ACESSORIO,
  TIPOS_MODIFICACAO_ACESSORIO,
} from "@/lib/dados/acessoriosModificacoes";
import {
  BONUS_APRIMORADO_ACESSORIO,
  BONUS_BASE_ACESSORIO,
  baseDoAcessorio,
  bonusDoAcessorioNaPericia,
  derivarAcessorio,
  modificacoesDoAcessorio,
  normalizarModificacoesAcessorio,
  podeAplicarModificacaoAcessorio,
  rotuloModificacaoAplicada,
} from "@/lib/regras/acessoriosModificacoes";
import {
  bonusDeItensNaPericia,
  penalidadeDeKit,
  periciasDoAcessorio,
  temKitDaPericia,
} from "@/lib/regras/itensGerais";
import { montarLinhasPericiasImpressao } from "@/lib/ficha/resumoImpressao";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * Tabela 3.9: cada modificação sobe I na categoria; Discreto reduz 1 espaço;
 * Aprimorado leva o bônus a +5 (duas vezes com Função Adicional); Função
 * Adicional cria +2 em outra perícia; Instrumental vale como kit.
 */
describe("modificações de acessório", () => {
  it("traz as quatro modificações da tabela", () => {
    expect(TIPOS_MODIFICACAO_ACESSORIO).toEqual([
      "aprimorado",
      "discreto",
      "funcao-adicional",
      "instrumental",
    ]);
    expect(MODIFICACOES_ACESSORIO).toHaveLength(4);
    expect(modificacoesDoAcessorio("kit").map((modificacao) => modificacao.id)).toEqual([
      "discreto",
    ]);
    expect(modificacoesDoAcessorio("utensilio")).toHaveLength(4);
  });

  it("cada modificação sobe I e Discreto reduz 1 espaço", () => {
    const derivado = derivarAcessorio(
      {
        tipo: "utensilio",
        pericia: "furtividade",
        modificacoes: [{ tipo: "discreto" }, { tipo: "instrumental", pericia: "tecnologia" }],
      },
      { categoria: "I", espacos: 1 }
    );
    expect(derivado).toMatchObject({
      categoria: "III",
      espacos: 0,
      kit: "tecnologia",
      ocultavel: true,
    });
    expect(derivado?.quantidade).toBe(2);
  });

  it("Aprimorado leva o bônus a +5 e pode repetir com Função Adicional", () => {
    const simples = derivarAcessorio(
      {
        tipo: "utensilio",
        pericia: "furtividade",
        modificacoes: [{ tipo: "aprimorado", pericia: "furtividade" }],
      },
      { categoria: "I", espacos: 1 }
    );
    expect(bonusDoAcessorioNaPericia(simples, "furtividade")).toBe(BONUS_APRIMORADO_ACESSORIO);
    expect(BONUS_APRIMORADO_ACESSORIO).toBe(5);
    expect(BONUS_BASE_ACESSORIO).toBe(2);

    const hacker = derivarAcessorio(
      {
        tipo: "utensilio",
        pericia: "atualidades",
        modificacoes: [
          { tipo: "funcao-adicional", pericia: "tecnologia" },
          { tipo: "aprimorado", pericia: "atualidades" },
          { tipo: "aprimorado", pericia: "tecnologia" },
          { tipo: "instrumental", pericia: "tecnologia" },
        ],
      },
      { categoria: "0", espacos: 1 }
    );
    expect(hacker?.categoria).toBe("IV");
    expect(bonusDoAcessorioNaPericia(hacker, "atualidades")).toBe(5);
    expect(bonusDoAcessorioNaPericia(hacker, "tecnologia")).toBe(5);
    expect(hacker?.kit).toBe("tecnologia");
    expect(hacker?.resumo).toContain("kit de Tecnologia");
  });

  it("não repete a mesma modificação sem Função Adicional", () => {
    expect(
      podeAplicarModificacaoAcessorio(
        { tipo: "utensilio", modificacoes: [{ tipo: "aprimorado", pericia: "furtividade" }] },
        "aprimorado",
        "atletismo"
      )
    ).toBe(false);
    expect(
      podeAplicarModificacaoAcessorio(
        {
          tipo: "utensilio",
          modificacoes: [
            { tipo: "funcao-adicional", pericia: "tecnologia" },
            { tipo: "aprimorado", pericia: "furtividade" },
          ],
        },
        "aprimorado",
        "tecnologia"
      )
    ).toBe(true);
    expect(
      normalizarModificacoesAcessorio({
        tipo: "utensilio",
        modificacoes: [
          { tipo: "discreto" },
          { tipo: "discreto" },
          { tipo: "funcao-adicional" },
        ],
      })
    ).toHaveLength(2);
    expect(rotuloModificacaoAplicada({ tipo: "aprimorado", pericia: "furtividade" })).toBe(
      "Aprimorado · Furtividade"
    );
  });

  it("Luta e Pontaria não recebem +2 de utensílio/vestimenta", () => {
    const derivado = derivarAcessorio(
      {
        tipo: "utensilio",
        pericia: "luta",
        modificacoes: [{ tipo: "aprimorado", pericia: "luta" }],
      },
      { categoria: "I", espacos: 1 }
    );
    expect(derivado?.bonus).toEqual([]);
    expect(derivado?.resumo).not.toContain("+5");

    const adicional = derivarAcessorio(
      {
        tipo: "vestimenta",
        pericia: "furtividade",
        modificacoes: [{ tipo: "funcao-adicional", pericia: "pontaria" }],
      },
      { categoria: "I", espacos: 1 }
    );
    // A função adicional em Pontaria não gera bônus.
    expect(adicional?.bonus).toEqual([{ pericia: "furtividade", valor: 2 }]);

    expect(periciasDoAcessorio("utensilio")).not.toContain("luta");
    expect(periciasDoAcessorio("utensilio")).not.toContain("pontaria");
    expect(periciasDoAcessorio("kit")).toContain("luta");
  });

  it("kit não dá bônus, só evita a penalidade; Discreto sobe a categoria", () => {
    const kit = derivarAcessorio(
      { tipo: "kit", pericia: "medicina", modificacoes: [{ tipo: "discreto" }] },
      { categoria: "0", espacos: 1 }
    );
    expect(kit?.bonus).toEqual([]);
    expect(kit?.categoria).toBe("I");
    expect(kit?.espacos).toBe(0);
    expect(kit?.resumo).toContain("kit de Medicina");
  });

  it("desfaz a derivação para reabrir o formulário", () => {
    expect(
      baseDoAcessorio({
        categoria: "III",
        espacos: 0,
        acessorio: {
          tipo: "utensilio",
          pericia: "furtividade",
          modificacoes: [{ tipo: "discreto" }, { tipo: "instrumental", pericia: "tecnologia" }],
        },
      })
    ).toEqual({ categoria: "I", espacos: 1 });
  });

  it("o +5 entra nas perícias e o Instrumental dispensa o kit", () => {
    const utensilio = {
      acessorio: {
        tipo: "utensilio" as const,
        pericia: "furtividade" as const,
        modificacoes: [{ tipo: "aprimorado" as const, pericia: "furtividade" as const }],
      },
      uso: "empunhado" as const,
    };
    expect(bonusDeItensNaPericia([utensilio], "furtividade")).toBe(5);

    const instrumental = {
      acessorio: {
        tipo: "utensilio" as const,
        pericia: "atualidades" as const,
        modificacoes: [{ tipo: "instrumental" as const, pericia: "medicina" as const }],
      },
    };
    expect(temKitDaPericia([instrumental], "medicina")).toBe(true);
    expect(penalidadeDeKit(true, temKitDaPericia([instrumental], "medicina"))).toBe(0);
    expect(penalidadeDeKit(true, temKitDaPericia([], "medicina"))).toBe(-5);
  });

  it("a ficha guarda as modificações e a impressão usa o +5", () => {
    const ficha: Ficha = criarExemploFichaPadrao();
    ficha.inventario = {
      ...ficha.inventario,
      itens: [
        {
          id: "utensilio",
          nome: "Utensílio",
          espacos: 1,
          categoria: "II",
          observacao: "",
          tipoItem: "equipamento",
          uso: "empunhado",
          acessorio: {
            tipo: "utensilio",
            pericia: "furtividade",
            modificacoes: [{ tipo: "aprimorado", pericia: "furtividade" }],
          },
        },
        {
          id: "kit-tech",
          nome: "Kit de perícia",
          espacos: 1,
          categoria: "I",
          observacao: "",
          tipoItem: "equipamento",
          acessorio: {
            tipo: "kit",
            pericia: "tecnologia",
            modificacoes: [{ tipo: "discreto" }],
          },
        },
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
    expect(fichaSchema.safeParse(ficha).success).toBe(true);

    const linhas = montarLinhasPericiasImpressao(ficha);
    expect(linhas.find((linha) => linha.chave === "furtividade")?.bonusItens).toBe(5);
    expect(linhas.find((linha) => linha.chave === "tecnologia")?.penalidadeKit).toBe(0);
    expect(linhas.find((linha) => linha.chave === "crime")?.penalidadeKit).toBe(-5);
  });
});
