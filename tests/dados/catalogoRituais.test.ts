import { describe, expect, it } from "vitest";

import {
  CATALOGO_RITUAIS,
  converterCatalogoParaRitualFicha,
  filtrarCatalogoRituais,
  obterRitualCatalogoPorId,
  ritualCatalogoEstaCompleto,
} from "@/lib/dados/catalogoRituais";
import type { RitualCatalogo } from "@/lib/dados/catalogoRituais";
import {
  CUSTO_PE_POR_CIRCULO,
  ELEMENTOS_RITUAL,
} from "@/lib/dados/rituais";
import type { CirculoRitual, ElementoRitual } from "@/lib/dados/rituais";
import {
  criarExemploFichaPadrao,
  fichaSchema,
  ritualSchema,
  simboloRitualSchema,
} from "@/schemas/ficha";

const CIRCULOS: readonly CirculoRitual[] = [1, 2, 3, 4];

function contarPorElemento(circulo: CirculoRitual): Record<ElementoRitual, number> {
  const contagem = Object.fromEntries(
    ELEMENTOS_RITUAL.map((elemento) => [elemento.chave, 0])
  ) as Record<ElementoRitual, number>;

  for (const ritual of CATALOGO_RITUAIS) {
    if (ritual.circulo === circulo) contagem[ritual.elemento] += 1;
  }
  return contagem;
}

describe("catálogo de rituais — identidade", () => {
  it("tem 85 entradas com ids únicos e obrigatórios preenchidos", () => {
    expect(CATALOGO_RITUAIS).toHaveLength(85);
    expect(new Set(CATALOGO_RITUAIS.map((ritual) => ritual.id)).size).toBe(85);

    for (const ritual of CATALOGO_RITUAIS) {
      expect(ritual.id.trim().length).toBeGreaterThan(0);
      expect(ritual.nome.trim().length).toBeGreaterThan(0);
      expect(ritual.resumo.trim().length).toBeGreaterThan(0);
      expect(CIRCULOS).toContain(ritual.circulo);
      expect(ELEMENTOS_RITUAL.map((elemento) => elemento.chave)).toContain(
        ritual.elemento
      );
    }
  });

  it("mantém os 85 ids estáveis, separados por círculo", () => {
    const ids = (circulo: CirculoRitual) =>
      CATALOGO_RITUAIS.filter((ritual) => ritual.circulo === circulo).map(
        (ritual) => ritual.id
      );

    expect(ids(1)).toEqual([
      "amaldicoar_arma_conhecimento",
      "compreensao_paranormal",
      "enfeiticar",
      "perturbacao",
      "ouvir_os_sussurros",
      "tecer_ilusao",
      "terceiro_olho",
      "amaldicoar_arma_energia",
      "amaldicoar_tecnologia",
      "coincidencia_forcada",
      "eletrocussao",
      "embaralhar",
      "luz",
      "polarizacao_caotica",
      "amaldicoar_arma_morte",
      "cicatrizacao",
      "consumir_manancial",
      "decadencia",
      "definhar",
      "espirais_da_perdicao",
      "nuvem_de_cinzas",
      "amaldicoar_arma_sangue",
      "arma_atroz",
      "armadura_de_sangue",
      "corpo_adaptado",
      "distorcer_aparencia",
      "fortalecimento_sensorial",
      "odio_incontrolavel",
      "cineraria",
    ]);

    expect(ids(2)).toEqual([
      "aprimorar_mente",
      "deteccao_de_ameacas",
      "esconder_dos_olhos",
      "invadir_mente",
      "localizacao",
      "chamas_do_caos",
      "contencao_fantasmagorica",
      "dissonancia_acustica",
      "sopro_do_caos",
      "tela_de_ruido",
      "desacelerar_impacto",
      "eco_espiral",
      "paradoxo",
      "miasma_entropico",
      "velocidade_mortal",
      "aprimorar_fisico",
      "descarnar",
      "flagelo_de_sangue",
      "hemofagia",
      "transfusao_vital",
      "protecao_contra_rituais",
      "rejeitar_nevoa",
    ]);

    expect(ids(3)).toEqual([
      "alterar_memoria",
      "contato_paranormal",
      "mergulho_mental",
      "videncia",
      "convocacao_instantanea",
      "salto_fantasma",
      "transfigurar_agua",
      "transfigurar_terra",
      "ancora_temporal",
      "poeira_da_podridao",
      "tentaculos_de_lodo",
      "zerar_entropia",
      "ferver_sangue",
      "forma_monstruosa",
      "purgatorio",
      "vomitar_pestes",
      "dissipar_ritual",
    ]);

    expect(ids(4)).toEqual([
      "controle_mental",
      "inexistir",
      "possessao",
      "alterar_destino",
      "deflagracao_de_energia",
      "teletransporte",
      "convocar_o_algoz",
      "distorcao_temporal",
      "fim_inevitavel",
      "capturar_o_coracao",
      "involucro_de_carne",
      "vinculo_de_sangue",
      "canalizar_o_medo",
      "conhecendo_o_medo",
      "lamina_do_medo",
      "medo_tangivel",
      "presenca_do_medo",
    ]);
  });

  it("encontra cada entrada pelo id e ignora ids inexistentes", () => {
    for (const ritual of CATALOGO_RITUAIS) {
      expect(obterRitualCatalogoPorId(ritual.id)).toBe(ritual);
    }
    expect(obterRitualCatalogoPorId("ritual_que_nao_existe")).toBeUndefined();
  });
});
describe("catálogo de rituais — distribuição por círculo", () => {
  it("distribui 29 / 22 / 17 / 17 entradas", () => {
    const porCirculo = Object.fromEntries(
      CIRCULOS.map((circulo) => [
        circulo,
        CATALOGO_RITUAIS.filter((ritual) => ritual.circulo === circulo).length,
      ])
    );

    expect(porCirculo).toEqual({ 1: 29, 2: 22, 3: 17, 4: 17 });
  });

  it("respeita a distribuição de elementos de cada círculo", () => {
    expect(contarPorElemento(1)).toEqual({
      conhecimento: 7,
      energia: 7,
      morte: 7,
      sangue: 7,
      medo: 1,
    });
    expect(contarPorElemento(2)).toEqual({
      conhecimento: 5,
      energia: 5,
      morte: 5,
      sangue: 5,
      medo: 2,
    });
    expect(contarPorElemento(3)).toEqual({
      conhecimento: 4,
      energia: 4,
      morte: 4,
      sangue: 4,
      medo: 1,
    });
    expect(contarPorElemento(4)).toEqual({
      conhecimento: 3,
      energia: 3,
      morte: 3,
      sangue: 3,
      medo: 5,
    });
  });
});
describe("catálogo de rituais — variantes de Amaldiçoar Arma", () => {
  it("tem as quatro variantes elementais no 1º círculo", () => {
    const variantes = CATALOGO_RITUAIS.filter(
      (ritual) => ritual.nome === "Amaldiçoar Arma"
    );

    expect(variantes).toHaveLength(4);
    expect(variantes.map((ritual) => ritual.id).sort()).toEqual([
      "amaldicoar_arma_conhecimento",
      "amaldicoar_arma_energia",
      "amaldicoar_arma_morte",
      "amaldicoar_arma_sangue",
    ]);
    expect(variantes.map((ritual) => ritual.elemento).sort()).toEqual([
      "conhecimento",
      "energia",
      "morte",
      "sangue",
    ]);
    expect(variantes.every((ritual) => ritual.circulo === 1)).toBe(true);
    expect(variantes.every((ritual) => ritual.resumo.trim().length > 0)).toBe(true);
  });

  it("preenche a mecânica comum e as formas Discente e Verdadeira", () => {
    const variantes = CATALOGO_RITUAIS.filter(
      (ritual) => ritual.nome === "Amaldiçoar Arma"
    );

    for (const variante of variantes) {
      const rotuloElemento =
        variante.elemento.charAt(0).toUpperCase() + variante.elemento.slice(1);

      expect(variante).toMatchObject({
        execucao: "padrao",
        alcance: "toque",
        tipoEfeito: "alvo",
        alvoAreaEfeito: "1 arma corpo a corpo ou pacote de munição",
        duracaoTipo: "cena",
        simbolo: `/rituais/simbolos/${variante.id}.png`,
      });
      expect(ritualCatalogoEstaCompleto(variante)).toBe(true);
      expect(variante.descricao).toContain("+1d6 de dano");
      expect(variante.descricao).toContain(`elemento ${rotuloElemento}`);
      expect(variante.discente).toEqual({
        custoExtraPe: 2,
        descricao: "Muda o bônus de dano para +2d6.",
        circuloMinimo: 2,
      });
      expect(variante.verdadeira).toEqual({
        custoExtraPe: 5,
        descricao: "Muda o bônus de dano para +4d6.",
        circuloMinimo: 3,
        exigeAfinidade: true,
      });
    }
  });

  it("converte uma variante com alvo, duração e requisitos das formas", () => {
    const item = obterRitualCatalogoPorId("amaldicoar_arma_morte")!;
    const ritual = converterCatalogoParaRitualFicha(item);

    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.simbolo).toBe(
      "/rituais/simbolos/amaldicoar_arma_morte.png"
    );
    expect(ritual.alvo).toBe("1 arma corpo a corpo ou pacote de munição");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toMatchObject({ custoExtraPe: 2, circuloMinimo: 2 });
    expect(ritual.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Muda o bônus de dano para +4d6.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });
  });
});
describe("catálogo de rituais — Amaldiçoar Tecnologia", () => {
  it("preenche alvo, duração e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("amaldicoar_tecnologia");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Amaldiçoar Tecnologia",
      elemento: "energia",
      circulo: 1,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 acessório ou arma de fogo",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/amaldicoar_tecnologia.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("funcionar acima de sua capacidade");
    expect(item!.descricao).toContain("uma modificação a sua escolha");
    expect(item!.descricao).not.toContain("modi ficação");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Muda para duas modificações.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Muda para três modificações.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe(
      "/rituais/simbolos/amaldicoar_tecnologia.png"
    );
    expect(ritual.alvo).toBe("1 acessório ou arma de fogo");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toMatchObject({ custoExtraPe: 2, circuloMinimo: 2 });
    expect(ritual.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Muda para três modificações.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });
  });
});
describe("catálogo de rituais — Âncora Temporal", () => {
  it("preenche alvo, resistência parcial e forma Verdadeira", () => {
    const item = obterRitualCatalogoPorId("ancora_temporal");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Âncora Temporal",
      elemento: "morte",
      circulo: 3,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      resistencia: "vontade",
      efeitoResistencia: "parcial",
      simbolo: "/rituais/simbolos/ancora_temporal.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("Uma aura espiralada surge sobre o alvo");
    expect(item!.descricao).toContain("dois turnos seguidos o efeito termina");
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 4,
      descricao: "Muda o alvo para “seres a sua escolha”.",
      circuloMinimo: 4,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/ancora_temporal.png");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.verdadeira?.custoExtraPe).toBe(4);
    expect(ritual.verdadeira?.circuloMinimo).toBe(4);
  });
});
describe("catálogo de rituais — Ferver Sangue", () => {
  it("preenche duração sustentada, dano 4d8 e forma Verdadeira", () => {
    const item = obterRitualCatalogoPorId("ferver_sangue");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Ferver Sangue",
      elemento: "sangue",
      circulo: 3,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "sustentada",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      expressaoDano: "4d8",
      simbolo: "/rituais/simbolos/ferver_sangue.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("sangue do alvo aquece");
    expect(item!.descricao).toContain("ebulição");
    expect(item!.descricao).toContain("teste de Fortitude");
    expect(item!.descricao).toContain("4d8 pontos de dano de Sangue");
    expect(item!.descricao).toContain("fica fraco");
    expect(item!.descricao).toContain("metade do dano");
    expect(item!.descricao).toContain("dois turnos seguidos");
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 4,
      descricao: "Muda o alvo para “seres escolhidos”.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/ferver_sangue.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("sustentada");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("4d8");
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Forma Monstruosa", () => {
  it("preenche alcance pessoal, duração cena e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("forma_monstruosa");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Forma Monstruosa",
      elemento: "sangue",
      circulo: 3,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "você",
      duracaoTipo: "cena",
      resistencia: "fortitude",
      efeitoResistencia: "nenhum",
      simbolo: "/rituais/simbolos/forma_monstruosa.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("forma que combina suas características");
    expect(item!.descricao).toContain("couraça");
    expect(item!.descricao).toContain("garras pontiagudas");
    expect(item!.descricao).toContain("tamanho muda para Grande");
    expect(item!.descricao).toContain("+5 em testes de ataque");
    expect(item!.descricao).toContain("30 PV temporários");
    expect(item!.descricao).toContain("fúria selvagem");
    expect(item!.descricao).toContain("não pode falar nem conjurar rituais");
    expect(item!.descricao).toContain("atacar o ser mais próximo");
    expect(item!.descricao).toContain("teste de Vontade");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Além do normal, você recebe imunidade a atordoamento, fadiga, sangramento, sono e veneno.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 9,
      descricao:
        "Muda os bônus em testes de ataque e rolagens de dano para +10 e os PV temporários para 50.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/forma_monstruosa.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("você");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("nenhum");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Aprimorar Físico", () => {
  it("preenche alvo, duração e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("aprimorar_fisico");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Aprimorar Físico",
      elemento: "sangue",
      circulo: 2,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/aprimorar_fisico.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("músculos tonificados");
    expect(item!.descricao).toContain("ligamentos reforçados");
    expect(item!.descricao).toContain("+1 em Agilidade ou Força");
    expect(item!.descricao).not.toContain("liga mentos");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao: "Muda o bônus para +2.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao: "Muda o bônus para +3.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/aprimorar_fisico.png");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toMatchObject({ custoExtraPe: 3, circuloMinimo: 3 });
    expect(ritual.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao: "Muda o bônus para +3.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });
  });
});
describe("catálogo de rituais — Aprimorar Mente", () => {
  it("preenche alvo, duração e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("aprimorar_mente");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Aprimorar Mente",
      elemento: "conhecimento",
      circulo: 2,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/aprimorar_mente.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("fagulhos do Conhecimento");
    expect(item!.descricao).toContain("+1 em Intelecto ou Presença");
    expect(item!.descricao).toContain(
      "PE, perícias treinadas ou graus de treinamento"
    );
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao: "Muda o bônus para +2.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao: "Muda o bônus para +3.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/aprimorar_mente.png");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toMatchObject({ custoExtraPe: 3, circuloMinimo: 3 });
    expect(ritual.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao: "Muda o bônus para +3.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });
  });
});
describe("catálogo de rituais — Arma Atroz", () => {
  it("preenche arma, duração sustentada e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("arma_atroz");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Arma Atroz",
      elemento: "sangue",
      circulo: 1,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 arma corpo a corpo",
      duracaoTipo: "sustentada",
      simbolo: "/rituais/simbolos/arma_atroz.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("veias carmesim");
    expect(item!.descricao).toContain("+2 em testes de ataque");
    expect(item!.descricao).toContain("+1 na margem de ameaça");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Muda o bônus para +5 em testes de ataque.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o bônus para +5 em testes de ataque e +2 na margem de ameaça e no multiplicador de crítico.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });
    expect(item!.verdadeira?.descricao).not.toContain("multipli cador");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/arma_atroz.png");
    expect(ritual.alvo).toBe("1 arma corpo a corpo");
    expect(ritual.duracaoTipo).toBe("sustentada");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toMatchObject({ custoExtraPe: 2, circuloMinimo: 2 });
    expect(ritual.verdadeira?.custoExtraPe).toBe(5);
    expect(ritual.verdadeira?.circuloMinimo).toBe(3);
    expect(ritual.verdadeira?.exigeAfinidade).toBe(true);
  });
});
describe("catálogo de rituais — Armadura de Sangue", () => {
  it("preenche defesa, duração e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("armadura_de_sangue");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Armadura de Sangue",
      elemento: "sangue",
      circulo: 1,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "Você",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/armadura_de_sangue.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("carapaça que fornece +5 em Defesa");
    expect(item!.descricao).toContain(
      "não com bônus fornecido por equipamento"
    );
    expect(item!.discente).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o efeito para “fornece +10 na Defesa e resistência a balístico, corte, impacto e perfuração 5”.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 9,
      descricao:
        "Muda o efeito para “fornece +15 na Defesa e resistência a balístico, corte, impacto e perfuração 10”.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/armadura_de_sangue.png");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.alvo).toBe("Você");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Canalizar o Medo", () => {
  it("preenche transferência, duração e requisito de trilha", () => {
    const item = obterRitualCatalogoPorId("canalizar_o_medo");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Canalizar o Medo",
      elemento: "medo",
      circulo: 4,
      requisitoTrilha: "Conduíte",
      exigeComponentes: false,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "permanente",
      duracaoDetalhe: "até ser descarregada",
      simbolo: "/rituais/simbolos/canalizar_o_medo.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("transfere parte de seu poder");
    expect(item!.descricao).toContain("ritual de até 3º círculo");
    expect(item!.descricao).toContain("sem pagar seu custo em PE");
    expect(item!.descricao).toContain("PE máximos diminuem");
    expect(item!.descricao).not.toContain("po der");
    expect(item!.descricao).not.toContain("permanen te");
    expect(item!.discente).toBeUndefined();
    expect(item!.verdadeira).toBeUndefined();

    const ritual = converterCatalogoParaRitualFicha(item!, "classe");
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/canalizar_o_medo.png");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("permanente");
    expect(ritual.duracaoDetalhe).toBe("até ser descarregada");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.exigeComponentes).toBe(false);
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toBeUndefined();
  });
});
describe("catálogo de rituais — Capturar o Coração", () => {
  it("preenche alvo, resistência parcial e encerramento", () => {
    const item = obterRitualCatalogoPorId("capturar_o_coracao");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Capturar o Coração",
      elemento: "sangue",
      circulo: 4,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "cena",
      resistencia: "vontade",
      efeitoResistencia: "parcial",
      simbolo: "/rituais/simbolos/capturar_o_coracao.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("paixão doentia e obcecada");
    expect(item!.descricao).toContain("querer agradá-lo a todo custo");
    expect(item!.descricao).not.toContain("querar");
    expect(item!.descricao).toContain("dois turnos seguidos o efeito termina");
    expect(item!.discente).toBeUndefined();
    expect(item!.verdadeira).toBeUndefined();

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/capturar_o_coracao.png");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toBeUndefined();
  });
});
describe("catálogo de rituais — Chamas do Caos", () => {
  it("preenche os quatro efeitos e as formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("chamas_do_caos");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Chamas do Caos",
      elemento: "energia",
      circulo: 2,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "veja texto",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/chamas_do_caos.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("Chamejar: o alvo é uma arma corpo a corpo");
    expect(item!.descricao).toContain("Esquentar: o alvo é um objeto");
    expect(item!.descricao).toContain("Extinguir: o alvo é uma chama");
    expect(item!.descricao).toContain("Modelar: o alvo é uma chama");
    expect(item!.descricao).toContain("camuflagem leve");
    for (const quebra of [
      "come ça",
      "es quentar",
      "cri tério",
      "jogan do",
      "ocu pa",
      "fuma ça",
      "movi mentá-la",
    ]) {
      expect(item!.descricao).not.toContain(quebra);
    }
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Muda a duração para sustentada e adiciona “Resistência: Reflexos reduz à metade”. Em vez do normal, uma vez por rodada você pode gastar uma ação de movimento para projetar uma labareda, num alvo em alcance curto. O alvo sofre 4d6 pontos de dano de Energia (Reflexos reduz à metade).",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao: "Como discente, mas muda o dano para 8d6.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/chamas_do_caos.png");
    expect(ritual.alvo).toBe("veja texto");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.discente?.circuloMinimo).toBeUndefined();
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Cicatrização", () => {
  it("preenche cura, envelhecimento e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("cicatrizacao");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Cicatrização",
      elemento: "morte",
      circulo: 1,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "instantanea",
      simbolo: "/rituais/simbolos/cicatrizacao.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("cicatrizam instantaneamente");
    expect(item!.descricao).toContain("recupera 3d8+3 PV");
    expect(item!.descricao).toContain("envelhece 1 ano automaticamente");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Aumenta a cura para 5d8+5 PV.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 9,
      descricao:
        "Muda o alcance para “curto”, o alvo para “seres escolhidos” e aumenta a cura para 7d8+7 PV.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/cicatrizacao.png");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Cinerária", () => {
  it("preenche área, efeitos na névoa e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("cineraria");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Cinerária",
      elemento: "medo",
      circulo: 1,
      exigeComponentes: false,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "area",
      formatoArea: "esfera",
      alvoAreaEfeito: "nuvem de 6m de raio",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/cineraria.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("névoa carregada de essência paranormal");
    expect(item!.descricao).toContain("DT aumentada em +5");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Além do normal, rituais conjurados dentro da névoa custam –2 PE.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Além do normal, rituais conjurados dentro da névoa causam dano maximizado.",
    });
    expect(item!.verdadeira?.descricao).not.toContain("con jurados");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/cineraria.png");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("area");
    expect(ritual.formatoArea).toBe("esfera");
    expect(ritual.areaDetalhe).toBe("nuvem de 6m de raio");
    expect(ritual.alvo).toBeUndefined();
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.exigeComponentes).toBe(false);
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Coincidência Forçada", () => {
  it("preenche bônus, alvo e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("coincidencia_forcada");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Coincidência Forçada",
      elemento: "energia",
      circulo: 1,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/coincidencia_forcada.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("caminhos do caos");
    expect(item!.descricao).toContain("+2 em testes de perícias");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Muda o alvo para aliados à sua escolha.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Muda o alvo para aliados à sua escolha e o bônus para +5.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });
    expect(item!.verdadeira?.descricao).not.toContain("es colha");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe(
      "/rituais/simbolos/coincidencia_forcada.png"
    );
    expect(ritual.alcance).toBe("curto");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Eletrocussão", () => {
  it("preenche dano 3d6, duração instantânea e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("eletrocussao");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Eletrocussão",
      elemento: "energia",
      circulo: 1,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser ou objeto",
      duracaoTipo: "instantanea",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      expressaoDano: "3d6",
      simbolo: "/rituais/simbolos/eletrocussao.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("corrente elétrica");
    expect(item!.descricao).toContain("3d6 pontos de dano de eletricidade");
    expect(item!.descricao).toContain("vulnerável por uma rodada");
    expect(item!.descricao).toContain("objetos eletrônicos");
    expect(item!.descricao).toContain("ignora resistência");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Muda o alvo para “área: linha de 30m”. Você dispara um poderoso raio que causa 6d6 pontos de dano de Energia em todos os seres e objetos livres na área.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o alvo para “alvos escolhidos”. Em vez do normal, você dispara vários relâmpagos, um para cada alvo escolhido, causando 8d6 pontos de dano de Energia em cada.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/eletrocussao.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser ou objeto");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("3d6");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Compreensão Paranormal", () => {
  it("preenche idiomas, resistência e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("compreensao_paranormal");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Compreensão Paranormal",
      elemento: "conhecimento",
      circulo: 1,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser ou objeto",
      duracaoTipo: "cena",
      resistencia: "vontade",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/compreensao_paranormal.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("compreensão sobrenatural da linguagem");
    expect(item!.descricao).toContain("idioma humano");
    expect(item!.descricao).toContain("sentimentos básicos");
    expect(item!.descricao).toContain("alvo involuntário");
    expect(item!.descricao).not.toContain("126");
    expect(item!.descricao).not.toContain("to car");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Muda o alcance para “curto” e o alvo para “alvos escolhidos”. Você pode entender todos os alvos afetados.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para “pessoal” e o alvo para “você”. Em vez do normal, você pode falar, entender e escrever qualquer idioma humano.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe(
      "/rituais/simbolos/compreensao_paranormal.png"
    );
    expect(ritual.alcance).toBe("toque");
    expect(ritual.alvo).toBe("1 ser ou objeto");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("anula");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Enfeitiçar", () => {
  it("preenche duração cena, resistência vontade/anula e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("enfeiticar");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Enfeitiçar",
      elemento: "conhecimento",
      circulo: 1,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "cena",
      resistencia: "vontade",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/enfeiticar.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("prestativo");
    expect(item!.descricao).toContain("+10 em testes de Diplomacia");
    expect(item!.descricao).toContain("+5 em seu teste de resistência");
    expect(item!.descricao).toContain("ação hostil");
    expect(item!.descricao).toContain("dissipa");
    expect(item!.descricao).toContain("piora");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Em vez do normal, você sugere uma ação para o alvo e ele obedece. A sugestão deve ser feita de modo que pareça aceitável, a critério do mestre. Pedir que o alvo atire em seu companheiro, por exemplo, dissipa o efeito. Já sugerir a um guarda que descanse um pouco, de modo que você e seus aliados passem por ele, é aceitável. Quando o alvo executa a ação, o efeito termina. Você pode determinar uma condição específica para a sugestão: por exemplo, que o policial prenda a próxima pessoa de casaco verde que ele encontrar.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Afeta todos os alvos dentro do alcance.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/enfeiticar.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("anula");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Conhecendo o Medo", () => {
  it("preenche resistência parcial, dano mental e requisito de trilha", () => {
    const item = obterRitualCatalogoPorId("conhecendo_o_medo");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Conhecendo o Medo",
      elemento: "medo",
      circulo: 4,
      requisitoTrilha: "Graduado",
      exigeComponentes: false,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "instantanea",
      resistencia: "vontade",
      efeitoResistencia: "parcial",
      simbolo: "/rituais/simbolos/conhecendo_o_medo.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("medo absoluto na mente do alvo");
    expect(item!.descricao).toContain("Sanidade dele é reduzida a 0");
    expect(item!.descricao).toContain("10d6 pontos de dano mental");
    expect(item!.descricao).toContain("apavorado por 1 rodada");
    expect(item!.descricao).toContain("criatura paranormal");
    expect(item!.discente).toBeUndefined();
    expect(item!.verdadeira).toBeUndefined();

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/conhecendo_o_medo.png");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.exigeComponentes).toBe(false);
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toBeUndefined();
  });
});
describe("catálogo de rituais — Consumir Manancial", () => {
  it("preenche PV temporários e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("consumir_manancial");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Consumir Manancial",
      elemento: "morte",
      circulo: 1,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "Você",
      duracaoTipo: "instantanea",
      simbolo: "/rituais/simbolos/consumir_manancial.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("tempo de vida de plantas, insetos");
    expect(item!.descricao).toContain("3d6 pontos de vida temporários");
    expect(item!.descricao).toContain("desaparecem ao final da cena");
    expect(item!.descricao).not.toContain("rece bendo");
    expect(item!.descricao).not.toContain("temporá rios");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Muda os PV temporários recebidos para 6d6.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o alvo para “área: esfera com 6m de raio centrada em você” e a resistência para “Fortitude reduz à metade”. Em vez do normal, você suga energia de todos os seres vivos na área, causando 3d6 pontos de dano de Morte em cada um e recebendo PV temporários iguais ao dano total causado até o final da cena.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });
    expect(item!.verdadeira?.descricao).not.toContain("Re quer");
    expect(item!.verdadeira?.descricao).not.toContain("esfe ra");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/consumir_manancial.png");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.alvo).toBe("Você");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Contato Paranormal", () => {
  it("preenche duração de um dia, dados de auxílio e variantes", () => {
    const item = obterRitualCatalogoPorId("contato_paranormal");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Contato Paranormal",
      elemento: "conhecimento",
      circulo: 3,
      execucao: "completa",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "Você",
      duracaoTipo: "definida",
      duracaoDetalhe: "1 dia",
      simbolo: "/rituais/simbolos/contato_paranormal.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("seis d6");
    expect(item!.descricao).toContain("rolar um 6 no dado");
    expect(item!.descricao).toContain("2 pontos de Sanidade");
    expect(item!.descricao).toContain("o ritual acaba");
    expect(item!.discente).toEqual({
      custoExtraPe: 4,
      descricao:
        "Muda os dados de auxílio para d8. Sempre que rolar um 8 num desses dados, a entidade toma 3 pontos de sua Sanidade.",
      circuloMinimo: 4,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 9,
      descricao:
        "Muda os dados de auxílio para d12. Sempre que rolar um 12 num desses dados, a entidade toma 5 pontos de sua Sanidade.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/contato_paranormal.png");
    expect(ritual.execucao).toBe("completa");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.alvo).toBe("Você");
    expect(ritual.duracaoTipo).toBe("definida");
    expect(ritual.duracaoDetalhe).toBe("1 dia");
    expect(ritual.periciaResistencia).toBeUndefined();
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Contenção Fantasmagórica", () => {
  it("preenche laços, resistência e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("contencao_fantasmagorica");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Contenção Fantasmagórica",
      elemento: "energia",
      circulo: 2,
      execucao: "padrao",
      alcance: "medio",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      resistencia: "reflexos",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/contencao_fantasmagorica.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("Três laços de Energia");
    expect(item!.descricao).toContain("teste de Atletismo");
    expect(item!.descricao).toContain("Defesa 10, 10 PV, RD 5");
    expect(item!.descricao).toContain("criaturas incorpóreas");
    expect(item!.descricao).not.toContain("127");
    for (const quebra of ["li vrar", "destruí dos", "cria turas"]) {
      expect(item!.descricao).not.toContain(quebra);
    }
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Aumenta o número de laços para 6, e você pode escolher o alvo de cada laço, com um mínimo de dois laços por alvo.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Como discente, e cada laço destruído libera uma onda de choque que causa 2d6+2 pontos de dano de Energia no alvo agarrado.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });
    expect(item!.verdadeira?.descricao).not.toContain("des truído");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe(
      "/rituais/simbolos/contencao_fantasmagorica.png"
    );
    expect(ritual.alcance).toBe("medio");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("reflexos");
    expect(ritual.efeitoResistencia).toBe("anula");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Definhar", () => {
  it("preenche alcance curto, duração cena, resistência Fortitude e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("definhar");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Definhar",
      elemento: "morte",
      circulo: 1,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      simbolo: "/rituais/simbolos/definhar.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("lufada de cinzas");
    expect(item!.descricao).toContain("fica fatigado");
    expect(item!.descricao).toContain("fica vulnerável");
    expect(item!.descricao).not.toContain("Re sistência");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Em vez do normal, o alvo fica exausto. Se passar na resistência, fica fatigado.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Como discente, mas muda o alvo para “até 5 seres”.",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/definhar.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Decadência", () => {
  it("preenche duração instantânea, resistência Fortitude e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("decadencia");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Decadência",
      elemento: "morte",
      circulo: 1,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "instantanea",
      resistencia: "fortitude",
      efeitoResistencia: "reduz_metade",
      expressaoDano: "2d8+2",
      simbolo: "/rituais/simbolos/decadencia.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("2d8+2 pontos de dano de Morte");
    expect(item!.descricao).not.toContain("instantâ nea");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Muda a resistência para “nenhuma” e o dano para 3d8+3. Como parte da execução do ritual, você transfere as espirais para uma arma e faz um ataque corpo a corpo contra o alvo com esta arma. Se acertar, causa o dano da arma e do ritual, somados.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para “pessoal”, o alvo para “área: explosão com 6m de raio” e o dano para 8d8+8. As espirais afetam todos os seres na área.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/decadencia.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("reduz_metade");
    expect(ritual.expressaoDano).toBe("2d8+2");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Espirais da Perdição", () => {
  it("preenche duração cena, penalidade em ataque e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("espirais_da_perdicao");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Espirais da Perdição",
      elemento: "morte",
      circulo: 1,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "cena",
      resistencia: "fortitude",
      efeitoResistencia: "nenhum",
      simbolo: "/rituais/simbolos/espirais_da_perdicao.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("Espirais surgem no corpo do alvo");
    expect(item!.descricao).toContain("movimentos lentos");
    expect(item!.descricao).toContain("–1d20 em testes de ataque");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Muda a penalidade para –2d20.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 8,
      descricao:
        "Muda a penalidade para –2d20 e o alvo para “seres escolhidos”.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/espirais_da_perdicao.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("nenhum");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Corpo Adaptado", () => {
  it("preenche alcance toque, duração cena e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("corpo_adaptado");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Corpo Adaptado",
      elemento: "sangue",
      circulo: 1,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa ou animal",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/corpo_adaptado.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("imune a calor e frio extremos");
    expect(item!.descricao).toContain("não sufoca em fumaça densa");
    expect(item!.descricao).not.toContain("imu ne");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao: "Muda a duração para 1 dia.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para “curto” e o alvo para “pessoas ou animais escolhidos”.",
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/corpo_adaptado.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 pessoa ou animal");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Distorcer Aparência", () => {
  it("preenche alcance pessoal, duração cena e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("distorcer_aparencia");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Distorcer Aparência",
      elemento: "sangue",
      circulo: 1,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "Você",
      duracaoTipo: "cena",
      resistencia: "vontade",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/distorcer_aparencia.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("aparência");
    expect(item!.descricao).toContain("+10 em testes de Enganação");
    expect(item!.descricao).toContain("disfarce");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Muda o alcance para “curto” e o alvo para “1 ser”. Um alvo involuntário pode anular o efeito com um teste de Vontade.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Como em Discente, mas muda o alvo para “seres escolhidos”.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/distorcer_aparencia.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("Você");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("anula");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Fortalecimento Sensorial", () => {
  it("preenche alcance pessoal, duração cena e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("fortalecimento_sensorial");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Fortalecimento Sensorial",
      elemento: "sangue",
      circulo: 1,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "você",
      duracaoTipo: "cena",
      resistencia: "fortitude",
      efeitoResistencia: "nenhum",
      simbolo: "/rituais/simbolos/fortalecimento_sensorial.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("potencializa seus sentidos");
    expect(item!.descricao).toContain("+1d20 em Investigação, Luta, Percepção e Pontaria");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Além do normal, seus inimigos sofrem –1d20 em testes de ataque contra você.",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Além do normal, você apura seus sentidos para perceber perigo. Você fica imune às condições surpreendido e desprevenido e recebe +10 em Defesa e Reflexos.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/fortalecimento_sensorial.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("você");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("nenhum");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Convocação Instantânea", () => {
  it("preenche alcance ilimitado, resistência e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("convocacao_instantanea");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Convocação Instantânea",
      elemento: "energia",
      circulo: 3,
      execucao: "padrao",
      alcance: "ilimitado",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 objeto de até 2 espaços",
      duracaoTipo: "instantanea",
      resistencia: "vontade",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/convocacao_instantanea.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("previamente preparado com o símbolo do ritual");
    expect(item!.descricao).toContain("ação de movimento para enviar o objeto de volta");
    expect(item!.descricao).not.toContain("lu gar");
    expect(item!.discente).toEqual({
      custoExtraPe: 4,
      descricao: "Muda o alvo para um objeto de até 10 espaços.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 9,
      descricao:
        "Muda o alvo para “1 recipiente Médio (como uma mala ou caixote), com itens que somem até 10 espaços” e a duração para “permanente”. Em vez do normal, você encanta o recipiente para mantê-lo escondido no Outro Lado. Você pode convocar o recipiente para um espaço livre adjacente, ou de volta para o esconderijo paranormal, com uma ação padrão. Para isso, você deve ter em mãos uma miniatura do objeto, que funciona como um utensílio de categoria II. Quando conjura esta versão do ritual, você perde 1 PE permanentemente.",
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/convocacao_instantanea.png");
    expect(ritual.alcance).toBe("ilimitado");
    expect(ritual.alvo).toBe("1 objeto de até 2 espaços");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("anula");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Descarnar", () => {
  it("preenche dano dividido, resistência Fortitude e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("descarnar");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Descarnar",
      elemento: "sangue",
      circulo: 2,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "instantanea",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      expressaoDano: "6d8",
      simbolo: "/rituais/simbolos/descarnar.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("dano direto dividido entre corte e Sangue");
    expect(item!.descricao).toContain("dois sucessos seguidos");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Muda o dano direto para 10d8 (metade corte, metade Sangue) e o dano da condição contínua para 4d8 de Sangue por turno.",
      circuloMinimo: 3,
      exigeAfinidade: false,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao:
        "Muda o alcance para pessoal (você) e a duração para sustentada (1 PE como ação livre no início de cada turno do conjurador para manter ativo, com no máximo um ritual sustentado por vez e encerramento se o conjurador morrer). Enquanto ativo, os ataques corpo a corpo do conjurador recebem +4d8 de dano de Sangue adicional e aplicam automaticamente a condição contínua Hemorragia no nível básico (2d8 de Sangue por turno, com teste de Fortitude no início de cada turno do alvo e encerramento após 2 sucessos seguidos).",
      circuloMinimo: 3,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/descarnar.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("6d8");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Flagelo de Sangue", () => {
  it("preenche toque, duração cena, dano 10d6 e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("flagelo_de_sangue");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Flagelo de Sangue",
      elemento: "sangue",
      circulo: 2,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "cena",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      expressaoDano: "10d6",
      simbolo: "/rituais/simbolos/flagelo_de_sangue.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("marca escarificada");
    expect(item!.descricao).toContain("ordem");
    expect(item!.descricao).toContain("10d6 pontos de dano de Sangue");
    expect(item!.descricao).toContain("enjoado");
    expect(item!.descricao).toContain("reduz o dano à metade");
    expect(item!.descricao).toContain("dois turnos seguidos");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao: "Muda o alvo para “1 ser (exceto criaturas de Sangue)”.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao: "Como Discente, e muda a duração para “1 dia”.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/flagelo_de_sangue.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("10d6");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Hemofagia", () => {
  it("preenche toque, duração instantânea, dano 6d6 e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("hemofagia");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Hemofagia",
      elemento: "sangue",
      circulo: 2,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "instantanea",
      resistencia: "fortitude",
      efeitoResistencia: "reduz_metade",
      expressaoDano: "6d6",
      simbolo: "/rituais/simbolos/hemofagia.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("drena parte de sua energia vital");
    expect(item!.descricao).toContain("6d6 pontos de dano de Sangue");
    expect(item!.descricao).toContain("recuperando PV iguais à metade");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Muda a resistência para “nenhuma”. Como parte da execução da habilidade, você realiza um ataque corpo a corpo contra o alvo. Se acertar, soma o dano do ataque ao dano da habilidade e recupera PV iguais à metade do dano total causado.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao:
        "Muda o alcance para “pessoal”, o alvo para “você” e a duração para “cena”. Em vez do efeito normal, a cada rodada você pode gastar uma ação padrão para tocar 1 ser e causar 4d6 pontos de dano de Sangue, recuperando PV iguais à metade do dano causado.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/hemofagia.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("reduz_metade");
    expect(ritual.expressaoDano).toBe("6d6");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Detecção de Ameaças", () => {
  it("preenche área de esfera 18m, duração cena e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("deteccao_de_ameacas");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Detecção de Ameaças",
      elemento: "conhecimento",
      circulo: 2,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "area",
      formatoArea: "esfera",
      alvoAreaEfeito: "esfera de 18m de raio",
      duracaoTipo: "cena",
      simbolo: "/rituais/simbolos/deteccao_de_ameacas.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("percepção aguçada");
    expect(item!.descricao).toContain("teste de Percepção (DT 20)");
    expect(item!.descricao).toContain("direção e distância do perigo");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Além do normal, você não fica desprevenido contra perigos detectados e recebe +5 em testes de resistência contra armadilhas.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda a duração para “1 dia” e concede os mesmos benefícios de discente.",
      circuloMinimo: 4,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/deteccao_de_ameacas.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("area");
    expect(ritual.formatoArea).toBe("esfera");
    expect(ritual.areaDetalhe).toBe("esfera de 18m de raio");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Esconder dos Olhos", () => {
  it("preenche execução livre, duração 1 rodada e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("esconder_dos_olhos");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Esconder dos Olhos",
      elemento: "conhecimento",
      circulo: 2,
      execucao: "livre",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "você",
      duracaoTipo: "definida",
      duracaoDetalhe: "1 rodada",
      resistencia: "fortitude",
      efeitoResistencia: "nenhum",
      simbolo: "/rituais/simbolos/esconder_dos_olhos.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("invisível");
    expect(item!.descricao).toContain("camuflagem total");
    expect(item!.descricao).toContain("+15 em testes de Furtividade");
    expect(item!.descricao).toContain("desprevenidos");
    expect(item!.descricao).toContain("habilidade hostil");
    expect(item!.descricao).toContain("objetos livres");
    expect(item!.descricao).toContain("dano indiretamente");
    expect(item!.descricao).toContain("Luz transportada");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao:
        "Muda a duração para “sustentada”. Em vez do normal, você gera uma esfera de invisibilidade. Você e todos os aliados a até 3m de você se tornam invisíveis, como no efeito normal do ritual (ainda ficam visíveis caso façam uma ação hostil). A esfera se move junto com você; qualquer coisa que saia da esfera fica visível.",
      circuloMinimo: 3,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao:
        "Muda a execução para “ação padrão”, o alcance para “toque”, o alvo para “1 ser” e a duração para “sustentada”. O efeito não é dissipado caso o alvo faça um ataque ou ação hostil.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/esconder_dos_olhos.png");
    expect(ritual.execucao).toBe("livre");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("você");
    expect(ritual.duracaoTipo).toBe("definida");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("nenhum");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Dissipar Ritual", () => {
  it("preenche alcance médio, área de 3m e cancelamento de rituais ativos", () => {
    const item = obterRitualCatalogoPorId("dissipar_ritual");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Dissipar Ritual",
      elemento: "medo",
      circulo: 3,
      execucao: "padrao",
      alcance: "medio",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser ou objeto, ou esfera com 3m de raio",
      duracaoTipo: "instantanea",
      resistencia: "vontade",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/dissipar_ritual.png",
      exigeComponentes: false,
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("teste de Ocultismo");
    expect(item!.descricao).toContain("rituais ativos");
    expect(item!.descricao).toContain("item amaldiçoado");
    expect(item!.descricao).toContain("teste de Vontade");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/dissipar_ritual.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("medio");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser ou objeto, ou esfera com 3m de raio");
    expect(ritual.duracaoTipo).toBe("instantanea");
  });
});
describe("catálogo de rituais — Dissonância Acústica", () => {
  it("preenche área de esfera 6m, duração sustentada e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("dissonancia_acustica");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Dissonância Acústica",
      elemento: "energia",
      circulo: 2,
      execucao: "padrao",
      alcance: "medio",
      tipoEfeito: "area",
      formatoArea: "esfera",
      alvoAreaEfeito: "esfera com 6m de raio",
      duracaoTipo: "sustentada",
      simbolo: "/rituais/simbolos/dissonancia_acustica.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("vibração do ar");
    expect(item!.descricao).toContain("surdos");
    expect(item!.descricao).toContain("conjurem rituais");
    expect(item!.discente).toEqual({
      custoExtraPe: 1,
      descricao:
        "Muda a área para “alvo: 1 objeto”. Em vez do normal, o alvo emana uma área de silêncio com 3m de raio. Se conjurar o ritual num objeto de um ser involuntário, ele tem direito a um teste de Vontade para anulá-lo.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 3,
      descricao:
        "Muda a duração para cena. Em vez do normal, nenhum som pode deixar a área, mas seres dentro da área podem falar, ouvir e conjurar rituais normalmente.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/dissonancia_acustica.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("medio");
    expect(ritual.tipoEfeito).toBe("area");
    expect(ritual.formatoArea).toBe("esfera");
    expect(ritual.areaDetalhe).toBe("esfera com 6m de raio");
    expect(ritual.duracaoTipo).toBe("sustentada");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Embaralhar", () => {
  it("preenche alcance pessoal, duração cena e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("embaralhar");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Embaralhar",
      elemento: "energia",
      circulo: 1,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "você",
      duracaoTipo: "cena",
      resistencia: "fortitude",
      efeitoResistencia: "nenhum",
      simbolo: "/rituais/simbolos/embaralhar.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("três cópias ilusórias");
    expect(item!.descricao).toContain("hologramas");
    expect(item!.descricao).toContain("+6 na Defesa");
    expect(item!.descricao).toContain("uma das imagens desaparece");
    expect(item!.descricao).toContain("diminui em 2");
    expect(item!.descricao).toContain("invisível");
    expect(item!.descricao).toContain("penalidades normais");
    expect(item!.discente).toEqual({
      custoExtraPe: 2,
      descricao:
        "Muda o número de cópias para 5 (e o bônus na Defesa para +10).",
      circuloMinimo: 2,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o número de cópias para 8 (e o bônus na Defesa para +16). Além do normal, toda vez que uma cópia é destruída, emite um clarão de luz. O ser que destruiu a cópia fica ofuscado por uma rodada.",
      circuloMinimo: 3,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/embaralhar.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("você");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("nenhum");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Eco Espiral", () => {
  it("preenche alcance curto, duração 2 rodadas e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("eco_espiral");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Eco Espiral",
      elemento: "morte",
      circulo: 2,
      execucao: "padrao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser",
      duracaoTipo: "definida",
      resistencia: "fortitude",
      efeitoResistencia: "reduz_metade",
      simbolo: "/rituais/simbolos/eco_espiral.png",
    });
    expect(item!.duracaoDetalhe).toBe("2 rodadas");
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("cópia do alvo feita de cinzas");
    expect(item!.descricao).toContain("ação padrão para se concentrar");
    expect(item!.descricao).toContain("ação padrão para descarregá-lo");
    expect(item!.descricao).toContain("dano de Morte");
    expect(item!.descricao).toContain("Fortitude reduz à metade");
    expect(item!.discente).toEqual({
      custoExtraPe: 3,
      descricao: "Muda o alvo para “até 5 seres”.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 7,
      descricao:
        "Muda a duração para “até 3 rodadas”, permitindo que você se concentre nas duas primeiras e descarregue na terceira.",
      circuloMinimo: 4,
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/eco_espiral.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser");
    expect(ritual.duracaoTipo).toBe("definida");
    expect(ritual.duracaoDetalhe).toBe("2 rodadas");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("reduz_metade");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Desacelerar Impacto", () => {
  it("preenche execução reação, duração definida e forma Verdadeira", () => {
    const item = obterRitualCatalogoPorId("desacelerar_impacto");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Desacelerar Impacto",
      elemento: "morte",
      circulo: 2,
      execucao: "reacao",
      alcance: "curto",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 ser ou objetos somando até 10 espaços",
      duracaoTipo: "definida",
      duracaoDetalhe: "até chegar ao solo ou cena, o que vier primeiro",
      simbolo: "/rituais/simbolos/desacelerar_impacto.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("18m por rodada");
    expect(item!.descricao).toContain("metade do dano normal");
    expect(item!.descricao).toContain("mergulho rasante de um atacante voador");
    expect(item!.descricao).not.toContain("re duzida");
    expect(item!.descricao).not.toContain("mer gulho");
    expect(item!.discente).toBeUndefined();
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 3,
      descricao:
        "Aumenta o total de alvos para seres ou objetos somando até 100 espaços.",
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/desacelerar_impacto.png");
    expect(ritual.execucao).toBe("reacao");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 ser ou objetos somando até 10 espaços");
    expect(ritual.duracaoTipo).toBe("definida");
    expect(ritual.duracaoDetalhe).toBe("até chegar ao solo ou cena, o que vier primeiro");
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Deflagração de Energia", () => {
  it("preenche execução completa, área de explosão e resistência Fortitude parcial", () => {
    const item = obterRitualCatalogoPorId("deflagracao_de_energia");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Deflagração de Energia",
      elemento: "energia",
      circulo: 4,
      execucao: "completa",
      alcance: "pessoal",
      tipoEfeito: "area",
      formatoArea: "esfera",
      alvoAreaEfeito: "explosão de 15m de raio",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      expressaoDano: "3d10x10",
      simbolo: "/rituais/simbolos/deflagracao_de_energia.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("3d10x10 pontos de dano de Energia");
    expect(item!.descricao).toContain("1d4 rodadas");
    expect(item!.descricao).not.toContain("pes soal");
    expect(item!.descricao).not.toContain("tecno lógicos");
    expect(item!.descricao).not.toContain("te s te");
    expect(item!.discente).toBeUndefined();
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao: "Afeta apenas alvos à sua escolha.",
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/deflagracao_de_energia.png");
    expect(ritual.execucao).toBe("completa");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("area");
    expect(ritual.formatoArea).toBe("esfera");
    expect(ritual.areaDetalhe).toBe("explosão de 15m de raio");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("3d10x10");
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Convocar o Algoz", () => {
  it("preenche alcance curto com detalhe, duração sustentada e expressão de dano", () => {
    const item = obterRitualCatalogoPorId("convocar_o_algoz");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Convocar o Algoz",
      elemento: "morte",
      circulo: 4,
      execucao: "padrao",
      alcance: "curto",
      alcanceDetalhe: "1,5m",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "sustentada",
      resistencia: "vontade",
      efeitoResistencia: "parcial",
      expressaoDano: "6d6",
      simbolo: "/rituais/simbolos/convocar_o_algoz.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("vulto sombrio");
    expect(item!.descricao).toContain("teste de Fortitude");
    expect(item!.descricao).toContain("6d6 pontos de dano de Morte");
    expect(item!.descricao).not.toContain("anula");
    expect(item!.discente).toBeUndefined();
    expect(item!.verdadeira).toBeUndefined();

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/convocar_o_algoz.png");
    expect(ritual.alcance).toBe("curto");
    expect(ritual.alcanceDetalhe).toBe("1,5m");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("sustentada");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("6d6");
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toBeUndefined();
  });
});
describe("catálogo de rituais — Distorção Temporal", () => {
  it("preenche alcance pessoal, duração definida 3 rodadas e bolsão temporal", () => {
    const item = obterRitualCatalogoPorId("distorcao_temporal");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Distorção Temporal",
      elemento: "morte",
      circulo: 4,
      execucao: "padrao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "Você",
      duracaoTipo: "definida",
      simbolo: "/rituais/simbolos/distorcao_temporal.png",
    });
    expect(item!.duracaoDetalhe).toBe("3 rodadas");
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("fluxo de tempo");
    expect(item!.descricao).toContain("3 rodadas");
    expect(item!.descricao).toContain("bolsão temporal");
    expect(item!.descricao).toContain("não pode se deslocar");
    expect(item!.descricao).toContain("efeitos contínuos não o afetam");

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/distorcao_temporal.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("Você");
    expect(ritual.duracaoTipo).toBe("definida");
    expect(ritual.duracaoDetalhe).toBe("3 rodadas");
  });
});

describe("catálogo de rituais — Fim Inevitável", () => {
  it("preenche alcance extremo, área e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("fim_inevitavel");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Fim Inevitável",
      elemento: "morte",
      circulo: 4,
      execucao: "completa",
      alcance: "extremo",
      tipoEfeito: "area",
      formatoArea: "esfera",
      alvoAreaEfeito: "buraco negro com 1,5m de diâmetro",
      duracaoTipo: "definida",
      duracaoDetalhe: "4 rodadas",
      resistencia: "fortitude",
      efeitoResistencia: "parcial",
      expressaoDano: "100",
      simbolo: "/rituais/simbolos/fim_inevitavel.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("vácuo em um espaço desocupado");
    expect(item!.descricao).toContain("90m do vácuo");
    expect(item!.descricao).toContain("teste de Fortitude");
    expect(item!.descricao).toContain("puxados 30m");
    expect(item!.descricao).toContain("ação de movimento");
    expect(item!.descricao).toContain("+5 em seus testes de resistência");
    expect(item!.descricao).toContain("100 pontos de dano de Morte");
    expect(item!.discente).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda a duração para “5 rodadas” e o efeito para que você não seja afetado.",
      exigeAfinidade: true,
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 10,
      descricao:
        "Muda a duração para “6 rodadas” e o efeito para que seres escolhidos dentro do alcance não sejam afetados.",
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/fim_inevitavel.png");
    expect(ritual.execucao).toBe("completa");
    expect(ritual.alcance).toBe("extremo");
    expect(ritual.tipoEfeito).toBe("area");
    expect(ritual.areaDetalhe).toBe("buraco negro com 1,5m de diâmetro");
    expect(ritual.duracaoTipo).toBe("definida");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.expressaoDano).toBe("100");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});

describe("catálogo de rituais — Controle Mental", () => {
  it("preenche alvo, duração sustentada, resistência e formas Discente e Verdadeira", () => {
    const item = obterRitualCatalogoPorId("controle_mental");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      nome: "Controle Mental",
      elemento: "conhecimento",
      circulo: 4,
      execucao: "padrao",
      alcance: "medio",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa ou animal",
      duracaoTipo: "sustentada",
      resistencia: "vontade",
      efeitoResistencia: "parcial",
      simbolo: "/rituais/simbolos/controle_mental.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("exceto ordens suicidas");
    expect(item!.descricao).toContain("pasmos por 1 rodada");
    expect(item!.discente).toEqual({
      custoExtraPe: 5,
      descricao: "Muda o alvo para até cinco pessoas ou animais.",
    });
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 10,
      descricao: "Muda o alvo para até dez pessoas ou animais.",
      exigeAfinidade: true,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/controle_mental.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("medio");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 pessoa ou animal");
    expect(ritual.duracaoTipo).toBe("sustentada");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("parcial");
    expect(ritual.discente).toEqual(item!.discente);
    expect(ritual.verdadeira).toEqual(item!.verdadeira);
  });
});
describe("catálogo de rituais — Medo do 4º círculo", () => {
  it("exige as cinco trilhas de Ocultista", () => {
    const medo4 = CATALOGO_RITUAIS.filter(
      (ritual) => ritual.circulo === 4 && ritual.elemento === "medo"
    );

    expect(medo4).toHaveLength(5);
    expect(
      Object.fromEntries(
        medo4.map((ritual) => [ritual.id, ritual.requisitoTrilha])
      )
    ).toEqual({
      canalizar_o_medo: "Conduíte",
      conhecendo_o_medo: "Graduado",
      lamina_do_medo: "Lâmina Paranormal",
      medo_tangivel: "Flagelador",
      presenca_do_medo: "Intuitivo",
    });
    expect(medo4.every((ritual) => ritual.exigeComponentes === false)).toBe(true);
  });

  it("não exige trilha nos demais rituais de Medo", () => {
    const outrosMedo = CATALOGO_RITUAIS.filter(
      (ritual) => ritual.elemento === "medo" && ritual.circulo !== 4
    );

    expect(outrosMedo).toHaveLength(4);
    expect(outrosMedo.every((ritual) => ritual.requisitoTrilha === undefined)).toBe(
      true
    );
  });
});
describe("catálogo de rituais — busca e filtros", () => {
  it("busca sem acentos e sem diferenciar maiúsculas", () => {
    expect(filtrarCatalogoRituais({ busca: "ancora" }).map((r) => r.id)).toContain(
      "ancora_temporal"
    );
    expect(filtrarCatalogoRituais({ busca: "ÂNCORA" }).map((r) => r.id)).toContain(
      "ancora_temporal"
    );
    expect(filtrarCatalogoRituais({ busca: "cineraria" }).map((r) => r.id)).toEqual([
      "cineraria",
    ]);
    const comAmaldicoar = filtrarCatalogoRituais({ busca: "amaldicoar" }).map(
      (r) => r.id
    );
    expect(comAmaldicoar).toHaveLength(5);
    expect(comAmaldicoar.filter((id) => id.startsWith("amaldicoar_arma_"))).toHaveLength(
      4
    );
    expect(comAmaldicoar).toContain("amaldicoar_tecnologia");
    expect(
      filtrarCatalogoRituais({ busca: "conduite" }).map((r) => r.id)
    ).toEqual(["canalizar_o_medo"]);
  });

  it("combina elemento, círculo e completude", () => {
    expect(filtrarCatalogoRituais({ elemento: "medo" })).toHaveLength(9);
    expect(filtrarCatalogoRituais({ circulo: 2 })).toHaveLength(22);
    expect(
      filtrarCatalogoRituais({ elemento: "sangue", circulo: 1 })
    ).toHaveLength(7);
    expect(
      filtrarCatalogoRituais({ apenasCompletos: true }).map((r) => r.id)
    ).toEqual([
      "amaldicoar_arma_conhecimento",
      "compreensao_paranormal",
      "enfeiticar",
      "amaldicoar_arma_energia",
      "amaldicoar_tecnologia",
      "coincidencia_forcada",
      "eletrocussao",
      "embaralhar",
      "amaldicoar_arma_morte",
      "cicatrizacao",
      "consumir_manancial",
      "decadencia",
      "definhar",
      "espirais_da_perdicao",
      "amaldicoar_arma_sangue",
      "arma_atroz",
      "armadura_de_sangue",
      "corpo_adaptado",
      "distorcer_aparencia",
      "fortalecimento_sensorial",
      "cineraria",
      "aprimorar_mente",
      "deteccao_de_ameacas",
      "esconder_dos_olhos",
      "chamas_do_caos",
      "contencao_fantasmagorica",
      "dissonancia_acustica",
      "desacelerar_impacto",
      "eco_espiral",
      "aprimorar_fisico",
      "descarnar",
      "flagelo_de_sangue",
      "hemofagia",
      "alterar_memoria",
      "contato_paranormal",
      "convocacao_instantanea",
      "ancora_temporal",
      "ferver_sangue",
      "forma_monstruosa",
      "dissipar_ritual",
      "controle_mental",
      "alterar_destino",
      "deflagracao_de_energia",
      "convocar_o_algoz",
      "distorcao_temporal",
      "fim_inevitavel",
      "capturar_o_coracao",
      "canalizar_o_medo",
      "conhecendo_o_medo"]);
    expect(
      filtrarCatalogoRituais({ busca: "inexistente", circulo: 4 })
    ).toHaveLength(0);
  });

  it("marca como incompleto enquanto a descrição estiver vazia", () => {
    const encontrado = CATALOGO_RITUAIS.find(
      (ritual) => !ritualCatalogoEstaCompleto(ritual)
    );
    expect(encontrado).toBeDefined();
    const incompleto = encontrado!;
    expect(ritualCatalogoEstaCompleto(incompleto)).toBe(false);
    expect(
      ritualCatalogoEstaCompleto({
        ...incompleto,
        descricao: "   ",
      })
    ).toBe(false);
    expect(
      ritualCatalogoEstaCompleto({
        ...incompleto,
        descricao: "Efeito completo.",
      })
    ).toBe(true);
  });
});
describe("catálogo de rituais — conversão para a ficha", () => {
  it("converte as 85 entradas em rituais válidos e com id único", () => {
    const convertidos = CATALOGO_RITUAIS.map((ritual) =>
      converterCatalogoParaRitualFicha(ritual)
    );

    expect(convertidos).toHaveLength(85);
    expect(new Set(convertidos.map((ritual) => ritual.id)).size).toBe(85);

    for (const [indice, ritual] of convertidos.entries()) {
      const item = CATALOGO_RITUAIS[indice];
      expect(() => ritualSchema.parse(ritual)).not.toThrow();
      expect(ritual.nome).toBe(item.nome);
      expect(ritual.elemento).toBe(item.elemento);
      expect(ritual.circulo).toBe(item.circulo);
      expect(ritual.custoPe).toBe(CUSTO_PE_POR_CIRCULO[item.circulo]);
      expect(ritual.catalogoId).toBe(item.id);
      expect(ritual.origemAprendizado).toBe("aprender_ritual");
      expect(ritual.descricao).toBe(item.descricao ?? item.resumo);
      expect(ritual.exigeComponentes).toBe(item.elemento !== "medo");
      if (!item.descricao) {
        expect(ritual.execucao).toBeUndefined();
        expect(ritual.alcance).toBeUndefined();
        expect(ritual.periciaResistencia).toBeUndefined();
      }
    }
  });

  it("preenche Alterar Destino com descrição, parâmetros e forma Verdadeira", () => {
    const item = obterRitualCatalogoPorId("alterar_destino");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      elemento: "energia",
      circulo: 4,
      execucao: "reacao",
      alcance: "pessoal",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "Você",
      duracaoTipo: "instantanea",
      simbolo: "/rituais/simbolos/alterar_destino.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("+15 em um teste de resistência");
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 5,
      descricao:
        "Muda o alcance para curto e o alvo para um aliado à sua escolha.",
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/alterar_destino.png");
    expect(ritual.execucao).toBe("reacao");
    expect(ritual.alcance).toBe("pessoal");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("Você");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.verdadeira?.custoExtraPe).toBe(5);
  });

  it("preenche Alterar Memória com descrição, parâmetros e forma Verdadeira", () => {
    const item = obterRitualCatalogoPorId("alterar_memoria");
    expect(item).toBeDefined();
    expect(item!).toMatchObject({
      elemento: "conhecimento",
      circulo: 3,
      execucao: "padrao",
      alcance: "toque",
      tipoEfeito: "alvo",
      alvoAreaEfeito: "1 pessoa",
      duracaoTipo: "instantanea",
      resistencia: "vontade",
      efeitoResistencia: "anula",
      simbolo: "/rituais/simbolos/alterar_memoria.png",
    });
    expect(ritualCatalogoEstaCompleto(item!)).toBe(true);
    expect(item!.descricao).toContain("memórias de até uma hora atrás");
    expect(item!.descricao).toContain("recupera suas memórias após 1d4 dias");
    expect(item!.verdadeira).toEqual({
      custoExtraPe: 4,
      descricao: "Você pode alterar ou apagar memórias de até 24 horas atrás.",
      circuloMinimo: 4,
    });

    const ritual = converterCatalogoParaRitualFicha(item!);
    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.descricao).toBe(item!.descricao);
    expect(ritual.simbolo).toBe("/rituais/simbolos/alterar_memoria.png");
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("toque");
    expect(ritual.tipoEfeito).toBe("alvo");
    expect(ritual.alvo).toBe("1 pessoa");
    expect(ritual.duracaoTipo).toBe("instantanea");
    expect(ritual.periciaResistencia).toBe("vontade");
    expect(ritual.efeitoResistencia).toBe("anula");
    expect(ritual.verdadeira?.custoExtraPe).toBe(4);
    expect(ritual.verdadeira?.circuloMinimo).toBe(4);
  });

  it("respeita a origem escolhida e não inventa campos mecânicos", () => {
    const item = CATALOGO_RITUAIS.find((ritual) => !ritualCatalogoEstaCompleto(ritual));
    expect(item).toBeDefined();

    const ritual = converterCatalogoParaRitualFicha(item!, "classe");
    expect(ritual.origemAprendizado).toBe("classe");
    expect(ritual.tipoEfeito).toBeUndefined();
    expect(ritual.duracaoTipo).toBeUndefined();
    expect(ritual.discente).toBeUndefined();
    expect(ritual.verdadeira).toBeUndefined();
    expect(ritual.simbolo).toBeUndefined();
  });

  it("preserva todos os campos opcionais quando preenchidos", () => {
    const completo: RitualCatalogo = {
      id: "ritual_completo_teste",
      nome: "Ritual Completo",
      elemento: "sangue",
      circulo: 3,
      resumo: "Resumo curto.",
      requisitoTrilha: "Trilha de Teste",
      referencia: "Material do usuário, p. 1",
      simbolo: "/rituais/simbolos/ritual_completo_teste.png",
      execucao: "padrao",
      alcance: "medio",
      tipoEfeito: "area",
      formatoArea: "esfera",
      alvoAreaEfeito: "Esfera de 6m",
      duracaoTipo: "cena",
      duracaoDetalhe: "Até o fim da cena",
      resistencia: "fortitude",
      efeitoResistencia: "reduz_metade",
      exigeComponentes: true,
      permiteRedirecionar: true,
      expressaoDano: "2d6",
      descricao: "Efeito completo e fictício para o teste.",
      discente: {
        custoExtraPe: 2,
        descricao: "Versão discente fictícia.",
        circuloMinimo: 3,
        exigeAfinidade: false,
      },
      verdadeira: {
        custoExtraPe: 5,
        descricao: "Versão verdadeira fictícia.",
        circuloMinimo: 4,
      },
    };

    const ritual = converterCatalogoParaRitualFicha(completo, "outro");

    expect(() => ritualSchema.parse(ritual)).not.toThrow();
    expect(ritual.referenciaPagina).toBe(completo.referencia);
    expect(ritual.simbolo).toBe(completo.simbolo);
    expect(ritual.execucao).toBe("padrao");
    expect(ritual.alcance).toBe("medio");
    expect(ritual.tipoEfeito).toBe("area");
    expect(ritual.formatoArea).toBe("esfera");
    expect(ritual.areaDetalhe).toBe("Esfera de 6m");
    expect(ritual.duracaoTipo).toBe("cena");
    expect(ritual.duracaoDetalhe).toBe("Até o fim da cena");
    expect(ritual.periciaResistencia).toBe("fortitude");
    expect(ritual.efeitoResistencia).toBe("reduz_metade");
    expect(ritual.exigeComponentes).toBe(true);
    expect(ritual.permiteRedirecionar).toBe(true);
    expect(ritual.expressaoDano).toBe("2d6");
    expect(ritual.discente).toEqual(completo.discente);
    expect(ritual.verdadeira).toEqual(completo.verdadeira);
  });
});
describe("catálogo de rituais — retrocompatibilidade 1.0.0", () => {
  it("mantém a versão 1.0.0 e aceita ficha antiga sem catalogoId/simbolo", () => {
    const base = criarExemploFichaPadrao();
    const legado = {
      id: "ritual-legado",
      nome: "Ritual Legado",
      elemento: "generico",
      custoPe: 1,
      descricao: "Ritual criado antes do catálogo.",
      referenciaPagina: null,
    };

    const resultado = fichaSchema.parse({
      ...base,
      versaoSchema: "1.0.0",
      rituais: [legado],
    });

    expect(resultado.versaoSchema).toBe("1.0.0");
    expect(resultado.rituais).toHaveLength(1);
    expect(resultado.rituais[0].catalogoId).toBeUndefined();
    expect(resultado.rituais[0].simbolo).toBeUndefined();
  });

  it("aceita caminhos/URLs https seguros e rejeita esquemas perigosos", () => {
    expect(simboloRitualSchema.safeParse("/rituais/simbolos/arma_atroz.png").success).toBe(
      true
    );
    expect(
      simboloRitualSchema.safeParse("https://exemplo.com/simbolo.png").success
    ).toBe(true);
    expect(simboloRitualSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(simboloRitualSchema.safeParse("data:image/png;base64,AAAA").success).toBe(
      false
    );
    expect(simboloRitualSchema.safeParse("//evil.example/simbolo.png").success).toBe(
      false
    );
    expect(simboloRitualSchema.safeParse("http://exemplo.com/simbolo.png").success).toBe(
      false
    );
    expect(simboloRitualSchema.safeParse("").success).toBe(false);
  });
});
