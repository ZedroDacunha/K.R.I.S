import { describe, expect, it } from "vitest";

import { poderCombatePorChave, PODERES_COMBATE } from "@/lib/dados/habilidades/poderesCombate";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import {
  adicionarPoderCombate,
  criarHabilidadeDoPoder,
  ehPoderCombate,
  idPoderCombate,
  pendenciasDoPoder,
  poderesEscolhidos,
  poderesLiberadosPorNex,
  proximaVagaDePoderCombate,
  removerPoderCombate,
  removerPoderDaFicha,
  resumoVagasDePoder,
  vagaDaVersatilidade,
  vagasDePoderCombate,
} from "@/lib/regras/poderesCombate";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Ficha de combatente com NEX, atributos e perícias controlados. */
function combatente(parcial: Partial<Ficha> = {}): Ficha {
  const base = criarExemploFichaPadrao();
  return { ...base, classe: "combatente", ...parcial };
}

/** Marca uma perícia como treinada (grau +5). */
function comPericiaTreinada(ficha: Ficha, chave: string): Ficha {
  const registro = ficha.pericias as Record<string, { grau: string; atributo: string; bonus: number }>;
  return {
    ...ficha,
    pericias: {
      ...registro,
      [chave]: { ...(registro[chave] ?? { atributo: "for", bonus: 0 }), grau: "treinado" },
    } as Ficha["pericias"],
  };
}

/** Deixa as perícias indicadas como destreinadas (a ficha de exemplo já vem treinada). */
function semTreinoNasPericias(ficha: Ficha, chaves: readonly string[]): Ficha {
  const pericias = { ...ficha.pericias } as Record<string, { grau: string; atributo: string; bonus: number }>;
  for (const chave of chaves) {
    if (pericias[chave]) pericias[chave] = { ...pericias[chave], grau: "destreinado" };
  }
  return { ...ficha, pericias: pericias as Ficha["pericias"] };
}

describe("poderes de combatente — vagas por NEX", () => {
  it("libera uma vaga em NEX 15% e outra a cada 15% depois, mais a da Versatilidade", () => {
    expect(vagasDePoderCombate(5)).toBe(0);
    expect(vagasDePoderCombate(14)).toBe(0);
    expect(vagasDePoderCombate(15)).toBe(1);
    expect(vagasDePoderCombate(30)).toBe(2);
    expect(vagasDePoderCombate(45)).toBe(3);
    // NEX 50% não é marco de poder, mas a Versatilidade abre uma vaga.
    expect(vagasDePoderCombate(50)).toBe(4);
    expect(vagasDePoderCombate(60)).toBe(5);
    expect(vagasDePoderCombate(75)).toBe(6);
    expect(vagasDePoderCombate(90)).toBe(7);
    expect(vagasDePoderCombate(99)).toBe(7);
    expect(vagaDaVersatilidade(49)).toBe(false);
    expect(vagaDaVersatilidade(50)).toBe(true);
  });

  it("aponta o próximo NEX que abre vaga", () => {
    expect(proximaVagaDePoderCombate(10)).toBe(15);
    expect(proximaVagaDePoderCombate(35)).toBe(45);
    expect(proximaVagaDePoderCombate(90)).toBeNull();
  });

  it("resume as vagas ocupadas da ficha", () => {
    const ficha = combatente({ progressao: { ...criarExemploFichaPadrao().progressao, nex: 30 } });
    expect(resumoVagasDePoder(ficha)).toEqual({ usadas: 0, total: 2 });
  });
});

describe("poderes de combatente — catálogo", () => {
  it("traz os 19 poderes da lista, sem duplicar chave", () => {
    expect(PODERES_COMBATE).toHaveLength(19);
    expect(new Set(PODERES_COMBATE.map((poder) => poder.chave)).size).toBe(19);
  });

  it("Tanque de Guerra exige ter escolhido Proteção Pesada", () => {
    const tanque = poderCombatePorChave("tanque_de_guerra");
    const protecao = poderCombatePorChave("protecao_pesada");
    expect(tanque).not.toBeNull();
    expect(protecao).not.toBeNull();
    if (!tanque || !protecao) return;

    const base = combatente({ progressao: { ...criarExemploFichaPadrao().progressao, nex: 45 } });
    expect(pendenciasDoPoder(base, tanque)[0]?.texto).toContain("Proteção Pesada");

    const comProtecao = adicionarPoderCombate(base, protecao).ficha;
    expect(pendenciasDoPoder(comProtecao, tanque)).toEqual([]);
  });

  it("Sentido Tático exige Int 2 e treinamento em Percepção e Tática", () => {
    const poder = poderCombatePorChave("sentido_tatico");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const semNada = semTreinoNasPericias(combatente(), ["percepcao", "tatica"]);
    const pendencias = pendenciasDoPoder(semNada, poder).map((item) => item.texto).join(" ");
    expect(pendencias).toContain("Percepção e Tática");

    const comInt = { ...semNada, atributos: { ...semNada.atributos, int: 2 } };
    const completo = comPericiaTreinada(comPericiaTreinada(comInt, "percepcao"), "tatica");
    expect(pendenciasDoPoder(completo, poder)).toEqual([]);
  });

  it("Tiro Certeiro exige Pontaria treinada", () => {
    const poder = poderCombatePorChave("tiro_certeiro");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const semPontaria = semTreinoNasPericias(combatente(), ["pontaria"]);
    expect(pendenciasDoPoder(semPontaria, poder)[0]?.texto).toContain("Pontaria");
    expect(pendenciasDoPoder(comPericiaTreinada(semPontaria, "pontaria"), poder)).toEqual([]);
  });

  it("só oferece poderes liberados pelo NEX", () => {
    const emNex15 = poderesLiberadosPorNex(15).map((poder) => poder.chave);
    expect(emNex15).not.toContain("protecao_pesada");
    expect(emNex15).not.toContain("segurar_o_gatilho");
    expect(emNex15).toContain("golpe_pesado");

    const emNex60 = poderesLiberadosPorNex(60).map((poder) => poder.chave);
    expect(emNex60).toContain("protecao_pesada");
    expect(emNex60).toContain("segurar_o_gatilho");
  });

  it("explica o pré-requisito pendente em PT-BR (Reflexos Defensivos, Agi 2)", () => {
    const poder = poderCombatePorChave("reflexos_defensivos");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const fraco = combatente({ atributos: { ...criarExemploFichaPadrao().atributos, agi: 1 } });
    expect(pendenciasDoPoder(fraco, poder)[0]?.texto).toContain("AGI 2");

    const apto = combatente({ atributos: { ...criarExemploFichaPadrao().atributos, agi: 2 } });
    expect(pendenciasDoPoder(apto, poder)).toEqual([]);
  });

  it("aceita treinamento em Luta **ou** Pontaria em Combater com Duas Armas", () => {
    const poder = poderCombatePorChave("combater_com_duas_armas");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const atributos = { ...criarExemploFichaPadrao().atributos, agi: 3 };
    const semTreino = semTreinoNasPericias(combatente({ atributos }), ["luta", "pontaria"]);
    expect(pendenciasDoPoder(semTreino, poder).some((item) => item.texto.includes("Luta"))).toBe(true);

    const comPontaria = comPericiaTreinada(semTreino, "pontaria");
    expect(pendenciasDoPoder(comPontaria, poder)).toEqual([]);
  });
});

describe("poderes de combatente — escolha na ficha", () => {
  it("cria habilidade com id determinístico e nada automático", () => {
    const poder = poderCombatePorChave("golpe_pesado");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const habilidade = criarHabilidadeDoPoder(poder);
    expect(habilidade.id).toBe("poder:golpe_pesado");
    expect(ehPoderCombate(habilidade.id)).toBe(true);
    expect(idPoderCombate(poder.chave)).toBe(habilidade.id);
    expect(habilidade.custo).toBeNull();
  });

  it("recusa poder acima do NEX, duplicado, de outra classe ou sem vaga", () => {
    const gatilho = poderCombatePorChave("segurar_o_gatilho");
    const golpe = poderCombatePorChave("golpe_pesado");
    expect(gatilho).not.toBeNull();
    expect(golpe).not.toBeNull();
    if (!gatilho || !golpe) return;

    const base = combatente({ progressao: { ...criarExemploFichaPadrao().progressao, nex: 15 } });
    expect(adicionarPoderCombate(base, gatilho).erro).toContain("NEX 60%");

    const ocultista: Ficha = { ...base, classe: "ocultista" };
    expect(adicionarPoderCombate(ocultista, golpe).erro).toContain("Combatente");

    const primeiro = adicionarPoderCombate(base, golpe);
    expect(primeiro.erro).toBeNull();
    expect(primeiro.ficha.habilidades.some((item) => item.id === "poder:golpe_pesado")).toBe(true);

    expect(adicionarPoderCombate(primeiro.ficha, golpe).erro).toContain("já está na ficha");

    const segundo = poderCombatePorChave("incansavel");
    expect(segundo).not.toBeNull();
    if (!segundo) return;
    expect(adicionarPoderCombate(primeiro.ficha, segundo).erro).toContain("1 vagas");
  });

  it("permite repetir Transcender e Treinamento em Perícia em vagas diferentes", () => {
    const transcender = poderCombatePorChave("transcender");
    expect(transcender).not.toBeNull();
    if (!transcender) return;

    const base = combatente({ progressao: { ...criarExemploFichaPadrao().progressao, nex: 30 } });
    const primeira = adicionarPoderCombate(base, transcender);
    expect(primeira.erro).toBeNull();

    const segunda = adicionarPoderCombate(primeira.ficha, transcender);
    expect(segunda.erro).toBeNull();
    expect(segunda.ficha.habilidades.filter((item) => ehPoderCombate(item.id)).map((item) => item.id)).toEqual([
      "poder:transcender",
      "poder:transcender:2",
    ]);

    const naFicha = poderesEscolhidos(segunda.ficha);
    expect(naFicha).toHaveLength(2);
    expect(naFicha.map((item) => item.ocorrencia)).toEqual([1, 2]);
    expect(resumoVagasDePoder(segunda.ficha)).toEqual({ usadas: 2, total: 2 });

    // Sem vaga, a terceira escolha é recusada.
    expect(adicionarPoderCombate(segunda.ficha, transcender).erro).toContain("2 vagas");
  });

  it("remove só a ocorrência escolhida", () => {
    const transcender = poderCombatePorChave("transcender");
    expect(transcender).not.toBeNull();
    if (!transcender) return;

    const base = combatente({ progressao: { ...criarExemploFichaPadrao().progressao, nex: 30 } });
    const comDuas = adicionarPoderCombate(adicionarPoderCombate(base, transcender).ficha, transcender).ficha;
    const semPrimeira = removerPoderDaFicha(comDuas, "poder:transcender");
    expect(semPrimeira.habilidades.filter((item) => ehPoderCombate(item.id)).map((item) => item.id)).toEqual([
      "poder:transcender:2",
    ]);
  });

  it("devolve a vaga ao remover e sobrevive à sincronização de classe", () => {
    const golpe = poderCombatePorChave("golpe_pesado");
    expect(golpe).not.toBeNull();
    if (!golpe) return;

    const base = combatente({ progressao: { ...criarExemploFichaPadrao().progressao, nex: 15 } });
    const comPoder = adicionarPoderCombate(base, golpe).ficha;
    expect(poderesEscolhidos(comPoder)).toHaveLength(1);

    const sincronizada = sincronizarHabilidadesDeClasse(comPoder.habilidades, "combatente", 15);
    expect(sincronizada.some((item) => item.id === "poder:golpe_pesado")).toBe(true);

    const semPoder = removerPoderCombate(comPoder, golpe.chave);
    expect(poderesEscolhidos(semPoder)).toHaveLength(0);
    expect(resumoVagasDePoder(semPoder)).toEqual({ usadas: 0, total: 1 });
  });
});
