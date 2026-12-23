import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ARTES_ORIGENS,
  acentoRgbDaOrigem,
  iniciaisOrigem,
  obterArteOrigem,
  posicaoComoCss,
  temArteOrigem,
} from "@/components/wizard/artesOrigem";
import { ORIGENS_OP_1E } from "@/lib/regras/origens";

const RAIZ_PUBLIC = join(process.cwd(), "public");

/** Caminho absoluto no disco para uma URL pública ("/origens/x.jpg"). */
function caminhoNoDisco(url: string): string {
  return join(RAIZ_PUBLIC, url.replace(/^\//, ""));
}

describe("manifesto de artes das origens", () => {
  it("declara o Acadêmico com fundo, personagem, acento e alt", () => {
    const arte = obterArteOrigem("academico");

    expect(arte).not.toBeNull();
    expect(arte?.fundo).toBe("/origens/fundos/academico.jpg");
    expect(arte?.personagem).toBe("/origens/personagens/academico.webp");
    expect(arte?.posicaoFundo).toBe("center 45%");
    expect(arte?.posicaoPersonagem).toBe("bottom center");
    expect(arte?.acentoRgb).toMatch(/^\d{1,3}, \d{1,3}, \d{1,3}$/);
    expect(arte?.altPersonagem?.length ?? 0).toBeGreaterThan(20);
    // Sem ajuste de luz: vale o padrão do palco (0.55 na classe).
    expect(arte?.brilhoFundo).toBeUndefined();
  });

  it("declara o Agente de Saúde com fundo, recorte e luz própria", () => {
    const arte = obterArteOrigem("agente_de_saude");

    expect(arte?.fundo).toBe("/origens/fundos/agente_de_saude.jpg");
    expect(arte?.personagem).toBe("/origens/personagens/agente_de_saude.webp");
    expect(arte?.posicaoFundo).toBe("center 50%");
    expect(arte?.posicaoPersonagem).toBe("bottom center");
    expect(arte?.acentoRgb).toBe("124, 190, 178");
    // Enfermaria escura: o manifesto levanta a luz do fundo.
    expect(arte?.brilhoFundo).toBe(0.85);
    expect(arte?.altPersonagem?.length ?? 0).toBeGreaterThan(20);
  });

  it("mantém alt descritivo sempre que há recorte de personagem", () => {
    for (const [id, arte] of Object.entries(ARTES_ORIGENS)) {
      if (!arte.personagem) continue;
      expect(arte.altPersonagem?.trim().length ?? 0, `${id}: recorte sem alt`).toBeGreaterThan(20);
    }
  });

  it("cobre as 26 origens do catálogo, sem sobra", () => {
    // Série fechada: toda origem tem fundo e recorte, e nada fica de fora.
    for (const origem of ORIGENS_OP_1E) {
      expect(temArteOrigem(origem.id), `${origem.id}: sem arte no manifesto`).toBe(true);
      expect(obterArteOrigem(origem.id)?.fundo, `${origem.id}: sem fundo`).toBeTruthy();
      expect(obterArteOrigem(origem.id)?.personagem, `${origem.id}: sem recorte`).toBeTruthy();
    }
    expect(Object.keys(ARTES_ORIGENS).length).toBe(ORIGENS_OP_1E.length);
  });

  it("não inventa caminho para origem sem arte (zero 404)", () => {
    // Id fora do manifesto: nada é requisitado.
    expect(obterArteOrigem("origem_sem_arte")).toBeNull();
    expect(temArteOrigem("origem_sem_arte")).toBe(false);

    // Entradas inválidas também devolvem null, nunca string montada.
    expect(obterArteOrigem("")).toBeNull();
    expect(obterArteOrigem("   ")).toBeNull();
    expect(obterArteOrigem(undefined)).toBeNull();
    expect(obterArteOrigem(null)).toBeNull();
    expect(obterArteOrigem("minha_origem")).toBeNull();
  });

  it("só usa ids que existem no catálogo de origens", () => {
    const ids = new Set(ORIGENS_OP_1E.map((origem) => origem.id));

    for (const id of Object.keys(ARTES_ORIGENS)) {
      expect(ids.has(id), `id fora do catálogo: ${id}`).toBe(true);
    }
    expect(Object.keys(ARTES_ORIGENS).length).toBe(ORIGENS_OP_1E.length);
  });

  it("aponta apenas para arquivos que existem em public/", () => {
    for (const [id, arte] of Object.entries(ARTES_ORIGENS)) {
      for (const url of [arte.fundo, arte.personagem]) {
        if (!url) continue;

        expect(url.startsWith("/origens/"), `${id}: caminho fora de /origens/`).toBe(true);
        expect(url, `${id}: caminho com acento ou espaço`).toMatch(/^\/origens\/[a-z]+\/[a-z0-9_-]+\.(jpg|jpeg|webp|png)$/);

        const caminho = caminhoNoDisco(url);
        expect(existsSync(caminho), `${id}: arquivo ausente -> ${url}`).toBe(true);
        expect(statSync(caminho).size, `${id}: arquivo vazio -> ${url}`).toBeGreaterThan(10_000);
      }
    }
  });

  it("mantém o acento estável por origem e usa reserva quando não há arte", () => {
    expect(acentoRgbDaOrigem("academico")).toBe("214, 158, 76");
    expect(acentoRgbDaOrigem("academico")).toBe(acentoRgbDaOrigem("academico"));

    const reserva = acentoRgbDaOrigem("origem_sem_arte");
    expect(reserva).toMatch(/^\d{1,3}, \d{1,3}, \d{1,3}$/);
    expect(reserva).toBe(acentoRgbDaOrigem("origem_sem_arte"));

    // Ids diferentes não podem cair todos no mesmo tom.
    const distintos = new Set(ORIGENS_OP_1E.map((origem) => acentoRgbDaOrigem(origem.id)));
    expect(distintos.size).toBeGreaterThan(3);
  });

  it("normaliza posição do personagem para CSS aceito por object-position", () => {
    expect(posicaoComoCss("object-bottom")).toBe("bottom center");
    expect(posicaoComoCss("object-left-top")).toBe("left top");
    expect(posicaoComoCss("center 45%")).toBe("center 45%");
    expect(posicaoComoCss("")).toBeUndefined();
    expect(posicaoComoCss(null)).toBeUndefined();
    expect(posicaoComoCss(undefined)).toBeUndefined();
  });

  it("extrai iniciais legíveis para a silhueta de fallback", () => {
    expect(iniciaisOrigem("Teórico da Conspiração")).toBe("TC");
    expect(iniciaisOrigem("Acadêmico")).toBe("AC");
    expect(iniciaisOrigem("  ")).toBe("??");
    expect(iniciaisOrigem("TI")).toBe("TI");
  });
});
