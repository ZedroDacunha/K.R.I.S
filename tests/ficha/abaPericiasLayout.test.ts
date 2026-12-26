import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import "@/lib/edicoes/op-1e"; // registra a edição antes de resolver

import { AbaPericias } from "@/components/ficha/AbaPericias";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Ficha de exemplo com uma perícia de cada faixa de bônus usada na verificação. */
function fichaComBonus(): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.progressao = { ...ficha.progressao, nex: 99 };
  return ficha;
}

function montar(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaPericias, { ficha, onAtualizar: () => undefined })
  );
}

/**
 * Extrai o `class` de todos os elementos que casam com um recorte do HTML.
 * O `renderToStaticMarkup` escapa o `&` dos seletores arbitrários
 * (`[&::-webkit-…]` vira `[&amp;::-webkit-…]`), então desfazemos a entidade.
 */
function classesDe(html: string, recorte: RegExp): string[] {
  return [...html.matchAll(recorte)].map((achado) => (achado[1] ?? "").replaceAll("&amp;", "&"));
}

const HTML = montar(fichaComBonus());

describe("layout da tabela de perícias", () => {
  it("usa a mesma grade no cabeçalho e nas linhas", () => {
    const grades = classesDe(HTML, /class="([^"]*grid-cols-\[minmax\(0,1fr\)[^"]*)"/g);
    // Cabeçalho + 28 perícias.
    expect(grades.length).toBe(29);
    for (const grade of grades) {
      expect(grade).toContain("grid-cols-[minmax(0,1fr)_58px_72px_64px_42px_46px_34px]");
    }
  });

  it("reserva 72px para GRAU e 64px para BÔN. sem coluna elástica", () => {
    const grade = classesDe(HTML, /class="([^"]*grid-cols-\[minmax\(0,1fr\)[^"]*)"/g)[0];
    expect(grade).toContain("_72px_");
    expect(grade).toContain("_64px_");
    expect(grade).not.toMatch(/\d+px_1fr|1fr_/);
  });

  it("desenha o chevron do GRAU em vez de deixar a seta nativa esticar a coluna", () => {
    const selects = classesDe(HTML, /<select[^>]*aria-label="Grau de treinamento[^"]*"[^>]*class="([^"]*)"/g);
    expect(selects.length).toBeGreaterThanOrEqual(28);
    for (const classes of selects) {
      expect(classes).toContain("appearance-none");
      expect(classes).toContain("pl-2.5");
      expect(classes).toContain("pr-6");
      expect(classes).toContain("w-full");
      expect(classes).toContain("min-w-0");
      expect(classes).toContain("box-border");
      expect(classes).toContain("h-10");
      expect(classes).toContain("md:h-9");
      expect(classes).toContain("tabular-nums");
      expect(classes).toContain("whitespace-nowrap");
      expect(classes).toContain("text-left");
    }
    // Um chevron desenhado por select (o nativo foi desligado com appearance-none).
    const chevrons = classesDe(HTML, /class="([^"]*pointer-events-none absolute right-1\.5[^"]*)"/g);
    expect(chevrons.length).toBeGreaterThanOrEqual(28);
    for (const classes of chevrons) {
      expect(classes).toContain("h-3.5");
      expect(classes).toContain("w-3.5");
      expect(classes).toContain("-translate-y-1/2");
    }
  });

  it("dá padding enxuto e esconde os spinners do campo BÔN.", () => {
    const inputs = classesDe(HTML, /<input[^>]*aria-label="Bônus extra[^"]*"[^>]*class="([^"]*)"/g);
    expect(inputs.length).toBeGreaterThanOrEqual(28);
    for (const classes of inputs) {
      expect(classes).toContain("px-1");
      expect(classes).not.toContain("px-3");
      expect(classes).not.toContain("px-4");
      expect(classes).toContain("min-w-0");
      expect(classes).toContain("box-border");
      expect(classes).toContain("w-full");
      expect(classes).toContain("text-center");
      expect(classes).toContain("tabular-nums");
      expect(classes).toContain("[appearance:textfield]");
      expect(classes).toContain("[&::-webkit-outer-spin-button]:appearance-none");
      expect(classes).toContain("[&::-webkit-inner-spin-button]:appearance-none");
    }
  });

  it("mantém GRAU e BÔN. na mesma altura e raio de borda", () => {
    const selects = classesDe(HTML, /<select[^>]*aria-label="Grau de treinamento[^"]*"[^>]*class="([^"]*)"/g);
    const inputs = classesDe(HTML, /<input[^>]*aria-label="Bônus extra[^"]*"[^>]*class="([^"]*)"/g);
    for (const classes of [...selects, ...inputs]) {
      expect(classes).toContain("h-10");
      expect(classes).toContain("md:h-9");
      expect(classes).toContain("rounded-md");
      expect(classes).toContain("border");
      expect(classes).toContain("border-border");
    }
  });

  it("dá alvo de toque de 40px ao bônus do cartão mobile, igual ao grau", () => {
    const inputsMobile = classesDe(HTML, /<input[^>]*id="[^"]*-mob-bonus-[^"]*"[^>]*class="([^"]*)"/g);
    expect(inputsMobile.length).toBe(28);
    for (const classes of inputsMobile) {
      expect(classes).toContain("min-h-[40px]");
      expect(classes).toContain("text-center");
      expect(classes).toContain("[appearance:textfield]");
      expect(classes).toContain("[&::-webkit-inner-spin-button]:appearance-none");
    }
  });

  it("centraliza os rótulos GRAU e BÔN. sobre os controles", () => {
    const cabecalho = HTML.slice(HTML.indexOf("border-b border-border/60 px-2"), HTML.indexOf("border-b border-border/60 px-2") + 900);
    expect(cabecalho).toContain(">Grau<");
    expect(cabecalho).toContain(">Bôn.<");
    const rotulos = classesDe(cabecalho, /class="([^"]*text-center[^"]*)">(?:Grau|Bôn\.)</g);
    expect(rotulos.length).toBe(2);
  });

  it("não deixa a grade vazar da seção", () => {
    expect(HTML).toContain("hidden min-w-0 list-none border-t");
    const linhas = classesDe(HTML, /class="(grid min-h-\[48px\][^"]*)"/g);
    expect(linhas.length).toBe(28);
    for (const classes of linhas) {
      expect(classes).toContain("min-w-0");
      expect(classes).toContain("gap-2");
      expect(classes).toContain("px-2");
    }
  });

  it("preserva o destaque semântico do grau treinado", () => {
    expect(HTML).toContain("text-pericia-treinada");
  });
});
