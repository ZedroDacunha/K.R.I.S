import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { ModalTrilhas } from "@/components/ficha/ModalTrilhas";
import { SeletorTrilha } from "@/components/ficha/SeletorTrilha";
import { sincronizarHabilidadesDaTrilha } from "@/lib/regras/trilhas";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * A escolha da trilha é um botão que abre o modal de trilhas (wizard, aba de
 * Habilidades e identidade usam o mesmo componente). O teste cobre o rótulo do
 * botão em cada estado, o modal fechado no servidor e a sincronização dos
 * poderes na aba.
 */
function montarAba(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaHabilidades, { ficha, onAtualizar: () => undefined })
  );
}

function montarSeletor(valor: string, nomeAutoral: string | null = null): string {
  return renderToStaticMarkup(
    createElement(SeletorTrilha, {
      classe: "combatente",
      nex: 40,
      valor,
      nomeAutoral,
      onChange: () => undefined,
    })
  );
}

function fichaCom(trilhaId: string | null, subclasse: string | null = null): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.classe = "combatente";
  ficha.trilhaId = trilhaId;
  ficha.subclasse = subclasse;
  ficha.progressao = { ...ficha.progressao, nex: 40 };
  return ficha;
}

describe("botão de trilha", () => {
  it("mostra a trilha escolhida", () => {
    const html = montarSeletor("guerreiro");
    expect(html).toContain("Guerreiro");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("Trilha");
  });

  it("convida a escolher quando não há trilha", () => {
    const html = montarSeletor("");
    expect(html).toContain("Escolher trilha");
  });

  it("usa o nome livre da trilha de autoria própria", () => {
    const comNome = montarSeletor("autoral", "Trilha da casa");
    expect(comNome).toContain("Trilha da casa");

    const semNome = montarSeletor("autoral", "  ");
    expect(semNome).toContain("De minha autoria");
  });

  it("não renderiza o modal fechado no servidor", () => {
    expect(montarSeletor("guerreiro")).not.toContain('role="dialog"');
    expect(
      renderToStaticMarkup(
        createElement(ModalTrilhas, {
          aberto: false,
          classe: "combatente",
          nex: 40,
          valor: "",
          onFechar: () => undefined,
          onEscolher: () => undefined,
        })
      )
    ).toBe("");
  });
});

describe("aba de habilidades — trilha", () => {
  it("mostra o botão com a trilha atual e o progresso dos poderes", () => {
    const html = montarAba(fichaCom("guerreiro"));

    expect(html).toContain("Trilha Guerreiro · 2/4");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("Guerreiro");
  });

  it("trilha de autoria própria abre o campo de nome", () => {
    const comAutoral = montarAba(fichaCom("autoral", "Trilha da casa"));
    expect(comAutoral).toContain("Nome da trilha");
    expect(comAutoral).toContain('value="Trilha da casa"');

    const oficial = montarAba(fichaCom("guerreiro"));
    expect(oficial).not.toContain("Nome da trilha");
  });

  it("a sincronização da escolha troca os poderes na ficha", () => {
    const ficha = fichaCom(null);
    const trocada: Ficha = {
      ...ficha,
      trilhaId: "operacoes-especiais",
      habilidades: sincronizarHabilidadesDaTrilha(
        ficha.habilidades,
        ficha.classe,
        "operacoes-especiais",
        ficha.progressao.nex
      ),
    };

    const html = montarAba(trocada);
    expect(html).toContain("Iniciativa Aprimorada");
    expect(html).toContain("Ataque Extra");
    expect(html).not.toContain("Técnica Letal");
  });
});
