import { describe, expect, it } from "vitest";

import {
  calcularDeltasVitais,
  calcularPercentualVital,
  classificarEstadoVital,
  gerarSnippetCssObs,
  lerConfigPortrait,
  lerMensagemCanalPortrait,
  montarUrlPortrait,
  obterEstilosCustomPortrait,
  validarCorHexSegura,
  validarUrlAvatarPortrait,
  validarUuidSimples,
} from "@/lib/portrait/config";

const CAMPANHA_FICTICIA = "123e4567-e89b-42d3-a456-426614174000";

describe("configuração do Portrait", () => {
  it("aplica padrões seguros e mantém compatibilidade com URLs antigas", () => {
    expect(lerConfigPortrait(new URLSearchParams())).toEqual({
      obs: false, fundo: "transparente", orientacao: "horizontal", mostrarNome: true,
      mostrarPv: true, mostrarPe: true, mostrarSan: true, mostrarCondicoes: true,
      atualizarSegundos: 5, token: null, preset: "padrao", fonte: "padrao", escala: 1,
      raio: 12, opacidadeCard: 0.9, corDestaque: null, corPv: null, corPe: null,
      corSan: null, corTexto: null, corCard: null, mostrarDado: true, animacoes: true, campanhaId: null,
    });
    expect(montarUrlPortrait("abc", lerConfigPortrait({}))).toBe("/portrait/abc");
  });

  it("lê parâmetros antigos e limita o intervalo de atualização", () => {
    const config = lerConfigPortrait({
      obs: "true", fundo: "escuro", orientacao: "vertical", nome: "false", pv: "0",
      atualizar: "90", token: " token-ficticio-123 ",
    });
    expect(config.obs).toBe(true);
    expect(config.fundo).toBe("escuro");
    expect(config.orientacao).toBe("vertical");
    expect(config.mostrarNome).toBe(false);
    expect(config.mostrarPv).toBe(false);
    expect(config.atualizarSegundos).toBe(60);
    expect(config.token).toBe("token-ficticio-123");
  });

  it("usa padrões para valores antigos inválidos e aceita atualização manual", () => {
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

  it("aceita somente cores hexadecimais estritas", () => {
    expect(validarCorHexSegura("#fff")).toBe("#fff");
    expect(validarCorHexSegura("#e11d48")).toBe("#e11d48");
    expect(validarCorHexSegura("#112233aa")).toBe("#112233aa");
    for (const valor of ["red; background:url(x)", "expression(1)", "@import", "javascript:alert(1)", "#12345", "url(x)", "#fff; color:red", " #fff "]) {
      expect(validarCorHexSegura(valor)).toBeNull();
    }
  });

  it("valida UUIDs de campanha", () => {
    expect(validarUuidSimples(CAMPANHA_FICTICIA)).toBe(CAMPANHA_FICTICIA);
    expect(validarUuidSimples("campanha-inválida")).toBeNull();
    expect(validarUuidSimples("00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  it("faz round-trip das novas opções visuais e omite os padrões", () => {
    const config = lerConfigPortrait({
      preset: "dossie", fonte: "mono", escala: "1.25", raio: "18", opacidade: "0.65",
      destaque: "#e11d48", corPv: "#ff0000", corPe: "#0000ff", corSan: "#abcdef",
      corTexto: "#ffffff", corCard: "#112233", dado: "false", animacoes: "false", campanha: CAMPANHA_FICTICIA,
    });
    const url = montarUrlPortrait("agente-ficticio", config);
    const recuperada = lerConfigPortrait(new URL(url, "https://exemplo.invalid").searchParams);
    expect(recuperada.preset).toBe("dossie");
    expect(recuperada.fonte).toBe("mono");
    expect(recuperada.escala).toBe(1.25);
    expect(recuperada.raio).toBe(18);
    expect(recuperada.opacidadeCard).toBe(0.65);
    expect(recuperada.corDestaque).toBe("#e11d48");
    expect(recuperada.corPv).toBe("#ff0000");
    expect(recuperada.corPe).toBe("#0000ff");
    expect(recuperada.corSan).toBe("#abcdef");
    expect(recuperada.corTexto).toBe("#ffffff");
    expect(recuperada.corCard).toBe("#112233");
    expect(recuperada.mostrarDado).toBe(false);
    expect(recuperada.animacoes).toBe(false);
    expect(recuperada.campanhaId).toBe(CAMPANHA_FICTICIA);
  });

  it("limita escala, raio e opacidade", () => {
    expect(lerConfigPortrait({ escala: "0.1" }).escala).toBe(0.75);
    expect(lerConfigPortrait({ escala: "5" }).escala).toBe(1.5);
    expect(lerConfigPortrait({ raio: "-10" }).raio).toBe(0);
    expect(lerConfigPortrait({ raio: "99" }).raio).toBe(32);
    expect(lerConfigPortrait({ opacidade: "-1" }).opacidadeCard).toBe(0);
    expect(lerConfigPortrait({ opacidade: "2" }).opacidadeCard).toBe(1);
  });

  it("ignora cores maliciosas e campanha inválida na URL", () => {
    const config = lerConfigPortrait({ destaque: "red; background:url(x)", corPv: "expression(1)", corCard: "javascript:alert(1)", campanha: "texto" });
    expect(config.corDestaque).toBeNull();
    expect(config.corPv).toBeNull();
    expect(config.corCard).toBeNull();
    expect(config.campanhaId).toBeNull();
  });

  it("retorna somente variáveis de cores validadas", () => {
    const config = { ...lerConfigPortrait({}), corDestaque: "red; url(x)", corPv: "#e11d48" };
    const estilos = obterEstilosCustomPortrait(config);
    expect(estilos["--portrait-cor-destaque"]).toBeUndefined();
    expect(estilos["--portrait-cor-pv"]).toBe("#e11d48");
    expect(estilos["--portrait-fonte"]).toContain("system-ui");
    expect(obterEstilosCustomPortrait({ ...config, preset: "flutuante" })["--portrait-opacidade-card"]).toBe("0");
  });

  it("gera snippet CSS com seletores estáveis e sem conteúdo executável", () => {
    const snippet = gerarSnippetCssObs({ ...lerConfigPortrait({}), corDestaque: "#e11d48" });
    expect(snippet).toContain("[data-portrait-raiz]");
    expect(snippet).toContain("[data-portrait-avatar]");
    expect(snippet).toContain("[data-portrait-nome]");
    expect(snippet).toContain('[data-portrait-barra="pv"]');
    expect(snippet).toContain('[data-portrait-barra="pe"]');
    expect(snippet).toContain('[data-portrait-barra="san"]');
    expect(snippet).toContain("[data-portrait-condicoes]");
    expect(snippet).toContain("[data-portrait-dado]");
    expect(snippet).not.toContain("javascript:");
    expect(snippet).not.toContain("expression(");
  });

  it("calcula deltas vitais sem animar a primeira renderização", () => {
    expect(calcularDeltasVitais(null, { pv: 10, pe: 5, san: 8 })).toEqual({ pv: 0, pe: 0, san: 0 });
    expect(calcularDeltasVitais({ pv: 10, pe: 5, san: 8 }, { pv: 7, pe: 8, san: 6 })).toEqual({ pv: -3, pe: 3, san: -2 });
  });

  it("lê mensagens novas e legadas do canal local", () => {
    const rolagem = { id: "rolagem-ficticia", titulo: "Teste", notacao: "1d20", total: 12, rolados: [12], mantido: 12, criadoEm: "2026-01-01T00:00:00.000Z" };
    expect(lerMensagemCanalPortrait({ agenteId: "agente-ficticio" })).toEqual({ tipo: "atualizar", agenteId: "agente-ficticio" });
    expect(lerMensagemCanalPortrait({ tipo: "atualizar", agenteId: "agente-ficticio" })).toEqual({ tipo: "atualizar", agenteId: "agente-ficticio" });
    expect(lerMensagemCanalPortrait({ tipo: "rolagem", agenteId: "agente-ficticio", rolagem })).toEqual({ tipo: "rolagem", agenteId: "agente-ficticio", rolagem });
    expect(lerMensagemCanalPortrait(null)).toBeNull();
    expect(lerMensagemCanalPortrait({ tipo: "rolagem" })).toBeNull();
    expect(lerMensagemCanalPortrait({ agenteId: "" })).toBeNull();
    expect(lerMensagemCanalPortrait({ tipo: "desconhecido", agenteId: "agente-ficticio" })).toBeNull();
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
