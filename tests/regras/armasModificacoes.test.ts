import { describe, expect, it } from "vitest";

import { MODIFICACOES_ARMA, modificacaoArma } from "@/lib/dados/armasModificacoes";
import {
  alcanceComModificacoes,
  alternarModificacaoArma,
  aumentarDadoDeDano,
  baseDaArma,
  categoriaComModificacoes,
  danoComModificacoes,
  derivarArma,
  espacosComModificacoes,
  grupoDaArma,
  margemComModificacoes,
  modificacoesDaArma,
  multiplicadorComModificacoes,
  normalizarModificacoesArma,
  somarDanoFixo,
} from "@/lib/regras/armasModificacoes";
import { converterArmaParaItemEAtaque, CATALOGO_ITENS } from "@/lib/regras/catalogoItens";
import { dadosArmaPadrao } from "@/lib/regras/armas";

/**
 * Tabela 3.5 — modificações para armas: grupos, acúmulo, categoria/espaços
 * derivados e os números que a arma ganha.
 */
const espada = dadosArmaPadrao({
  tipoAtaque: "corpo_a_corpo",
  dano: "1d8+3",
  margemCritico: 20,
  multiplicadorCritico: 2,
});

const fuzil = dadosArmaPadrao({
  tipoAtaque: "distancia",
  subtipoDistancia: "fogo",
  dano: "2d10",
  margemCritico: 19,
  alcance: "Longo",
});

describe("grupos da tabela 3.5", () => {
  it("corpo a corpo e disparo usam o grupo comum; fogo usa o de fogo", () => {
    expect(grupoDaArma(espada)).toBe("cac_disparo");
    expect(grupoDaArma({ ...fuzil })).toBe("fogo");
    expect(grupoDaArma({ tipoAtaque: "distancia", subtipoDistancia: "disparo" })).toBe(
      "cac_disparo"
    );
    // Arremesso é arma corpo a corpo usada à distância: mesmo grupo.
    expect(grupoDaArma({ tipoAtaque: "distancia", subtipoDistancia: "arremesso" })).toBe(
      "cac_disparo"
    );
    expect(
      modificacoesDaArma({ tipoAtaque: "distancia", subtipoDistancia: "arremesso" }).map(
        (modificacao) => modificacao.id
      )
    ).toContain("certeira");
  });

  it("lista só as modificações do grupo", () => {
    const nomesCorpo = modificacoesDaArma(espada).map((modificacao) => modificacao.id);
    expect(nomesCorpo).toContain("certeira");
    expect(nomesCorpo).toContain("discreta");
    expect(nomesCorpo).not.toContain("ferrolho-automatico");
    expect(nomesCorpo).not.toContain("dum-dum");

    const nomesFogo = modificacoesDaArma(fuzil).map((modificacao) => modificacao.id);
    expect(nomesFogo).toContain("alongada");
    expect(nomesFogo).toContain("mira-telescopica");
    expect(nomesFogo).toContain("discreta");
    expect(nomesFogo).not.toContain("certeira");

  });

  it("modificação igual não se acumula e o que não cabe é descartado", () => {
    let ids = alternarModificacaoArma(espada, [], "certeira");
    expect(ids).toEqual(["certeira"]);
    ids = alternarModificacaoArma(espada, ids, "certeira");
    expect(ids).toEqual([]);
    expect(alternarModificacaoArma(espada, [], "ferrolho-automatico")).toEqual([]);
    expect(normalizarModificacoesArma(espada, ["certeira", "cruel", "ferrolho-automatico"])).toEqual([
      "certeira",
      "cruel",
    ]);
  });

  it("a tabela 3.5 tem as quinze modificações com descrição", () => {
    expect(MODIFICACOES_ARMA).toHaveLength(15);
    for (const modificacao of MODIFICACOES_ARMA) {
      expect(modificacao.descricao.length).toBeGreaterThan(20);
      expect(modificacaoArma(modificacao.id)?.nome).toBe(modificacao.nome);
    }
    expect(modificacaoArma("dum-dum")?.grupos).toEqual(["municao"]);
    expect(modificacaoArma("discreta")?.grupos).toEqual(["cac_disparo", "fogo"]);
    expect(modificacaoArma("dum-dum")?.danoExtra).toBeUndefined();
    expect(modificacaoArma("explosiva")?.danoExtra).toBe("2d6");
  });
});

describe("derivação da arma", () => {
  it("cada modificação sobe I na categoria e os efeitos somam", () => {
    const derivada = derivarArma({ ...espada, modificacoes: ["certeira", "perigosa", "cruel"] });
    expect(derivada.quantidade).toBe(3);
    expect(categoriaComModificacoes("I", derivada)).toBe("IV");
    expect(derivada.bonusAtaque).toBe(2);
    expect(derivada.bonusDano).toBe(2);
    expect(derivada.bonusMargemAmeaca).toBe(2);
  });

  it("discreta reduz um espaço e a base da arma volta ao original", () => {
    const derivada = derivarArma({ ...espada, modificacoes: ["discreta"] });
    expect(espacosComModificacoes(2, derivada)).toBe(1);
    expect(derivada.bonusOcultar).toBe(5);
    expect(derivada.dispensaTreinoOcultar).toBe(true);

    const item = { categoria: "II", espacos: 1, arma: { ...espada, modificacoes: ["discreta" as const] } };
    expect(baseDaArma(item)).toEqual({ categoria: "I", espacos: 2 });
  });

  it("alcance, margem e multiplicador efetivos", () => {
    const derivada = derivarArma({ ...fuzil, modificacoes: ["mira-telescopica", "mira-laser"] });
    expect(alcanceComModificacoes("Longo", derivada)).toBe("Extremo");
    expect(alcanceComModificacoes("Corpo a corpo", derivada)).toBe("Corpo a corpo");
    expect(margemComModificacoes(19, derivada)).toBe(17);
    expect(multiplicadorComModificacoes(2, derivarArma({ ...espada, modificacoes: ["dum-dum"] }))).toBe(
      2
    );
    expect(multiplicadorComModificacoes(2, derivada)).toBe(2);
  });

  it("dano: cruel soma fixo e calibre grosso põe um dado a mais", () => {
    expect(somarDanoFixo("1d8+3", 2)).toBe("1d8+5");
    expect(somarDanoFixo("2d6", 2)).toBe("2d6+2");
    expect(somarDanoFixo("1d8-1", 2)).toBe("1d8+1");
    expect(aumentarDadoDeDano("2d6")).toBe("3d6");
    expect(aumentarDadoDeDano("1d8+3")).toBe("2d8+3");
    expect(aumentarDadoDeDano("3d6+1d4+2")).toBe("3d6+1d4+2");

    const calibre = derivarArma({ ...fuzil, modificacoes: ["calibre-grosso"] });
    expect(danoComModificacoes("2d10", calibre)).toBe("3d10");
    const cruel = derivarArma({ ...espada, modificacoes: ["cruel"] });
    expect(danoComModificacoes("1d8+3", cruel)).toBe("1d8+5");
    // Cruel não entra em arma de fogo pela tabela 3.5.
    expect(normalizarModificacoesArma(fuzil, ["cruel"])).toEqual([]);
  });
});

describe("conversão para a ficha", () => {
  it("arma com modificações entra com categoria, espaços e ataque ajustados", () => {
    const { item, ataque } = converterArmaParaItemEAtaque(
      {
        nome: "Katana modificada",
        categoria: "I",
        espacos: 1,
        arma: {
          ...espada,
          alcance: "Curto",
          modificacoes: ["certeira", "perigosa"],
        },
      },
      { incluirEmCombate: true }
    );

    expect(item.categoria).toBe("III");
    expect(item.espacos).toBe(1);
    expect(item.arma?.modificacoes).toEqual(["certeira", "perigosa"]);
    expect(ataque?.dano).toBe("1d8+3");
    expect(ataque?.critico).toBe("18-20");
    expect(ataque?.margemCritico).toBe(18);
  });

  it("preserva a marca de uso (empunhado/vestido) ao editar a arma", () => {
    const { item } = converterArmaParaItemEAtaque({
      nome: "Espada empunhada",
      categoria: "I",
      espacos: 1,
      uso: "empunhado",
      arma: espada,
    });
    expect(item.uso).toBe("empunhado");
    expect(item.tipoItem).toBe("arma");
  });

  it("arma do catálogo sem modificação não muda", () => {
    const armaDoCatalogo = CATALOGO_ITENS.find((entrada) => entrada.tipoItem === "arma");
    expect(armaDoCatalogo).toBeDefined();
    const { item } = converterArmaParaItemEAtaque({
      nome: armaDoCatalogo!.nome,
      categoria: armaDoCatalogo!.categoria,
      espacos: armaDoCatalogo!.espacos,
      arma: { ...dadosArmaPadrao(), dano: "1d6", modificacoes: [] },
    });
    expect(item.categoria).toBe(armaDoCatalogo!.categoria);
  });
});
