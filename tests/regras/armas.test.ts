import { describe, expect, it } from "vitest";

import {
  armaSomaForcaNoDano,
  dadosArmaPadrao,
  formatarCriticoArma,
  formatarDanoArma,
  formatarMargemCritico,
  obterPericiaAtaqueArma,
  obterProficienciasBase,
  obterTagsRegrasArma,
  simularExemploCritico,
  type DadosArma,
} from "@/lib/regras/armas";
import {
  CATALOGO_ARMAS,
  CATALOGO_ARMAS_PESADAS,
  CATALOGO_ARMAS_SIMPLES,
  CATALOGO_ARMAS_TATICAS,
  CATALOGO_ITENS,
  CATALOGO_PROTECOES,
  CATALOGO_EQUIPAMENTOS,
  CATALOGO_ITENS_PARANORMAIS,
  CATALOGO_MUNICOES,
  contarItensPorTipo,
  converterArmaParaItemEAtaque,
  ehArmaCatalogo,
  filtrarCatalogoItens,
  itensDoTipo,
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

describe("dano com duas mãos", () => {
  it("resume o par da tabela na leitura do card", () => {
    expect(formatarDanoArma({ dano: "1d8", danoDuasMaos: "1d10" })).toBe(
      "1d8 (1d10 com duas mãos)"
    );
    expect(formatarDanoArma({ dano: "1d6" })).toBe("1d6");
    // Cajado é 1d6/1d6: não vale repetir.
    expect(formatarDanoArma({ dano: "1d6", danoDuasMaos: "1d6" })).toBe("1d6");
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

  it("aceita danoDuasMaos e o tipo munição sem invalidar a ficha", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.inventario.itens = [
      {
        id: "item-teste",
        nome: "Espada",
        espacos: 1,
        categoria: "I",
        observacao: "",
        tipoItem: "arma",
        arma: {
          proficiencia: "taticas",
          tipoAtaque: "corpo_a_corpo",
          empunhadura: "uma_mao",
          dano: "1d8",
          danoDuasMaos: "1d10",
          margemCritico: 19,
          multiplicadorCritico: 2,
        },
      },
      {
        id: "municao-teste",
        nome: "Balas curtas",
        espacos: 1,
        categoria: "0",
        observacao: "",
        tipoItem: "municao",
      },
    ];

    expect(fichaSchema.safeParse(ficha).success).toBe(true);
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

describe("catálogo de itens — tabela 3.3", () => {
  it("traz as 35 armas, as 6 munições, as 3 proteções, os 27 equipamentos e os 7 paranormais", () => {
    expect(CATALOGO_ARMAS).toHaveLength(35);
    expect(CATALOGO_ARMAS_SIMPLES).toHaveLength(13);
    expect(CATALOGO_ARMAS_TATICAS).toHaveLength(19);
    expect(CATALOGO_ARMAS_PESADAS).toHaveLength(3);
    expect(CATALOGO_MUNICOES).toHaveLength(6);
    expect(CATALOGO_PROTECOES).toHaveLength(3);
    expect(CATALOGO_EQUIPAMENTOS).toHaveLength(27);
    expect(CATALOGO_ITENS_PARANORMAIS).toHaveLength(7);
    expect(CATALOGO_ITENS).toHaveLength(78);

    expect(contarItensPorTipo()).toEqual({
      arma: 35,
      municao: 6,
      protecao: 3,
      comum: 0,
      paranormal: 7,
      equipamento: 27,
      geral: 0,
    });
  });

  it("não repete id e usa kebab-case sem acento", () => {
    const ids = CATALOGO_ITENS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("arma:fuzil-de-caca");
    expect(ids).toContain("arma:lanca-chamas");
    expect(ids).toContain("municao:balas-longas");
  });

  it("transcreve as colunas de dano, crítico, alcance e espaços", () => {
    const porNome = (nome: string) => CATALOGO_ARMAS.find((arma) => arma.nome === nome);

    const faca = porNome("Faca");
    expect(faca?.arma).toMatchObject({
      proficiencia: "simples",
      tipoAtaque: "corpo_a_corpo",
      empunhadura: "leve",
      dano: "1d4",
      margemCritico: 19,
      multiplicadorCritico: 2,
      alcance: "Curto",
      tipoDano: "Corte",
    });
    expect(faca?.espacos).toBe(1);

    // `19/x3` = margem 19 e multiplicador 3.
    expect(porNome("Revólver")?.arma).toMatchObject({ margemCritico: 19, multiplicadorCritico: 3 });
    // `x4` = só no 20 natural, multiplicando por 4.
    expect(porNome("Gadanho")?.arma).toMatchObject({ margemCritico: 20, multiplicadorCritico: 4 });
    // `18` = margem 18 sem multiplicador extra.
    expect(porNome("Florete")?.arma).toMatchObject({ margemCritico: 18, multiplicadorCritico: 2 });

    expect(porNome("Bazuca")?.arma).toMatchObject({
      proficiencia: "pesadas",
      dano: "10d8",
      tipoDano: "Impacto",
    });
    expect(porNome("Lança-chamas")?.arma).toMatchObject({
      subtipoDistancia: "fogo",
      tipoDano: "Fogo",
    });
    expect(porNome("Arco composto")?.arma).toMatchObject({
      subtipoDistancia: "disparo",
      multiplicadorCritico: 3,
      alcance: "Médio",
    });

    // Duas mãos guarda o segundo valor de dano da tabela.
    expect(porNome("Espada")?.arma.danoDuasMaos).toBe("1d10");
    expect(porNome("Bastão")?.arma.danoDuasMaos).toBe("1d8");
    expect(porNome("Cajado")?.arma.danoDuasMaos).toBe("1d6");

    // Nenhuma arma de disparo/fogo ficou sem subtipo.
    for (const arma of CATALOGO_ARMAS) {
      if (arma.arma.tipoAtaque === "distancia") {
        expect(arma.arma.subtipoDistancia, arma.nome).toBeDefined();
      } else {
        expect(arma.arma.subtipoDistancia, arma.nome).toBeUndefined();
      }
    }
  });

  it("munição entra como item sem características de arma", () => {
    expect(itensDoTipo("municao")).toHaveLength(6);
    for (const municao of CATALOGO_MUNICOES) {
      expect(ehArmaCatalogo(municao)).toBe(false);
      expect("arma" in municao).toBe(false);
      expect(municao.espacos).toBe(1);
    }
  });

  it("filtra por tipo, busca sem acento, proficiência, tipo de ataque e empunhadura", () => {
    // Busca sem acento e sem caixa.
    expect(filtrarCatalogoItens({ busca: "lamina" })).toHaveLength(0);
    expect(
      filtrarCatalogoItens({ busca: "revolver", tipoItem: "arma" }).map((item) => item.nome)
    ).toEqual(["Revólver"]);
    // A busca também olha a descrição: "revólver" aparece na munição de balas curtas.
    expect(filtrarCatalogoItens({ busca: "revolver" }).map((item) => item.nome)).toEqual([
      "Revólver",
      "Balas curtas",
    ]);
    // Hífen da tabela não atrapalha: "lanca chamas" acha "Lança-chamas" (e o combustível dele).
    expect(filtrarCatalogoItens({ busca: "LANCA CHAMAS" }).map((item) => item.nome)).toEqual([
      "Lança-chamas",
      "Combustível",
    ]);
    // "balas longas" aparece na descrição de quem a usa e no nome da munição.
    expect(
      filtrarCatalogoItens({ busca: "balas longas", tipoItem: "arma" }).map((item) => item.nome)
    ).toEqual(["Fuzil de caça", "Fuzil de assalto", "Fuzil de precisão", "Metralhadora"]);
    expect(
      filtrarCatalogoItens({ busca: "balas longas", tipoItem: "municao" }).map((item) => item.nome)
    ).toEqual(["Balas longas"]);

    // Tipo/aba.
    expect(filtrarCatalogoItens({ tipoItem: "municao" })).toHaveLength(6);
    expect(filtrarCatalogoItens({ tipoItem: "arma" })).toHaveLength(35);

    // Proficiência, ataque, empunhadura e categoria.
    expect(filtrarCatalogoItens({ proficiencia: "pesadas" })).toHaveLength(3);
    expect(
      filtrarCatalogoItens({ proficiencia: "simples", tipoAtaque: "fogo" }).map((item) => item.nome)
    ).toEqual(["Pistola", "Revólver", "Fuzil de caça"]);
    expect(filtrarCatalogoItens({ tipoAtaque: "fogo", proficiencia: "pesadas" })).toHaveLength(3);
    expect(filtrarCatalogoItens({ empunhadura: "leve", proficiencia: "taticas" })).toHaveLength(2);
    expect(
      filtrarCatalogoItens({ categoria: "III" }).map((item) => item.nome)
    ).toEqual(["Fuzil de precisão", "Bazuca", "Lança-chamas"]);

    // Filtro que não existe devolve lista vazia (nunca quebra a tela).
    expect(filtrarCatalogoItens({ busca: "arco-íris" })).toHaveLength(0);
    expect(filtrarCatalogoItens({ tipoItem: "comum" })).toHaveLength(0);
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

  it("leva o dano com duas mãos para o item, sem mexer no ataque", () => {
    const { item, ataque } = converterArmaParaItemEAtaque(
      {
        nome: "Espada",
        categoria: "I",
        espacos: 1,
        arma: dadosArmaPadrao({ dano: "1d8", danoDuasMaos: "1d10", margemCritico: 19 }),
      },
      { incluirEmCombate: true }
    );

    expect(item.arma?.danoDuasMaos).toBe("1d10");
    expect(ataque?.dano).toBe("1d8");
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
