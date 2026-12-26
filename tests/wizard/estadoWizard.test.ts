import { describe, expect, it } from "vitest";

import type { RascunhoAgente } from "@/components/wizard/estadoWizard";
import {
  aplicarOrigemPersonalizada,
  aplicarOrigemPronta,
  chavesPericiasEscolhidas,
  combinarValidacoes,
  criarRascunhoInicial,
  montarFicha,
  origemProntaDoRascunho,
  periciasDaOrigemEfetivas,
  reconciliarRascunho,
  validarCustoHabilidadeOrigem,
  validarEtapaClasse,
  validarEtapaIdentidade,
  validarEtapaOrigem,
  validarNomeOrigem,
  validarNex,
  validarPericiasOrigem,
} from "@/components/wizard/estadoWizard";
import type { ChavePericia } from "@/lib/dados/pericias";
import { buscarOrigemPorId, ID_ORIGEM_PERSONALIZADA } from "@/lib/regras/origens";
import { validarCriacaoAtributos } from "@/lib/regras/atributos";
import { fichaSchema } from "@/schemas/ficha";

/**
 * Rascunho coerente com o exemplo fictício da Parte 1A:
 * Combatente NEX 35%, atributos { agi 2, for 1, int 2, pre 1, vig 3 },
 * Transcender em 30% → PV 65, PE 21, Sanidade 27.
 */
function rascunhoExemplo(): RascunhoAgente {
  return {
    ...criarRascunhoInicial(),
    atributos: { agi: 2, for: 1, int: 2, pre: 1, vig: 3 },
    origem: "Origem Exemplo",
    referenciaPaginaOrigem: "pág. XX",
    habilidadeOrigem: { nome: "Habilidade Exemplo", descricao: "Texto fictício", custo: "2" },
    periciasOrigem: ["furtividade", "intuicao"],
    classe: "combatente",
    nex: 35,
    niveisTranscender: [30],
    escolhasGrupo: ["pontaria", "reflexos"],
    periciasClasse: ["investigacao", "percepcao", "vontade"],
    nome: "  Exemplo Fictício  ",
    jogador: "Jogador Exemplo",
    patente: "Recruta",
    prestigio: 5,
    notas: "Notas fictícias",
    avatarUrl: "",
  };
}

describe("estadoWizard — estado inicial", () => {
  it("inicia os 5 atributos em 1 (soma 5, reserva de 4 pontos)", () => {
    const rascunho = criarRascunhoInicial();
    const validacao = validarCriacaoAtributos(rascunho.atributos);

    expect(rascunho.atributos).toEqual({ agi: 1, for: 1, int: 1, pre: 1, vig: 1 });
    expect(validacao.soma).toBe(5);
    expect(validacao.pontosRestantes).toBe(4);
    expect(validacao.valido).toBe(false);
  });

  it("começa em Combatente, NEX 5% e sem perícias escolhidas", () => {
    const rascunho = criarRascunhoInicial();

    expect(rascunho.classe).toBe("combatente");
    expect(rascunho.nex).toBe(5);
    expect(rascunho.periciasOrigem).toEqual([]);
    expect(rascunho.periciasClasse).toEqual([]);
    expect(rascunho.niveisTranscender).toEqual([]);
    expect(rascunho.patente).toBe("Recruta");
    expect(rascunho.prestigio).toBe(0);
  });
});

describe("estadoWizard — montarFicha", () => {
  it("gera documento válido em fichaSchema com derivados do motor", () => {
    const ficha = montarFicha(rascunhoExemplo());

    expect(fichaSchema.safeParse(ficha).success).toBe(true);
    expect(ficha.versaoSchema).toBe("1.0.0");
    expect(ficha.edicaoId).toBe("op-1e");
    expect(ficha.progressao).toMatchObject({
      nex: 35,
      passo: 7,
      g: 6,
      limitePePorTurno: 7,
      niveisTranscender: [30],
    });
  });

  it("aplica PV 65, PE 21 e Sanidade 27 (Combatente NEX 35% com Transcender)", () => {
    const ficha = montarFicha(rascunhoExemplo());

    expect(ficha.vitais.pv.max).toBe(65);
    expect(ficha.vitais.pe.max).toBe(21);
    expect(ficha.vitais.sanidade.max).toBe(27);
    expect(ficha.vitais.pv.atual).toBe(65);
    expect(ficha.vitais.pv.temporario).toBe(0);
    expect(ficha.vitais.pv.sobrescreverMax).toBeNull();
  });

  it("sem Transcender a Sanidade máxima volta a 30", () => {
    const ficha = montarFicha({ ...rascunhoExemplo(), niveisTranscender: [] });

    expect(ficha.vitais.sanidade.max).toBe(30);
    expect(ficha.progressao.niveisTranscender).toEqual([]);
  });

  it("marca as 7 perícias como treinado no atributo padrão de cada uma", () => {
    const ficha = montarFicha(rascunhoExemplo());

    expect(Object.keys(ficha.pericias).sort()).toEqual(
      ["furtividade", "intuicao", "investigacao", "percepcao", "pontaria", "reflexos", "vontade"].sort()
    );
    expect(ficha.pericias.luta).toBeUndefined();
    expect(ficha.pericias.pontaria).toEqual({ grau: "treinado", atributo: "agi", bonus: 0 });
    expect(ficha.pericias.vontade).toEqual({ grau: "treinado", atributo: "pre", bonus: 0 });
  });

  it("converte a habilidade da Origem em item de ficha.habilidades", () => {
    const ficha = montarFicha(rascunhoExemplo());

    // Duas entradas: a da Origem (digitada) e a pronta da classe (Combatente).
    expect(ficha.habilidades).toHaveLength(2);
    expect(ficha.habilidades[0]).toMatchObject({
      nome: "Habilidade Exemplo",
      descricao: "Texto fictício",
      custo: 2,
      referenciaPagina: "pág. XX",
    });
    expect(ficha.habilidades[1]).toMatchObject({
      id: "classe:ataque_especial",
      nome: "Ataque Especial",
      arteId: "ataque_especial",
    });
  });

  it("já entrega as habilidades da classe escolhida", () => {
    const combatente = montarFicha({ ...rascunhoExemplo(), classe: "combatente" });
    const especialista = montarFicha({ ...rascunhoExemplo(), classe: "especialista" });
    const ocultista = montarFicha({ ...rascunhoExemplo(), classe: "ocultista" });

    const deClasse = (ficha: ReturnType<typeof montarFicha>) =>
      ficha.habilidades.filter((item) => item.id.startsWith("classe:")).map((item) => item.id);

    expect(deClasse(combatente)).toEqual(["classe:ataque_especial"]);
    expect(deClasse(especialista)).toEqual(["classe:ecletico", "classe:perito"]);
    expect(deClasse(ocultista)).toEqual([
      "classe:escolhido_pelo_outro_lado",
      "classe:camuflar_ocultismo",
      "classe:criar_selo",
      "classe:envolto_em_misterio",
    ]);

    // A habilidade digitada na Origem continua no lugar.
    for (const ficha of [combatente, especialista, ocultista]) {
      expect(ficha.habilidades[0].nome).toBe("Habilidade Exemplo");
      expect(fichaSchema.safeParse(ficha).success).toBe(true);
    }
  });

  it("não cria habilidade quando o nome está vazio", () => {
    const rascunho = rascunhoExemplo();
    const ficha = montarFicha({
      ...rascunho,
      habilidadeOrigem: { nome: "   ", descricao: "ignorada", custo: "" },
    });

    // Sem poder digitado, só a habilidade pronta da classe (Combatente).
    expect(ficha.habilidades.map((item) => item.id)).toEqual(["classe:ataque_especial"]);
  });

  it("normaliza nome, subclasse, avatar e patente vazios", () => {
    const ficha = montarFicha({
      ...rascunhoExemplo(),
      nome: "   ",
      subclasse: "  ",
      avatarUrl: "   ",
      patente: " ",
      prestigio: -3,
    });

    expect(ficha.nome).toBe("Agente sem nome");
    expect(ficha.subclasse).toBeNull();
    expect(ficha.avatarUrl).toBeNull();
    expect(ficha.patente).toBe("Recruta");
    expect(ficha.prestigio).toBe(0);
  });

  it("usa deslocamento padrão de 9 m e inventário vazio", () => {
    const ficha = montarFicha(rascunhoExemplo());

    expect(ficha.deslocamento).toBe(9);
    expect(ficha.inventario).toEqual({ itens: [], nota: "" });
    expect(ficha.ataques).toEqual([]);
    expect(ficha.rituais).toEqual([]);
    expect(ficha.condicoes).toEqual([]);
    expect(ficha.modificadores).toEqual({ defesa: 0, dtRitual: 0, cargaBonus: 0, deslocamento: 0 });
  });
});

describe("estadoWizard — chavesPericiasEscolhidas", () => {
  it("ordena Origem → obrigatórias → grupos → livres e remove repetidas", () => {
    const rascunho: RascunhoAgente = {
      ...criarRascunhoInicial(),
      classe: "ocultista",
      periciasOrigem: ["vontade", "furtividade"],
      escolhasGrupo: [],
      periciasClasse: [],
    };

    // "vontade" é origem e também obrigatória do Ocultista: aparece uma única vez.
    expect(chavesPericiasEscolhidas(rascunho)).toEqual(["vontade", "furtividade", "ocultismo"]);
  });
});

describe("estadoWizard — reconciliarRascunho", () => {
  it("remove níveis de Transcender acima do NEX atual", () => {
    const rascunho = reconciliarRascunho({
      ...rascunhoExemplo(),
      nex: 20,
      niveisTranscender: [30, 10],
    });

    expect(rascunho.niveisTranscender).toEqual([10]);
  });

  it("descarta escolhas livres que repetem perícia da Origem ou de grupo", () => {
    const rascunho = reconciliarRascunho({
      ...rascunhoExemplo(),
      periciasClasse: ["pontaria", "furtividade", "investigacao"],
    });

    expect(rascunho.periciasClasse).toEqual(["investigacao"]);
  });

  it("descarta perícia obrigatória da classe escolhida como livre", () => {
    const rascunho = reconciliarRascunho({
      ...criarRascunhoInicial(),
      classe: "ocultista",
      atributos: { agi: 1, for: 1, int: 1, pre: 1, vig: 5 },
      escolhasGrupo: [],
      periciasClasse: ["ocultismo", "investigacao"],
    });

    expect(rascunho.periciasClasse).toEqual(["investigacao"]);
  });

  it("limita as escolhas livres ao total permitido pela classe e pelo INT", () => {
    // Especialista com INT 1 → 7 + 1 = 8 escolhas livres.
    const rascunho = reconciliarRascunho({
      ...criarRascunhoInicial(),
      classe: "especialista",
      atributos: { agi: 1, for: 1, int: 1, pre: 3, vig: 3 },
      escolhasGrupo: [],
      periciasClasse: [
        "acrobacia",
        "atletismo",
        "atualidades",
        "ciencias",
        "medicina",
        "percepcao",
        "religiao",
        "tatica",
        "tecnologia",
      ],
    });

    expect(rascunho.periciasClasse).toHaveLength(8);
  });

  it("ao trocar para uma classe sem grupos, zera as escolhas de grupo", () => {
    const rascunho = reconciliarRascunho({
      ...rascunhoExemplo(),
      classe: "ocultista",
    });

    expect(rascunho.escolhasGrupo).toEqual([]);
  });

  it("preserva escolhas de grupo válidas da classe atual", () => {
    const rascunho = reconciliarRascunho(rascunhoExemplo());

    expect(rascunho.escolhasGrupo).toEqual(["pontaria", "reflexos"]);
  });
});

describe("estadoWizard — validarEtapaClasse", () => {
  it("aceita um rascunho completo", () => {
    expect(validarEtapaClasse(rascunhoExemplo())).toEqual({ valido: true, erros: [] });
  });

  it("acusa grupo de escolha única pendente", () => {
    const validacao = validarEtapaClasse({
      ...rascunhoExemplo(),
      escolhasGrupo: ["pontaria", null],
    });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("Escolha obrigatória da classe pendente");
    expect(validacao.erros.join(" ")).toContain("Fortitude ou Reflexos");
  });

  it("acusa escolhas livres faltando", () => {
    const validacao = validarEtapaClasse({
      ...rascunhoExemplo(),
      periciasClasse: ["investigacao"],
    });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("Faltam 2 escolha(s) livre(s)");
  });

  it("acusa NEX fora dos passos válidos", () => {
    const validacao = validarEtapaClasse({ ...rascunhoExemplo(), nex: 12 });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("NEX inválido");
  });

  it("acusa níveis de Transcender acima do NEX", () => {
    const validacao = validarEtapaClasse({ ...rascunhoExemplo(), niveisTranscender: [40] });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("acima do NEX atual");
  });
});

describe("estadoWizard — validarEtapaOrigem", () => {
  it("aceita origem nomeada com exatamente 2 perícias", () => {
    expect(validarEtapaOrigem(rascunhoExemplo())).toEqual({ valido: true, erros: [] });
  });

  it("exige o nome da Origem", () => {
    const validacao = validarEtapaOrigem({ ...rascunhoExemplo(), origem: "   " });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("Informe o nome da Origem");
  });

  it("exige exatamente 2 perícias da Origem", () => {
    const comUma = validarEtapaOrigem({ ...rascunhoExemplo(), periciasOrigem: ["furtividade"] });
    const comTres = validarEtapaOrigem({
      ...rascunhoExemplo(),
      periciasOrigem: ["furtividade", "intuicao", "vontade"],
    });

    expect(comUma.erros.join(" ")).toContain("exatamente 2 perícias");
    expect(comTres.valido).toBe(false);
  });

  it("recusa custo de habilidade que não é inteiro positivo", () => {
    const validacao = validarEtapaOrigem({
      ...rascunhoExemplo(),
      habilidadeOrigem: { nome: "X", descricao: "", custo: "1,5" },
    });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("custo da habilidade");
  });

  it("aceita custo vazio (habilidade sem custo)", () => {
    const validacao = validarEtapaOrigem({
      ...rascunhoExemplo(),
      habilidadeOrigem: { nome: "", descricao: "", custo: "" },
    });

    expect(validacao.valido).toBe(true);
  });
});

describe("estadoWizard — validarEtapaIdentidade", () => {
  it("aceita identidade completa", () => {
    expect(validarEtapaIdentidade(rascunhoExemplo())).toEqual({ valido: true, erros: [] });
  });

  it("exige o nome do agente", () => {
    const validacao = validarEtapaIdentidade({ ...rascunhoExemplo(), nome: "  " });

    expect(validacao.erros).toContain("O nome do agente é obrigatório.");
  });

  it("exige prestígio inteiro maior ou igual a 0", () => {
    expect(validarEtapaIdentidade({ ...rascunhoExemplo(), prestigio: -1 }).valido).toBe(false);
    expect(validarEtapaIdentidade({ ...rascunhoExemplo(), prestigio: 1.5 }).valido).toBe(false);
  });

  it("aceita avatar http(s) e Data URL de imagem", () => {
    expect(
      validarEtapaIdentidade({ ...rascunhoExemplo(), avatarUrl: "https://exemplo.local/a.png" })
        .valido
    ).toBe(true);
    expect(
      validarEtapaIdentidade({
        ...rascunhoExemplo(),
        avatarUrl: "data:image/png;base64,iVBORw0KGgo=",
      }).valido
    ).toBe(true);
  });

  it("recusa avatar com esquema não permitido", () => {
    const validacao = validarEtapaIdentidade({
      ...rascunhoExemplo(),
      avatarUrl: "javascript:alert(1)",
    });

    expect(validacao.valido).toBe(false);
    expect(validacao.erros.join(" ")).toContain("http:// ou https://");
  });
});

describe("estadoWizard — origens do catálogo", () => {
  const desgarrado = buscarOrigemPorId("desgarrado")!;
  const policial = buscarOrigemPorId("policial")!;

  it("aplica nome, página, poder e as 2 perícias da origem pronta", () => {
    const rascunho = aplicarOrigemPronta(criarRascunhoInicial(), desgarrado);

    expect(rascunho.origemId).toBe("desgarrado");
    expect(rascunho.origem).toBe("Desgarrado");
    expect(rascunho.referenciaPaginaOrigem).toBe("18");
    expect(rascunho.habilidadeOrigem).toEqual({
      nome: "Calejado",
      descricao: desgarrado.poder.descricaoCurta,
      custo: "",
    });
    expect(rascunho.periciasOrigem).toEqual(["fortitude", "sobrevivencia"]);
    expect(origemProntaDoRascunho(rascunho)?.id).toBe("desgarrado");
    expect(validarEtapaOrigem(rascunho).valido).toBe(true);
  });

  it("resolve as perícias da origem pelo catálogo, sem depender do estado local", () => {
    const rascunho = aplicarOrigemPronta(criarRascunhoInicial(), desgarrado);
    expect(periciasDaOrigemEfetivas({ ...rascunho, periciasOrigem: [] })).toEqual([
      "fortitude",
      "sobrevivencia",
    ]);
  });

  it("mantém escolha livre de 2 perícias no Amnésico", () => {
    const rascunho = aplicarOrigemPronta(criarRascunhoInicial(), buscarOrigemPorId("amnesico")!);

    expect(rascunho.periciasOrigem).toEqual([]);
    expect(validarEtapaOrigem(rascunho).valido).toBe(false);

    const comEscolha: RascunhoAgente = {
      ...rascunho,
      periciasOrigem: ["artes", "crime"] as ChavePericia[],
    };
    expect(validarEtapaOrigem(comEscolha).valido).toBe(true);
    expect(periciasDaOrigemEfetivas(comEscolha)).toEqual(["artes", "crime"]);
  });

  it("monta a ficha com origemId, habilidade origem:<slug> e bônus aplicados", () => {
    const rascunho = aplicarOrigemPronta(rascunhoExemplo(), desgarrado);
    const ficha = montarFicha(rascunho);

    expect(ficha.progressao.origemId).toBe("desgarrado");
    expect(ficha.versaoSchema).toBe("1.0.0");
    expect(ficha.habilidades.map((habilidade) => habilidade.id)).toEqual([
      "origem:desgarrado",
      "classe:ataque_especial",
    ]);
    // NEX 35% → passo 7: PV do motor (65) + 7 do Desgarrado.
    expect(ficha.vitais.pv.max).toBe(72);
    expect(ficha.progressao.limitePePorTurno).toBe(7);
    expect(ficha.pericias.fortitude?.grau).toBe("treinado");
    expect(ficha.pericias.sobrevivencia?.grau).toBe("treinado");
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
  });

  it("sobe o limite de PE/turno do Universitário no NEX 99%", () => {
    const universitario = buscarOrigemPorId("universitario")!;
    const rascunho = aplicarOrigemPronta(
      { ...criarRascunhoInicial(), nex: 99, classe: "ocultista" },
      universitario
    );
    const ficha = montarFicha(rascunho);

    expect(ficha.progressao.limitePePorTurno).toBe(21);
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
  });

  it("troca de origem trocando as perícias e sem duplicar a habilidade", () => {
    const comDesgarrado = aplicarOrigemPronta(rascunhoExemplo(), desgarrado);
    const comPolicial = aplicarOrigemPronta(comDesgarrado, policial);

    expect(comPolicial.origemId).toBe("policial");
    expect(comPolicial.periciasOrigem).toEqual(["percepcao", "pontaria"]);
    expect(comPolicial.habilidadeOrigem.nome).toBe("Patrulha");

    const ficha = montarFicha(comPolicial);
    expect(ficha.habilidades.filter((habilidade) => habilidade.id.startsWith("origem:"))).toHaveLength(1);
    expect(ficha.habilidades[0].id).toBe("origem:policial");
  });

  it("volta para origem personalizada limpando os dados do catálogo", () => {
    const rascunho = aplicarOrigemPersonalizada(aplicarOrigemPronta(rascunhoExemplo(), desgarrado));

    expect(rascunho.origemId).toBe(ID_ORIGEM_PERSONALIZADA);
    expect(rascunho.origem).toBe("");
    expect(rascunho.periciasOrigem).toEqual([]);
    expect(rascunho.habilidadeOrigem).toEqual({ nome: "", descricao: "", custo: "" });
    expect(origemProntaDoRascunho(rascunho)).toBeNull();

    const ficha = montarFicha({ ...rascunho, origem: "Origem caseira", periciasOrigem: ["artes", "crime"] });
    expect(ficha.progressao.origemId).toBe(ID_ORIGEM_PERSONALIZADA);
    expect(ficha.habilidades.filter((item) => item.id.startsWith("origem:"))).toHaveLength(0);
    expect(ficha.habilidades.map((item) => item.id)).toEqual(["classe:ataque_especial"]);
    expect(ficha.vitais.pv.max).toBe(65);
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
  });
});

describe("estadoWizard — validações por campo da Origem", () => {
  it("cobra o nome da Origem (vazio ou só espaços reprovam)", () => {
    const vazio = { ...criarRascunhoInicial(), origem: "   " };
    expect(validarNomeOrigem(vazio).valido).toBe(false);
    expect(validarNomeOrigem({ ...vazio, origem: "Assombrado" }).valido).toBe(true);
  });

  it("cobra exatamente as duas perícias da Origem", () => {
    const base = { ...criarRascunhoInicial(), origem: "Assombrado" };
    expect(validarPericiasOrigem({ ...base, periciasOrigem: ["furtividade"] }).valido).toBe(false);
    expect(
      validarPericiasOrigem({ ...base, periciasOrigem: ["furtividade", "intuicao"] }).valido
    ).toBe(true);
  });

  it("aceita origem do catálogo sem depender da escolha manual", () => {
    const definicao = buscarOrigemPorId("artista");
    expect(definicao).not.toBeNull();
    if (!definicao) throw new Error("origem do catálogo ausente");

    const rascunho = aplicarOrigemPronta(criarRascunhoInicial(), definicao);
    expect(periciasDaOrigemEfetivas(rascunho)).toHaveLength(2);
    expect(validarPericiasOrigem(rascunho).valido).toBe(true);
    expect(validarNomeOrigem(rascunho).valido).toBe(true);
  });

  it("aceita custo vazio, zero e inteiro positivo", () => {
    const base = criarRascunhoInicial();
    for (const custo of ["", "  ", "0", "2", "12"]) {
      expect(validarCustoHabilidadeOrigem({ ...base, habilidadeOrigem: { nome: "", descricao: "", custo } }).valido).toBe(true);
    }
  });

  it("recusa custo fracionário, negativo ou não numérico", () => {
    const base = criarRascunhoInicial();
    for (const custo of ["12,5", "2.5", "-3", "abc", "3 PE"]) {
      const resultado = validarCustoHabilidadeOrigem({
        ...base,
        habilidadeOrigem: { nome: "", descricao: "", custo },
      });
      expect(resultado.valido).toBe(false);
      expect(resultado.erros[0]).toContain("número inteiro");
    }
  });

  it("validarEtapaOrigem junta nome, perícias e custo", () => {
    const rascunho = {
      ...criarRascunhoInicial(),
      origem: "",
      periciasOrigem: [] as ChavePericia[],
      habilidadeOrigem: { nome: "", descricao: "", custo: "abc" },
    };

    const resultado = validarEtapaOrigem(rascunho);
    expect(resultado.valido).toBe(false);
    expect(resultado.erros).toHaveLength(3);
    expect(resultado.erros.join(" ")).toContain("nome da Origem");
    expect(resultado.erros.join(" ")).toContain("perícias");
    expect(resultado.erros.join(" ")).toContain("número inteiro");
  });
});

describe("estadoWizard — combinarValidacoes e NEX", () => {
  it("concatena sem repetir a mesma mensagem", () => {
    const repetida = { valido: false, erros: ["mesma mensagem"] };
    const resultado = combinarValidacoes(repetida, repetida, { valido: true, erros: [] });

    expect(resultado.valido).toBe(false);
    expect(resultado.erros).toEqual(["mesma mensagem"]);
  });

  it("aprova quando todas as validações aprovam", () => {
    const resultado = combinarValidacoes(
      { valido: true, erros: [] },
      { valido: true, erros: [] }
    );
    expect(resultado).toEqual({ valido: true, erros: [] });
  });

  it("valida o NEX contra a tabela de passos", () => {
    expect(validarNex({ ...criarRascunhoInicial(), nex: 5 }).valido).toBe(true);
    expect(validarNex({ ...criarRascunhoInicial(), nex: 99 }).valido).toBe(true);
    expect(validarNex({ ...criarRascunhoInicial(), nex: 33 }).valido).toBe(false);
    expect(validarNex({ ...criarRascunhoInicial(), nex: 100 }).valido).toBe(false);
  });
});
