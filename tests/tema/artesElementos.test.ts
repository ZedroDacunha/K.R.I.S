import { existsSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  ARTES_ELEMENTO,
  ELEMENTOS_COM_ARTE,
  arteDoElemento,
  elementoPossuiArte,
} from "@/lib/dados/artesElementos";

/** Caminho no disco a partir do caminho servido em `/`. */
function caminhoNoDisco(arquivo: string): string {
  return path.join(process.cwd(), "public", arquivo.replace(/^\//, ""));
}

describe("artes dos elementos — mapa", () => {
  it("cobre exatamente os cinco elementos com arte", () => {
    expect([...ELEMENTOS_COM_ARTE]).toEqual([
      "sangue",
      "morte",
      "conhecimento",
      "energia",
      "medo",
    ]);
    expect(Object.keys(ARTES_ELEMENTO).sort()).toEqual([...ELEMENTOS_COM_ARTE].sort());
  });

  it("aponta cada elemento para o seu arquivo em /elementos", () => {
    for (const elemento of ELEMENTOS_COM_ARTE) {
      expect(ARTES_ELEMENTO[elemento]).toBe(`/elementos/${elemento}.webp`);
    }
  });

  it("devolve null para os elementos sem arte", () => {
    expect(arteDoElemento("padrao")).toBeNull();
    expect(arteDoElemento("realidade")).toBeNull();
    expect(elementoPossuiArte("padrao")).toBe(false);
  });

  it("devolve o caminho para os elementos com arte", () => {
    expect(arteDoElemento("sangue")).toBe("/elementos/sangue.webp");
    expect(elementoPossuiArte("medo")).toBe(true);
  });
});

describe("artes dos elementos — arquivos publicados", () => {
  it("mantém os cinco WebP em public/elementos", () => {
    for (const elemento of ELEMENTOS_COM_ARTE) {
      const caminho = caminhoNoDisco(ARTES_ELEMENTO[elemento]);
      expect(existsSync(caminho), `arquivo ausente: ${caminho}`).toBe(true);
      expect(path.extname(caminho)).toBe(".webp");
    }
  });

  it("mantém cada arquivo enxuto o bastante para a web (até 80 KB)", () => {
    for (const elemento of ELEMENTOS_COM_ARTE) {
      const caminho = caminhoNoDisco(ARTES_ELEMENTO[elemento]);
      const tamanho = statSync(caminho).size;
      expect(tamanho).toBeGreaterThan(0);
      expect(tamanho).toBeLessThan(80 * 1024);
    }
  });

  it("não reaproveita o mesmo arquivo em dois elementos", () => {
    const arquivos = ELEMENTOS_COM_ARTE.map((elemento) => ARTES_ELEMENTO[elemento]);
    expect(new Set(arquivos).size).toBe(arquivos.length);
  });
});
