import { describe, expect, it } from "vitest";

import {
  TRILHAS,
  NEXS_DO_PODER_DE_TRILHA,
  trilhaPorChave,
  trilhasDaClasse,
} from "@/lib/dados/habilidades/trilhas";
import {
  bonusForcaCargaDaTrilha,
  idHabilidadeTrilha,
  rotuloDaTrilha,
  sincronizarHabilidadesDaTrilha,
  sincronizarTrilhaDaFicha,
} from "@/lib/regras/trilhas";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

const ESPERADAS = [
  {
    chave: "atirador-de-elite",
    nome: "Atirador de Elite",
    poderes: ["Mira de Elite", "Disparo Letal", "Disparo Impactante", "Atirar para Matar"],
  },
  {
    chave: "infiltrador",
    nome: "Infiltrador",
    poderes: ["Ataque Furtivo", "Gatuno", "Assassinar", "Sombra Fugaz"],
  },
  {
    chave: "medico-de-campo",
    nome: "Médico de Campo",
    poderes: ["Paramédico", "Equipe de Trauma", "Resgate", "Reanimação"],
  },
  {
    chave: "negociador",
    nome: "Negociador",
    poderes: ["Eloquência", "Discurso Motivador", "Eu Conheço um Cara", "Truque de Mestre"],
  },
  {
    chave: "tecnico",
    nome: "Técnico",
    poderes: ["Inventário Otimizado", "Remendão", "Improvisar", "Preparado para Tudo"],
  },
] as const;

describe("catálogo das trilhas de Especialista", () => {
  it("traz as cinco trilhas da classe", () => {
    expect(trilhasDaClasse("especialista").map((trilha) => trilha.chave)).toEqual(
      ESPERADAS.map((esperada) => esperada.chave)
    );
  });

  it.each(ESPERADAS)("$nome tem os quatro poderes nos NEX certos", (esperada) => {
    const trilha = trilhaPorChave(esperada.chave);
    expect(trilha).not.toBeNull();
    expect(trilha!.nome).toBe(esperada.nome);
    expect(trilha!.classe).toBe("especialista");
    expect(trilha!.referenciaPagina).toBe("pp. 30–31");
    expect(trilha!.poderes.map((poder) => poder.nex)).toEqual([...NEXS_DO_PODER_DE_TRILHA]);
    expect(trilha!.poderes.map((poder) => poder.nome)).toEqual([...esperada.poderes]);
    expect(trilha!.descricao.length).toBeGreaterThan(40);
    // PowerShell? Não: cada poder precisa de descrição própria.
    for (const poder of trilha!.poderes) expect(poder.descricao.length).toBeGreaterThan(30);
  });

  it("só o Médico de Campo tem pré-requisito", () => {
    const comRequisito = TRILHAS.filter((trilha) => Boolean(trilha.requisitos));
    expect(comRequisito.map((trilha) => trilha.chave)).toEqual(["medico-de-campo"]);
    expect(comRequisito[0].requisitos).toContain("Medicina");
    expect(comRequisito[0].requisitos).toContain("kit de medicina");
  });

  it("não sobrou hifenização quebrada nem marca d'água de e-mail", () => {
    const texto = JSON.stringify(trilhasDaClasse("especialista"));
    for (const artefato of [
      "Infiltrad or",
      "terminan do",
      "influen ciar",
      "Di plomacia",
      "gas tar",
      "equi pamento",
      "mor rendo",
      "impro visado",
      "mis são",
      "jvra2804",
      "@gmail",
    ]) {
      expect(texto).not.toContain(artefato);
    }
  });
});

describe("valores que o PDF entregou como O", () => {
  it("Sombra Fugaz anula a penalidade de –3d20", () => {
    const sombra = trilhaPorChave("infiltrador")!.poderes.find(
      (poder) => poder.nome === "Sombra Fugaz"
    )!;
    expect(sombra.descricao).toContain("–3d20");
    expect(sombra.descricao).not.toContain("OOO");
  });

  it("Discurso Motivador dá +1d20 e, em NEX 65%, +2d20", () => {
    const discurso = trilhaPorChave("negociador")!.poderes.find(
      (poder) => poder.nome === "Discurso Motivador"
    )!;
    expect(discurso.descricao).toContain("+1d20");
    expect(discurso.descricao).toContain("+2d20");
    expect(discurso.descricao).not.toMatch(/\+O\b/);
  });
});

describe("trilha de Especialista na ficha", () => {
  function fichaCom(trilhaId: string | null, nex = 65): Ficha {
    const ficha = criarExemploFichaPadrao();
    ficha.classe = "especialista";
    ficha.trilhaId = trilhaId;
    ficha.progressao = { ...ficha.progressao, nex };
    return ficha;
  }

  it("usa o mesmo esquema de ids das trilhas de Combatente", () => {
    expect(idHabilidadeTrilha("infiltrador", "Ataque Furtivo")).toBe(
      "trilha:infiltrador:ataque-furtivo"
    );

    const ficha = fichaCom("infiltrador");
    const poderes = sincronizarHabilidadesDaTrilha(ficha.habilidades, ficha.classe, "infiltrador", 99);
    expect(poderes.filter((poder) => poder.id.startsWith("trilha:")).map((poder) => poder.id)).toEqual([
      "trilha:infiltrador:ataque-furtivo",
      "trilha:infiltrador:gatuno",
      "trilha:infiltrador:assassinar",
      "trilha:infiltrador:sombra-fugaz",
    ]);
  });

  it("respeita o NEX e o rótulo no cabeçalho", () => {
    const ficha = fichaCom("medico-de-campo", 40);
    const poderes = sincronizarHabilidadesDaTrilha(ficha.habilidades, ficha.classe, "medico-de-campo", 40);
    expect(poderes.filter((poder) => poder.id.startsWith("trilha:"))).toHaveLength(2);
    expect(rotuloDaTrilha(ficha)).toBe("Médico de Campo");
    expect(sincronizarTrilhaDaFicha({ ...ficha, habilidades: poderes })).toBeNull();
  });

  it("trocar de classe derruba a trilha (e os poderes) na sincronização", () => {
    const ficha = fichaCom("tecnico", 65);
    const comPoderes = {
      ...ficha,
      habilidades: sincronizarHabilidadesDaTrilha(ficha.habilidades, ficha.classe, "tecnico", 65),
    };
    const virada = sincronizarHabilidadesDaTrilha(
      comPoderes.habilidades,
      "combatente",
      null,
      65
    );
    expect(virada.some((habilidade) => habilidade.id.startsWith("trilha:"))).toBe(false);
  });
});

describe("Inventário Otimizado (Técnico) na carga", () => {
  it("soma o Intelecto à Força", () => {
    expect(bonusForcaCargaDaTrilha("especialista", "tecnico", 10, 3)).toBe(3);
    expect(bonusForcaCargaDaTrilha("especialista", "tecnico", 5, 3)).toBe(0);
    expect(bonusForcaCargaDaTrilha("especialista", "infiltrador", 99, 3)).toBe(0);
    expect(bonusForcaCargaDaTrilha("combatente", "tecnico", 99, 3)).toBe(0);
  });

  it("o motor usa a Força + Intelecto nos espaços máximos", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.classe = "especialista";
    ficha.atributos = { ...ficha.atributos, for: 1, int: 3 };
    ficha.inventario = { itens: [], nota: "" };

    const semTrilha = calcularResumoDerivados({ ...ficha, trilhaId: null });
    const comTecnico = calcularResumoDerivados({ ...ficha, trilhaId: "tecnico" });

    expect(comTecnico.carga.espacosMax - semTrilha.carga.espacosMax).toBe(15);
    expect(comTecnico.carga.espacosMax).toBe(20);
  });
});
