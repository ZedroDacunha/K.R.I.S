import { describe, expect, it } from "vitest";

// Importa o adaptador: garante o registro de "op-1e" neste arquivo de teste
// (o motor (motor.ts) também o registra via import de efeito colateral).
import "@/lib/edicoes/op-1e";
import type { ChavePericia } from "@/lib/dados/pericias";
import { PERICIAS } from "@/lib/dados/pericias";
import { listarEdicoesRegistradas, resolverEdicao } from "@/lib/edicoes/registro";

describe("registro multi-edição", () => {
  it("resolve a edição op-1e com id e nome corretos", () => {
    expect(listarEdicoesRegistradas()).toContain("op-1e");

    const edicao = resolverEdicao("op-1e");
    expect(edicao.id).toBe("op-1e");
    expect(edicao.nome).toBe("Base da 1ª edição");
  });

  it("lança erro em PT-BR para edicaoId não registrado (\"op-99e\")", () => {
    expect(() => resolverEdicao("op-99e")).toThrow(
      /Edição de regras não encontrada: "op-99e"/
    );
    expect(() => resolverEdicao("op-99e")).toThrow(/Edições registradas/);
  });

  it("a progressão do adaptador trata a borda 99%", () => {
    const edicao = resolverEdicao("op-1e");
    expect(edicao.progressao.calcular(99)).toEqual({
      nex: 99,
      passo: 20,
      g: 19,
      limitePePorTurno: 20,
    });
  });
});

describe("tabela das 28 perícias do op-1e", () => {
  it("a edição expõe exatamente 28 perícias (e a tabela global também)", () => {
    const edicao = resolverEdicao("op-1e");
    expect(edicao.pericias.listar()).toHaveLength(28);
    expect(PERICIAS).toHaveLength(28);
  });

  it("distribuição por atributo: Agilidade 7, Força 2, Intelecto 9, Presença 9, Vigor 1", () => {
    const contagem: Record<string, number> = {};
    for (const pericia of PERICIAS) {
      contagem[pericia.atributoPadrao] = (contagem[pericia.atributoPadrao] ?? 0) + 1;
    }
    expect(contagem).toEqual({ agi: 7, for: 2, int: 9, pre: 9, vig: 1 });
    // Soma confere com o total
    expect(Object.values(contagem).reduce((a, b) => a + b, 0)).toBe(28);
  });

  it("exatamente 10 perícias com somenteTreinada: true (e 18 com false)", () => {
    const treinaveis = PERICIAS.filter((p) => p.somenteTreinada).map((p) => p.chave).sort();
    const esperadas = [
      "adestramento",
      "artes",
      "ciencias",
      "crime",
      "ocultismo",
      "pilotagem",
      "profissao",
      "religiao",
      "tatica",
      "tecnologia",
    ].sort();

    expect(treinaveis).toEqual(esperadas);
    expect(treinaveis).toHaveLength(10);

    const naoTreinaveis = PERICIAS.filter((p) => !p.somenteTreinada);
    expect(naoTreinaveis).toHaveLength(18);
  });

  it("as 10 perícias somente-treinadas estão marcadas na tabela oficial", () => {
    const oficiais: ChavePericia[] = [
      "crime",
      "pilotagem",
      "ciencias",
      "ocultismo",
      "profissao",
      "tatica",
      "tecnologia",
      "adestramento",
      "artes",
      "religiao",
    ];
    for (const chave of oficiais) {
      const pericia = PERICIAS.find((p) => p.chave === chave);
      expect(pericia, `perícia ${chave} deve existir`).toBeDefined();
      expect(pericia?.somenteTreinada, `perícia ${chave} deve ser somente treinada`).toBe(true);
    }
  });

  it("porChave devolve a definição correta e undefined para chave desconhecida", () => {
    const edicao = resolverEdicao("op-1e");
    expect(edicao.pericias.porChave("fortitude")).toEqual({
      chave: "fortitude",
      nome: "Fortitude",
      atributoPadrao: "vig",
      somenteTreinada: false,
      afetadaPorCarga: false,
      usaKit: false,
    });
    expect(edicao.pericias.porChave("crime")?.somenteTreinada).toBe(true);
    // Chave fora da tabela: o cast simula entrada inválida vinda de dados
    // externos (a UI só envia ChavePericia válidas).
    expect(edicao.pericias.porChave("nao-existe" as ChavePericia)).toBeUndefined();
  });
});
