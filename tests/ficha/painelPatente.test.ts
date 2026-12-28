import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaInventario } from "@/components/ficha/AbaInventario";
import { ModalPatentes } from "@/components/ficha/ModalPatentes";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * A patente é texto livre escolhido pelo jogador. O painel do inventário só
 * reconhece os nomes da Tabela 3.1 para mostrar crédito e limites — sem
 * aplicar nada sozinho e sem bloquear item nenhum.
 */
function montar(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaInventario, {
      ficha,
      onAtualizar: () => undefined,
      resumoDerivados: calcularResumoDerivados(ficha),
    })
  );
}

function fichaCom(prestigio: number, patente: string, categorias: string[]): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.prestigio = prestigio;
  ficha.patente = patente;
  ficha.inventario = {
    ...ficha.inventario,
    itens: categorias.map((categoria, indice) => ({
      id: `item-${indice}`,
      nome: `Item ${indice}`,
      espacos: 1,
      categoria,
      observacao: "",
    })),
  };
  return ficha;
}

describe("painel de patente no inventário", () => {
  it("lê a patente escrita na ficha: crédito e limites", () => {
    const html = montar(fichaCom(44, "Agente especial", ["I", "I", "II", "III"]));
    expect(html).toContain("Agente especial");
    expect(html).toContain("crédito Médio");
    expect(html).toContain("Limite de itens por categoria na patente Agente especial");
    expect(html).toContain("2/3");
    expect(html).toContain("1/2");
    expect(html).toContain("1/1");
    expect(html).toContain("Cat. IV");
  });

  it("não aplica nada sozinho: o PP só aparece como referência", () => {
    const html = montar(fichaCom(44, "Recruta", ["I", "I", "II", "III"]));
    expect(html).toContain("Texto livre, do jogador.");
    expect(html).toContain("44 PP: 6 PP para Agente especial");
    expect(html).toContain("2/2");
    // Sem atalho que troque a patente por causa dos PP.
    expect(html).not.toContain(">usar<");
  });

  it("aceita patente fora da tabela e avisa que não há limites", () => {
    const html = montar(fichaCom(0, "Agente de campo", ["I"]));
    expect(html).toContain("Patente fora da Tabela 3.1");
    expect(html).toContain("Ver as patentes");
    expect(html).not.toContain("Limite de itens por categoria na patente");
  });

  it("explica que categoria 0 não tem limite e nada bloqueia", () => {
    const html = montar(fichaCom(20, "Operador", ["0", "0", "I"]));
    expect(html).toContain("Categoria 0: sem limite");
    expect(html).toContain("nada bloqueia");
  });
});

describe("modal de patentes", () => {
  const fechado = renderToStaticMarkup(
    createElement(ModalPatentes, {
      aberto: false,
      patente: "Recruta",
      prestigio: 0,
      onFechar: () => undefined,
      onEscolher: () => undefined,
    })
  );

  it("não renderiza fechado", () => {
    expect(fechado).toBe("");
  });
});
