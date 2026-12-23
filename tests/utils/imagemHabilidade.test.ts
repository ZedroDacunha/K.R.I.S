import { describe, expect, it } from "vitest";

import {
  TAMANHO_MAXIMO_IMAGEM_HABILIDADE,
  TAMANHO_MAXIMO_IMAGEM_HABILIDADE_DATA_URL,
  ehImagemEmbutida,
  validarArquivoImagemHabilidade,
  validarImagemHabilidade,
} from "@/lib/utils/imagemHabilidade";

const DATA_URL_VALIDA = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";

describe("validação da imagem de habilidade", () => {
  it("aceita campo vazio", () => {
    expect(validarImagemHabilidade(null)).toBeNull();
    expect(validarImagemHabilidade(undefined)).toBeNull();
    expect(validarImagemHabilidade("   ")).toBeNull();
  });

  it("aceita URL http e https", () => {
    expect(validarImagemHabilidade("https://exemplo.test/arte.png")).toBeNull();
    expect(validarImagemHabilidade("http://exemplo.test/arte.jpg")).toBeNull();
  });

  it("aceita caminho público do site", () => {
    expect(validarImagemHabilidade("/habilidades/saber_e_poder.jpg")).toBeNull();
    expect(validarImagemHabilidade("/habilidades/ataque-especial.webp")).toBeNull();
  });

  it("aceita Data URL de PNG/JPEG/WebP em base64", () => {
    expect(validarImagemHabilidade(DATA_URL_VALIDA)).toBeNull();
    expect(validarImagemHabilidade(DATA_URL_VALIDA.replace("image/png", "image/webp"))).toBeNull();
  });

  it("recusa Data URL de SVG (pode carregar script)", () => {
    const svg = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=";
    expect(validarImagemHabilidade(svg)).toMatch(/SVG não é aceito/);
  });

  it("recusa caminho relativo, javascript: e texto solto", () => {
    expect(validarImagemHabilidade("habilidades/arte.jpg")).toMatch(/deve ser uma URL/);
    expect(validarImagemHabilidade("javascript:alert(1)")).toMatch(/deve ser uma URL/);
    expect(validarImagemHabilidade("só um texto")).toMatch(/deve ser uma URL/);
    expect(validarImagemHabilidade("/etc/passwd")).toMatch(/deve ser uma URL/);
  });

  it("recusa Data URL acima de 500 KB", () => {
    const gigante = `data:image/png;base64,${"A".repeat(TAMANHO_MAXIMO_IMAGEM_HABILIDADE_DATA_URL)}`;
    expect(validarImagemHabilidade(gigante)).toMatch(/limite é 500 KB/);
  });
});

describe("validação do arquivo anexado", () => {
  it("aceita PNG, JPEG e WebP dentro do limite", () => {
    expect(
      validarArquivoImagemHabilidade({ name: "arte.png", type: "image/png", size: 1024 })
    ).toBeNull();
    expect(
      validarArquivoImagemHabilidade({ name: "arte.jpg", type: "image/jpeg", size: 1024 })
    ).toBeNull();
    expect(
      validarArquivoImagemHabilidade({ name: "arte.webp", type: "image/webp", size: 1024 })
    ).toBeNull();
  });

  it("recusa formato fora da lista", () => {
    expect(
      validarArquivoImagemHabilidade({ name: "arte.gif", type: "image/gif", size: 1024 })
    ).toMatch(/Formato de imagem não suportado/);
    expect(
      validarArquivoImagemHabilidade({ name: "arte.svg", type: "image/svg+xml", size: 10 })
    ).toMatch(/Formato de imagem não suportado/);
  });

  it("recusa arquivo acima de 500 KB", () => {
    expect(
      validarArquivoImagemHabilidade({
        name: "grande.jpg",
        type: "image/jpeg",
        size: TAMANHO_MAXIMO_IMAGEM_HABILIDADE + 1,
      })
    ).toMatch(/passa do limite de 500 KB/);
  });
});

describe("detecção de imagem embutida", () => {
  it("reconhece Data URL de imagem e ignora o resto", () => {
    expect(ehImagemEmbutida(DATA_URL_VALIDA)).toBe(true);
    expect(ehImagemEmbutida("  DATA:image/webp;base64,AAAA")).toBe(true);
    expect(ehImagemEmbutida("https://exemplo.test/arte.png")).toBe(false);
    expect(ehImagemEmbutida("/habilidades/arte.jpg")).toBe(false);
  });
});
