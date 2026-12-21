import { describe, expect, it } from "vitest";

import {
  calcularPercentualVital,
  classificarEstadoVital,
  lerConfigPortrait,
  montarUrlPortrait,
  validarUrlAvatarPortrait,
} from "@/lib/portrait/config";

describe("configuração do Portrait", () => {
  it("aplica padrões seguros", () => {
    expect(lerConfigPortrait(new URLSearchParams())).toEqual({
      obs: false,
      fundo: "transparente",
      orientacao: "horizontal",
      mostrarNome: true,
      mostrarPv: true,
      mostrarPe: true,
      mostrarSan: true,
      mostrarCondicoes: true,
      atualizarSegundos: 5,
      token: null,
    });
  });

  it("lê parâmetros e limita o intervalo", () => {
    const config = lerConfigPortrait({
      obs: "true",
      fundo: "escuro",
      orientacao: "vertical",
      nome: "false",
      pv: "0",
      atualizar: "90",
      token: "  token-ficticio-123  ",
    });
    expect(config.obs).toBe(true);
    expect(config.fundo).toBe("escuro");
    expect(config.orientacao).toBe("vertical");
    expect(config.mostrarNome).toBe(false);
    expect(config.mostrarPv).toBe(false);
    expect(config.atualizarSegundos).toBe(60);
    expect(config.token).toBe("token-ficticio-123");
  });

  it("usa padrões para valores inválidos e aceita atualização manual", () => {
    const config = lerConfigPortrait({ fundo: "neon", orientacao: "diagonal", atualizar: "abc", pe: "talvez" });
    expect(config.fundo).toBe("transparente");
    expect(config.orientacao).toBe("horizontal");
    expect(config.atualizarSegundos).toBe(5);
    expect(config.mostrarPe).toBe(true);
    expect(lerConfigPortrait({ atualizar: "-4" }).atualizarSegundos).toBe(0);
  });

  it("monta caminho codificado e omite opções padrão", () => {
    expect(montarUrlPortrait("id com espaço", lerConfigPortrait({}))).toBe("/portrait/id%20com%20espa%C3%A7o");
    const config = lerConfigPortrait({ obs: "true", pv: "false", token: "token fictício" });
    expect(montarUrlPortrait("abc/123", config)).toBe("/portrait/abc%2F123?obs=true&pv=false&token=token+fict%C3%ADcio");
  });

  it("calcula percentuais com limites e divisão segura", () => {
    expect(calcularPercentualVital(5, 10)).toBe(50);
    expect(calcularPercentualVital(15, 10)).toBe(100);
    expect(calcularPercentualVital(-2, 10)).toBe(0);
    expect(calcularPercentualVital(2, 0)).toBe(0);
  });

  it("classifica estados vitais", () => {
    expect(classificarEstadoVital(0, 10)).toBe("zerado");
    expect(classificarEstadoVital(2, 10)).toBe("critico");
    expect(classificarEstadoVital(5, 10)).toBe("machucado");
    expect(classificarEstadoVital(8, 10)).toBe("normal");
  });

  it("aceita apenas URLs de imagem permitidas", () => {
    expect(validarUrlAvatarPortrait("https://exemplo.invalid/avatar.png")).toBe("https://exemplo.invalid/avatar.png");
    expect(validarUrlAvatarPortrait("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
    expect(validarUrlAvatarPortrait("javascript:alert(1)")).toBeNull();
    expect(validarUrlAvatarPortrait("data:text/html;base64,AAAA")).toBeNull();
  });
});
