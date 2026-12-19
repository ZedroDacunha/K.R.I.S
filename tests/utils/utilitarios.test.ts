import { describe, expect, it } from "vitest";

import { formatarDataHora } from "@/lib/utils/data";
import {
  ehDataUrlImagem,
  TAMANHO_MAXIMO_AVATAR,
  TAMANHO_MAXIMO_AVATAR_DATA_URL,
  validarArquivoAvatar,
  validarAvatarUrl,
} from "@/lib/utils/avatar";
import { iniciaisDeNome, normalizarTexto } from "@/lib/utils/texto";

describe("normalizarTexto — busca sem acentos e sem caixa", () => {
  it("remove acentos, baixa a caixa e apara as pontas", () => {
    expect(normalizarTexto("  Percepção ")).toBe("percepcao");
    expect(normalizarTexto("ÂMBAR")).toBe("ambar");
    expect(normalizarTexto("Investigação")).toBe("investigacao");
  });

  it("é idempotente para texto já normalizado", () => {
    expect(normalizarTexto(normalizarTexto("Ciências"))).toBe("ciencias");
  });
});

describe("iniciaisDeNome — avatar de reserva", () => {
  it("usa as duas primeiras palavras do nome", () => {
    expect(iniciaisDeNome("Exemplo Fictício")).toBe("EF");
    expect(iniciaisDeNome("ana maria souza")).toBe("AM");
  });

  it("usa reserva quando não há letras", () => {
    expect(iniciaisDeNome("   ")).toBe("AG");
    expect(iniciaisDeNome("!!!", "??")).toBe("??");
  });
});

describe("formatarDataHora — datas em PT-BR", () => {
  it("formata um instante ISO 8601", () => {
    expect(formatarDataHora("2026-12-19T14:32:00.000Z")).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  });

  it("aceita Date e sinaliza data inválida", () => {
    expect(formatarDataHora(new Date("2026-12-19T14:32:00.000Z"))).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    expect(formatarDataHora("não é data")).toBe("data inválida");
  });
});

describe("validarAvatarUrl — URL ou Data URL de imagem", () => {
  it("aceita ficha sem avatar", () => {
    expect(validarAvatarUrl(null)).toBeNull();
    expect(validarAvatarUrl("")).toBeNull();
    expect(validarAvatarUrl("   ")).toBeNull();
  });

  it("aceita http:// e https://", () => {
    expect(validarAvatarUrl("https://exemplo.local/avatar.png")).toBeNull();
    expect(validarAvatarUrl("http://exemplo.local/avatar.jpg")).toBeNull();
  });

  it("aceita Data URL PNG, JPEG e WebP", () => {
    expect(validarAvatarUrl("data:image/png;base64,iVBORw0KGgo=")).toBeNull();
    expect(validarAvatarUrl("data:image/jpeg;base64,/9j/4AAQ")).toBeNull();
    expect(validarAvatarUrl("data:image/webp;base64,UklGRg==")).toBeNull();
  });

  it("recusa esquema diferente de http(s)", () => {
    expect(validarAvatarUrl("exemplo.local/avatar.png")).toMatch(/http:\/\/ ou https:\/\//);
    expect(validarAvatarUrl("javascript:alert(1)")).toMatch(/http:\/\/ ou https:\/\//);
    expect(validarAvatarUrl("ftp://exemplo.local/a.png")).toMatch(/http:\/\/ ou https:\/\//);
  });

  it("recusa Data URL de imagem não suportada (ex.: SVG)", () => {
    expect(validarAvatarUrl("data:image/svg+xml;base64,PHN2Zy8+")).toMatch(/Data URL de imagem/);
  });

  it("recusa Data URL acima do limite de 500 KB", () => {
    const gigante = `data:image/png;base64,${"A".repeat(TAMANHO_MAXIMO_AVATAR_DATA_URL)}`;

    expect(validarAvatarUrl(gigante)).toMatch(/limite é 500 KB/);
  });
});

describe("validarArquivoAvatar — upload local", () => {
  it("aceita PNG dentro do limite", () => {
    expect(
      validarArquivoAvatar({ type: "image/png", size: 100 * 1024, name: "avatar.png" })
    ).toBeNull();
  });

  it("recusa formato não suportado", () => {
    expect(validarArquivoAvatar({ type: "image/gif", size: 1024, name: "anim.gif" })).toMatch(
      /Formato de imagem não suportado/
    );
  });

  it("recusa arquivo acima de 500 KB", () => {
    expect(
      validarArquivoAvatar({
        type: "image/png",
        size: TAMANHO_MAXIMO_AVATAR + 1,
        name: "grande.png",
      })
    ).toMatch(/passa do limite de 500 KB/);
  });
});

describe("ehDataUrlImagem — detecção de upload embutido", () => {
  it("reconhece Data URL de imagem", () => {
    expect(ehDataUrlImagem("data:image/png;base64,AAA")).toBe(true);
    expect(ehDataUrlImagem("DATA:IMAGE/WEBP;base64,AAA")).toBe(true);
  });

  it("não confunde URL http(s) com Data URL", () => {
    expect(ehDataUrlImagem("https://exemplo.local/a.png")).toBe(false);
    expect(ehDataUrlImagem("")).toBe(false);
  });
});
