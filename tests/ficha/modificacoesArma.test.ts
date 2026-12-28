import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AbaInventario } from "@/components/ficha/AbaInventario";
import { dadosArmaPadrao } from "@/lib/regras/armas";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/**
 * Arma com modificações (tabela 3.5) na ficha: categoria e espaços derivados,
 * card mostrando o nome das modificações e os números já ajustados.
 */
function fichaComModificacoes(): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.inventario = {
    ...ficha.inventario,
    itens: [
      {
        id: "katana-modificada",
        nome: "Katana modificada",
        espacos: 1,
        categoria: "III",
        observacao: "",
        tipoItem: "arma",
        arma: dadosArmaPadrao({
          tipoAtaque: "corpo_a_corpo",
          dano: "1d8+3",
          margemCritico: 20,
          multiplicadorCritico: 2,
          alcance: "Curto",
          modificacoes: ["certeira", "perigosa"],
        }),
      },
    ],
  };
  return ficha;
}

describe("arma com modificações na ficha", () => {
  const ficha = fichaComModificacoes();
  const html = renderToStaticMarkup(
    createElement(AbaInventario, {
      ficha,
      onAtualizar: () => undefined,
      resumoDerivados: calcularResumoDerivados(ficha),
    })
  );

  it("a ficha continua válida no schema", () => {
    expect(fichaSchema.safeParse(ficha).success).toBe(true);
  });

  it("mostra o nome das modificações e os efeitos", () => {
    expect(html).toContain("Modificações");
    expect(html).toContain("Certeira, Perigosa");
    expect(html).toContain("+2 em testes de ataque");
    expect(html).toContain("+2 em margem de ameaça");
    expect(html).toContain("Cat. III");
  });

  it("mostra o crítico já com a margem de ameaça", () => {
    expect(html).toContain("18-20/x2");
  });
});
