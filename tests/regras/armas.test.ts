import { describe, expect, it } from "vitest";

import {
  armaSomaForcaNoDano,
  dadosArmaPadrao,
  formatarCriticoArma,
  formatarMargemCritico,
  obterPericiaAtaqueArma,
  obterProficienciasBase,
  obterTagsRegrasArma,
  simularExemploCritico,
  type DadosArma,
} from "@/lib/regras/armas";
import {
  CATALOGO_ARMAS,
  CATALOGO_ITENS,
  converterArmaParaItemEAtaque,
  ehArmaCatalogo,
  filtrarCatalogoItens,
  type ArmaCatalogo,
} from "@/lib/regras/catalogoItens";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";

/** Arma de exemplo (nada oficial: só o formato). */
function arma(parcial: Partial<DadosArma> = {}): DadosArma {
  return dadosArmaPadrao(parcial);
}

describe("proficiência base por classe e habilidades", () => {
  it("o Combatente soma táticas às simples", () => {
    const base = obterProficienciasBase("combatente");
    expect(base.proficiencias.has("simples")).toBe(true);
    expect(base.proficiencias.has("taticas")).toBe(true);
    expect(base.proficiencias.has("pesadas")).toBe(false);
    expect(base.temProficiencia("taticas")).toBe(true);
  });

  it("Especialista e Ocultista ficam só com as simples", () => {
    for (const classe of ["especialista", "ocultista"]) {
      const base = obterProficienciasBase(classe);
      expect(Array.from(base.proficiencias)).toEqual(["simples"]);
      expect(base.temProficiencia("simples")).toBe(true);
      expect(base.temProficiencia("taticas")).toBe(false);
      expect(base.temProficiencia("pesadas")).toBe(false);
    }
  });

  it("normaliza caixa e acento no nome da classe", () => {
    expect(obterProficienciasBase("COMBATENTE").temProficiencia("taticas")).toBe(true);
    expect(obterProficienciasBase(" Combatente ").temProficiencia("taticas")).toBe(true);
  });

  it("Armamento Pesado libera as armas pesadas", () => {
    const comPoder = obterProficienciasBase("especialista", [
      { nome: "Armamento Pesado", id: "poder:armamento_pesado" },
    ]);
    expect(comPoder.temProficiencia("pesadas")).toBe(true);

    // Acento e caixa não atrapalham a detecção.
    const comAcento = obterProficienciasBase("ocultista", [{ nome: "ARMAMENTO PESADO" }]);
    expect(comAcento.temProficiencia("pesadas")).toBe(true);

    const semPoder = obterProficienciasBase("ocultista", [
      { nome: "Armamento Leve", id: "poder:armamento_leve" },
    ]);
    expect(semPoder.temProficiencia("pesadas")).toBe(false);
  });

  it("sem classe informada, só as simples", () => {
    expect(Array.from(obterProficienciasBase().proficiencias)).toEqual(["simples"]);
  });
});

describe("perícia de ataque", () => {
  it("corpo a corpo rola Luta e distância rola Pontaria", () => {
    expect(obterPericiaAtaqueArma({ tipoAtaque: "corpo_a_corpo" })).toBe("luta");
    expect(obterPericiaAtaqueArma({ tipoAtaque: "distancia" })).toBe("pontaria");
  });
});

describe("soma de Força no dano", () => {
  it("corpo a corpo e arremesso somam Força", () => {
    expect(armaSomaForcaNoDano({ tipoAtaque: "corpo_a_corpo" })).toBe(true);
    expect(
      armaSomaForcaNoDano({ tipoAtaque: "distancia", subtipoDistancia: "arremesso" })
    ).toBe(true);
  });

  it("disparo e fogo não somam atributo", () => {
    expect(armaSomaForcaNoDano({ tipoAtaque: "distancia", subtipoDistancia: "disparo" })).toBe(
      false
    );
    expect(armaSomaForcaNoDano({ tipoAtaque: "distancia", subtipoDistancia: "fogo" })).toBe(false);
  });
});

describe("formatação de crítico", () => {
  it("margem e multiplicador no formato curto", () => {
    expect(formatarCriticoArma(20, 2)).toBe("20/x2");
    expect(formatarCriticoArma(19, 2)).toBe("19/x2");
    expect(formatarCriticoArma(18, 2)).toBe("18/x2");
    expect(formatarCriticoArma(19, 3)).toBe("19/x3");
    expect(formatarCriticoArma(20, 4)).toBe("20/x4");
  });

  it("margem no formato do card de Combate", () => {
    expect(formatarMargemCritico(20)).toBe("20");
    expect(formatarMargemCritico(19)).toBe("19-20");
    expect(formatarMargemCritico(18)).toBe("18-20");
  });
});

describe("exemplo de dano no crítico", () => {
  it("multiplica só os dados", () => {
    expect(simularExemploCritico("1d8+3", 2)).toBe("2d8+3");
    expect(simularExemploCritico("1d10+4", 3)).toBe("3d10+4");
    expect(simularExemploCritico("2d6", 2)).toBe("4d6");
    expect(simularExemploCritico("1d8+1d4+2", 2)).toBe("2d8+2d4+2");
  });

  it("bônus fixo nunca é multiplicado", () => {
    const exemplo = simularExemploCritico("1d8+3", 4);
    expect(exemplo).toBe("4d8+3");
    expect(exemplo).not.toContain("12");
  });

  it("expressão inválida ou multiplicador fora da regra devolvem null", () => {
    expect(simularExemploCritico("", 2)).toBeNull();
    expect(simularExemploCritico("1x8", 2)).toBeNull();
    expect(simularExemploCritico("d", 2)).toBeNull();
    expect(simularExemploCritico("1d8", 1)).toBeNull();
    expect(simularExemploCritico("1d8", 2.5)).toBeNull();
  });
});

describe("pílulas de regra da arma", () => {
  it("corpo a corpo soma FOR e não fala de recarga", () => {
    const tags = obterTagsRegrasArma(arma({ tipoAtaque: "corpo_a_corpo" }));
    expect(tags).toContain("Teste: Luta");
    expect(tags).toContain("Soma FOR no dano");
    expect(tags).not.toContain("Recarregar: 2 mãos");
  });

  it("arremesso manda sacar com ação de movimento", () => {
    const tags = obterTagsRegrasArma(
      arma({ tipoAtaque: "distancia", subtipoDistancia: "arremesso", empunhadura: "leve" })
    );
    expect(tags).toContain("Teste: Pontaria");
    expect(tags).toContain("Soma FOR no dano");
    expect(tags).toContain("Sacar: ação de movimento");
  });

  it("disparo recarrega com as duas mãos e não soma atributo", () => {
    const tags = obterTagsRegrasArma(
      arma({ tipoAtaque: "distancia", subtipoDistancia: "disparo", empunhadura: "duas_maos" })
    );
    expect(tags).toContain("Não soma atributo no dano");
    expect(tags).toContain("Recarregar: 2 mãos");
    expect(tags).toContain("Apoiar: livre · Reempunhar: mov.");
  });

  it("fogo carrega os dois grupos de efeitos", () => {
    const tags = obterTagsRegrasArma(
      arma({ tipoAtaque: "distancia", subtipoDistancia: "fogo", empunhadura: "uma_mao" })
    );
    expect(tags).toContain("Efeitos de disparo e fogo");
    expect(tags).toContain("1 mão · outra livre");
  });
});

describe("schema da ficha — retrocompatibilidade", () => {
  it("ficha antiga, sem tipoItem e sem arma, continua válida", () => {
    const antiga = criarExemploFichaPadrao();
    expect(antiga.inventario.itens[0]?.tipoItem).toBeUndefined();
    expect(antiga.inventario.itens[0]?.arma).toBeUndefined();
    expect(fichaSchema.safeParse(antiga).success).toBe(true);
  });

  it("ficha nova com arma completa e ataque vinculado passa", () => {
    const ficha = criarExemploFichaPadrao();
    const { item, ataque } = converterArmaParaItemEAtaque(
      {
        nome: "Arma de Teste",
        categoria: "I",
        espacos: 1,
        arma: {
          proficiencia: "taticas",
          tipoAtaque: "distancia",
          subtipoDistancia: "disparo",
          empunhadura: "duas_maos",
          dano: "1d10+2",
          margemCritico: 19,
          multiplicadorCritico: 3,
        },
      },
      { incluirEmCombate: true }
    );

    expect(item.arma?.ataqueId).toBe(ataque?.id);

    ficha.inventario.itens = [...ficha.inventario.itens, item];
    if (ataque) ficha.ataques = [...ficha.ataques, ataque];

    const resultado = fichaSchema.safeParse(ficha);
    expect(resultado.success).toBe(true);
  });

  it("subtipo à distância é exigido só nas armas à distância", () => {
    const semSubtipo = {
      ...criarExemploFichaPadrao().inventario.itens[0],
      tipoItem: "arma" as const,
      arma: {
        proficiencia: "simples" as const,
        tipoAtaque: "distancia" as const,
        empunhadura: "leve" as const,
        dano: "1d6",
        margemCritico: 20,
        multiplicadorCritico: 2,
      },
    };

    const ficha = criarExemploFichaPadrao();
    ficha.inventario.itens = [semSubtipo];
    expect(fichaSchema.safeParse(ficha).success).toBe(false);
  });
});

describe("catálogo de itens", () => {
  it("começa vazio nesta parte", () => {
    expect(CATALOGO_ARMAS).toHaveLength(0);
    expect(CATALOGO_ITENS).toHaveLength(0);
    expect(filtrarCatalogoItens({ tipoItem: "arma" })).toHaveLength(0);
    expect(filtrarCatalogoItens({ busca: "machado" })).toHaveLength(0);
  });

  it("filtra por tipo, busca sem acento, proficiência, tipo de ataque e empunhadura", () => {
    // O catálogo ainda está vazio; o filtro é provado com uma arma de exemplo
    // passada à mão (a função é pura e aceita a lista).
    const exemplo: ArmaCatalogo = {
      id: "arma:teste",
      tipoItem: "arma",
      nome: "Lâmina de Teste",
      categoria: "I",
      espacos: 1,
      descricao: "Arma fictícia para o teste do filtro.",
      arma: arma({ tipoAtaque: "corpo_a_corpo", empunhadura: "uma_mao" }),
    };
    expect(ehArmaCatalogo(exemplo)).toBe(true);

    // Busca sem acento e sem caixa acha "Lâmina".
    expect(filtrarCatalogoItens({ busca: "lamina" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ busca: "LAMINA DE" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ busca: "ficticia" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ busca: "espada" }, [exemplo])).toHaveLength(0);

    // Tipo, proficiência, ataque, empunhadura e categoria.
    expect(filtrarCatalogoItens({ tipoItem: "arma" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ tipoItem: "comum" }, [exemplo])).toHaveLength(0);
    expect(filtrarCatalogoItens({ proficiencia: "simples" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ proficiencia: "pesadas" }, [exemplo])).toHaveLength(0);
    expect(filtrarCatalogoItens({ tipoAtaque: "corpo_a_corpo" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ tipoAtaque: "fogo" }, [exemplo])).toHaveLength(0);
    expect(filtrarCatalogoItens({ empunhadura: "uma_mao" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ empunhadura: "duas_maos" }, [exemplo])).toHaveLength(0);
    expect(filtrarCatalogoItens({ categoria: "I" }, [exemplo])).toHaveLength(1);
    expect(filtrarCatalogoItens({ categoria: "III" }, [exemplo])).toHaveLength(0);
  });
});

describe("conversão de arma para item e ataque", () => {
  it("gera item e ataque vinculados por id", () => {
    const { item, ataque } = converterArmaParaItemEAtaque(
      {
        id: "item-1",
        idAtaque: "ataque-1",
        nome: "Arma de Teste",
        categoria: "II",
        espacos: 2,
        observacao: "Comprada na base.",
        arma: arma({
          proficiencia: "pesadas",
          tipoAtaque: "corpo_a_corpo",
          empunhadura: "duas_maos",
          dano: "1d12+4",
          margemCritico: 18,
          multiplicadorCritico: 3,
          tipoDano: "Corte",
        }),
      },
      { incluirEmCombate: true }
    );

    expect(item.id).toBe("item-1");
    expect(item.tipoItem).toBe("arma");
    expect(item.arma?.ataqueId).toBe("ataque-1");
    expect(ataque?.id).toBe("ataque-1");
    expect(ataque?.itemId).toBe("item-1");

    // O card de Combate usa os mesmos números da arma.
    expect(ataque?.dano).toBe("1d12+4");
    expect(ataque?.critico).toBe("18-20");
    expect(ataque?.multiplicadorCritico).toBe(3);
    expect(ataque?.margemCritico).toBe(18);
    expect(ataque?.tipoDano).toBe("Corte");
    expect(ataque?.subtipoDistancia).toBeUndefined();
  });

  it("sem incluirEmCombate, o item sai sem vínculo e nenhum ataque é gerado", () => {
    const { item, ataque } = converterArmaParaItemEAtaque({
      nome: "Arma de Teste",
      categoria: "",
      espacos: 1,
      arma: arma({ dano: "1d6" }),
    });

    expect(ataque).toBeNull();
    expect(item.arma?.ataqueId).toBeUndefined();
    expect(item.id.length).toBeGreaterThan(0);
  });

  it("arremesso gera ataque com subtipo e margem natural", () => {
    const { ataque } = converterArmaParaItemEAtaque(
      {
        nome: "Arma de Teste",
        categoria: "",
        espacos: 0.5,
        arma: arma({
          tipoAtaque: "distancia",
          subtipoDistancia: "arremesso",
          empunhadura: "leve",
          margemCritico: 20,
        }),
      },
      { incluirEmCombate: true }
    );

    expect(ataque?.subtipoDistancia).toBe("arremesso");
    expect(ataque?.critico).toBe("20");
  });
});
