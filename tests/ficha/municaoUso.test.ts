import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaInventario } from "@/components/ficha/AbaInventario";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ficha, ItemInventario } from "@/schemas/ficha";

/**
 * Munição com Dum Dum/Explosiva e o uso dos itens (empunhado/vestido) no card
 * do inventário — sem bloquear nada, só mostrando o estado.
 */
function comItens(itens: ItemInventario[]): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.atributos = { ...ficha.atributos, for: 3 };
  ficha.inventario = { ...ficha.inventario, itens };
  return ficha;
}

function item(parcial: Partial<ItemInventario> & { id: string }): ItemInventario {
  return {
    nome: `Item ${parcial.id}`,
    espacos: 1,
    categoria: "0",
    observacao: "",
    ...parcial,
  };
}

function montar(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaInventario, {
      ficha,
      onAtualizar: () => undefined,
      resumoDerivados: calcularResumoDerivados(ficha),
    })
  );
}

describe("munição no inventário", () => {
  const ficha = comItens([
    item({
      id: "balas",
      nome: "Balas curtas",
      categoria: "II",
      tipoItem: "municao",
      municao: { tipo: "balas-curtas", modificacoes: ["dum-dum"] },
    }),
  ]);

  it("a ficha continua válida no schema", () => {
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
  });

  it("mostra tipo, modificação e efeito", () => {
    const html = montar(ficha);
    expect(html).toContain("Munição");
    expect(html).toContain("Balas curtas");
    expect(html).toContain("Dum Dum");
    expect(html).toContain("+1 multiplicador de crítico");
  });
});

describe("limites de uso no inventário", () => {
  it("conta empunhados e vestidos", () => {
    const html = montar(
      comItens([
        item({ id: "a", nome: "Pistola", uso: "empunhado" }),
        item({ id: "b", nome: "Lanterna", uso: "empunhado" }),
        item({ id: "c", nome: "Colete", uso: "vestido" }),
        item({ id: "d", nome: "Corda" }),
      ])
    );
    expect(html).toContain("Empunhados 2 de 2 (duas mãos) · Vestidos 1 (sem limite)");
    expect(html).toContain("Uso");
  });

  it("avisa quando há mais de dois empunhados", () => {
    const html = montar(
      comItens([
        item({ id: "a", uso: "empunhado" }),
        item({ id: "b", uso: "empunhado" }),
        item({ id: "c", uso: "empunhado" }),
      ])
    );
    expect(html).toContain("Empunhados 3 de 2");
    expect(html).toContain("acima das mãos disponíveis");
  });
});
