import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Regressão do "pisca-pisca" do catálogo de habilidades.
 *
 * A aba de Habilidades abre o modal de catálogo **de dentro** de um
 * `.card-interativo`. Quando o cartão ganhava `transform` no `:hover`, ele
 * virava o bloco de contenção do `position: fixed` do modal (o `inset-0`
 * passava a medir o cartão, não a janela) e o ponteiro alternava entre
 * "sobre o cartão" e "fora dele", fazendo a janela piscar entre as duas
 * posições. Estes testes travam as duas metades da correção:
 *
 * 1. o CSS do cartão não pode voltar a usar `transform`;
 * 2. o modal do catálogo precisa continuar saindo por `createPortal`.
 */
const RAIZ = process.cwd();

function ler(caminho: string): string {
  return readFileSync(join(RAIZ, caminho), "utf8");
}

/** Corpo de cada bloco de regra cujo seletor começa com o informado. */
function blocosDoSeletor(css: string, seletor: string): string[] {
  const padrao = new RegExp(`(^|[\\s,])${seletor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^{]*\\{([^}]*)\\}`, "g");
  const corpos: string[] = [];
  for (const achado of css.matchAll(padrao)) corpos.push(achado[2] ?? "");
  return corpos;
}

describe("cartões interativos e camadas fixas", () => {
  const css = ler(join("src", "app", "globals.css"));

  it("o cartão interativo não usa transform (senão prende os modais no cartão)", () => {
    const blocos = blocosDoSeletor(css, ".card-interativo");
    expect(blocos.length).toBeGreaterThanOrEqual(3);

    for (const bloco of blocos) {
      expect(bloco).not.toMatch(/(^|[\s;])transform\s*:/);
      expect(bloco).not.toMatch(/(^|[\s;])translate\s*:/);
    }
  });

  it("a elevação do cartão continua no filete e na sombra", () => {
    const hover = blocosDoSeletor(css, ".card-interativo:hover").join(" ");
    expect(hover).toContain("border-color");
    expect(hover).toContain("box-shadow");
  });

  it("o catálogo de habilidades desenha o modal em portal para o body", () => {
    const fonte = ler(join("src", "components", "ficha", "ModalCatalogoHabilidades.tsx"));
    expect(fonte).toContain("createPortal(");
    expect(fonte).toContain("document.body");
  });
});
