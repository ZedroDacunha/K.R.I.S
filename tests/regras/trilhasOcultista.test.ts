import { describe, expect, it } from "vitest";

import {
  NEXS_DO_PODER_DE_TRILHA,
  trilhaPorChave,
  trilhasDaClasse,
} from "@/lib/dados/habilidades/trilhas";
import {
  bonusDtRitualDaTrilha,
  bonusLimitePeDaTrilha,
  sincronizarHabilidadesDaTrilha,
} from "@/lib/regras/trilhas";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

const ESPERADAS = [
  {
    chave: "conduite",
    nome: "Conduíte",
    poderes: ["Ampliar Ritual", "Acelerar Ritual", "Anular Ritual", "Canalizar o Medo"],
  },
  {
    chave: "flagelador",
    nome: "Flagelador",
    poderes: ["Poder do Flagelo", "Abraçar a Dor", "Absorver Agonia", "Medo Tangível"],
  },
  {
    chave: "graduado",
    nome: "Graduado",
    poderes: ["Saber Ampliado", "Grimório Ritualístico", "Rituais Eficientes", "Conhecendo o Medo"],
  },
  {
    chave: "intuitivo",
    nome: "Intuitivo",
    poderes: ["Mente Sã", "Presença Poderosa", "Inabalável", "Presença do Medo"],
  },
  {
    chave: "lamina-paranormal",
    nome: "Lâmina Paranormal",
    poderes: ["Lâmina Maldita", "Gladiador Paranormal", "Conjuração Marcial", "Lâmina do Medo"],
  },
] as const;

describe("catálogo das trilhas de Ocultista", () => {
  it("traz as cinco trilhas da classe", () => {
    expect(trilhasDaClasse("ocultista").map((trilha) => trilha.chave)).toEqual(
      ESPERADAS.map((esperada) => esperada.chave)
    );
  });

  it.each(ESPERADAS)("$nome tem os quatro poderes nos NEX certos", (esperada) => {
    const trilha = trilhaPorChave(esperada.chave);
    expect(trilha).not.toBeNull();
    expect(trilha!.nome).toBe(esperada.nome);
    expect(trilha!.classe).toBe("ocultista");
    expect(trilha!.referenciaPagina).toBe("pp. 34–35");
    expect(trilha!.poderes.map((poder) => poder.nex)).toEqual([...NEXS_DO_PODER_DE_TRILHA]);
    expect(trilha!.poderes.map((poder) => poder.nome)).toEqual([...esperada.poderes]);
    for (const poder of trilha!.poderes) expect(poder.descricao.length).toBeGreaterThan(25);
  });

  it("nenhuma trilha de Ocultista tem pré-requisito", () => {
    expect(trilhasDaClasse("ocultista").every((trilha) => !trilha.requisitos)).toBe(true);
  });

  it("não sobrou hifenização quebrada nem marca d'água de e-mail", () => {
    const texto = JSON.stringify(trilhasDaClasse("ocultista"));
    for (const artefato of [
      "con jurador",
      "resisti dos",
      "arma zena",
      "gri mório",
      "re cebe",
      "re siliência",
      "ex trair",
      "resis tência",
      "capaci dades",
      "gas tar",
      "tempo rários",
      "para normais",
      "exem plo",
      "jvra2804",
      "@gmail",
    ]) {
      expect(texto).not.toContain(artefato);
    }
  });
});

describe("trilha de Ocultista na ficha", () => {
  function fichaCom(trilhaId: string | null, nex = 99): Ficha {
    const ficha = criarExemploFichaPadrao();
    ficha.classe = "ocultista";
    ficha.trilhaId = trilhaId;
    ficha.progressao = { ...ficha.progressao, nex };
    return ficha;
  }

  it("entra na ficha com os ids de trilha e respeita o NEX", () => {
    const ficha = fichaCom("graduado", 40);
    const poderes = sincronizarHabilidadesDaTrilha(ficha.habilidades, ficha.classe, "graduado", 40)
      .filter((habilidade) => habilidade.id.startsWith("trilha:"));
    expect(poderes.map((poder) => poder.id)).toEqual([
      "trilha:graduado:saber-ampliado",
      "trilha:graduado:grimorio-ritualistico",
    ]);
  });

  it("Rituais Eficientes soma +5 na DT de Rituais", () => {
    expect(bonusDtRitualDaTrilha("ocultista", "graduado", 65)).toBe(5);
    expect(bonusDtRitualDaTrilha("ocultista", "graduado", 40)).toBe(0);
    expect(bonusDtRitualDaTrilha("ocultista", "conduite", 99)).toBe(0);

    const semTrilha = calcularResumoDerivados(fichaCom(null, 65));
    const comGraduado = calcularResumoDerivados(fichaCom("graduado", 65));
    expect(comGraduado.dtRitual - semTrilha.dtRitual).toBe(5);
  });

  it("Presença Poderosa soma a Presença ao limite de PE por turno", () => {
    expect(bonusLimitePeDaTrilha("ocultista", "intuitivo", 40, 3)).toBe(3);
    expect(bonusLimitePeDaTrilha("ocultista", "intuitivo", 10, 3)).toBe(0);
    expect(bonusLimitePeDaTrilha("ocultista", "flagelador", 99, 3)).toBe(0);

    const ficha = fichaCom(null, 40);
    ficha.atributos = { ...ficha.atributos, pre: 3 };
    const semTrilha = recalcularFicha(ficha);
    const comIntuitivo = recalcularFicha({ ...ficha, trilhaId: "intuitivo" });

    expect(comIntuitivo.progressao.limitePePorTurno - semTrilha.progressao.limitePePorTurno).toBe(3);
    // A DT de Rituais continua usando o limite base (sem a Presença).
    expect(calcularResumoDerivados(comIntuitivo).dtRitual).toBe(
      calcularResumoDerivados(semTrilha).dtRitual
    );
  });
});
