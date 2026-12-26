import { describe, expect, it } from "vitest";

import {
  MARCOS_PODER_OCULTISTA,
  PODERES_OCULTISTA,
  poderOcultistaPorChave,
} from "@/lib/dados/habilidades/poderesOcultista";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import {
  adicionarPoderOcultista,
  chaveDoPoderOcultista,
  criarHabilidadeDoPoderOcultista,
  ehPoderOcultista,
  idPoderOcultista,
  pendenciasDoPoderOcultista,
  poderOcultistaDaHabilidade,
  poderesOcultistaEscolhidos,
  poderesOcultistaLiberadosPorNex,
  proximaVagaDePoderOcultista,
  removerPoderOcultistaDaFicha,
  resumoVagasDePoderOcultista,
  vagaDaVersatilidadeOcultista,
  vagasDePoderOcultista,
} from "@/lib/regras/poderesOcultista";
import { poderesEscolhidos, resumoVagasDePoder } from "@/lib/regras/poderesCombate";
import {
  poderesEspecialistaEscolhidos,
  resumoVagasDePoderEspecialista,
} from "@/lib/regras/poderesEspecialista";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Ficha de ocultista com NEX, atributos e perícias controlados. */
function ocultista(parcial: Partial<Ficha> = {}): Ficha {
  const base = criarExemploFichaPadrao();
  return { ...base, classe: "ocultista", ...parcial };
}

/** Ficha com o NEX pedido. */
function comNex(nex: number, parcial: Partial<Ficha> = {}): Ficha {
  return ocultista({
    progressao: { ...criarExemploFichaPadrao().progressao, nex },
    ...parcial,
  });
}

describe("poderes de ocultista — vagas por NEX", () => {
  it("libera uma vaga em NEX 15% e outra a cada 15%, mais a da versatilidade em 50%", () => {
    expect(MARCOS_PODER_OCULTISTA).toEqual([15, 30, 45, 60, 75, 90]);
    expect(vagasDePoderOcultista(5)).toBe(0);
    expect(vagasDePoderOcultista(14)).toBe(0);
    expect(vagasDePoderOcultista(15)).toBe(1);
    expect(vagasDePoderOcultista(30)).toBe(2);
    expect(vagasDePoderOcultista(45)).toBe(3);
    // NEX 50% não é marco de poder: a vaga vem da versatilidade.
    expect(vagasDePoderOcultista(50)).toBe(4);
    expect(vagasDePoderOcultista(60)).toBe(5);
    expect(vagasDePoderOcultista(75)).toBe(6);
    expect(vagasDePoderOcultista(90)).toBe(7);
    expect(vagasDePoderOcultista(99)).toBe(7);
    expect(vagaDaVersatilidadeOcultista(49)).toBe(false);
    expect(vagaDaVersatilidadeOcultista(50)).toBe(true);
  });

  it("aponta o próximo NEX que abre vaga, incluindo a da versatilidade", () => {
    expect(proximaVagaDePoderOcultista(10)).toBe(15);
    expect(proximaVagaDePoderOcultista(35)).toBe(45);
    expect(proximaVagaDePoderOcultista(46)).toBe(50);
    expect(proximaVagaDePoderOcultista(55)).toBe(60);
    expect(proximaVagaDePoderOcultista(90)).toBeNull();
  });

  it("resume as vagas ocupadas da ficha", () => {
    expect(resumoVagasDePoderOcultista(comNex(30))).toEqual({ usadas: 0, total: 2 });
  });
});

describe("poderes de ocultista — catálogo", () => {
  it("traz os 13 poderes da lista, sem duplicar chave nem nome", () => {
    expect(PODERES_OCULTISTA).toHaveLength(13);
    expect(new Set(PODERES_OCULTISTA.map((poder) => poder.chave)).size).toBe(13);
    expect(new Set(PODERES_OCULTISTA.map((poder) => poder.nome)).size).toBe(13);
  });

  it("deixa os nove poderes livres no NEX 15% e guarda Mestre em Elemento e Fluxo de Poder", () => {
    const liberados = poderesOcultistaLiberadosPorNex(15).map((poder) => poder.chave);
    expect(liberados).not.toContain("mestre_em_elemento");
    expect(liberados).not.toContain("fluxo_de_poder");
    expect(liberados).toHaveLength(11);
    expect(poderesOcultistaLiberadosPorNex(14)).toHaveLength(0);
    expect(poderesOcultistaLiberadosPorNex(99)).toHaveLength(13);
    expect(poderOcultistaPorChave("mestre_em_elemento")?.nexMinimo).toBe(45);
    expect(poderOcultistaPorChave("fluxo_de_poder")?.nexMinimo).toBe(60);
  });

  it("marca só Transcender e Treinamento em Perícia como repetíveis", () => {
    const repetiveis = PODERES_OCULTISTA.filter((poder) => poder.repetivel === true).map(
      (poder) => poder.chave
    );
    expect(repetiveis).toEqual(["transcender", "treinamento_em_pericia"]);
  });

  it("Ritual Potente exige Int 2", () => {
    const poder = poderOcultistaPorChave("ritual_potente");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const fraco = comNex(15, { atributos: { ...criarExemploFichaPadrao().atributos, int: 1 } });
    expect(pendenciasDoPoderOcultista(fraco, poder)[0]?.texto).toContain("INT 2");

    const apto = comNex(15, { atributos: { ...criarExemploFichaPadrao().atributos, int: 2 } });
    expect(pendenciasDoPoderOcultista(apto, poder)).toEqual([]);
  });

  it("Mestre em Elemento exige Especialista em Elemento e NEX 45%", () => {
    const mestre = poderOcultistaPorChave("mestre_em_elemento");
    const especialista = poderOcultistaPorChave("especialista_em_elemento");
    expect(mestre).not.toBeNull();
    expect(especialista).not.toBeNull();
    if (!mestre || !especialista) return;

    const semPoder = comNex(45);
    expect(pendenciasDoPoderOcultista(semPoder, mestre)[0]?.texto).toContain(
      "Especialista em Elemento"
    );

    const comPoder = adicionarPoderOcultista(semPoder, especialista).ficha;
    expect(pendenciasDoPoderOcultista(comPoder, mestre)).toEqual([]);

    // Antes do NEX 45% o próprio catálogo segura o poder.
    const cedo = adicionarPoderOcultista(
      adicionarPoderOcultista(comNex(30), especialista).ficha,
      mestre
    );
    expect(cedo.erro).toContain("NEX 45%");
  });

  it("os poderes sem pré-requisito não pendem nada", () => {
    const livres = PODERES_OCULTISTA.filter(
      (poder) => poder.requisitosTexto === null && poder.repetivel !== true
    );
    const ficha = comNex(15);
    for (const poder of livres) {
      expect(pendenciasDoPoderOcultista(ficha, poder)).toEqual([]);
    }
  });
});

describe("poderes de ocultista — escolha na ficha", () => {
  it("cria habilidade com id determinístico e prefixo próprio", () => {
    const poder = poderOcultistaPorChave("identificacao_paranormal");
    expect(poder).not.toBeNull();
    if (!poder) return;

    const habilidade = criarHabilidadeDoPoderOcultista(poder);
    expect(habilidade.id).toBe("poder_ocu:identificacao_paranormal");
    expect(ehPoderOcultista(habilidade.id)).toBe(true);
    expect(idPoderOcultista(poder.chave)).toBe(habilidade.id);
    expect(chaveDoPoderOcultista("poder_ocu:transcender:2")).toBe("transcender");
    expect(poderOcultistaDaHabilidade(habilidade.id)?.nome).toBe("Identificação Paranormal");

    // Não vaza para os contadores das outras classes.
    const ficha: Ficha = { ...comNex(15), habilidades: [...comNex(15).habilidades, habilidade] };
    expect(poderesEscolhidos(ficha)).toHaveLength(0);
    expect(poderesEspecialistaEscolhidos(ficha)).toHaveLength(0);
    expect(resumoVagasDePoder(ficha)).toEqual({ usadas: 0, total: 1 });
    // A vaga de especialista existe no NEX, mas nada dela está ocupado.
    expect(resumoVagasDePoderEspecialista(ficha)).toEqual({ usadas: 0, total: 1 });
  });

  it("recusa poder de outra classe, repetido fora do repetível e sem vaga", () => {
    const guiado = poderOcultistaPorChave("guiado_pelo_paranormal");
    const potente = poderOcultistaPorChave("ritual_potente");
    expect(guiado).not.toBeNull();
    expect(potente).not.toBeNull();
    if (!guiado || !potente) return;

    const combatente: Ficha = { ...comNex(15), classe: "combatente" };
    expect(adicionarPoderOcultista(combatente, guiado).erro).toContain("Ocultista");

    const fraco: Ficha = {
      ...comNex(15),
      atributos: { ...criarExemploFichaPadrao().atributos, int: 1 },
    };
    expect(adicionarPoderOcultista(fraco, potente).erro).toContain("INT 2");

    const primeiro = adicionarPoderOcultista(comNex(15), guiado);
    expect(primeiro.erro).toBeNull();
    expect(primeiro.ficha.habilidades.some((item) => item.id === "poder_ocu:guiado_pelo_paranormal")).toBe(
      true
    );

    expect(adicionarPoderOcultista(primeiro.ficha, guiado).erro).toContain("já está na ficha");
    expect(adicionarPoderOcultista(primeiro.ficha, potente).erro).toContain("1 vagas");

    // Sem vaga nenhuma (NEX abaixo de 15%) o erro explica o marco.
    expect(adicionarPoderOcultista(comNex(10), potente).erro).toContain("NEX 15%");
  });

  it("permite repetir Transcender em vagas diferentes, inclusive a da versatilidade", () => {
    const transcender = poderOcultistaPorChave("transcender");
    expect(transcender).not.toBeNull();
    if (!transcender) return;

    const primeira = adicionarPoderOcultista(comNex(30), transcender);
    expect(primeira.erro).toBeNull();

    const segunda = adicionarPoderOcultista(primeira.ficha, transcender);
    expect(segunda.erro).toBeNull();
    expect(
      segunda.ficha.habilidades.filter((item) => ehPoderOcultista(item.id)).map((item) => item.id)
    ).toEqual(["poder_ocu:transcender", "poder_ocu:transcender:2"]);

    expect(poderesOcultistaEscolhidos(segunda.ficha).map((item) => item.ocorrencia)).toEqual([1, 2]);
    expect(resumoVagasDePoderOcultista(segunda.ficha)).toEqual({ usadas: 2, total: 2 });
    expect(adicionarPoderOcultista(segunda.ficha, transcender).erro).toContain("2 vagas");

    // NEX 50%: a quarta vaga (versatilidade) já está aberta.
    const quarta = adicionarPoderOcultista(
      adicionarPoderOcultista(
        adicionarPoderOcultista(adicionarPoderOcultista(comNex(50), transcender).ficha, transcender)
          .ficha,
        transcender
      ).ficha,
      transcender
    );
    expect(quarta.erro).toBeNull();
    expect(resumoVagasDePoderOcultista(quarta.ficha)).toEqual({ usadas: 4, total: 4 });
  });

  it("remove só a ocorrência escolhida e devolve a vaga", () => {
    const transcender = poderOcultistaPorChave("transcender");
    expect(transcender).not.toBeNull();
    if (!transcender) return;

    const comDuas = adicionarPoderOcultista(
      adicionarPoderOcultista(comNex(30), transcender).ficha,
      transcender
    ).ficha;

    const semPrimeira = removerPoderOcultistaDaFicha(comDuas, "poder_ocu:transcender");
    expect(poderesOcultistaEscolhidos(semPrimeira).map((item) => item.id)).toEqual([
      "poder_ocu:transcender:2",
    ]);

    const semNenhuma = removerPoderOcultistaDaFicha(semPrimeira, "poder_ocu:transcender:2");
    expect(resumoVagasDePoderOcultista(semNenhuma)).toEqual({ usadas: 0, total: 2 });

    // Remover o que não existe é no-op (mesma referência).
    expect(removerPoderOcultistaDaFicha(semNenhuma, "poder_ocu:fluxo_de_poder")).toBe(semNenhuma);
  });

  it("o poder sobrevive à sincronização de habilidades de classe", () => {
    const guiado = poderOcultistaPorChave("guiado_pelo_paranormal");
    expect(guiado).not.toBeNull();
    if (!guiado) return;

    const comPoder = adicionarPoderOcultista(comNex(15), guiado).ficha;
    const sincronizada = sincronizarHabilidadesDeClasse(comPoder.habilidades, "ocultista", 15);
    expect(sincronizada.some((item) => item.id === "poder_ocu:guiado_pelo_paranormal")).toBe(true);
    // As quatro prontas do Ocultista entram junto.
    expect(sincronizada.filter((item) => item.id.startsWith("classe:"))).toHaveLength(4);
  });
});
