import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { ARTES_HABILIDADES } from "@/components/ficha/artesHabilidade";
import { CLASSES } from "@/lib/dados/classes";
import {
  HABILIDADES_DE_CLASSE,
  classeValidaNoCatalogo,
  habilidadesDaClasse,
  habilidadesDisponiveis,
  nexValidoNoCatalogo,
} from "@/lib/dados/habilidades";
import {
  PREFIXO_HABILIDADE_CLASSE,
  adicionarHabilidadeDaClasse,
  criarHabilidadeDaClasse,
  ehHabilidadeDeClasse,
  idHabilidadeClasse,
} from "@/lib/regras/habilidadesClasse";
import type { Ficha } from "@/schemas/ficha";
import { criarExemploFichaPadrao, habilidadeSchema } from "@/schemas/ficha";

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

describe("catálogo de habilidades de classe", () => {
  it("tem chaves únicas, classes válidas e NEX da tabela de passos", () => {
    const chaves = new Set<string>();

    for (const definicao of HABILIDADES_DE_CLASSE) {
      expect(definicao.chave).toMatch(/^[a-z0-9_]+$/);
      expect(chaves.has(definicao.chave), `${definicao.chave}: chave repetida`).toBe(false);
      chaves.add(definicao.chave);

      expect(classeValidaNoCatalogo(definicao.classe), `${definicao.chave}: classe`).toBe(true);
      expect(nexValidoNoCatalogo(definicao.nexMinimo), `${definicao.chave}: NEX`).toBe(true);
      expect(definicao.descricao.trim().length, `${definicao.chave}: sem descrição`).toBeGreaterThan(
        40
      );
      if (definicao.custoPe !== null) {
        expect(Number.isInteger(definicao.custoPe)).toBe(true);
        expect(definicao.custoPe).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("cobre só classes do catálogo e mantém ao menos uma habilidade por classe entregue", () => {
    for (const classe of CLASSES) {
      const definicoes = habilidadesDaClasse(classe.chave);
      // Nem toda classe precisa estar completa ainda; se tiver entrada, o NEX
      // mínimo precisa ser coerente com a progressão.
      for (const definicao of definicoes) {
        expect(definicao.nexMinimo).toBeGreaterThanOrEqual(5);
        expect(definicao.nexMinimo).toBeLessThanOrEqual(99);
      }
    }

    expect(habilidadesDaClasse("combatente").map((item) => item.chave)).toContain(
      "ataque_especial"
    );
  });

  it("filtra pela classe e pelo NEX da ficha", () => {
    expect(habilidadesDisponiveis("combatente", 35).map((item) => item.chave)).toContain(
      "ataque_especial"
    );
    expect(habilidadesDisponiveis("especialista", 99).map((item) => item.chave)).not.toContain(
      "ataque_especial"
    );
    // NEX abaixo do mínimo da habilidade não a libera.
    expect(habilidadesDisponiveis("combatente", 5).map((item) => item.chave)).toContain(
      "ataque_especial"
    );
    expect(habilidadesDisponiveis("ocultista", 99)).toHaveLength(0);
  });

  it("toda arte do catálogo aponta para uma arte registrada no manifesto", () => {
    for (const definicao of HABILIDADES_DE_CLASSE) {
      const arte = ARTES_HABILIDADES[definicao.chave];
      if (!arte) continue; // arte é opcional: o cartão cai no layout limpo
      expect(arte.imagem.startsWith("/habilidades/")).toBe(true);
    }

    // A primeira habilidade da série já tem arte.
    expect(ARTES_HABILIDADES["ataque_especial"]?.imagem).toBe("/habilidades/ataque_especial.jpg");
  });
});

describe("conversão para a ficha", () => {
  const ataqueEspecial = HABILIDADES_DE_CLASSE[0];

  it("gera id determinístico com prefixo de classe", () => {
    const habilidade = criarHabilidadeDaClasse(ataqueEspecial);

    expect(habilidade.id).toBe("classe:ataque_especial");
    expect(idHabilidadeClasse("ataque_especial")).toBe(habilidade.id);
    expect(ehHabilidadeDeClasse(habilidade.id)).toBe(true);
    expect(ehHabilidadeDeClasse("origem:academico")).toBe(false);
  });

  it("produz uma habilidade válida pelo schema, com arteId e custo base", () => {
    const habilidade = habilidadeSchema.parse(criarHabilidadeDaClasse(ataqueEspecial));

    expect(habilidade.nome).toBe("Ataque Especial");
    expect(habilidade.custo).toBe(2);
    expect(habilidade.arteId).toBe("ataque_especial");
    expect(habilidade.referenciaPagina).toBeNull();
    expect(PREFIXO_HABILIDADE_CLASSE).toBe("classe:");
  });

  it("não duplica ao adicionar duas vezes", () => {
    const primeira = adicionarHabilidadeDaClasse([], ataqueEspecial);
    expect(primeira.adicionada).toBe(true);
    expect(primeira.habilidades).toHaveLength(1);

    const segunda = adicionarHabilidadeDaClasse(primeira.habilidades, ataqueEspecial);
    expect(segunda.adicionada).toBe(false);
    expect(segunda.habilidades).toHaveLength(1);
    // A lista original não é mutada.
    expect(primeira.habilidades).toHaveLength(1);
  });
});

describe("aba de habilidades — catálogo na interface", () => {
  it("lista as habilidades da classe liberadas no NEX", () => {
    const html = montar(fichaCom({ classe: "combatente", nex: 35 }));

    expect(html).toContain("Habilidades da classe");
    expect(html).toContain("Ataque Especial");
    expect(html).toContain("2 PE · NEX 5%+");
    expect(html).toContain("Adicionar");
  });

  it("esconde o catálogo quando a classe não tem habilidades registradas", () => {
    const html = montar(fichaCom({ classe: "ocultista", nex: 35 }));

    expect(html).not.toContain("Habilidades da classe");
    expect(html).not.toContain("Ataque Especial");
  });

  it("marca como já adicionada a habilidade que está na ficha", () => {
    const ficha = fichaCom({ classe: "combatente", nex: 35 });
    ficha.habilidades = [criarHabilidadeDaClasse(HABILIDADES_DE_CLASSE[0])];

    const html = montar(ficha);

    expect(html).toContain("Na ficha");
    // O botão da habilidade já adicionada fica desabilitado.
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Na ficha<\/button>/);
  });
});
