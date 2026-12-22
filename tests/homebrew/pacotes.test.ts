import { describe, expect, it } from "vitest";

import {
  aplicarEntrada,
  contarEntradas,
  criarPacoteExemplo,
  criarPacoteVazio,
  definirEntradas,
  ELEMENTOS_PACOTE,
  gerarNomeArquivoPacote,
  mesclarPacotes,
  obterEntradas,
  removerEntrada,
  rotuloElemento,
  serializarPacoteParaJson,
  validarPacote,
} from "@/lib/homebrew/pacotes";
import { pacoteHomebrewSchema } from "@/schemas/homebrew";
import type { PacoteHomebrew } from "@/schemas/homebrew";

/** Pacote mínimo válido montado à mão (sem depender do exemplo). */
function pacoteBase(): PacoteHomebrew {
  return {
    versaoSchema: "1.0.0",
    edicaoId: "op-1e",
    id: "pacote-base",
    nome: "Pacote Base",
    autor: "Teste",
    criadoEm: "2026-01-01T00:00:00.000Z",
    origens: [],
    habilidades: [],
    rituais: [],
    itens: [],
  };
}

describe("criação de pacotes Homebrew", () => {
  it("cria pacote vazio válido pelo schema", () => {
    const pacote = criarPacoteVazio();
    const validacao = pacoteHomebrewSchema.safeParse(pacote);

    expect(validacao.success).toBe(true);
    expect(pacote.versaoSchema).toBe("1.0.0");
    expect(pacote.edicaoId).toBe("op-1e");
    expect(contarEntradas(pacote).total).toBe(0);
  });

  it("usa o nome padrão quando o nome vem vazio", () => {
    expect(criarPacoteVazio("   ").nome).toBe("Novo pacote");
    expect(criarPacoteVazio("  Pacote X  ").nome).toBe("Pacote X");
  });

  it("cria exemplo fictício válido com uma entrada de cada tipo", () => {
    const exemplo = criarPacoteExemplo();
    const validacao = pacoteHomebrewSchema.safeParse(exemplo);

    expect(validacao.success).toBe(true);
    expect(contarEntradas(exemplo)).toEqual({
      origens: 1,
      habilidades: 1,
      rituais: 1,
      itens: 1,
      total: 4,
    });
    expect(exemplo.nome).toContain("fictício");
  });

  it("gera ids diferentes entre pacotes novos", () => {
    expect(criarPacoteVazio().id).not.toBe(criarPacoteVazio().id);
  });
});

describe("validação de JSON importado", () => {
  it("aceita o roundtrip exportar → importar", () => {
    const original = criarPacoteExemplo();
    const texto = serializarPacoteParaJson(original);
    const bruto: unknown = JSON.parse(texto);

    const resultado = validarPacote(bruto);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.pacote).toEqual(original);
  });

  it("rejeita versão de schema diferente", () => {
    const resultado = validarPacote({ ...pacoteBase(), versaoSchema: "2.0.0" });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.erro).toContain("não passou na validação");
    expect(resultado.detalhes.join(" ")).toContain("1.0.0");
  });

  it("rejeita campo extra (schema estrito)", () => {
    const resultado = validarPacote({ ...pacoteBase(), campoInexistente: true });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.detalhes.length).toBeGreaterThan(0);
  });

  it("rejeita custo negativo em habilidade", () => {
    const pacote = pacoteBase();
    pacote.habilidades = [
      { id: "h1", nome: "Habilidade", descricao: "", custo: -1 },
    ];

    const resultado = validarPacote(pacote);

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.detalhes.join(" ")).toContain("habilidades.0.custo");
  });

  it("rejeita valor que não é objeto", () => {
    const resultado = validarPacote([1, 2, 3]);

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.erro).toContain("objeto de pacote Homebrew");
  });
});

describe("mesclagem de pacotes", () => {
  it("preserva identidade do pacote local e anexa entradas novas", () => {
    const local = criarPacoteVazio("Meu pacote", "Eu");
    const recebido: PacoteHomebrew = {
      ...criarPacoteVazio("Pacote recebido", "Outro"),
      origens: [{ id: "o1", nome: "Origem nova", descricao: "" }],
    };

    const mesclado = mesclarPacotes(local, recebido);

    expect(mesclado.id).toBe(local.id);
    expect(mesclado.nome).toBe("Meu pacote");
    expect(mesclado.autor).toBe("Eu");
    expect(mesclado.criadoEm).toBe(local.criadoEm);
    expect(mesclado.origens).toHaveLength(1);
    expect(mesclado.origens[0].nome).toBe("Origem nova");
  });

  it("substitui a entrada de mesmo id sem duplicar", () => {
    const local = criarPacoteVazio();
    local.habilidades = [{ id: "h1", nome: "Antiga", descricao: "", custo: null }];
    const recebido: PacoteHomebrew = {
      ...criarPacoteVazio(),
      habilidades: [{ id: "h1", nome: "Atualizada", descricao: "", custo: 2 }],
    };

    const mesclado = mesclarPacotes(local, recebido);

    expect(mesclado.habilidades).toHaveLength(1);
    expect(mesclado.habilidades[0].nome).toBe("Atualizada");
    expect(mesclado.habilidades[0].custo).toBe(2);
  });

  it("mescla as quatro seções", () => {
    const local = criarPacoteVazio();
    const recebido = criarPacoteExemplo();

    const mesclado = mesclarPacotes(local, recebido);

    expect(contarEntradas(mesclado).total).toBe(4);
    expect(mesclado.rituais[0].custoPe).toBe(3);
  });
});

describe("entradas do pacote", () => {
  it("atualiza uma entrada existente no lugar", () => {
    const pacote = criarPacoteVazio();
    const comUma = aplicarEntrada(pacote, "itens", {
      id: "i1",
      nome: "Item",
      espacos: 1,
      categoria: "",
      observacao: "",
    });
    const atualizado = aplicarEntrada(comUma, "itens", {
      id: "i1",
      nome: "Item 2",
      espacos: 0.5,
      categoria: "Geral",
      observacao: "",
    });

    expect(atualizado.itens).toHaveLength(1);
    expect(atualizado.itens[0].nome).toBe("Item 2");
    expect(atualizado.itens[0].espacos).toBe(0.5);
  });

  it("remove entrada por id e ignora id inexistente", () => {
    const pacote = criarPacoteExemplo();
    const semOrigem = removerEntrada(pacote, "origens", pacote.origens[0].id);
    const semNada = removerEntrada(semOrigem, "origens", "nao-existe");

    expect(semOrigem.origens).toHaveLength(0);
    expect(semNada.origens).toHaveLength(0);
    expect(contarEntradas(semNada).total).toBe(3);
  });

  it("troca a lista de uma seção sem tocar nas outras", () => {
    const pacote = criarPacoteExemplo();
    const trocado = definirEntradas(pacote, "rituais", []);

    expect(trocado.rituais).toHaveLength(0);
    expect(trocado.origens).toHaveLength(1);
    expect(obterEntradas(pacote, "rituais")).toHaveLength(1);
  });

  it("devolve cópia ao listar entradas", () => {
    const pacote = criarPacoteExemplo();
    const lista = obterEntradas(pacote, "origens");
    lista.pop();

    expect(pacote.origens).toHaveLength(1);
  });
});

describe("utilitários do pacote", () => {
  it("gera nome de arquivo com slug", () => {
    expect(gerarNomeArquivoPacote({ nome: "Meu Compêndio de Ação" })).toBe(
      "homebrew-meu-compendio-de-acao.json"
    );
    expect(gerarNomeArquivoPacote({ nome: "!!!" })).toBe("homebrew-sem-nome.json");
  });

  it("serializa com indentação e quebra de linha final", () => {
    const texto = serializarPacoteParaJson(criarPacoteVazio());

    expect(texto.endsWith("\n")).toBe(true);
    expect(texto).toContain('  "versaoSchema": "1.0.0"');
  });

  it("mapeia os elementos do ritual para rótulos em PT-BR", () => {
    expect(ELEMENTOS_PACOTE).toHaveLength(6);
    expect(rotuloElemento("conhecimento")).toBe("Conhecimento");
    expect(rotuloElemento("generico")).toBe("Genérico");
  });
});
