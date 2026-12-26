import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import manifest from "@/app/manifest";
import robots from "@/app/robots";

describe("manifesto PWA", () => {
  it("declara a identidade, idioma, inicialização e exibição do K.R.I.S", () => {
    const resultado = manifest();

    expect(resultado.name).toBe("K.R.I.S — Fichas e Mesa de RPG");
    expect(resultado.short_name).toBe("K.R.I.S");
    expect(resultado.lang).toBe("pt-BR");
    expect(resultado.start_url).toBe("/agentes");
    expect(resultado.display).toBe("standalone");
  });

  it("referencia ícones locais sem endereços externos", () => {
    const resultado = manifest();

    expect(resultado.icons).toBeDefined();
    expect(resultado.icons?.length).toBeGreaterThan(0);
    for (const icone of resultado.icons ?? []) {
      expect(icone.src).not.toMatch(/^https?:\/\//i);
    }
  });

  it("usa os PNG novos da marca, com tipo, tamanho e propósito", () => {
    const resultado = manifest();
    const icones = resultado.icons ?? [];

    expect(icones.map((icone) => icone.src)).toEqual(["/icon-192.png", "/icon-512.png"]);
    expect(icones.map((icone) => icone.sizes)).toEqual(["192x192", "512x512"]);

    for (const icone of icones) {
      expect(icone.type).toBe("image/png");
      expect(icone.purpose).toBe("any");
    }
  });

  it("não aponta para os SVGs antigos da logo", () => {
    const fontes = (manifest().icons ?? []).map((icone) => icone.src);

    expect(fontes).not.toContain("/icon.svg");
    expect(fontes).not.toContain("/icon-512.svg");
    expect(fontes.some((fonte) => fonte.endsWith(".svg"))).toBe(false);
  });

  it("cada ícone declarado existe em public/ com conteúdo", () => {
    for (const icone of manifest().icons ?? []) {
      const caminho = join(process.cwd(), "public", icone.src.replace(/^\//, ""));
      expect(existsSync(caminho), `ausente: ${caminho}`).toBe(true);
      expect(statSync(caminho).size, `vazio: ${caminho}`).toBeGreaterThan(5_000);
    }
  });
});

describe("robots", () => {
  it("mantém a raiz permitida e bloqueia caminhos privados e overlays", () => {
    const resultado = robots();
    const regra = Array.isArray(resultado.rules) ? resultado.rules[0] : resultado.rules;
    const bloqueios = regra?.disallow ?? [];

    expect(regra?.allow).toBe("/");
    expect(bloqueios).toContain("/agentes/");
    expect(bloqueios).toContain("/escudo/");
    expect(bloqueios).toContain("/portrait/");
    expect(bloqueios).toContain("/compartilhado/");
  });
});
