import { describe, expect, it } from "vitest";

import {
  poderesDaTrilhaAte,
  trilhaPorChave,
  trilhasDaClasse,
} from "@/lib/dados/habilidades/trilhas";
import { TRILHAS_COMBATENTE } from "@/lib/dados/habilidades/trilhasCombatente";
import {
  PREFIXO_HABILIDADE_TRILHA,
  chaveDaTrilhaDoId,
  descricaoDoPoder,
  ehHabilidadeDeTrilha,
  idHabilidadeTrilha,
  proximoPoderDaTrilha,
  rotuloDaTrilha,
  sincronizarHabilidadesDaTrilha,
  slugDoPoder,
  trilhaDaFicha,
} from "@/lib/regras/trilhas";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import { sincronizarTrilhaDaFicha } from "@/lib/regras/trilhas";
import { criarRascunhoInicial, montarFicha } from "@/components/wizard/estadoWizard";
import type { Habilidade } from "@/schemas/ficha";

const HABILIDADES: Habilidade[] = [];

describe("trilhas de Combatente", () => {
  it("traz as cinco trilhas com quatro poderes cada, nos NEX da regra", () => {
    expect(TRILHAS_COMBATENTE.map((trilha) => trilha.nome)).toEqual([
      "Aniquilador",
      "Comandante de Campo",
      "Guerreiro",
      "Operações Especiais",
      "Tropa de Choque",
    ]);

    for (const trilha of TRILHAS_COMBATENTE) {
      expect(trilha.classe).toBe("combatente");
      expect(trilha.poderes.map((poder) => poder.nex)).toEqual([10, 40, 65, 99]);
      expect(trilha.poderes.every((poder) => poder.nome.length > 0)).toBe(true);
      expect(trilha.poderes.every((poder) => poder.descricao.length > 0)).toBe(true);
    }
  });

  it("transcreve os nomes dos poderes de cada trilha", () => {
    const nomes = Object.fromEntries(
      TRILHAS_COMBATENTE.map((trilha) => [trilha.chave, trilha.poderes.map((poder) => poder.nome)])
    );

    expect(nomes.aniquilador).toEqual([
      "A Favorita",
      "Técnica Secreta",
      "Técnica Sublime",
      "Máquina de Matar",
    ]);
    expect(nomes["comandante-de-campo"]).toEqual([
      "Inspirar Confiança",
      "Estrategista",
      "Brecha na Guarda",
      "Oficial Comandante",
    ]);
    expect(nomes.guerreiro).toEqual([
      "Técnica Letal",
      "Revidar",
      "Força Opressora",
      "Potência Máxima",
    ]);
    expect(nomes["operacoes-especiais"]).toEqual([
      "Iniciativa Aprimorada",
      "Ataque Extra",
      "Surto de Adrenalina",
      "Sempre Alerta",
    ]);
    expect(nomes["tropa-de-choque"]).toEqual([
      "Casca Grossa",
      "Cai Dentro",
      "Duro de Matar",
      "Inquebrável",
    ]);
  });

  it("não deixa hifenização quebrada do PDF nem marca d'água", () => {
    const textos = TRILHAS_COMBATENTE.flatMap((trilha) => [
      trilha.descricao,
      ...trilha.poderes.flatMap((poder) => [
        poder.descricao,
        ...(poder.opcoes ?? []).map((opcao) => opcao.descricao),
      ]),
    ]);

    for (const texto of textos) {
      expect(texto).not.toMatch(
        /companhei ros|au mento|ata que|ro dada|afeta dos|oponen te|machu cado|re sistir|calcula das|inteli gente|empur rar/i
      );
      expect(texto).not.toMatch(/@|joão victor|jvra/i);
      expect(texto.trim()).toBe(texto);
    }
  });

  it("guarda os efeitos da Técnica Secreta e da Sublime", () => {
    const aniquilador = trilhaPorChave("aniquilador")!;
    const secreta = aniquilador.poderes[1]!;
    const sublime = aniquilador.poderes[2]!;

    expect(secreta.opcoes?.map((opcao) => opcao.nome)).toEqual(["Amplo", "Destruidor"]);
    expect(sublime.opcoes?.map((opcao) => opcao.nome)).toEqual(["Letal", "Perfurante"]);

    // Os efeitos entram na descrição da habilidade, um por linha.
    const texto = descricaoDoPoder(secreta);
    expect(texto.split("\n")).toHaveLength(3);
    expect(texto).toContain("Amplo. O ataque pode atingir um alvo adicional");
  });

  it("monta ids determinísticos e legíveis", () => {
    expect(slugDoPoder("A Favorita")).toBe("a-favorita");
    expect(slugDoPoder("Técnica Secreta")).toBe("tecnica-secreta");
    expect(idHabilidadeTrilha("aniquilador", "A Favorita")).toBe("trilha:aniquilador:a-favorita");
    expect(chaveDaTrilhaDoId("trilha:guerreiro:revidar")).toBe("guerreiro");
    expect(ehHabilidadeDeTrilha("trilha:guerreiro:revidar")).toBe(true);
    expect(ehHabilidadeDeTrilha("classe:ataque_especial")).toBe(false);
    expect(PREFIXO_HABILIDADE_TRILHA).toBe("trilha:");
  });

  it("resolve a trilha só na classe dela", () => {
    expect(trilhaDaFicha("combatente", "aniquilador")?.nome).toBe("Aniquilador");
    expect(trilhaDaFicha("combatente", "inexistente")).toBeNull();
    expect(trilhaDaFicha("especialista", "aniquilador")).toBeNull();
    expect(trilhaDaFicha("combatente", null)).toBeNull();
  });

  it("libera os poderes conforme o NEX", () => {
    const trilha = trilhaPorChave("operacoes-especiais")!;
    expect(poderesDaTrilhaAte(trilha, 5)).toHaveLength(0);
    expect(poderesDaTrilhaAte(trilha, 10).map((poder) => poder.nome)).toEqual([
      "Iniciativa Aprimorada",
    ]);
    expect(poderesDaTrilhaAte(trilha, 64)).toHaveLength(2);
    expect(poderesDaTrilhaAte(trilha, 65)).toHaveLength(3);
    expect(poderesDaTrilhaAte(trilha, 99)).toHaveLength(4);
    expect(proximoPoderDaTrilha(trilha, 10)?.nex).toBe(40);
    expect(proximoPoderDaTrilha(trilha, 99)).toBeNull();
  });

  it("sincroniza os poderes com NEX, sem duplicar e sem tocar no resto", () => {
    const daClasse = sincronizarHabilidadesDeClasse(HABILIDADES, "combatente", 10);
    const comTrilha = sincronizarHabilidadesDaTrilha(
      daClasse,
      "combatente",
      "guerreiro",
      // NEX 65% libera três poderes.
      65
    );

    expect(comTrilha.map((habilidade) => habilidade.id)).toEqual([
      "classe:ataque_especial",
      "trilha:guerreiro:tecnica-letal",
      "trilha:guerreiro:revidar",
      "trilha:guerreiro:forca-opressora",
    ]);

    // Idempotente.
    expect(sincronizarHabilidadesDaTrilha(comTrilha, "combatente", "guerreiro", 65)).toEqual(
      comTrilha
    );

    // Habilidade criada à mão passa intacta.
    const manual: Habilidade = {
      id: "minha-habilidade",
      nome: "Minha habilidade",
      descricao: "",
      custo: null,
      referenciaPagina: null,
    };
    const comManual = sincronizarHabilidadesDaTrilha([...comTrilha, manual], "combatente", "guerreiro", 65);
    expect(comManual.some((habilidade) => habilidade.id === "minha-habilidade")).toBe(true);
  });

  it("troca de trilha troca os poderes e descer o NEX tira os futuros", () => {
    const comGuerreiro = sincronizarHabilidadesDaTrilha(HABILIDADES, "combatente", "guerreiro", 40);
    const comTropa = sincronizarHabilidadesDaTrilha(
      comGuerreiro,
      "combatente",
      "tropa-de-choque",
      40
    );

    const ids = comTropa.map((habilidade) => habilidade.id);
    expect(ids).toContain("trilha:tropa-de-choque:casca-grossa");
    expect(ids).toContain("trilha:tropa-de-choque:cai-dentro");
    expect(ids.some((id) => id.startsWith("trilha:guerreiro:"))).toBe(false);

    const semTrilha = sincronizarHabilidadesDaTrilha(comTropa, "combatente", null, 40);
    expect(semTrilha).toHaveLength(0);
  });

  it("não deixa poder de outra classe na ficha", () => {
    const comGuerreiro = sincronizarHabilidadesDaTrilha(HABILIDADES, "combatente", "guerreiro", 99);
    expect(comGuerreiro).toHaveLength(4);
    expect(sincronizarHabilidadesDaTrilha(comGuerreiro, "especialista", "guerreiro", 99)).toHaveLength(
      0
    );
  });

  it("rotula a trilha oficial e a de autoria própria", () => {
    const ficha = criarExemploFichaPadrao();
    expect(rotuloDaTrilha({ ...ficha, trilhaId: "aniquilador", subclasse: null })).toBe("Aniquilador");
    expect(rotuloDaTrilha({ ...ficha, trilhaId: null, subclasse: "Minha trilha" })).toBe(
      "Minha trilha"
    );
    expect(rotuloDaTrilha({ ...ficha, trilhaId: null, subclasse: null })).toBeNull();
    expect(trilhasDaClasse("combatente")).toHaveLength(5);
    expect(trilhasDaClasse("especialista")).toHaveLength(5);
    expect(trilhasDaClasse("ocultista")).toHaveLength(0);
  });
});

describe("trilhas no wizard", () => {
  it("a ficha criada já nasce com os poderes da trilha escolhida", () => {
    const rascunho = {
      ...criarRascunhoInicial(),
      classe: "combatente" as const,
      nex: 40,
      trilhaId: "guerreiro",
    };
    const ficha = montarFicha(rascunho);

    expect(ficha.trilhaId).toBe("guerreiro");
    expect(ficha.subclasse).toBeNull();
    expect(ficha.habilidades.map((habilidade) => habilidade.id)).toContain(
      "trilha:guerreiro:tecnica-letal"
    );
    expect(ficha.habilidades.map((habilidade) => habilidade.id)).toContain(
      "trilha:guerreiro:revidar"
    );
    // NEX 40% ainda não libera Força Opressora (65%).
    expect(ficha.habilidades.map((habilidade) => habilidade.id)).not.toContain(
      "trilha:guerreiro:forca-opressora"
    );
  });

  it("trilha autoral não inventa poderes", () => {
    const rascunho = {
      ...criarRascunhoInicial(),
      classe: "combatente" as const,
      nex: 40,
      trilhaId: "autoral",
      subclasse: "Minha trilha da casa",
    };
    const ficha = montarFicha(rascunho);

    expect(ficha.trilhaId).toBe("autoral");
    expect(ficha.subclasse).toBe("Minha trilha da casa");
    expect(ficha.habilidades.some((habilidade) => habilidade.id.startsWith("trilha:"))).toBe(false);
  });
});

describe("sincronizarTrilhaDaFicha", () => {
  it("devolve null quando a ficha já está em dia", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.classe = "combatente";
    ficha.trilhaId = "guerreiro";
    ficha.progressao = { ...ficha.progressao, nex: 40 };
    const pronta = sincronizarTrilhaDaFicha(ficha) ?? ficha;

    expect(sincronizarTrilhaDaFicha(pronta)).toBeNull();
  });

  it("recupera os poderes de uma ficha importada sem tocar no resto", () => {
    const ficha = criarExemploFichaPadrao();
    ficha.classe = "combatente";
    ficha.trilhaId = "tropa-de-choque";
    ficha.progressao = { ...ficha.progressao, nex: 65 };
    const manual = { id: "manual", nome: "Anotação", descricao: "", custo: null, referenciaPagina: null };
    ficha.habilidades = [manual];

    const sincronizada = sincronizarTrilhaDaFicha(ficha);

    expect(sincronizada).not.toBeNull();
    const ids = sincronizada!.habilidades.map((habilidade) => habilidade.id);
    expect(ids[0]).toBe("manual");
    expect(ids).toEqual([
      "manual",
      "trilha:tropa-de-choque:casca-grossa",
      "trilha:tropa-de-choque:cai-dentro",
      "trilha:tropa-de-choque:duro-de-matar",
    ]);
  });
});
