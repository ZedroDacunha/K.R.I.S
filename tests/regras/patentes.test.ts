import { describe, expect, it } from "vitest";

import { CREDITOS, EVENTOS_PRESTIGIO, PATENTES } from "@/lib/dados/patentes";
import {
  categoriaDeItem,
  creditoDaPatente,
  limiteDaCategoria,
  patentePorNome,
  patentePorPrestigio,
  ppParaProximaPatente,
  proximaPatente,
  resumoLimitesPorCategoria,
  textoProximaPatente,
} from "@/lib/regras/patentes";
import type { ItemInventario } from "@/schemas/ficha";

/**
 * Patente derivada dos PP e os limites da Tabela 3.1.
 * Os números vêm do manual do autor (pp. 51–52); o teste só trava a leitura
 * da tabela, não inventa faixas.
 */
function item(id: string, categoria: string): ItemInventario {
  return {
    id,
    nome: `Item ${id}`,
    espacos: 1,
    categoria,
    observacao: "",
  };
}

describe("patente por pontos de prestígio", () => {
  it("lê cada faixa da Tabela 3.1 e os limites das pontas", () => {
    const casos: Array<[number, string]> = [
      [-10, "Recruta"],
      [0, "Recruta"],
      [19, "Recruta"],
      [20, "Operador"],
      [49, "Operador"],
      [50, "Agente especial"],
      [99, "Agente especial"],
      [100, "Oficial de operações"],
      [199, "Oficial de operações"],
      [200, "Agente de elite"],
      [9999, "Agente de elite"],
    ];
    for (const [pp, nome] of casos) {
      expect(patentePorPrestigio(pp).nome, `PP ${pp}`).toBe(nome);
    }
    expect(patentePorPrestigio(Number.NaN).nome).toBe("Recruta");
  });

  it("aponta a próxima patente e quanto falta", () => {
    expect(proximaPatente(0)?.nome).toBe("Operador");
    expect(proximaPatente(44)?.nome).toBe("Agente especial");
    expect(proximaPatente(200)).toBeNull();
    expect(ppParaProximaPatente(0)).toBe(20);
    expect(ppParaProximaPatente(44)).toBe(6);
    expect(ppParaProximaPatente(200)).toBeNull();
    expect(textoProximaPatente(44)).toBe("6 PP para Agente especial");
    expect(textoProximaPatente(200)).toBeNull();
  });

  it("mantém a tabela em ordem crescente de PP e de limites", () => {
    expect(PATENTES).toHaveLength(5);
    expect(new Set(PATENTES.map((patente) => patente.chave)).size).toBe(5);
    PATENTES.forEach((patente, indice) => {
      const anterior = PATENTES[indice - 1];
      if (!anterior) return;
      expect(patente.ppMinimo).toBeGreaterThan(anterior.ppMinimo);
      for (const categoria of ["I", "II", "III", "IV"] as const) {
        expect(patente.limites[categoria]).toBeGreaterThanOrEqual(anterior.limites[categoria]);
      }
    });
    expect(PATENTES.map((patente) => patente.limites)).toEqual([
      { I: 2, II: 0, III: 0, IV: 0 },
      { I: 3, II: 1, III: 0, IV: 0 },
      { I: 3, II: 2, III: 1, IV: 0 },
      { I: 3, II: 3, III: 2, IV: 1 },
      { I: 3, II: 3, III: 3, IV: 2 },
    ]);
  });

  it("reconhece o nome escrito na ficha, com acento e caixa livres", () => {
    expect(patentePorNome("agente especial")?.chave).toBe("agente-especial");
    expect(patentePorNome("  OFICIAL DE OPERAÇÕES  ")?.chave).toBe("oficial-de-operacoes");
    expect(patentePorNome("Agente de elite")?.chave).toBe("agente-de-elite");
    expect(patentePorNome("Agente de campo")).toBeNull();
    expect(patentePorNome("")).toBeNull();
  });

  it("traz a Tabela 3.2 de pontos de prestígio por missão", () => {
    expect(EVENTOS_PRESTIGIO).toEqual([
      { evento: "Solução do caso", pontos: 10 },
      { evento: "Pista adicional encontrada", pontos: 2 },
      { evento: "Morte de inocente", pontos: -2 },
      { evento: "Morte de membro do grupo", pontos: -5 },
    ]);
  });

  it("traz crédito e descrição de cada patente", () => {
    expect(patentePorPrestigio(0).credito).toBe("baixo");
    expect(creditoDaPatente(patentePorPrestigio(30)).rotulo).toBe("Médio");
    expect(creditoDaPatente(patentePorPrestigio(120)).rotulo).toBe("Alto");
    expect(creditoDaPatente(patentePorPrestigio(200)).rotulo).toBe("Ilimitado");
    expect(Object.keys(CREDITOS)).toEqual(["baixo", "medio", "alto", "ilimitado"]);
    expect(creditoDaPatente(patentePorPrestigio(120)).descricao).toContain("descanso luxuoso");
  });
});

describe("limite de itens por categoria", () => {
  it("conta só categorias I–IV, com o limite da patente", () => {
    const itens = [
      item("1", "I"),
      item("2", "I"),
      item("3", "i"),
      item("4", "II"),
      item("5", "0"),
      item("6", ""),
    ];
    const resumo = resumoLimitesPorCategoria(itens, patentePorPrestigio(20));
    expect(resumo.map((situacao) => [situacao.categoria, situacao.usados, situacao.limite])).toEqual([
      ["I", 3, 3],
      ["II", 1, 1],
      ["III", 0, 0],
      ["IV", 0, 0],
    ]);
    expect(resumo[2].indisponivel).toBe(true);
    expect(resumo.some((situacao) => situacao.excedido)).toBe(false);
    expect(resumo[2]).toMatchObject({ usados: 0, excedido: false });
  });

  it("lê a categoria da arma favorita já reduzida (A Favorita)", () => {
    const favorita: ItemInventario = {
      ...item("favorita", "II"),
      tipoItem: "arma",
      arma: {
        proficiencia: "taticas",
        tipoAtaque: "corpo_a_corpo",
        empunhadura: "uma_mao",
        dano: "1d8",
        margemCritico: 20,
        multiplicadorCritico: 3,
        favorita: true,
      },
    };
    expect(categoriaDeItem(favorita)).toBe("II");
    expect(categoriaDeItem(favorita, { reducaoFavorita: 1 })).toBe("I");

    const semReducao = resumoLimitesPorCategoria([favorita], patentePorPrestigio(0));
    expect(semReducao[0]).toMatchObject({ usados: 0, excedido: false });
    expect(semReducao[1]).toMatchObject({ usados: 1, limite: 0, excedido: true });

    const comReducao = resumoLimitesPorCategoria([favorita], patentePorPrestigio(0), {
      reducaoFavorita: 1,
    });
    expect(comReducao[0]).toMatchObject({ usados: 1, limite: 2, excedido: false });
    expect(comReducao[1]).toMatchObject({ usados: 0, excedido: false });

    // Redução maior que a categoria zera o item; ele deixa de contar.
    const reduzidaAZero = resumoLimitesPorCategoria([favorita], patentePorPrestigio(0), {
      reducaoFavorita: 3,
    });
    expect(reduzidaAZero.every((situacao) => situacao.usados === 0)).toBe(true);
  });

  it("marca categoria estourada e devolve zero fora da tabela", () => {
    const itens = [item("1", "I"), item("2", "I"), item("3", "I"), item("4", "I")];
    const resumo = resumoLimitesPorCategoria(itens, patentePorPrestigio(0));
    expect(resumo[0]).toMatchObject({ categoria: "I", usados: 4, limite: 2, excedido: true });
    expect(resumo[0].indisponivel).toBe(false);
    expect(limiteDaCategoria(patentePorPrestigio(0), "II")).toBe(0);
    expect(limiteDaCategoria(patentePorPrestigio(200), "IV")).toBe(2);
    expect(categoriaDeItem(item("x", "v"))).toBeNull();
    expect(categoriaDeItem(item("x", "III"))).toBe("III");
  });
});
