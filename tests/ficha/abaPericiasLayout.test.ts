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
      expect(grade).toContain("grid-cols-[minmax(0,1fr)_56px_68px_60px_56px_64px_48px]");
    }
  });

  it("reserva largura fixa para GRAU, BÔN., TOTAL, DADOS e ROLAR", () => {
    const grade = classesDe(HTML, /class="([^"]*grid-cols-\[minmax\(0,1fr\)[^"]*)"/g)[0];
    expect(grade).toContain("_68px_");
    expect(grade).toContain("_60px_");
    expect(grade).toContain("_56px_64px_48px");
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
      expect(classes).toContain("gap-1.5");
      expect(classes).toContain("px-2");
    }
  });

  it("preserva o destaque semântico do grau treinado", () => {
    expect(HTML).toContain("text-pericia-treinada");
  });

  it("centraliza TOTAL, DADOS e ROLAR no cabeçalho e na célula", () => {
    const cabecalho = HTML.slice(
      HTML.indexOf("border-b border-border/60 px-2"),
      HTML.indexOf("border-b border-border/60 px-2") + 1000
    );
    for (const rotulo of ["Total", "Dados", "Rolar"]) {
      expect(cabecalho).toContain(`class="text-center">${rotulo}<`);
    }
    expect(cabecalho).not.toContain('class="text-right"');

    // Célula do total: wrapper `flex` centrado + número `tabular-nums`.
    const totais = classesDe(HTML, /class="(flex min-w-0 items-center justify-center)"><span class="([^"]*)"/g);
    expect(totais.length).toBe(28);
    const numeros = [...HTML.matchAll(/<span class="([^"]*tabular-nums[^"]*)">\s*[−+]?\d+\s*<\/span>/g)];
    expect(numeros.length).toBeGreaterThanOrEqual(28);
  });

  it("troca o texto 1d20↑ por quantidade + arte do d20 + seta", () => {
    // Nenhuma célula imprime mais o texto literal.
    expect(HTML).not.toMatch(/\ds?20[↑↓]/);
    // Cada linha traz um `role="img"` com a frase acessível completa.
    const celulas = [...HTML.matchAll(/role="img" aria-label="(\d+) (dado|dados) de 20 lados, (manter o (?:maior|menor))"/g)];
    expect(celulas.length).toBeGreaterThanOrEqual(28);
    for (const [, quantidade, , modo] of celulas) {
      expect(Number(quantidade)).toBeGreaterThan(0);
      expect(["manter o maior", "manter o menor"]).toContain(modo);
    }
    // E a arte do dado aparece na célula e no botão.
    const artes = [...HTML.matchAll(/src="\/dados\/d20\.png"/g)];
    expect(artes.length).toBeGreaterThanOrEqual(29 * 2);
  });

  it("usa a arte do d20 dentro do botão de rolar, com alvo de 36px e motion-reduce", () => {
    // 28 linhas do desktop + 28 cartões do mobile repetem o mesmo botão.
    const botoes = classesDe(HTML, /<button[^>]*class="([^"]*hover:scale-105[^"]*)"[^>]*aria-label="Rolar /g);
    expect(botoes.length).toBe(56);
    for (const classes of botoes) {
      expect(classes).toContain("h-9");
      expect(classes).toContain("w-9");
      expect(classes).toContain("rounded-lg");
      expect(classes).toContain("hover:scale-105");
      expect(classes).toContain("active:scale-95");
      expect(classes).toContain("motion-reduce:transform-none");
      expect(classes).toContain("motion-reduce:transition-none");
      expect(classes).toContain("border-accent/45");
    }
    const imagens = classesDe(HTML, /<img[^>]*class="([^"]*group-hover:rotate-12[^"]*)"/g);
    expect(imagens.length).toBe(56);
    for (const classes of imagens) {
      expect(classes).toContain("h-5 w-5");
      expect(classes).toContain("sm:h-6 sm:w-6");
      expect(classes).toContain("motion-reduce:transform-none");
      expect(classes).toContain("object-contain");
      expect(classes).toContain("pointer-events-none");
      expect(classes).toContain("select-none");
    }
  });

  it("mantém a arte com fallback: img decorativa e sem blend", () => {
    const imagens = classesDe(HTML, /<img[^>]*src="\/dados\/d20\.png"[^>]*class="([^"]*)"/g);
    expect(imagens.length).toBeGreaterThanOrEqual(58);
    for (const classes of imagens) {
      expect(classes).toContain("object-contain");
      expect(classes).not.toContain("mix-blend-screen");
    }
    // A imagem é decorativa: o texto acessível mora no wrapper/botão.
    expect(HTML).toContain('alt="" aria-hidden="true"');
  });
});
