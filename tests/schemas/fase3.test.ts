import { describe, expect, it } from "vitest";

import {
  codigoConviteSchema,
  criarCampanhaSchema,
  conviteCampanhaSchema,
} from "@/schemas/campanha";
import {
  ameacaSchema,
  dadosAmeacaSchema,
  itemIniciativaSchema,
  rolagemSessaoSchema,
  sessaoEscudoSchema,
} from "@/schemas/escudo";

const campanhaId = "11111111-1111-4111-8111-111111111111";
const usuarioId = "22222222-2222-4222-8222-222222222222";
const instante = "2026-12-21T12:00:00.000Z";

describe("schemas da Fase 3 — campanhas e convites", () => {
  it("valida nome de campanha aparando espaços e respeitando o limite", () => {
    expect(criarCampanhaSchema.parse({ nome: "  Mesa de Exemplo  " }).nome).toBe("Mesa de Exemplo");
    expect(criarCampanhaSchema.safeParse({ nome: "   " }).success).toBe(false);
    expect(criarCampanhaSchema.safeParse({ nome: "a".repeat(101) }).success).toBe(false);
  });

  it("rejeita código curto e remove espaços laterais de código válido", () => {
    expect(codigoConviteSchema.safeParse(" ABC123 ").success).toBe(false);
    expect(codigoConviteSchema.parse("  ABCDEFGHJKLM  ")).toBe("ABCDEFGHJKLM");
  });

  it("valida o formato completo de um convite", () => {
    const convite = {
      id: campanhaId,
      campanhaId,
      codigo: "CODIGOLEGIVEL123",
      ativo: true,
      criadoPor: usuarioId,
      criadoEm: instante,
    };
    expect(conviteCampanhaSchema.safeParse(convite).success).toBe(true);
    expect(conviteCampanhaSchema.safeParse({ ...convite, codigo: " curto " }).success).toBe(false);
  });
});

describe("schemas da Fase 3 — Escudo e ameaças", () => {
  it("valida item de iniciativa com referência nula", () => {
    const item = {
      id: campanhaId,
      nome: "Explorador de Exemplo",
      tipo: "agente",
      referenciaId: null,
      valor: 18,
    };
    const resultado = itemIniciativaSchema.parse(item);
    expect(resultado.observacao).toBe("");
    expect(resultado.referenciaId).toBeNull();
  });

  it("valida sessão do Escudo com rodada, turno e iniciativa coerentes", () => {
    const sessao = {
      id: campanhaId,
      campanhaId,
      nome: "Sessão de Teste",
      ativa: true,
      rodadaAtual: 1,
      turnoAtual: 0,
      iniciativa: [{
        id: usuarioId,
        nome: "Ameaça Fictícia",
        tipo: "ameaca",
        referenciaId: null,
        valor: 12,
        observacao: "",
      }],
      criadoEm: instante,
      atualizadoEm: instante,
    };
    expect(sessaoEscudoSchema.safeParse(sessao).success).toBe(true);
    expect(sessaoEscudoSchema.safeParse({ ...sessao, rodadaAtual: 0 }).success).toBe(false);
    expect(sessaoEscudoSchema.safeParse({ ...sessao, turnoAtual: -1 }).success).toBe(false);
  });

  it("valida ficha livre de ameaça com ataques genéricos", () => {
    const dados = {
      nome: "Vigia de Cinzas",
      descricao: "Figura fictícia usada apenas no teste.",
      pvAtual: 12,
      pvMax: 18,
      defesa: 14,
      deslocamento: 9,
      notas: "Exemplo sem conteúdo de livro.",
      ataques: [{ id: "ataque-1", nome: "Golpe de Teste", dano: "1d6+2", observacao: "" }],
      referenciaPagina: null,
    };
    expect(dadosAmeacaSchema.safeParse(dados).success).toBe(true);
    expect(dadosAmeacaSchema.safeParse({ ...dados, pvAtual: -1 }).success).toBe(false);
  });

  it("valida ameaça persistida com proprietário e datas", () => {
    const ameaca = {
      id: usuarioId,
      campanhaId,
      donoId: usuarioId,
      dados: {
        nome: "Sentinela Fictícia",
        descricao: "",
        pvAtual: 8,
        pvMax: 8,
        defesa: 11,
        deslocamento: 6,
        notas: "",
        ataques: [],
      },
      visivelJogadores: false,
      criadoEm: instante,
      atualizadoEm: instante,
    };
    expect(ameacaSchema.safeParse(ameaca).success).toBe(true);
  });
});

describe("schema de rolagem da sessão", () => {
  it("aceita rolagem oculta do mestre com agenteId nulo", () => {
    const rolagem = {
      id: campanhaId,
      campanhaId,
      usuarioId,
      agenteId: null,
      titulo: "Teste fictício de investigação",
      resultado: {
        tipo: "expressao",
        id: "rolagem-local-1",
        criadoEm: instante,
        titulo: "Teste fictício de investigação",
        total: 13,
      },
      ocultaMestre: true,
      criadoEm: instante,
    };
    expect(rolagemSessaoSchema.safeParse(rolagem).success).toBe(true);
  });
});
