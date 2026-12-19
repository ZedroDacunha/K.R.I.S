import { describe, expect, it } from "vitest";

// Importa o adaptador: garante o registro de "op-1e" neste arquivo de teste.
import "@/lib/edicoes/op-1e";
import { listarEdicoesRegistradas, resolverEdicao } from "@/lib/edicoes/registro";

describe("registro de edições", () => {
  it("registra a edição op-1e", () => {
    expect(listarEdicoesRegistradas()).toContain("op-1e");
  });

  it("resolve a edição op-1e com as 28 perícias", () => {
    const edicao = resolverEdicao("op-1e");
    expect(edicao.id).toBe("op-1e");
    expect(edicao.nome).toBe("Base da 1ª edição");
    expect(edicao.pericias.listar()).toHaveLength(28);
    expect(edicao.pericias.porChave("fortitude")).toEqual({
      chave: "fortitude",
      nome: "Fortitude",
      atributoPadrao: "vig",
      somenteTreinada: false,
    });
    expect(edicao.pericias.porChave("nao-existe")).toBeUndefined();
  });

  it("lança erro em PT-BR para edição inexistente", () => {
    expect(() => resolverEdicao("edicao-inexistente")).toThrow(
      /Edição de regras não encontrada: "edicao-inexistente"/
    );
    expect(() => resolverEdicao("edicao-inexistente")).toThrow(/Edições registradas: op-1e/);
  });

  it("o adaptador calcula a progressão do op-1e (borda 99%)", () => {
    const edicao = resolverEdicao("op-1e");
    expect(edicao.progressao.calcular(99)).toEqual({
      nex: 99,
      passo: 20,
      g: 19,
      limitePePorTurno: 20,
    });
  });
});
