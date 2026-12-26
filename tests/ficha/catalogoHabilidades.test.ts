import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { ARTES_HABILIDADES } from "@/components/ficha/artesHabilidade";
import { CLASSES } from "@/lib/dados/classes";
import {
  CATALOGO_POR_GRUPO,
  HABILIDADES_PRONTAS,
  MARCOS_POR_CLASSE,
  ROTULOS_GRUPO,
  classeValidaNoCatalogo,
  custoPeNoNex,
  definicaoPorChave,
  degrauNoNex,
  degrausAte,
  definicoesDoGrupo,
  grupoValido,
  gruposVisiveis,
  habilidadesDaClasse,
  habilidadesDisponiveis,
  habilidadesGerais,
  marcosDaClasse,
  nexValidoNoCatalogo,
} from "@/lib/dados/habilidades";
import { PASSOS_NEX } from "@/lib/dados/nex";
import {
  PREFIXO_HABILIDADE_CLASSE,
  adicionarHabilidadeDaClasse,
  criarHabilidadeDaClasse,
  ehHabilidadeDeClasse,
  habilidadesDeClasseParaFicha,
  idHabilidadeClasse,
  migrarHabilidadesDeClasse,
  sincronizarHabilidadesDeClasse,
} from "@/lib/regras/habilidadesClasse";
import type { Ficha } from "@/schemas/ficha";
import { criarExemploFichaPadrao, fichaSchema, habilidadeSchema } from "@/schemas/ficha";

const ATAQUE_ESPECIAL = definicaoPorChave("ataque_especial")!;
const PERITO = definicaoPorChave("perito")!;
const ECLETICO = definicaoPorChave("ecletico")!;

function fichaCom(parcial: { classe?: Ficha["classe"]; nex?: number } = {}): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.classe = parcial.classe ?? "combatente";
  ficha.progressao = { ...ficha.progressao, nex: parcial.nex ?? 35 };
  return ficha;
}

function montar(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaHabilidades, { ficha, onAtualizar: () => undefined })
  );
}

describe("catálogo separado por grupo", () => {
  it("expõe um grupo por classe e um grupo de gerais", () => {
    expect(Object.keys(CATALOGO_POR_GRUPO).sort()).toEqual(
      [...CLASSES.map((classe) => classe.chave), "gerais"].sort()
    );

    for (const classe of CLASSES) {
      expect(definicoesDoGrupo(classe.chave)).toBe(habilidadesDaClasse(classe.chave));
      expect(ROTULOS_GRUPO[classe.chave]).toBe(classe.rotulo);
    }

    expect(definicoesDoGrupo("gerais")).toBe(habilidadesGerais());
    expect(ROTULOS_GRUPO.gerais).toBe("Gerais");
    expect(grupoValido("gerais")).toBe(true);
    expect(grupoValido("combatente")).toBe(true);
    expect(grupoValido("andarilho")).toBe(false);
  });

  it("não mistura grupos: toda entrada pertence à lista do seu grupo", () => {
    for (const [grupo, definicoes] of Object.entries(CATALOGO_POR_GRUPO)) {
      for (const definicao of definicoes) {
        expect(definicao.grupo, `${definicao.chave}: grupo errado`).toBe(grupo);
      }
    }

    expect(HABILIDADES_PRONTAS).toHaveLength(
      Object.values(CATALOGO_POR_GRUPO).reduce((soma, lista) => soma + lista.length, 0)
    );
  });

  it("mantém chaves únicas no catálogo inteiro", () => {
    const chaves = HABILIDADES_PRONTAS.map((definicao) => definicao.chave);
    expect(new Set(chaves).size).toBe(chaves.length);
  });

  it("valida cada entrada: grupo, NEX da tabela, descrição e custo", () => {
    for (const definicao of HABILIDADES_PRONTAS) {
      expect(definicao.chave).toMatch(/^[a-z0-9_]+$/);
      expect(grupoValido(definicao.grupo), `${definicao.chave}: grupo`).toBe(true);
      expect(nexValidoNoCatalogo(definicao.nexMinimo), `${definicao.chave}: NEX`).toBe(true);
      expect(
        definicao.descricao.trim().length,
        `${definicao.chave}: descrição curta demais`
      ).toBeGreaterThan(40);
      if (definicao.custoPe !== null) {
        expect(Number.isInteger(definicao.custoPe)).toBe(true);
        expect(definicao.custoPe).toBeGreaterThanOrEqual(0);
      }
    }

    // O Combatente é o grupo que já tem material: Ataque Especial no NEX 5%.
    expect(habilidadesDaClasse("combatente").map((item) => item.chave)).toContain(
      "ataque_especial"
    );
    expect(ATAQUE_ESPECIAL.grupo).toBe("combatente");
    expect(ATAQUE_ESPECIAL.nexMinimo).toBe(5);
    expect(ATAQUE_ESPECIAL.custoPe).toBe(2);
  });

  it("liga a arte pelo nome da chave, sem 404", () => {
    for (const definicao of HABILIDADES_PRONTAS) {
      const arte = ARTES_HABILIDADES[definicao.chave];
      if (!arte) continue; // arte é opcional: o cartão cai no layout limpo
      expect(arte.imagem.startsWith("/habilidades/")).toBe(true);
    }

    expect(ARTES_HABILIDADES.ataque_especial?.imagem).toBe("/habilidades/ataque_especial.jpg");
    expect(ARTES_HABILIDADES.ecletico?.imagem).toBe("/habilidades/ecletico.jpg");
    expect(ARTES_HABILIDADES.perito?.imagem).toBe("/habilidades/perito.webp");
    expect(ARTES_HABILIDADES.perito?.modo).toBe("recorte");
    expect(ARTES_HABILIDADES.escolhido_pelo_outro_lado?.imagem).toBe(
      "/habilidades/escolhido_pelo_outro_lado.jpg"
    );
  });
});

describe("progressão por NEX", () => {
  it("segue a Tabela 1.3: 2/+5, 3/+10, 4/+15 e 5/+20", () => {
    expect(ATAQUE_ESPECIAL.degraus).toEqual([
      { nex: 5, custoPe: 2, bonus: "+5" },
      { nex: 25, custoPe: 3, bonus: "+10" },
      { nex: 55, custoPe: 4, bonus: "+15" },
      { nex: 85, custoPe: 5, bonus: "+20" },
    ]);
  });

  it("libera só os degraus do NEX atual", () => {
    expect(degrausAte(ATAQUE_ESPECIAL, 5).map((degrau) => degrau.custoPe)).toEqual([2]);
    expect(degrausAte(ATAQUE_ESPECIAL, 24).map((degrau) => degrau.custoPe)).toEqual([2]);
    expect(degrausAte(ATAQUE_ESPECIAL, 25).map((degrau) => degrau.custoPe)).toEqual([2, 3]);
    expect(degrausAte(ATAQUE_ESPECIAL, 55).map((degrau) => degrau.bonus)).toEqual([
      "+5",
      "+10",
      "+15",
    ]);
    expect(degrausAte(ATAQUE_ESPECIAL, 99)).toHaveLength(4);

    expect(degrauNoNex(ATAQUE_ESPECIAL, 55)).toEqual({ nex: 55, custoPe: 4, bonus: "+15" });
    expect(custoPeNoNex(ATAQUE_ESPECIAL, 25)).toBe(3);
    expect(custoPeNoNex(ATAQUE_ESPECIAL, 35)).toBe(3);
    expect(custoPeNoNex(ATAQUE_ESPECIAL, 99)).toBe(5);
  });

  it("mantém os marcos da classe na tabela de passos e no mesmo degrau", () => {
    for (const classe of CLASSES) {
      const marcos = marcosDaClasse(classe.chave);
      const ordenados = [...marcos].sort((a, b) => a.nex - b.nex);
      expect(marcos.map((marco) => `${marco.nex}-${marco.nome}`)).toEqual(
        ordenados.map((marco) => `${marco.nex}-${marco.nome}`)
      );

      for (const marco of marcos) {
        expect(nexValidoNoCatalogo(marco.nex), `${marco.nome}: NEX`).toBe(true);
        if (!marco.chave) continue;

        const definicao = definicaoPorChave(marco.chave);
        expect(definicao, `${marco.chave}: chave do marco fora do catálogo`).not.toBeNull();
        expect(definicao?.grupo).toBe(classe.chave);

        // O detalhe do marco ("4 PE, +15") tem de ser o degrau daquele NEX;
        // habilidade sem degrau (Eclético) mostra só o custo base.
        const degrau = definicao ? degrauNoNex(definicao, marco.nex) : null;
        const custo = definicao ? custoPeNoNex(definicao, marco.nex) : null;
        if (degrau) {
          expect(marco.detalhe).toBe(`${degrau.custoPe} PE, ${degrau.bonus}`);
        } else if (custo !== null) {
          expect(marco.detalhe).toBe(`${custo} PE`);
        }
      }
    }

    expect(marcosDaClasse("combatente")).toHaveLength(21);
    expect(marcosDaClasse("especialista")).toHaveLength(24);
    expect(marcosDaClasse("ocultista")).toHaveLength(21);
    expect(MARCOS_POR_CLASSE.combatente.map((marco) => marco.nex)).toEqual(
      expect.arrayContaining([5, 25, 55, 85, 99])
    );
    expect(
      marcosDaClasse("combatente").every((marco) =>
        (PASSOS_NEX as readonly number[]).includes(marco.nex)
      )
    ).toBe(true);
  });
});

describe("Especialista (Tabela 1.4)", () => {
  it("traz Eclético e Perito no grupo certo", () => {
    expect(habilidadesDaClasse("especialista").map((item) => item.chave)).toEqual([
      "ecletico",
      "perito",
      "engenhosidade",
    ]);

    // Engenhosidade: 2 PE adicionais no NEX 40% (veterano) e 4 PE no 75% (expert).
    expect(definicaoPorChave("engenhosidade")?.nexMinimo).toBe(40);
    expect(degrausAte(definicaoPorChave("engenhosidade")!, 40)).toEqual([
      { nex: 40, custoPe: 2, bonus: "veterano" },
    ]);
    expect(degrausAte(definicaoPorChave("engenhosidade")!, 75)).toEqual([
      { nex: 40, custoPe: 2, bonus: "veterano" },
      { nex: 75, custoPe: 4, bonus: "expert" },
    ]);

    expect(ECLETICO.grupo).toBe("especialista");
    expect(ECLETICO.custoPe).toBe(2);
    expect(ECLETICO.nexMinimo).toBe(5);
    expect(ECLETICO.degraus).toBeUndefined();

    expect(PERITO.grupo).toBe("especialista");
    expect(PERITO.custoPe).toBe(2);
    expect(PERITO.nexMinimo).toBe(5);
  });

  it("escala Perito nos mesmos NEX do Ataque Especial, mas com dado", () => {
    expect(PERITO.degraus).toEqual([
      { nex: 5, custoPe: 2, bonus: "+1d6" },
      { nex: 25, custoPe: 3, bonus: "+1d8" },
      { nex: 55, custoPe: 4, bonus: "+1d10" },
      { nex: 85, custoPe: 5, bonus: "+1d12" },
    ]);

    expect(degrauNoNex(PERITO, 55)).toEqual({ nex: 55, custoPe: 4, bonus: "+1d10" });
    expect(custoPeNoNex(PERITO, 85)).toBe(5);
    // Eclético não escala: custo fixo de 2 PE em qualquer NEX.
    expect(custoPeNoNex(ECLETICO, 99)).toBe(2);
    expect(degrausAte(ECLETICO, 99)).toHaveLength(0);
  });

  it("fica disponível a partir do NEX 5 e some para outras classes", () => {
    expect(habilidadesDisponiveis("especialista", 5).map((item) => item.chave)).toEqual([
      "ecletico",
      "perito",
    ]);
    expect(habilidadesDisponiveis("combatente", 99).map((item) => item.chave)).not.toContain(
      "perito"
    );
    expect(gruposVisiveis("especialista", 5).map((secao) => secao.grupo)).toEqual([
      "especialista",
    ]);
  });

  it("na aba, mostra a seção do Especialista e os gastos de Perito no NEX 55", () => {
    const ficha = fichaCom({ classe: "especialista", nex: 55 });
    ficha.habilidades = [criarHabilidadeDaClasse(PERITO)];

    const html = montar(ficha);

    expect(html).toContain("Adicionar habilidade");
    expect(html).toContain("Nova habilidade");
    expect(html).toContain("Perito");
    expect(html).toContain("2–4 PE");
    expect(html).toContain("+1d6 · 2 PE");
    expect(html).toContain("+1d8 · 3 PE");
    expect(html).toContain("+1d10 · 4 PE");
    expect(html).not.toContain("+1d12 · 5 PE");
    // A progressão da classe saiu da aba: vive só no modal "Progressão & NEX".
    expect(html).not.toContain("Progressão da classe");
    expect(html).not.toContain("Engenhosidade");
  });
});

describe("Ocultista (Tabela 1.5)", () => {
  const ESCOLHIDO = definicaoPorChave("escolhido_pelo_outro_lado")!;

  it("traz Escolhido pelo Outro Lado sem custo de PE", () => {
    expect(habilidadesDaClasse("ocultista").map((item) => item.chave)).toEqual([
      "escolhido_pelo_outro_lado",
      "camuflar_ocultismo",
      "criar_selo",
      "envolto_em_misterio",
    ]);

    expect(ESCOLHIDO.grupo).toBe("ocultista");
    expect(ESCOLHIDO.nome).toBe("Escolhido pelo Outro Lado");
    expect(ESCOLHIDO.custoPe).toBeNull();
    expect(ESCOLHIDO.nexMinimo).toBe(5);
    expect(ESCOLHIDO.degraus).toBeUndefined();

    const habilidade = habilidadeSchema.parse(criarHabilidadeDaClasse(ESCOLHIDO));
    expect(habilidade.custo).toBeNull();
    expect(habilidade.arteId).toBe("escolhido_pelo_outro_lado");
  });

  it("a aba mostra as vagas de poder de ocultista e a versatilidade em NEX 50", () => {
    const html = montar(fichaCom({ classe: "ocultista", nex: 55 }));

    expect(html).toContain("Poderes de ocultista 0/4");
    expect(html).toContain("+1 Versatilidade");
    expect(html).toContain("Em NEX 50% a versatilidade troca a trilha por um poder de ocultista a mais.");
    expect(html).not.toContain("Progressão da classe");
  });

  it("não mostra o contador de ocultista em ficha de outra classe", () => {
    const html = montar(fichaCom({ classe: "especialista", nex: 55 }));

    expect(html).not.toContain("Poderes de ocultista");
  });

  it("libera um círculo de ritual por faixa de NEX na progressão", () => {
    const circulos = marcosDaClasse("ocultista")
      .filter((marco) => marco.chave === "escolhido_pelo_outro_lado")
      .map((marco) => `${marco.nex}%:${marco.detalhe}`);

    expect(circulos).toEqual([
      "5%:1º círculo",
      "25%:2º círculo",
      "55%:3º círculo",
      "85%:4º círculo",
    ]);
  });

  it("na aba, aparece sem botão de gasto de PE", () => {
    const ficha = fichaCom({ classe: "ocultista", nex: 85 });
    ficha.habilidades = [criarHabilidadeDaClasse(ESCOLHIDO)];

    const html = montar(ficha);

    expect(html).toContain("Escolhido pelo Outro Lado");
    expect(html).toContain("sem custo");
    expect(html).not.toContain("Gastar (-");
    expect(html).toContain("4º círculo");
    expect(html).toContain("1º círculo");
  });
});

describe("habilidades da classe na criação da ficha", () => {
  it("cada classe já entra com as habilidades dela", () => {
    expect(habilidadesDeClasseParaFicha("combatente", 35).map((item) => item.id)).toEqual([
      "classe:ataque_especial",
    ]);
    expect(habilidadesDeClasseParaFicha("especialista", 35).map((item) => item.id)).toEqual([
      "classe:ecletico",
      "classe:perito",
    ]);
    expect(habilidadesDeClasseParaFicha("ocultista", 35).map((item) => item.id)).toEqual([
      "classe:escolhido_pelo_outro_lado",
      "classe:camuflar_ocultismo",
      "classe:criar_selo",
      "classe:envolto_em_misterio",
    ]);
  });

  it("sincroniza sem duplicar e preserva Origem e habilidades manuais", () => {
    const manual = {
      id: "manual-1",
      nome: "Inventada",
      descricao: "",
      custo: null,
      referenciaPagina: null,
    };
    const origem = { ...manual, id: "origem:academico", nome: "Saber é Poder" };

    const primeira = sincronizarHabilidadesDeClasse([origem, manual], "combatente", 35);
    expect(primeira.map((item) => item.id)).toEqual([
      "origem:academico",
      "manual-1",
      "classe:ataque_especial",
    ]);

    const segunda = sincronizarHabilidadesDeClasse(primeira, "combatente", 35);
    expect(segunda.map((item) => item.id)).toEqual(primeira.map((item) => item.id));
  });

  it("troca de classe troca só as habilidades de classe", () => {
    const origem = {
      id: "origem:academico",
      nome: "Saber é Poder",
      descricao: "",
      custo: null,
      referenciaPagina: null,
    };
    const comCombatente = sincronizarHabilidadesDeClasse([origem], "combatente", 35);
    const comOcultista = sincronizarHabilidadesDeClasse(comCombatente, "ocultista", 35);

    expect(comOcultista.map((item) => item.id)).toEqual([
      "origem:academico",
      "classe:escolhido_pelo_outro_lado",
      "classe:camuflar_ocultismo",
      "classe:criar_selo",
      "classe:envolto_em_misterio",
    ]);
    expect(comOcultista.some((item) => item.id === "classe:ataque_especial")).toBe(false);
  });

  it("respeita o NEX mínimo e não descarta id de catálogo desconhecido", () => {
    expect(habilidadesDeClasseParaFicha("combatente", 5)).toHaveLength(1);

    const antiga = {
      id: "classe:habilidade_que_saiu_do_catalogo",
      nome: "Antiga",
      descricao: "",
      custo: null,
      referenciaPagina: null,
    };
    const lista = sincronizarHabilidadesDeClasse([antiga], "combatente", 5);

    expect(lista.map((item) => item.id)).toContain("classe:habilidade_que_saiu_do_catalogo");
    expect(lista.map((item) => item.id)).toContain("classe:ataque_especial");
  });
});

describe("migração de ficha gravada antes do catálogo", () => {
  it("aplica as prontas da classe uma única vez e marca a ficha", () => {
    const antiga = criarExemploFichaPadrao(); // sem `habilidadesDeClasseSincronizadas`
    antiga.classe = "especialista";

    expect(antiga.habilidadesDeClasseSincronizadas).toBeUndefined();

    const migrada = migrarHabilidadesDeClasse(antiga);
    expect(migrada).not.toBeNull();
    expect(migrada?.habilidadesDeClasseSincronizadas).toBe(true);
    expect(migrada?.habilidades.map((item) => item.id)).toEqual([
      "exemplo-habilidade-1",
      "classe:ecletico",
      "classe:perito",
    ]);
    expect(fichaSchema.safeParse(migrada).success).toBe(true);

    // Já marcada: nada a fazer (e nada para gravar).
    expect(migrarHabilidadesDeClasse(migrada as Ficha)).toBeNull();
  });

  it("não traz de volta a habilidade que a pessoa removeu depois da migração", () => {
    const migrada = migrarHabilidadesDeClasse(fichaCom({ classe: "combatente", nex: 35 }));
    expect(migrada).not.toBeNull();

    const semAtaqueEspecial = {
      ...(migrada as Ficha),
      habilidades: (migrada as Ficha).habilidades.filter(
        (item) => item.id !== "classe:ataque_especial"
      ),
    };

    expect(migrarHabilidadesDeClasse(semAtaqueEspecial)).toBeNull();
  });

  it("ficha antiga de Ocultista recebe só as habilidades dela", () => {
    const deOcultista = migrarHabilidadesDeClasse(fichaCom({ classe: "ocultista", nex: 35 }));

    expect(deOcultista?.habilidades.map((item) => item.id)).toEqual([
      "exemplo-habilidade-1",
      "classe:escolhido_pelo_outro_lado",
      "classe:camuflar_ocultismo",
      "classe:criar_selo",
      "classe:envolto_em_misterio",
    ]);
  });
});

describe("seções visíveis na ficha", () => {
  it("mostra a classe da ficha e depois as gerais", () => {
    expect(gruposVisiveis("combatente", 35).map((secao) => secao.grupo)).toEqual(["combatente"]);
    expect(gruposVisiveis("ocultista", 99).map((secao) => secao.grupo)).toEqual(["ocultista"]);
    // A classe só aparece a partir do NEX mínimo da habilidade.
    expect(gruposVisiveis("combatente", 5)).toHaveLength(1);
  });

  it("filtra por classe e por NEX", () => {
    expect(habilidadesDisponiveis("combatente", 35).map((item) => item.chave)).toContain(
      "ataque_especial"
    );
    expect(habilidadesDisponiveis("especialista", 99).map((item) => item.chave)).not.toContain(
      "ataque_especial"
    );
    expect(classeValidaNoCatalogo("ocultista")).toBe(true);
  });
});

describe("conversão para a ficha", () => {
  it("gera id determinístico com prefixo de classe", () => {
    const habilidade = criarHabilidadeDaClasse(ATAQUE_ESPECIAL);

    expect(habilidade.id).toBe("classe:ataque_especial");
    expect(idHabilidadeClasse("ataque_especial")).toBe(habilidade.id);
    expect(ehHabilidadeDeClasse(habilidade.id)).toBe(true);
    expect(ehHabilidadeDeClasse("origem:academico")).toBe(false);
    expect(PREFIXO_HABILIDADE_CLASSE).toBe("classe:");
  });

  it("produz uma habilidade válida pelo schema, com arteId e custo base", () => {
    const habilidade = habilidadeSchema.parse(criarHabilidadeDaClasse(ATAQUE_ESPECIAL));

    expect(habilidade.nome).toBe("Ataque Especial");
    expect(habilidade.custo).toBe(2);
    expect(habilidade.arteId).toBe("ataque_especial");
    expect(habilidade.referenciaPagina).toBe("Tabela 1.3");
  });

  it("não duplica ao adicionar duas vezes", () => {
    const primeira = adicionarHabilidadeDaClasse([], ATAQUE_ESPECIAL);
    expect(primeira.adicionada).toBe(true);
    expect(primeira.habilidades).toHaveLength(1);

    const segunda = adicionarHabilidadeDaClasse(primeira.habilidades, ATAQUE_ESPECIAL);
    expect(segunda.adicionada).toBe(false);
    expect(segunda.habilidades).toHaveLength(1);
    expect(primeira.habilidades).toHaveLength(1);
  });
});

describe("aba de habilidades — catálogo na interface", () => {
  it("oferece os dois fluxos: catálogo em modal e criação manual", () => {
    const html = montar(fichaCom({ classe: "combatente", nex: 35 }));

    expect(html).toContain("Adicionar habilidade");
    expect(html).toContain("Nova habilidade");
    // O catálogo só monta quando o modal abre (estado de tela, não SSR).
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("Habilidades prontas");
  });

  it("não repete a progressão da classe (ela vive no modal Progressão & NEX)", () => {
    const html = montar(fichaCom({ classe: "combatente", nex: 35 }));

    expect(html).not.toContain("Progressão da classe");
    expect(html).not.toContain("Poder de combate");
    expect(html).not.toContain("2 PE, +5");
    // O que é da aba continua lá: a busca e os dois fluxos de inclusão.
    expect(html).toContain("Buscar habilidade");
    expect(html).toContain("Adicionar habilidade");
  });

  it("não vaza texto de outras classes na lista da ficha", () => {
    const html = montar(fichaCom({ classe: "ocultista", nex: 35 }));

    expect(html).not.toContain("Ataque Especial");
    expect(html).not.toContain("Perito");
    expect(html).not.toContain("Eclético");
  });

  it("mostra o que já está na ficha uma única vez", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 35 });
    ficha.habilidades = [criarHabilidadeDaClasse(ATAQUE_ESPECIAL)];

    const html = montar(ficha);

    expect(html).toContain("Ataque Especial");
    expect(html).not.toContain("Habilidades prontas");
    expect((html.match(/Ataque Especial/g) ?? []).length).toBeGreaterThan(0);
  });

  it("volta ao estado vazio quando a pessoa remove tudo da ficha", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 35 });
    ficha.habilidades = [];

    const html = montar(ficha);

    expect(html).toContain("Nenhuma habilidade registrada");
    expect(html).toContain("Adicionar do catálogo");
    expect(html).toContain("Criar do zero");
  });

  it("oferece um gasto de PE por degrau já liberado no NEX", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 55 });
    ficha.habilidades = [criarHabilidadeDaClasse(ATAQUE_ESPECIAL)];

    const html = montar(ficha);

    expect(html).toContain("2–4 PE");
    expect(html).toContain("+5 · 2 PE");
    expect(html).toContain("+10 · 3 PE");
    expect(html).toContain("+15 · 4 PE");
    expect(html).not.toContain("+20 · 5 PE");
  });

  it("separa a barra de ações do título e dá largura total ao nome", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 35 });
    ficha.habilidades = [criarHabilidadeDaClasse(ATAQUE_ESPECIAL)];

    const html = montar(ficha);

    // Linha 1: barra de controles (ícone à esquerda, ações à direita).
    expect(html).toContain('class="flex items-center justify-between gap-2"');
    expect(html).toContain('class="flex shrink-0 items-center gap-0.5"');

    // Linha 2: título em 100% da largura, sem `truncate` e sem `nowrap`.
    expect(html).toMatch(/<h3 title="Ataque Especial" class="w-full min-w-0 break-words[^"]*">Ataque Especial<\/h3>/);
    expect(html).not.toMatch(/<h3[^>]*truncate/);
    expect(html).not.toMatch(/<h3[^>]*whitespace-nowrap/);

    // Recolhido fica em 2 linhas; a classe do clamp some quando não há corte.
    expect(html).toContain("line-clamp-2");

    // Badges em linha própria, 100% da largura do cartão.
    expect(html).toContain('class="flex w-full flex-wrap items-center gap-1.5"');
    expect(html).toMatch(/flex w-full flex-wrap items-center gap-1\.5"><span[^>]*>2–3 PE<\/span>/);

    // Cada pílula não quebra de linha (e usa a sans da interface).
    expect(html).toContain("whitespace-nowrap");
    expect(html).toContain("font-sans text-[11px]");
  });

  it("mostra nomes longos por inteiro, em qualquer largura de coluna", () => {
    const ficha = fichaCom({ classe: "ocultista", nex: 55 });
    ficha.habilidades = [
      {
        id: "teste-nome-longo",
        nome: "Escolhido pelo Outro Lado",
        descricao: "Texto curto.",
        custo: null,
        referenciaPagina: null,
      },
      {
        id: "teste-nome-medio",
        nome: "Saber é Poder",
        descricao: "",
        custo: null,
        referenciaPagina: null,
      },
    ];

    const html = montar(ficha);

    // O HTML traz o nome completo (nada de "ESC..." / "SAB...").
    expect(html).toContain(">Escolhido pelo Outro Lado</h3>");
    expect(html).toContain(">Saber é Poder</h3>");
    expect(html).not.toContain("ESC...");
    expect(html).not.toContain("SAB...");

    // Sem descrição, o nome nunca é cortado (nem o clamp entra).
    expect(html).toMatch(/<h3 title="Saber é Poder" class="w-full min-w-0 break-words[^"]*">/);
  });

  it("recolhe a descrição atrás da seta do cartão", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 35 });
    ficha.habilidades = [criarHabilidadeDaClasse(ATAQUE_ESPECIAL)];

    const html = montar(ficha);

    // A seta existe, começa fechada e aponta para a região da descrição.
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Mostrar a descrição de Ataque Especial"');
    expect(html).toContain('title="Mostrar descrição"');

    // O texto continua no HTML, mas dentro de uma região oculta.
    expect(html).toMatch(/<div id="[^"]*-descricao-classe:ataque_especial" hidden="">/);
    expect(html).toContain("Quando faz um ataque, você pode gastar 2 PE");

    // O resto do cartão segue visível (badges e gasto de PE).
    expect(html).toContain("Tabela 1.3");
    expect(html).toContain("+5 · 2 PE");
  });

  it("não mostra a seta em habilidade sem descrição", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 35 });
    ficha.habilidades = [
      { id: "teste-sem-texto", nome: "Sem texto", descricao: "", custo: null, referenciaPagina: null },
    ];

    const html = montar(ficha);

    expect(html).toContain("Sem texto");
    expect(html).not.toContain("aria-expanded");
    expect(html).not.toContain("Mostrar a descrição");
  });

  it("no primeiro degrau mantém um único botão de gasto", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 5 });
    ficha.habilidades = [criarHabilidadeDaClasse(ATAQUE_ESPECIAL)];

    const html = montar(ficha);

    expect(html).toContain("Gastar (-2 PE)");
    expect(html).not.toContain("+10 · 3 PE");
    expect(html).not.toContain("2–5 PE");
  });
});
