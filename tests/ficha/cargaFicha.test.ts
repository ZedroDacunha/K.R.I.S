import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaInventario } from "@/components/ficha/AbaInventario";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * O cartão de carga mostra o limite, o teto do dobro e as penalidades da
 * sobrecarga, como no manual (cap. 3) — sem travar a edição do inventário.
 */
function montar(espacos: readonly number[]): string {
  const ficha: Ficha = criarExemploFichaPadrao();
  ficha.atributos = { ...ficha.atributos, for: 2 };
  ficha.inventario = {
    ...ficha.inventario,
    itens: espacos.map((valor, indice) => ({
      id: `item-${indice}`,
      nome: `Item ${indice}`,
      espacos: valor,
      categoria: "I",
      observacao: "",
    })),
  };
  return renderToStaticMarkup(
    createElement(AbaInventario, {
      ficha,
      onAtualizar: () => undefined,
      resumoDerivados: calcularResumoDerivados(ficha),
    })
  );
}

describe("cartão de carga", () => {
  it("mostra o limite e o teto do dobro", () => {
    const html = montar([5, 5]);
    expect(html).toContain("10 / 10 espaços");
    expect(html).toContain("Sem penalidade até 10 espaços; sobrecarregado até 20");
    expect(html).toContain("Normal");
  });

  it("sobrecarregado lista as penalidades", () => {
    const html = montar([5, 5, 1]);
    expect(html).toContain("Sobrecarga");
    expect(html).toContain("-5 Defesa");
    expect(html).toContain("-3 m de deslocamento");
    expect(html).toContain("-5 nos testes de perícia afetadas por carga");
    expect(html).toContain("Teto sobrecarregado: 20 espaços");
  });

  it("acima do dobro avisa que as regras não permitem", () => {
    const html = montar([10, 10, 1]);
    expect(html).toContain("Excedido");
    expect(html).toContain("Acima do dobro do limite (20 espaços)");
  });
});
