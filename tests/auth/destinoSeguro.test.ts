import { describe, expect, it } from "vitest";

import { DESTINO_AUTH_PADRAO, normalizarDestinoSeguro } from "@/lib/auth/destinoSeguro";

describe("normalizarDestinoSeguro", () => {
  it("aceita caminho interno simples e com query", () => {
    expect(normalizarDestinoSeguro("/agentes")).toBe("/agentes");
    expect(normalizarDestinoSeguro("/agentes/abc-123?aba=combate")).toBe("/agentes/abc-123?aba=combate");
    expect(normalizarDestinoSeguro("/")).toBe("/");
    expect(normalizarDestinoSeguro("  /campanhas  ")).toBe("/campanhas");
  });

  it("cai no padrão quando o valor está vazio", () => {
    expect(normalizarDestinoSeguro(null)).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro(undefined)).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("   ")).toBe(DESTINO_AUTH_PADRAO);
  });

  it("rejeita URL externa e protocolo-relativa", () => {
    expect(normalizarDestinoSeguro("https://evil.example/agentes")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("//evil.example/agentes")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/\\evil.example")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/agentes\\..\\x")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("javascript:alert(1)")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/redirecionar?url=https://evil.example")).toBe(DESTINO_AUTH_PADRAO);
  });

  it("não devolve o usuário para o fluxo de autenticação", () => {
    expect(normalizarDestinoSeguro("/login")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/login?next=/agentes")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/cadastro")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/recuperar-senha")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/redefinir-senha")).toBe(DESTINO_AUTH_PADRAO);
    expect(normalizarDestinoSeguro("/auth/callback")).toBe(DESTINO_AUTH_PADRAO);
  });

  it("respeita o padrão informado por quem chama", () => {
    expect(normalizarDestinoSeguro(null, "/")).toBe("/");
    expect(normalizarDestinoSeguro("https://evil.example", "/homebrew")).toBe("/homebrew");
  });
});
