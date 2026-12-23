import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ARTES_CLASSES, obterArteClasse } from "@/components/wizard/artesClasse";
import { posicaoComoCss } from "@/components/wizard/artesOrigem";
import { CLASSES } from "@/lib/dados/classes";

const RAIZ_PUBLIC = join(process.cwd(), "public");

/**
 * Classes com arte fechada (fundo + recorte). Uma linha por classe entregue:
 * é o único lugar a mexer quando a próxima arte entrar.
 */
const CLASSES_COM_ARTE = [
  {
    id: "combatente",
    fundo: "/classes/fundos/combatente.jpg",
    personagem: "/classes/personagens/combatente.png",
  },
  {
    id: "especialista",
    fundo: "/classes/fundos/especialista.jpg",
    personagem: "/classes/personagens/especialista.png",
  },
  {
    id: "ocultista",
    fundo: "/classes/fundos/ocultista.jpg",
    personagem: "/classes/personagens/ocultista.png",
  },
] as const;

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

  it("declara fundo, recorte e alt das classes com arte fechada", () => {
    for (const referencia of CLASSES_COM_ARTE) {
      const arte = obterArteClasse(referencia.id);

      expect(arte?.fundo, `${referencia.id}: fundo`).toBe(referencia.fundo);
      expect(arte?.personagem, `${referencia.id}: recorte`).toBe(referencia.personagem);
      expect(arte?.altPersonagem?.length ?? 0, `${referencia.id}: alt`).toBeGreaterThan(20);
    }
  });

  it("fecha a série: todas as classes do catálogo têm fundo e recorte", () => {
    // O fallback em CSS (gradiente + silhueta) continua existindo para classes
    // futuras, mas hoje nenhuma fica sem arte — e o teste avisa se alguma ficar.
    for (const classe of CLASSES) {
      const arte = obterArteClasse(classe.chave);
      expect(arte?.fundo, `${classe.chave}: sem fundo`).toBeTruthy();
      expect(arte?.personagem, `${classe.chave}: sem recorte`).toBeTruthy();
      expect(arte?.acentoRgb).toMatch(/^\d{1,3}, \d{1,3}, \d{1,3}$/);
    }

    expect(CLASSES_COM_ARTE).toHaveLength(CLASSES.length);
  });

  it("grava os recortes em PNG com canal alfa (RGBA ou cinza+alfa)", () => {
    for (const referencia of CLASSES_COM_ARTE) {
      const url = obterArteClasse(referencia.id)?.personagem;
      expect(url, `${referencia.id}: recorte`).toBeTruthy();

      const bytes = readFileSync(caminhoNoDisco(url as string));
      // Assinatura PNG: 89 50 4E 47 0D 0A 1A 0A.
      expect(
        bytes.subarray(0, 8),
        `${referencia.id}: assinatura PNG`
      ).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      // Byte 25 do IHDR é o color type: 4 (cinza+alfa) ou 6 (RGB+alfa).
      expect([4, 6], `${referencia.id}: recorte sem canal alfa`).toContain(bytes[25]);
    }
  });

  it("grava os fundos em JPEG", () => {
    for (const referencia of CLASSES_COM_ARTE) {
      const url = obterArteClasse(referencia.id)?.fundo;
      expect(url, `${referencia.id}: fundo`).toBeTruthy();

      const bytes = readFileSync(caminhoNoDisco(url as string));
      // Assinatura JPEG (SOI): FF D8 FF.
      expect(bytes[0], `${referencia.id}: assinatura JPEG`).toBe(0xff);
      expect(bytes[1]).toBe(0xd8);
      expect(bytes[2]).toBe(0xff);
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
    for (const referencia of CLASSES_COM_ARTE) {
      const arte = obterArteClasse(referencia.id);
      expect(posicaoComoCss(arte?.posicaoFundo), `${referencia.id}: fundo`).toBe("center center");
      expect(posicaoComoCss(arte?.posicaoPersonagem), `${referencia.id}: recorte`).toBe(
        "bottom center"
      );
    }
  });

  it("mantém alt descritivo sempre que houver recorte declarado", () => {
    for (const [id, arte] of Object.entries(ARTES_CLASSES)) {
      if (!arte.personagem) continue;
      expect(arte.altPersonagem?.trim().length ?? 0, `${id}: recorte sem alt`).toBeGreaterThan(20);
    }
  });
});
