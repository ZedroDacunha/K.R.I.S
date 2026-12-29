import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { AbaRituais } from "@/components/ficha/AbaRituais";
import { converterCatalogoParaRitualFicha, obterRitualCatalogoPorId } from "@/lib/dados/catalogoRituais";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { criarExemploFichaPadrao } from "@/schemas/ficha";

it("renderiza o cartão completo sem estourar", () => {
  const base = criarExemploFichaPadrao();
  const item = obterRitualCatalogoPorId("alterar_destino")!;
  const ficha = { ...base, rituais: [converterCatalogoParaRitualFicha(item)] };
  const html = renderToStaticMarkup(
    createElement(AbaRituais, {
      ficha,
      onAtualizar: () => undefined,
      resumoDerivados: calcularResumoDerivados(ficha),
    })
  );
  expect(html).toContain("Alterar Destino");
  expect(html).toContain("Descrição");
  expect(html).toContain("Reação");
  expect(html).toContain("Pessoal");
  expect(html).toContain("+15");
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('src="/rituais/simbolos/alterar_destino.png"');
  expect(html).not.toContain("Não informado");
});
