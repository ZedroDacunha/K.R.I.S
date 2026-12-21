import { describe, expect, it } from "vitest";

import {
  avancarTurno,
  ehTopicoCampanhaValido,
  gerarCodigoConvite,
  ordenarIniciativa,
  voltarTurno,
} from "@/lib/escudo/logica";
import type { ItemIniciativa } from "@/schemas/escudo";

const idA = "11111111-1111-4111-8111-111111111111";
const idB = "22222222-2222-4222-8222-222222222222";
const idC = "33333333-3333-4333-8333-333333333333";

function participante(id: string, nome: string, valor: number): ItemIniciativa {
  return { id, nome, tipo: "outro", referenciaId: null, valor, observacao: "" };
}

describe("lógica do Escudo — códigos de convite", () => {
  it("gera códigos seguros com pelo menos 12 caracteres e sem símbolos ambíguos", () => {
    const codigo = gerarCodigoConvite();
    expect(codigo.length).toBeGreaterThanOrEqual(12);
    expect(codigo).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789]+$/);
    expect(codigo).not.toMatch(/[O0I1\s]/);
  });

  it("gera códigos diferentes em chamadas independentes", () => {
    expect(gerarCodigoConvite()).not.toBe(gerarCodigoConvite());
  });

  it("respeita o tamanho solicitado sem permitir menos de 12 caracteres", () => {
    expect(gerarCodigoConvite(20)).toHaveLength(20);
    expect(gerarCodigoConvite(4)).toHaveLength(12);
  });
});

describe("lógica do Escudo — ordem de iniciativa", () => {
  it("ordena por valor decrescente e desempata pelo nome sem alterar a lista original", () => {
    const original = [
      participante(idA, "Zênite", 15),
      participante(idB, "Alvorada", 20),
      participante(idC, "Bruma", 15),
    ];
    const resultado = ordenarIniciativa(original);

    expect(resultado.map((item) => item.nome)).toEqual(["Alvorada", "Bruma", "Zênite"]);
    expect(original.map((item) => item.nome)).toEqual(["Zênite", "Alvorada", "Bruma"]);
    expect(resultado).not.toBe(original);
  });

  it("usa o identificador como último critério de desempate", () => {
    const resultado = ordenarIniciativa([
      participante(idB, "Mesmo Nome", 10),
      participante(idA, "Mesmo Nome", 10),
    ]);
    expect(resultado.map((item) => item.id)).toEqual([idA, idB]);
  });
});

describe("lógica do Escudo — avanço de turno", () => {
  it("mantém rodada válida e turno zero quando a lista está vazia", () => {
    expect(avancarTurno(0, 7, 0)).toEqual({ rodadaAtual: 1, turnoAtual: 0 });
  });

  it("avança normalmente dentro da rodada", () => {
    expect(avancarTurno(2, 0, 3)).toEqual({ rodadaAtual: 2, turnoAtual: 1 });
  });

  it("reinicia o turno e incrementa a rodada ao passar do último participante", () => {
    expect(avancarTurno(3, 2, 3)).toEqual({ rodadaAtual: 4, turnoAtual: 0 });
  });
});

describe("lógica do Escudo — retorno de turno", () => {
  it("mantém rodada e turno zero quando a lista está vazia", () => {
    expect(voltarTurno(0, 5, 0)).toEqual({ rodadaAtual: 1, turnoAtual: 0 });
  });

  it("volta normalmente dentro da rodada", () => {
    expect(voltarTurno(2, 2, 4)).toEqual({ rodadaAtual: 2, turnoAtual: 1 });
  });

  it("retorna à rodada anterior e ao último participante", () => {
    expect(voltarTurno(3, 0, 4)).toEqual({ rodadaAtual: 2, turnoAtual: 3 });
  });

  it("não permite rodada menor que 1 nem turno negativo", () => {
    expect(voltarTurno(1, 0, 4)).toEqual({ rodadaAtual: 1, turnoAtual: 0 });
  });
});

describe("lógica do Escudo — tópico privado da campanha", () => {
  it("aceita somente o formato campanha:<uuid>", () => {
    expect(ehTopicoCampanhaValido(`campanha:${idA}`)).toBe(true);
    expect(ehTopicoCampanhaValido("campanha:123")).toBe(false);
    expect(ehTopicoCampanhaValido(`outro:${idA}`)).toBe(false);
    expect(ehTopicoCampanhaValido("")).toBe(false);
  });
});
