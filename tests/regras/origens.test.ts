import { describe, expect, it } from "vitest";

import { calcularBasesClasse } from "@/lib/regras/classes";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import {
  bonusDefesaOrigem,
  bonusLimitePePorTurnoOrigem,
  bonusPeOrigem,
  buscarOrigemPorId,
  criarHabilidadeOrigem,
  descreverBonusOrigem,
  habilidadesComOrigem,
  ID_ORIGEM_PERSONALIZADA,
  ORIGENS_OP_1E,
  resistenciaMentalOrigem,
  resolverOrigemPor2d20,
  rolagemAuxiliarOrigem,
  rolar2d20,
  sortearOrigem2d20,
} from "@/lib/regras/origens";
import { criarRngSequencia } from "@/lib/regras/rng";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { ChaveClasse } from "@/lib/dados/classes";
import type { Ficha } from "@/schemas/ficha";

const ATRIBUTOS_ZERO = { agi: 0, for: 0, int: 0, pre: 0, vig: 0 };

/** Vitais sem Transcender (isola o efeito da Origem). */
function vitaisComOrigem(
  origemId: string | null | undefined,
  opcoes: { classe?: ChaveClasse; nex?: number } = {}
) {
  return calcularVitaisMaximos({
    classe: opcoes.classe ?? "combatente",
    atributos: ATRIBUTOS_ZERO,
    nex: opcoes.nex ?? 5,
    niveisTranscender: [],
    origemId,
  });
}

/** Ficha pronta da edição padrão (`op-1e`), sem Transcender para simplificar. */
function fichaComOrigem(origemId: string, extra: Partial<Ficha> = {}): Ficha {
  const base = criarExemploFichaPadrao();
  return {
    ...base,
    ...extra,
    progressao: { ...base.progressao, nex: 5, passo: 1, g: 0, niveisTranscender: [], origemId },
  };
}

const NOMES_OFICIAIS = [
  "Acadêmico",
  "Agente de Saúde",
  "Amnésico",
  "Artista",
  "Atleta",
  "Chef",
  "Criminoso",
  "Cultista Arrependido",
  "Desgarrado",
  "Engenheiro",
  "Executivo",
  "Investigador",
  "Lutador",
  "Magnata",
  "Mercenário",
  "Militar",
  "Operário",
  "Policial",
  "Religioso",
  "Servidor Público",
  "Teórico da Conspiração",
  "TI",
  "Trabalhador Rural",
  "Trambiqueiro",
  "Universitário",
  "Vítima",
];

describe("origens — catálogo", () => {
  it("traz exatamente as 26 origens da base, na ordem da tabela", () => {
    expect(ORIGENS_OP_1E).toHaveLength(26);
    expect(ORIGENS_OP_1E.map((origem) => origem.nome)).toEqual(NOMES_OFICIAIS);
  });

  it("usa ids únicos em snake_case, sem acento", () => {
    const ids = ORIGENS_OP_1E.map((origem) => origem.id);
    expect(new Set(ids).size).toBe(26);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9_]+$/);
    }
  });

  it("aponta referência de página entre 16 e 21", () => {
    for (const origem of ORIGENS_OP_1E) {
      expect(origem.referenciaPagina).toMatch(/^p\. (1[6-9]|2[01])(–(1[6-9]|2[01]))?$/);
      expect(origem.descricaoCurta.trim().length).toBeGreaterThan(10);
      expect(origem.poder.nome.trim().length).toBeGreaterThan(0);
    }
  });

  it("mantém o histórico em frases completas e sem mecânica repetida", () => {
    const comHistorico = ORIGENS_OP_1E.filter((origem) => origem.descricaoLonga);

    // As origens já trabalhadas no palco têm histórico; as demais seguem na curta.
    expect(comHistorico.map((origem) => origem.id)).toEqual(
      expect.arrayContaining(["academico", "agente_de_saude"])
    );

    for (const origem of comHistorico) {
      const texto = origem.descricaoLonga ?? "";

      expect(texto.trim().length, `${origem.id}: histórico curto demais`).toBeGreaterThan(150);
      // Perícias e poder já aparecem em separado no palco: não repetir aqui.
      expect(texto, `${origem.id}: histórico repetiu a mecânica`).not.toMatch(/Perícias treinadas/i);
      expect(texto, `${origem.id}: histórico igual à linha curta`).not.toBe(origem.descricaoCurta);
      // Sem marcação, sem quebra de linha e com pontuação final.
      expect(texto).not.toMatch(/[<>\n]/);
      expect(texto.trimEnd()).toMatch(/[.!?]$/);
      // Português: acentuação presente.
      expect(texto).toMatch(/[áàâãéêíóôõúç]/i);
    }
  });

  it("traz 2 perícias por origem, exceto o Amnésico (escolha livre)", () => {
    for (const origem of ORIGENS_OP_1E) {
      if (origem.id === "amnesico") {
        expect(origem.pericias).toEqual([]);
        expect(origem.escolhaLivrePericias).toBe(true);
        continue;
      }
      expect(origem.pericias).toHaveLength(2);
      expect(new Set(origem.pericias).size).toBe(2);
      expect(origem.escolhaLivrePericias).toBe(false);
    }
  });

  it("registra a especialização do Chef em Profissão (Cozinheiro)", () => {
    const chef = buscarOrigemPorId("chef");
    expect(chef?.pericias).toContain("profissao");
    expect(chef?.detalhePericias?.profissao).toBe("Cozinheiro");
  });
});

describe("origens — tabela de 2d20", () => {
  it("cobre 2 a 40 de forma contínua e sem sobreposição", () => {
    const ordenadas = [...ORIGENS_OP_1E].sort((a, b) => a.faixa2d20[0] - b.faixa2d20[0]);

    expect(ordenadas[0].faixa2d20[0]).toBe(2);
    expect(ordenadas[ordenadas.length - 1].faixa2d20[1]).toBe(40);

    for (let indice = 1; indice < ordenadas.length; indice += 1) {
      const anterior = ordenadas[indice - 1];
      const atual = ordenadas[indice];
      expect(anterior.faixa2d20[1]).toBeLessThan(atual.faixa2d20[0]);
      expect(atual.faixa2d20[0]).toBe(anterior.faixa2d20[1] + 1);
    }
  });

  it("responde exatamente uma origem para cada resultado de 2 a 40", () => {
    for (let valor = 2; valor <= 40; valor += 1) {
      const encontradas = ORIGENS_OP_1E.filter(
        (origem) => valor >= origem.faixa2d20[0] && valor <= origem.faixa2d20[1]
      );
      expect(encontradas).toHaveLength(1);
      expect(sortearOrigem2d20(valor)?.id).toBe(encontradas[0].id);
    }
  });

  it("respeita os extremos e os pontos de virada conhecidos", () => {
    expect(sortearOrigem2d20(2)?.id).toBe("academico");
    expect(sortearOrigem2d20(8)?.id).toBe("academico");
    expect(sortearOrigem2d20(9)?.id).toBe("agente_de_saude");
    expect(sortearOrigem2d20(11)?.id).toBe("amnesico");
    expect(sortearOrigem2d20(40)?.id).toBe("vitima");
    expect(sortearOrigem2d20(39)?.id).toBe("vitima");
  });

  it("sorteia com o RNG injetado (2d20 somados)", () => {
    expect(sortearOrigem2d20(undefined, criarRngSequencia([1, 1]))?.id).toBe("academico");
    // 11 + 12 = 23 → Investigador (22–23).
    expect(sortearOrigem2d20(undefined, criarRngSequencia([11, 12]))?.id).toBe("investigador");
    expect(sortearOrigem2d20(undefined, criarRngSequencia([20, 20]))?.id).toBe("vitima");
  });

  it("expõe o valor rolado separado da resolução (para o palco mostrar 2d20 → N)", () => {
    expect(rolar2d20(criarRngSequencia([3, 4]))).toBe(7);
    expect(rolar2d20(criarRngSequencia([20, 20]))).toBe(40);
    expect(resolverOrigemPor2d20(7)?.id).toBe("academico");
    expect(resolverOrigemPor2d20(23)?.id).toBe("investigador");
    expect(sortearOrigem2d20(23)?.id).toBe(resolverOrigemPor2d20(23)?.id);
  });

  it("recusa resultados fora de 2..40 com mensagem em PT-BR", () => {
    expect(() => sortearOrigem2d20(1)).toThrow(/2d20 inválido/);
    expect(() => sortearOrigem2d20(41)).toThrow(/2d20 inválido/);
    expect(() => sortearOrigem2d20(2.5)).toThrow(/2d20 inválido/);
    expect(() => resolverOrigemPor2d20(0)).toThrow(/2d20 inválido/);
  });

  it("não conhece ids vazios, homebrew ou desconhecidos", () => {
    expect(buscarOrigemPorId("")).toBeNull();
    expect(buscarOrigemPorId("   ")).toBeNull();
    expect(buscarOrigemPorId(undefined)).toBeNull();
    expect(buscarOrigemPorId(ID_ORIGEM_PERSONALIZADA)).toBeNull();
    expect(buscarOrigemPorId("origem_inventada")).toBeNull();
    expect(buscarOrigemPorId("desgarrado")?.nome).toBe("Desgarrado");
  });
});

describe("origens — bônus automáticos de vitais", () => {
  it("Desgarrado soma o passo ao PV máximo em NEX 5/35/99%", () => {
    for (const [nex, passo] of [
      [5, 1],
      [35, 7],
      [99, 20],
    ] as const) {
      const semOrigem = vitaisComOrigem(null, { nex });
      const comOrigem = vitaisComOrigem("desgarrado", { nex });

      expect(comOrigem.pv.calculado).toBe(semOrigem.pv.calculado + passo);
      expect(comOrigem.origem?.pv).toBe(passo);
      expect(comOrigem.origem?.pe).toBe(0);
      expect(comOrigem.origem?.sanidade).toBe(0);
      expect(comOrigem.pe.calculado).toBe(semOrigem.pe.calculado);
      expect(comOrigem.sanidade.calculado).toBe(semOrigem.sanidade.calculado);
    }
  });

  it("Vítima soma o passo à Sanidade máxima em NEX 5/35/99%", () => {
    for (const [nex, passo] of [
      [5, 1],
      [35, 7],
      [99, 20],
    ] as const) {
      const semOrigem = vitaisComOrigem(null, { nex });
      const comOrigem = vitaisComOrigem("vitima", { nex });

      expect(comOrigem.sanidade.calculado).toBe(semOrigem.sanidade.calculado + passo);
      expect(comOrigem.origem?.sanidade).toBe(passo);
      expect(comOrigem.pv.calculado).toBe(semOrigem.pv.calculado);
    }
  });

  it("Cultista Arrependido tira metade da Sanidade inicial da classe", () => {
    // Sanidade inicial: combatente 12, especialista 16, ocultista 20.
    const casos: Array<[ChaveClasse, number]> = [
      ["combatente", -6],
      ["especialista", -8],
      ["ocultista", -10],
    ];

    for (const [classe, desconto] of casos) {
      for (const nex of [5, 35]) {
        const semOrigem = vitaisComOrigem(null, { classe, nex });
        const comOrigem = vitaisComOrigem("cultista_arrependido", { classe, nex });

        expect(comOrigem.sanidade.calculado).toBe(semOrigem.sanidade.calculado + desconto);
        expect(comOrigem.origem?.sanidade).toBe(desconto);
        // PV/PE não são afetados; o ganho normal de níveis seguintes permanece.
        expect(comOrigem.pv.calculado).toBe(semOrigem.pv.calculado);
        expect(comOrigem.pe.calculado).toBe(semOrigem.pe.calculado);
      }
    }
  });

  it("Cultista Arrependido nunca deixa a Sanidade máxima negativa", () => {
    const vitais = calcularVitaisMaximos({
      classe: "ocultista",
      atributos: ATRIBUTOS_ZERO,
      nex: 5,
      niveisTranscender: [5, 10, 15, 20, 25, 30],
      origemId: "cultista_arrependido",
    });

    expect(vitais.sanidade.calculado).toBeGreaterThanOrEqual(0);
  });

  it("Universitário soma 1 PE e +1 a cada NEX ímpar (5/15/25/95)", () => {
    for (const [nex, passo, bonus] of [
      [5, 1, 1],
      [15, 3, 2],
      [25, 5, 3],
      [95, 19, 10],
    ] as const) {
      const semOrigem = vitaisComOrigem(null, { nex });
      const comOrigem = vitaisComOrigem("universitario", { nex });

      expect(comOrigem.pe.calculado).toBe(semOrigem.pe.calculado + bonus);
      expect(comOrigem.origem?.pe).toBe(bonus);
      expect(bonusPeOrigem("universitario", passo)).toBe(bonus);
      expect(bonusPeOrigem("desgarrado", passo)).toBe(0);
      expect(comOrigem.pv.calculado).toBe(semOrigem.pv.calculado);
      expect(comOrigem.sanidade.calculado).toBe(semOrigem.sanidade.calculado);
    }
  });

  it("origem vazia, homebrew ou desconhecida não altera nada", () => {
    const referencia = vitaisComOrigem(null, { nex: 35 });

    for (const origemId of ["", "   ", ID_ORIGEM_PERSONALIZADA, "minha_origem_caseira"]) {
      const vitais = vitaisComOrigem(origemId, { nex: 35 });
      expect(vitais.pv).toEqual(referencia.pv);
      expect(vitais.pe).toEqual(referencia.pe);
      expect(vitais.sanidade).toEqual(referencia.sanidade);
      expect(vitais.origem).toBeUndefined();
    }
  });

  it("respeita o override manual de máximo mesmo com bônus de origem", () => {
    const vitais = calcularVitaisMaximos({
      classe: "combatente",
      atributos: ATRIBUTOS_ZERO,
      nex: 35,
      niveisTranscender: [],
      origemId: "desgarrado",
      overrides: { pv: 99 },
    });

    expect(vitais.pv.calculado).toBe(calcularBasesClasse("combatente", ATRIBUTOS_ZERO, 35).pvBase + 7);
    expect(vitais.pv.maxEfetivo).toBe(99);
    expect(vitais.pv.sobrescrito).toBe(true);
  });
});

describe("origens — derivados na ficha", () => {
  it("Policial soma +2 na Defesa", () => {
    const semOrigem = calcularResumoDerivados(fichaComOrigem(""));
    const policial = calcularResumoDerivados(fichaComOrigem("policial"));

    expect(policial.defesa).toBe(semOrigem.defesa + 2);
    expect(policial.origem?.bonusDefesa).toBe(2);
    expect(bonusDefesaOrigem("policial")).toBe(2);
    expect(bonusDefesaOrigem("")).toBe(0);
  });

  it("Teórico da Conspiração expõe RD Mental = INT", () => {
    const ficha = fichaComOrigem("teorico_da_conspiracao", {
      ...criarExemploFichaPadrao(),
      atributos: { agi: 2, for: 1, int: 3, pre: 1, vig: 3 },
      progressao: { ...criarExemploFichaPadrao().progressao, nex: 5, passo: 1, g: 0, niveisTranscender: [], origemId: "teorico_da_conspiracao" },
    });
    const resumo = calcularResumoDerivados(ficha);

    expect(resumo.origem?.resistenciaMental).toBe(3);
    expect(resistenciaMentalOrigem("teorico_da_conspiracao", 3)).toBe(3);
    expect(resistenciaMentalOrigem("teorico_da_conspiracao", 0)).toBe(0);
    expect(resistenciaMentalOrigem("policial", 4)).toBeNull();
    // Sem origem o campo fica ausente, não zerado.
    expect(calcularResumoDerivados(fichaComOrigem("")).origem).toBeUndefined();
  });

  it("Universitário sobe o limite de PE/turno exibido sem mexer na DT de Rituais", () => {
    const base = criarExemploFichaPadrao();
    const nex99 = {
      ...base,
      classe: "ocultista" as const,
    };
    const progressao = { ...base.progressao, nex: 99, passo: 20, g: 19, niveisTranscender: [] };

    const universidade = recalcularFicha({
      ...nex99,
      progressao: { ...progressao, origemId: "universitario" },
    });
    const generica = recalcularFicha({
      ...nex99,
      progressao: { ...progressao, origemId: "" },
    });

    expect(generica.progressao.limitePePorTurno).toBe(20);
    expect(universidade.progressao.limitePePorTurno).toBe(21);
    expect(bonusLimitePePorTurnoOrigem("universitario")).toBe(1);

    // A DT usa o limite base (20): o +1 é só do número exibido.
    expect(calcularResumoDerivados(universidade).dtRitual).toBe(
      calcularResumoDerivados(generica).dtRitual
    );
    expect(calcularResumoDerivados(universidade).dtRitual).toBe(
      10 + 20 + universidade.atributos.pre + universidade.modificadores.dtRitual
    );
  });

  it("recalcularFicha aplica e remove o bônus ao trocar de origem", () => {
    const ficha = criarExemploFichaPadrao();
    const semOrigem = recalcularFicha({
      ...ficha,
      progressao: { ...ficha.progressao, nex: 35, niveisTranscender: [], origemId: "" },
    });
    const desgarrado = recalcularFicha({
      ...semOrigem,
      progressao: { ...semOrigem.progressao, origemId: "desgarrado" },
    });
    const deVolta = recalcularFicha({
      ...desgarrado,
      progressao: { ...desgarrado.progressao, origemId: ID_ORIGEM_PERSONALIZADA },
    });

    expect(desgarrado.vitais.pv.max).toBe(semOrigem.vitais.pv.max + 7);
    expect(deVolta.vitais.pv.max).toBe(semOrigem.vitais.pv.max);
    // Fichas geradas pelo motor continuam válidas no schema 1.0.0.
    expect(fichaSchema.safeParse(desgarrado).success).toBe(true);
    expect(desgarrado.versaoSchema).toBe("1.0.0");
  });

  it("descreve o impacto automático em PT-BR para o tooltip", () => {
    const linhas = descreverBonusOrigem("desgarrado", {
      passo: 7,
      sanidadeInicialClasse: 12,
    });
    expect(linhas).toEqual(["Desgarrado: +7 PV máx."]);

    expect(
      descreverBonusOrigem("policial", { passo: 1, sanidadeInicialClasse: 12 })
    ).toEqual(["Policial: +2 Defesa"]);

    expect(
      descreverBonusOrigem("universitario", { passo: 1, sanidadeInicialClasse: 12 })
    ).toEqual([
      "Universitário: +1 PE máx.",
      "Universitário: +1 limite PE/turno (DT de ritual inalterada)",
    ]);

    expect(
      descreverBonusOrigem("teorico_da_conspiracao", {
        passo: 1,
        sanidadeInicialClasse: 12,
        resistenciaMental: 3,
      })
    ).toEqual(["Teórico da Conspiração: RD Mental = 3"]);

    expect(descreverBonusOrigem("", { passo: 1, sanidadeInicialClasse: 12 })).toEqual([]);
  });
});

describe("origens — habilidade da ficha", () => {
  it("gera id estável prefixado com origem:<slug>", () => {
    const desgarrado = buscarOrigemPorId("desgarrado");
    expect(desgarrado).not.toBeNull();

    const habilidade = criarHabilidadeOrigem(desgarrado!);
    expect(habilidade.id).toBe("origem:desgarrado");
    expect(habilidade.nome).toBe("Calejado");
    expect(habilidade.custo).toBeNull();
    expect(habilidade.referenciaPagina).toBe("p. 18");

    expect(criarHabilidadeOrigem(buscarOrigemPorId("academico")!).custo).toBe(2);
  });

  it("troca a habilidade da origem sem duplicar e preserva as manuais", () => {
    const manual = {
      id: "habilidade-manual",
      nome: "Poder caseiro",
      descricao: "",
      custo: null,
      referenciaPagina: null,
    };

    const comDesgarrado = habilidadesComOrigem([manual], "desgarrado");
    expect(comDesgarrado.map((item) => item.id)).toEqual([
      "origem:desgarrado",
      "habilidade-manual",
    ]);

    const comPolicial = habilidadesComOrigem(comDesgarrado, "policial");
    expect(comPolicial.map((item) => item.id)).toEqual(["origem:policial", "habilidade-manual"]);

    // Homebrew/desconhecida apenas limpa a anterior.
    expect(habilidadesComOrigem(comPolicial, ID_ORIGEM_PERSONALIZADA).map((item) => item.id)).toEqual([
      "habilidade-manual",
    ]);
    expect(habilidadesComOrigem([manual], "")).toHaveLength(1);
  });

  it("expõe rolagem auxiliar só para poderes com dado", () => {
    expect(rolagemAuxiliarOrigem("amnesico")).toEqual({ formula: "1d4", rotulo: "Vislumbres do Passado" });
    expect(rolagemAuxiliarOrigem("religioso")).toEqual({
      formula: "1d6",
      atributo: "pre",
      rotulo: "Acalentar",
    });
    expect(rolagemAuxiliarOrigem("policial")).toBeNull();
    expect(rolagemAuxiliarOrigem("")).toBeNull();
  });
});
