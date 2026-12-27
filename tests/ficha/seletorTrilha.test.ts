import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { sincronizarHabilidadesDaTrilha } from "@/lib/regras/trilhas";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * A aba de Habilidades também escolhe a trilha (além do wizard e da
 * identidade). O teste garante que o seletor aparece com as cinco trilhas de
 * Combatente, que a escolha atual vem marcada e que o campo de nome livre
 * aparece para trilha de autoria própria.
 */
function montar(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaHabilidades, { ficha, onAtualizar: () => undefined })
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

describe("aba de habilidades — seletor de trilha", () => {
  it("lista as cinco trilhas de Combatente e a opção autoral", () => {
    const html = montar(fichaCom("guerreiro"));

    for (const nome of [
      "Sem trilha",
      "Aniquilador",
      "Comandante de Campo",
      "Guerreiro",
      "Operações Especiais",
      "Tropa de Choque",
      "De minha autoria",
    ]) {
      expect(html).toContain(`>${nome}</option>`);
    }
  });

  it("marca a trilha atual e mostra o progresso dos poderes", () => {
    const html = montar(fichaCom("guerreiro"));

    expect(html).toMatch(/<option value="guerreiro" selected="">Guerreiro<\/option>/);
    expect(html).toContain("Trilha Guerreiro · 2/4");
  });

  it("trilha de autoria própria abre o campo de nome", () => {
    const comAutoral = montar(fichaCom("autoral", "Trilha da casa"));
    expect(comAutoral).toContain("Nome da trilha");
    expect(comAutoral).toContain('value="Trilha da casa"');

    const oficial = montar(fichaCom("guerreiro"));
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

    const html = montar(trocada);
    expect(html).toContain("Iniciativa Aprimorada");
    expect(html).toContain("Ataque Extra");
    expect(html).not.toContain("Técnica Letal");
  });
});
