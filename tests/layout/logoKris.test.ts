import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import { CAMINHO_LOGO_KRIS, LogoKris } from "@/components/layout/LogoKris";

const RAIZ_PUBLIC = join(process.cwd(), "public");
const RAIZ_APP = join(process.cwd(), "src", "app");

/** Atalho para renderizar o componente com props parciais. */
function montar(props: Parameters<typeof LogoKris>[0] = {}): string {
  return renderToStaticMarkup(createElement(LogoKris, props));
}

describe("LogoKris — marca do site", () => {
  it("aponta para o PNG transparente e nunca desenha SVG por trás", () => {
    const html = montar({ className: "h-8 w-8" });

    expect(CAMINHO_LOGO_KRIS).toBe("/logo/kris-logo.png");
    expect(html).toContain('src="/logo/kris-logo.png"');
    expect(html).toContain("h-8 w-8");
    expect(html).not.toContain("<svg");
  });

  it("protege o fundo com mesclagem e mantém a impressão legível", () => {
    const html = montar();

    for (const classe of [
      "bg-transparent",
      "object-contain",
      "select-none",
      "pointer-events-none",
      "mix-blend-screen",
      "brightness-95",
      "contrast-125",
      "print:invert",
      "print:mix-blend-normal",
      "print:brightness-100",
      "print:contrast-100",
    ]) {
      expect(html, `faltou ${classe}`).toContain(classe);
    }
  });

  it("é decorativa por padrão e aceita alt quando ela carrega o significado", () => {
    const decorativa = montar();
    expect(decorativa).toContain('alt=""');
    expect(decorativa).toContain('aria-hidden="true"');

    const comAlt = montar({ alt: "Selo do K.R.I.S" });
    expect(comAlt).toContain('alt="Selo do K.R.I.S"');
    expect(comAlt).not.toContain('aria-hidden="true"');
  });

  it("marca d'água usa só opacidade, sem container extra", () => {
    const html = montar({ marcaDagua: true, className: "h-80 w-80" });

    expect(html).toContain("opacity-[0.08]");
    expect(html.match(/<img/g)?.length).toBe(1);
    expect(html).not.toContain("<div");
  });
});

describe("arquivos de marca", () => {
  it("a arte da logo existe com alpha e tamanho de uso", () => {
    const caminho = join(RAIZ_PUBLIC, "logo", "kris-logo.png");
    expect(existsSync(caminho)).toBe(true);
    expect(statSync(caminho).size).toBeGreaterThan(10_000);
  });

  it("favicon, apple icon e ícones do PWA existem", () => {
    for (const caminho of [
      join(RAIZ_APP, "icon.png"),
      join(RAIZ_APP, "apple-icon.png"),
      join(RAIZ_PUBLIC, "icon-192.png"),
      join(RAIZ_PUBLIC, "icon-512.png"),
    ]) {
      expect(existsSync(caminho), `ausente: ${caminho}`).toBe(true);
      expect(statSync(caminho).size, `vazio: ${caminho}`).toBeGreaterThan(5_000);
    }
  });

  it("os ícones antigos em SVG não existem mais", () => {
    expect(existsSync(join(RAIZ_APP, "icon.svg"))).toBe(false);
    expect(existsSync(join(RAIZ_PUBLIC, "icon-512.svg"))).toBe(false);
  });
});
