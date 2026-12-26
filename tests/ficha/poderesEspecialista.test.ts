import { describe, expect, it } from "vitest";

import {
  PODERES_ESPECIALISTA,
  poderEspecialistaPorChave,
  MARCOS_PODER_ESPECIALISTA,
} from "@/lib/dados/habilidades/poderesEspecialista";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import {
  adicionarPoderEspecialista,
  chaveDoPoderEspecialista,
  criarHabilidadeDoPoderEspecialista,
  ehPoderEspecialista,
  idPoderEspecialista,
  pendenciasDoPoderEspecialista,
  poderesEspecialistaEscolhidos,
  poderesEspecialistaLiberadosPorNex,
  proximaVagaDePoderEspecialista,
  removerPoderEspecialistaDaFicha,
  resumoVagasDePoderEspecialista,
  vagaDaVersatilidadeEspecialista,
  vagasDePoderEspecialista,
} from "@/lib/regras/poderesEspecialista";
import { poderesEscolhidos, resumoVagasDePoder } from "@/lib/regras/poderesCombate";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Ficha de especialista com NEX, atributos e perícias controlados. */
function especialista(parcial: Partial<Ficha> = {}): Ficha {
  const base = criarExemploFichaPadrao();
  return { ...base, classe: "especialista", ...parcial };
}

/** Ficha com o NEX pedido. */
function comNex(nex: number, parcial: Partial<Ficha> = {}): Ficha {
  return especialista({
    progressao: { ...criarExemploFichaPadrao().progressao, nex },
    ...parcial,
  });
}

/** Marca uma perícia como treinada (grau +5). */
function comPericiaTreinada(ficha: Ficha, chave: string): Ficha {
  const registro = ficha.pericias as Record<string, { grau: string; atributo: string; bonus: number }>;
  return {
    ...ficha,
    pericias: {
      ...registro,
      [chave]: { ...(registro[chave] ?? { atributo: "int", bonus: 0 }), grau: "treinado" },
    } as Ficha["pericias"],
  };
}

/** Deixa as perícias indicadas como destreinadas. */
function semTreinoNasPericias(ficha: Ficha, chaves: readonly string[]): Ficha {
  const pericias = { ...ficha.pericias } as Record<string, { grau: string; atributo: string; bonus: number }>;
  for (const chave of chaves) {
    if (pericias[chave]) pericias[chave] = { ...pericias[chave], grau: "destreinado" };
  }
  return { ...ficha, pericias: pericias as Ficha["pericias"] };
}

describe("poderes de especialista — vagas por NEX", () => {
  it("libera uma vaga em NEX 15% e outra a cada 15%, mais a da Versatilidade em 50%", () => {
    expect(MARCOS_PODER_ESPECIALISTA).toEqual([15, 30, 45, 60, 75, 90]);
    expect(vagasDePoderEspecialista(5)).toBe(0);
    expect(vagasDePoderEspecialista(14)).toBe(0);
    expect(vagasDePoderEspecialista(15)).toBe(1);
    expect(vagasDePoderEspecialista(30)).toBe(2);
    expect(vagasDePoderEspecialista(45)).toBe(3);
    // NEX 50% não é marco de poder, mas a Versatilidade abre uma vaga.
    expect(vagasDePoderEspecialista(50)).toBe(4);
    expect(vagasDePoderEspecialista(60)).toBe(5);
    expect(vagasDePoderEspecialista(75)).toBe(6);
    expect(vagasDePoderEspecialista(90)).toBe(7);
    expect(vagasDePoderEspecialista(99)).toBe(7);
    expect(vagaDaVersatilidadeEspecialista(49)).toBe(false);
    expect(vagaDaVersatilidadeEspecialista(50)).toBe(true);
  });

  it("aponta o próximo NEX que abre vaga, incluindo a da Versatilidade", () => {
    expect(proximaVagaDePoderEspecialista(10)).toBe(15);
    expect(proximaVagaDePoderEspecialista(35)).toBe(45);
    expect(proximaVagaDePoderEspecialista(46)).toBe(50);
    expect(proximaVagaDePoderEspecialista(55)).toBe(60);
    expect(proximaVagaDePoderEspecialista(90)).toBeNull();
  });

  it("resume as vagas ocupadas da ficha", () => {
    expect(resumoVagasDePoderEspecialista(comNex(30))).toEqual({ usadas: 0, total: 2 });
  });
});

describe("poderes de especialista — catálogo", () => {
  it("traz os 15 poderes da lista, sem duplicar chave", () => {
    expect(PODERES_ESPECIALISTA).toHaveLength(15);
    expect(new Set(PODERES_ESPECIALISTA.map((poder) => poder.chave)).size).toBe(15);
    expect(new Set(PODERES_ESPECIALISTA.map((poder) => poder.nome)).size).toBe(15);
  });

  it("todos os poderes estão disponíveis a partir do NEX 15%", () => {
    expect(PODERES_ESPECIALISTA.every((poder) => poder.nexMinimo === 15)).toBe(true);
    expect(poderesEspecialistaLiberadosPorNex(14)).toHaveLength(0);
    expect(poderesEspecialistaLiberadosPorNex(15)).toHaveLength(15);
  });

  it("marca só Transcender e Treinamento em Perícia como repetíveis", () => {
    const repetiveis = PODERES_ESPECIALISTA.filter((poder) => poder.repetivel === true).map(
      (poder) => poder.chave
    );
    expect(repetiveis).toEqual(["transcender", "treinamento_em_pericia"]);
  });

  it("Conhecimento Aplicado exige Int 2", () => {
    const poder = poderEspecialistaPorChave("conhecimento_aplicado");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const fraco = comNex(15, { atributos: { ...criarExemploFichaPadrao().atributos, int: 1 } });
    expect(pendenciasDoPoderEspecialista(fraco, poder)[0]?.texto).toContain("INT 2");

    const apto = comNex(15, { atributos: { ...criarExemploFichaPadrao().atributos, int: 2 } });
    expect(pendenciasDoPoderEspecialista(apto, poder)).toEqual([]);
  });

  it("Hacker exige treinamento em Tecnologia", () => {
    const poder = poderEspecialistaPorChave("hacker");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const semTreino = semTreinoNasPericias(comNex(15), ["tecnologia"]);
    expect(pendenciasDoPoderEspecialista(semTreino, poder)[0]?.texto).toContain("Tecnologia");
    expect(pendenciasDoPoderEspecialista(comPericiaTreinada(semTreino, "tecnologia"), poder)).toEqual([]);
  });

  it("Mãos Rápidas exige Agi 3 e treinamento em Crime", () => {
    const poder = poderEspecialistaPorChave("maos_rapidas");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const base = semTreinoNasPericias(
      comNex(15, { atributos: { ...criarExemploFichaPadrao().atributos, agi: 1 } }),
      ["crime"]
    );
    const textos = pendenciasDoPoderEspecialista(base, poder).map((item) => item.texto).join(" ");
    expect(textos).toContain("AGI 3");
    expect(textos).toContain("Crime");

    const apto = comPericiaTreinada(
      { ...base, atributos: { ...base.atributos, agi: 3 } },
      "crime"
    );
    expect(pendenciasDoPoderEspecialista(apto, poder)).toEqual([]);
  });

  it("Movimento Tático exige treinamento em Atletismo", () => {
    const poder = poderEspecialistaPorChave("movimento_tatico");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const semTreino = semTreinoNasPericias(comNex(15), ["atletismo"]);
    expect(pendenciasDoPoderEspecialista(semTreino, poder)[0]?.texto).toContain("Atletismo");
    expect(pendenciasDoPoderEspecialista(comPericiaTreinada(semTreino, "atletismo"), poder)).toEqual([]);
  });

  it("os poderes sem pré-requisito não pendem nada", () => {
    const livres = PODERES_ESPECIALISTA.filter(
      (poder) => poder.requisitosTexto === null && poder.repetivel !== true
    );
    const ficha = comNex(15);
    for (const poder of livres) {
      expect(pendenciasDoPoderEspecialista(ficha, poder)).toEqual([]);
    }
  });

  it("mantém o texto do material com o marcador de d20 onde o OCR põe O", () => {
    const trilha = poderEspecialistaPorChave("na_trilha_certa");
    const impressao = poderEspecialistaPorChave("primeira_impressao");
    expect(trilha?.descricao).toContain("{d20+}");
    expect(trilha?.descricao).toContain("{d20+}{d20+}");
    expect(impressao?.descricao).toContain("{d20+}{d20+}");
  });
});

describe("poderes de especialista — escolha na ficha", () => {
  it("cria habilidade com id determinístico e prefixo próprio", () => {
    const poder = poderEspecialistaPorChave("hacker");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const habilidade = criarHabilidadeDoPoderEspecialista(poder);
    expect(habilidade.id).toBe("poder_esp:hacker");
    expect(ehPoderEspecialista(habilidade.id)).toBe(true);
    expect(idPoderEspecialista(poder.chave)).toBe(habilidade.id);
    expect(chaveDoPoderEspecialista("poder_esp:transcender:2")).toBe("transcender");

    // Não vaza para o contador de combatente.
    const ficha: Ficha = { ...comNex(15), habilidades: [...comNex(15).habilidades, habilidade] };
    expect(poderesEscolhidos(ficha)).toHaveLength(0);
    // A vaga de especialista não conta na conta de combatente.
    expect(resumoVagasDePoder(ficha)).toEqual({ usadas: 0, total: 1 });
  });

  it("recusa poder de outra classe, repetido fora do repetível e sem vaga", () => {
    const hacker = poderEspecialistaPorChave("hacker");
    const nerd = poderEspecialistaPorChave("nerd");
    expect(hacker).not.toBeNull();
    expect(nerd).not.toBeNull();
    if (!hacker || !nerd) return;

    expect(adicionarPoderEspecialista(comNex(15), hacker).erro).toContain("Tecnologia");

    const combatente: Ficha = { ...comNex(15), classe: "combatente" };
    expect(adicionarPoderEspecialista(combatente, nerd).erro).toContain("Especialista");

    const ficha = comPericiaTreinada(comNex(15), "tecnologia");
    const primeiro = adicionarPoderEspecialista(ficha, hacker);
    expect(primeiro.erro).toBeNull();
    expect(primeiro.ficha.habilidades.some((item) => item.id === "poder_esp:hacker")).toBe(true);

    expect(adicionarPoderEspecialista(primeiro.ficha, hacker).erro).toContain("já está na ficha");
    expect(adicionarPoderEspecialista(primeiro.ficha, nerd).erro).toContain("1 vagas");

    // Sem vaga nenhuma (NEX abaixo de 15%) o erro explica o marco.
    expect(adicionarPoderEspecialista(comNex(10), nerd).erro).toContain("NEX 15%");
  });

  it("permite repetir Transcender e Treinamento em Perícia, cada um na sua vaga", () => {
    const transcender = poderEspecialistaPorChave("transcender");
    expect(transcender).not.toBeNull();
    if (!transcender) return;

    const base = comNex(30);
    const primeira = adicionarPoderEspecialista(base, transcender);
    expect(primeira.erro).toBeNull();

    const segunda = adicionarPoderEspecialista(primeira.ficha, transcender);
    expect(segunda.erro).toBeNull();
    expect(
      segunda.ficha.habilidades
        .filter((item) => ehPoderEspecialista(item.id))
        .map((item) => item.id)
    ).toEqual(["poder_esp:transcender", "poder_esp:transcender:2"]);

    const naFicha = poderesEspecialistaEscolhidos(segunda.ficha);
    expect(naFicha.map((item) => item.ocorrencia)).toEqual([1, 2]);
    expect(resumoVagasDePoderEspecialista(segunda.ficha)).toEqual({ usadas: 2, total: 2 });

    expect(adicionarPoderEspecialista(segunda.ficha, transcender).erro).toContain("2 vagas");

    // Em NEX 50% a sétima vaga (Versatilidade) já está disponível.
    const em50 = adicionarPoderEspecialista(comNex(50), transcender);
    expect(em50.erro).toBeNull();
    const comTres = adicionarPoderEspecialista(
      adicionarPoderEspecialista(
        adicionarPoderEspecialista(adicionarPoderEspecialista(comNex(50), transcender).ficha, transcender).ficha,
        transcender
      ).ficha,
      transcender
    );
    expect(comTres.erro).toBeNull();
    expect(resumoVagasDePoderEspecialista(comTres.ficha)).toEqual({ usadas: 4, total: 4 });
  });

  it("remove só a ocorrência escolhida e devolve a vaga", () => {
    const transcender = poderEspecialistaPorChave("transcender");
    expect(transcender).not.toBeNull();
    if (!transcender) return;

    const comDuas = adicionarPoderEspecialista(
      adicionarPoderEspecialista(comNex(30), transcender).ficha,
      transcender
    ).ficha;

    const semPrimeira = removerPoderEspecialistaDaFicha(comDuas, "poder_esp:transcender");
    expect(poderesEspecialistaEscolhidos(semPrimeira).map((item) => item.id)).toEqual([
      "poder_esp:transcender:2",
    ]);

    const semNenhuma = removerPoderEspecialistaDaFicha(
      semPrimeira,
      "poder_esp:transcender:2"
    );
    expect(resumoVagasDePoderEspecialista(semNenhuma)).toEqual({ usadas: 0, total: 2 });

    // Remover o que não existe é no-op (mesma referência).
    expect(removerPoderEspecialistaDaFicha(semNenhuma, "poder_esp:nerd")).toBe(semNenhuma);
  });

  it("o poder sobrevive à sincronização de habilidades de classe", () => {
    const nerd = poderEspecialistaPorChave("nerd");
    expect(nerd).not.toBeNull();
    if (!nerd) return;

    const comPoder = adicionarPoderEspecialista(comNex(15), nerd).ficha;
    const sincronizada = sincronizarHabilidadesDeClasse(comPoder.habilidades, "especialista", 15);
    expect(sincronizada.some((item) => item.id === "poder_esp:nerd")).toBe(true);
  });
});
