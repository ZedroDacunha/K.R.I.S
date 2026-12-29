import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Regressão da mandala de atributos.
 *
 * O disco central, o recorte "ATRIBUTOS" e os nomes dos atributos já fazem
 * parte de `public/atributos/pentagrama-atributos.png`. O tema Sangue chegou a
 * desenhar um medalhão opaco com `::after` sobre a imagem, cobrindo o centro e
 * os rótulos. Nenhum tema pode voltar a sobrepor disco, borda ou texto à arte;
 * o fallback HTML/SVG existe apenas quando o PNG falha em `MandalaAtributos`.
 */
const RAIZ = process.cwd();

function ler(caminho: string): string {
  return readFileSync(join(RAIZ, caminho), "utf8");
}

describe("mandala de atributos sem sobreposição", () => {
  const css = ler(join("src", "app", "globals.css"));

  it("não desenha texto ATRIBUTOS por pseudo-elemento em nenhum tema", () => {
    expect(css).not.toMatch(/content\s*:\s*["']ATRIBUTOS["']/i);
  });

  it("não usa ::before/::after na imagem nem no contêiner da mandala", () => {
    expect(css).not.toMatch(/\.mandala-atributos-imagem[^{}]*::(?:before|after)/i);
    expect(css).not.toMatch(/div:has\(>\s*\.mandala-atributos-imagem\)[^{}]*::(?:before|after)/i);
  });

  it("mantém a imagem mesclada por screen e o fallback só para erro", () => {
    const fonte = ler(join("src", "components", "atributos", "MandalaAtributos.tsx"));
    expect(fonte).toContain("bg-transparent mix-blend-screen");
    expect(fonte).toContain("{erroImagem ? <MandalaFallback /> : null}");
  });
});
