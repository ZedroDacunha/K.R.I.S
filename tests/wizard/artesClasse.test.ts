import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTES_CLASSES, obterArteClasse } from "@/components/wizard/artesClasse";
import { posicaoComoCss } from "@/components/wizard/artesOrigem";
import { CLASSES } from "@/lib/dados/classes";

const RAIZ_PUBLIC = join(process.cwd(), "public");

/** Caminho absoluto no disco para uma URL pública ("/classes/x.png"). */
function caminhoNoDisco(url: string): string {
  return join(RAIZ_PUBLIC, url.replace(/^\//, ""));
}

describe("manifesto de artes das classes", () => {
  it("cobre exatamente as três classes do catálogo", () => {
    const idsManifesto = Object.keys(ARTES_CLASSES).sort();
    const idsCatalogo = CLASSES.map((classe) => classe.chave).sort();

    expect(idsManifesto).toEqual(idsCatalogo);
    expect(idsManifesto).toEqual(["combatente", "especialista", "ocultista"]);
  });

  it("declara acento RGB válido e matiz distinta em cada classe", () => {
    const acentos = new Set<string>();

    for (const [id, arte] of Object.entries(ARTES_CLASSES)) {
      expect(arte.acentoRgb, `${id}: acento fora do formato "r, g, b"`).toMatch(
        /^\d{1,3}, \d{1,3}, \d{1,3}$/
      );
      for (const canal of arte.acentoRgb.split(",").map((valor) => Number(valor.trim()))) {
        expect(canal).toBeGreaterThanOrEqual(0);
        expect(canal).toBeLessThanOrEqual(255);
      }
      acentos.add(arte.acentoRgb);
    }

    expect(acentos.size).toBe(3);
  });

  it("usa os acentos combinados para o palco (carmesim, âmbar e violeta)", () => {
    expect(obterArteClasse("combatente")?.acentoRgb).toBe("190, 72, 62");
    expect(obterArteClasse("especialista")?.acentoRgb).toBe("212, 162, 76");
    expect(obterArteClasse("ocultista")?.acentoRgb).toBe("138, 108, 214");
  });

  it("devolve null para id fora do manifesto (zero 404)", () => {
    expect(obterArteClasse("")).toBeNull();
    expect(obterArteClasse("   ")).toBeNull();
    expect(obterArteClasse("barbaro")).toBeNull();
  });

  it("enquanto a arte não existe, nenhum caminho é inventado", () => {
    for (const [id, arte] of Object.entries(ARTES_CLASSES)) {
      // Sem arte declarada: o palco usa só o gradiente em CSS.
      if (!arte.fundo) expect(arte.fundo, `${id}: fundo fantasma`).toBeUndefined();
      if (!arte.personagem) expect(arte.personagem, `${id}: recorte fantasma`).toBeUndefined();
    }
  });

  it("aponta apenas para arquivos que existem em public/classes/", () => {
    for (const [id, arte] of Object.entries(ARTES_CLASSES)) {
      for (const url of [arte.fundo, arte.personagem]) {
        if (!url) continue;

        expect(url.startsWith("/classes/"), `${id}: caminho fora de /classes/`).toBe(true);
        expect(url, `${id}: caminho com acento ou espaço`).toMatch(
          /^\/classes\/[a-z]+\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/
        );

        const caminho = caminhoNoDisco(url);
        expect(existsSync(caminho), `${id}: arquivo ausente -> ${url}`).toBe(true);
        expect(statSync(caminho).size, `${id}: arquivo vazio -> ${url}`).toBeGreaterThan(10_000);
      }
    }
  });

  it("normaliza o alinhamento do recorte para CSS aceito por object-position", () => {
    const arte = obterArteClasse("combatente");
    expect(posicaoComoCss(arte?.posicaoFundo)).toBe("center center");
    expect(posicaoComoCss(arte?.posicaoPersonagem)).toBe("bottom center");
  });

  it("mantém alt descritivo sempre que houver recorte declarado", () => {
    for (const [id, arte] of Object.entries(ARTES_CLASSES)) {
      if (!arte.personagem) continue;
      expect(arte.altPersonagem?.trim().length ?? 0, `${id}: recorte sem alt`).toBeGreaterThan(20);
    }
  });
});
