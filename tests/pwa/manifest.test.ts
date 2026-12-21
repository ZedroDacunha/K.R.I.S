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
