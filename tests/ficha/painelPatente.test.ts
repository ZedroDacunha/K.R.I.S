import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaInventario } from "@/components/ficha/AbaInventario";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * O painel de patente no inventário lê a Tabela 3.1 a partir dos PP: mostra a
 * patente correspondente, o crédito, o limite de itens por categoria e atalho
 * para aplicar o nome. O campo `patente` continua livre (fichas antigas).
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
  it("deriva a patente dos PP e oferece aplicar o nome", () => {
    const html = montar(fichaCom(44, "Recruta", ["I", "I", "II", "III"]));
    expect(html).toContain("Pela Tabela 3.1");
    expect(html).toContain("Operador");
    expect(html).toContain("6 PP para Agente especial");
    expect(html).toContain("usar");
    expect(html).toContain("crédito Médio");
  });

  it("mostra o uso por categoria e destaca o que a patente não libera", () => {
    const html = montar(fichaCom(20, "Operador", ["I", "I", "I", "I", "II", "IV"]));
    expect(html).toContain("Limite de itens por categoria na patente Operador");
    expect(html).toContain("4/3");
    expect(html).toContain("1/1");
    expect(html).toContain("Cat. III");
    expect(html).toContain("Cat. IV");
    expect(html).toContain("1/0");
  });

  it("não oferece aplicar quando o texto já bate com a tabela", () => {
    const html = montar(fichaCom(200, "Agente de elite", []));
    expect(html).toContain("Agente de elite");
    expect(html).toContain("crédito Ilimitado");
    expect(html).not.toContain(">usar<");
  });
});
