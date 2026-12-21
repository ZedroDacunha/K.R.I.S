import { describe, expect, it } from "vitest";

import {
  converterRegistroAgenteRealtime,
  converterRegistroAmeacaRealtime,
  criarPayloadAmeacaOculta,
  extrairIdExclusaoRealtime,
  lerPayloadAmeacaOculta,
} from "@/lib/escudo/realtimeHandlers";
import { criarExemploFichaPadrao } from "@/schemas/ficha";

const campanhaId = "a2f3b8d1-4c5e-4f60-8a70-123456789abc";
const agente = criarExemploFichaPadrao();
const agenteId = "b2f3b8d1-4c5e-4f60-8a70-123456789abc";
const ameacaId = "c2f3b8d1-4c5e-4f60-8a70-123456789abc";

function registroAmeaca() {
  return {
    id: ameacaId,
    campanha_id: campanhaId,
    dono_id: "d2f3b8d1-4c5e-4f60-8a70-123456789abc",
    dados: {
      nome: "Ameaça de teste",
      descricao: "",
      pvAtual: 12,
      pvMax: 12,
      defesa: 10,
      deslocamento: 9,
      notas: "",
      ataques: [],
    },
    visivel_jogadores: true,
    criado_em: "2026-12-21T10:00:00.000Z",
    atualizado_em: "2026-12-21T10:00:00.000Z",
  };
}

describe("validadores de eventos Realtime", () => {
  it("aceita agente permitido, valida a ficha e recalcula seus derivados", () => {
    const ficha = { ...agente, id: agenteId };
    const convertido = converterRegistroAgenteRealtime(
      { id: agenteId, dono_id: "d2f3b8d1-4c5e-4f60-8a70-123456789abc", dados: ficha },
      new Set([agenteId])
    );
    expect(convertido?.id).toBe(agenteId);
    expect(convertido?.ficha.id).toBe(agenteId);
    expect(convertido?.ficha.versaoSchema).toBe("1.0.0");
  });

  it("rejeita agente fora do conjunto permitido e dados inválidos", () => {
    expect(converterRegistroAgenteRealtime(
      { id: agenteId, dono_id: "dono", dados: agente },
      new Set()
    )).toBeNull();
    expect(converterRegistroAgenteRealtime(
      { id: agenteId, dono_id: "dono", dados: { nome: "inválido" } },
      new Set([agenteId])
    )).toBeNull();
  });

  it("converte ameaça de snake_case para o contrato PT-BR", () => {
    const convertida = converterRegistroAmeacaRealtime(registroAmeaca(), campanhaId);
    expect(convertida?.id).toBe(ameacaId);
    expect(convertida?.campanhaId).toBe(campanhaId);
    expect(convertida?.visivelJogadores).toBe(true);
    expect(convertida?.dados.nome).toBe("Ameaça de teste");
  });

  it("rejeita ameaça de outra campanha e payload quebrado", () => {
    expect(converterRegistroAmeacaRealtime(registroAmeaca(), "e2f3b8d1-4c5e-4f60-8a70-123456789abc")).toBeNull();
    expect(converterRegistroAmeacaRealtime({ id: 1 }, campanhaId)).toBeNull();
  });

  it("extrai somente identificador não vazio de payload antigo", () => {
    expect(extrairIdExclusaoRealtime({ old: { id: ameacaId } })).toBe(ameacaId);
    expect(extrairIdExclusaoRealtime({ old: { id: "" } })).toBeNull();
    expect(extrairIdExclusaoRealtime({})).toBeNull();
  });

  it("cria e lê aviso mínimo de ameaça oculta com UUID válido", () => {
    expect(criarPayloadAmeacaOculta(ameacaId)).toEqual({ ameacaId });
    expect(criarPayloadAmeacaOculta("inválido")).toBeNull();
    expect(lerPayloadAmeacaOculta({ ameacaId, campoExtra: "ignorado" })).toBe(ameacaId);
    expect(lerPayloadAmeacaOculta({ ameacaId: "inválido" })).toBeNull();
    expect(lerPayloadAmeacaOculta({ ameacaId })).toBe(ameacaId);
  });
});
