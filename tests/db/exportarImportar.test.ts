import { describe, expect, it } from "vitest";

import { gerarNomeArquivoFicha, serializarFichaParaJson } from "@/lib/db/exportar";
import { prepararImportacaoFicha } from "@/lib/db/importar";
import type {
  ResultadoPreparacaoErro,
  ResultadoPreparacaoImportacao,
  ResultadoPreparacaoSucesso,
} from "@/lib/db/importar";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import {
  calcularContrasteForeground,
  converterHexParaHsl,
  converterHslParaHex,
  COR_DESTAQUE_PADRAO,
  FOREGROUND_CLARO,
  FOREGROUND_ESCURO,
} from "@/store/temaStore";

/**
 * Estrutura mínima usada para corromper o JSON de teste sem `any`.
 * Só os campos que os cenários de divergência tocam.
 */
interface FichaBruta {
  nome?: string;
  classe?: string;
  progressao: {
    nex: number;
    passo: number;
    g: number;
    limitePePorTurno: number;
    niveisTranscender: number[];
  };
  vitais: {
    pv: { atual: number; max: number };
    pe: { atual: number; max: number };
    sanidade: { atual: number; max: number };
  };
  edicaoId: string;
  versaoSchema: string;
  [chave: string]: unknown;
}

/** Monta o JSON do exemplo padrão aplicando uma corrupção controlada. */
function montarJsonDoExemplo(corromper?: (ficha: FichaBruta) => void): string {
  const bruto = JSON.parse(JSON.stringify(criarExemploFichaPadrao())) as FichaBruta;
  corromper?.(bruto);
  return JSON.stringify(bruto, null, 2);
}

/** Exige sucesso na preparação (falha o teste com a mensagem em PT-BR). */
function esperarSucesso(
  resultado: ResultadoPreparacaoImportacao
): ResultadoPreparacaoSucesso {
  if (!resultado.sucesso) {
    throw new Error(
      `Esperava sucesso na importação, mas veio erro: "${resultado.erro}" — detalhes: ${resultado.detalhes.join(" | ")}`
    );
  }
  return resultado;
}

/** Exige erro na preparação. */
function esperarErro(resultado: ResultadoPreparacaoImportacao): ResultadoPreparacaoErro {
  if (resultado.sucesso) {
    throw new Error("Esperava erro na importação, mas a ficha foi aceita.");
  }
  return resultado;
}

// ---------------------------------------------------------------------------
// Roundtrip exportar → importar
// ---------------------------------------------------------------------------

describe("exportação e importação de ficha — roundtrip", () => {
  it("serializarFichaParaJson gera JSON indentado com 2 espaços e quebra de linha final", () => {
    const json = serializarFichaParaJson(criarExemploFichaPadrao());

    expect(json.endsWith("}\n")).toBe(true);
    expect(json).toContain('\n  "versaoSchema": "1.0.0"');
    expect(json).toContain('\n  "edicaoId": "op-1e"');
    expect(() => JSON.parse(json) as unknown).not.toThrow();
  });

  it("prepararImportacaoFicha devolve ficha equivalente, sem avisos e sem divergências", () => {
    const original = criarExemploFichaPadrao();
    const json = serializarFichaParaJson(original);

    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha).toEqual(original);
    expect(resultado.divergenciasDerivados).toEqual([]);
    expect(resultado.avisos).toEqual([]);
  });

  it("prepararImportacaoFicha reaplica o motor: derivados exportados já vêm corrigidos", () => {
    // Corrompe os derivados na origem: serializar deve corrigir antes de gravar o arquivo.
    const corrompida = criarExemploFichaPadrao();
    corrompida.vitais.pv.max = 1;
    corrompida.progressao.g = 1;

    const json = serializarFichaParaJson(corrompida);
    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha.vitais.pv.max).toBe(65);
    expect(resultado.ficha.progressao.g).toBe(6);
    expect(resultado.divergenciasDerivados).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Nome do arquivo
// ---------------------------------------------------------------------------

describe("gerarNomeArquivoFicha — slug seguro em PT-BR", () => {
  it("remove acentos e espaços do nome do personagem", () => {
    expect(gerarNomeArquivoFicha({ nome: "Exemplo Fictício" })).toBe(
      "ficha-exemplo-ficticio.json"
    );
  });

  it("remove símbolos, colapsa separadores e termina em .json", () => {
    const nomeArquivo = gerarNomeArquivoFicha({ nome: "Ação & Cia. — 2ª Edição!!" });

    expect(nomeArquivo.endsWith(".json")).toBe(true);
    expect(nomeArquivo).toMatch(/^ficha-[a-z0-9-]+\.json$/);
    expect(nomeArquivo).not.toMatch(/[^\x20-\x7E]/);
    expect(nomeArquivo).toContain("acao-cia-2a-edicao");
  });

  it("usa um identificador de reserva quando o nome não tem letras ou números", () => {
    expect(gerarNomeArquivoFicha({ nome: "!!!" })).toBe("ficha-sem-nome.json");
  });
});

// ---------------------------------------------------------------------------
// Divergências de derivados
// ---------------------------------------------------------------------------

describe("prepararImportacaoFicha — derivados sempre vêm do motor", () => {
  it("corrige pv.max adulterado e registra a divergência", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.vitais.pv.max = 999;
    });

    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha.vitais.pv.max).toBe(65);
    expect(resultado.divergenciasDerivados).toEqual([
      { campo: "vitais.pv.max", rotulo: "PV máximos", valorArquivo: 999, valorMotor: 65 },
    ]);
    expect(resultado.avisos.some((aviso) => aviso.includes("recalculados"))).toBe(true);
  });

  it("corrige limitePePorTurno adulterado e registra a divergência", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.progressao.limitePePorTurno = 3;
    });

    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha.progressao.limitePePorTurno).toBe(7);
    expect(resultado.divergenciasDerivados).toHaveLength(1);
    expect(resultado.divergenciasDerivados[0].campo).toBe("progressao.limitePePorTurno");
    expect(resultado.divergenciasDerivados[0].valorArquivo).toBe(3);
    expect(resultado.divergenciasDerivados[0].valorMotor).toBe(7);
  });

  it("corrige g adulterado e registra a divergência", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.progressao.g = 99;
    });

    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha.progressao.g).toBe(6);
    expect(resultado.divergenciasDerivados.map((divergencia) => divergencia.campo)).toEqual([
      "progressao.g",
    ]);
  });

  it("registra todas as divergências quando passo, G, limite e vitais estão adulterados", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.progressao.passo = 99;
      ficha.progressao.g = 99;
      ficha.progressao.limitePePorTurno = 99;
      ficha.vitais.pv.max = 999;
      ficha.vitais.pe.max = 999;
      ficha.vitais.sanidade.max = 999;
    });

    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha.progressao.passo).toBe(7);
    expect(resultado.ficha.progressao.g).toBe(6);
    expect(resultado.ficha.progressao.limitePePorTurno).toBe(7);
    expect(resultado.ficha.vitais.pv.max).toBe(65);
    expect(resultado.ficha.vitais.pe.max).toBe(21);
    expect(resultado.ficha.vitais.sanidade.max).toBe(27);
    expect(resultado.divergenciasDerivados.map((divergencia) => divergencia.campo)).toEqual([
      "progressao.passo",
      "progressao.g",
      "progressao.limitePePorTurno",
      "vitais.pv.max",
      "vitais.pe.max",
      "vitais.sanidade.max",
    ]);
  });

  it("avisa quando o recurso atual passa do máximo recalculado", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.vitais.pv.atual = 600;
    });

    const resultado = esperarSucesso(prepararImportacaoFicha(json));

    expect(resultado.ficha.vitais.pv.atual).toBe(600);
    expect(resultado.ficha.vitais.pv.max).toBe(65);
    expect(resultado.avisos.some((aviso) => aviso.includes("acima do máximo"))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Erros em PT-BR
// ---------------------------------------------------------------------------

describe("prepararImportacaoFicha — erros em PT-BR", () => {
  it("rejeita JSON malformado com mensagem amigável", () => {
    const resultado = esperarErro(prepararImportacaoFicha("{quebrado"));

    expect(resultado.erro).toMatch(/não é um JSON válido/i);
    expect(resultado.detalhes.length).toBeGreaterThan(0);
  });

  it("rejeita conteúdo vazio", () => {
    const resultado = esperarErro(prepararImportacaoFicha("   "));

    expect(resultado.erro).toMatch(/arquivo está vazio/i);
  });

  it("rejeita JSON que não é objeto (lista)", () => {
    const resultado = esperarErro(prepararImportacaoFicha("[]"));

    expect(resultado.erro).toMatch(/deve ser um objeto/i);
    expect(resultado.detalhes.join(" ")).toMatch(/lista/i);
  });

  it("rejeita versaoSchema desconhecido informando as versões", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.versaoSchema = "2.0.0";
    });

    const resultado = esperarErro(prepararImportacaoFicha(json));

    expect(resultado.erro).toContain("2.0.0");
    expect(resultado.erro).toMatch(/não suportada/i);
    expect(resultado.detalhes.join(" ")).toContain("1.0.0");
  });

  it("rejeita edicaoId não registrado listando as edições disponíveis", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.edicaoId = "op-99e";
    });

    const resultado = esperarErro(prepararImportacaoFicha(json));

    expect(resultado.erro).toContain("op-99e");
    expect(resultado.erro).toMatch(/não registrada/i);
    expect(resultado.detalhes.join(" ")).toContain("op-1e");
  });

  it("rejeita nível de Transcender igual a 5 (passo de criação)", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.progressao.niveisTranscender = [5];
    });

    const resultado = esperarErro(prepararImportacaoFicha(json));

    expect(resultado.erro).toMatch(/validação de campos/i);
    expect(resultado.detalhes.join(" ")).toContain("progressao.niveisTranscender");
    expect(resultado.detalhes.join(" ")).toContain("Transcender");
  });

  it("rejeita NEX fora dos passos válidos (12)", () => {
    const json = montarJsonDoExemplo((ficha) => {
      ficha.progressao.nex = 12;
    });

    const resultado = esperarErro(prepararImportacaoFicha(json));

    expect(resultado.detalhes.join(" ")).toContain("progressao.nex");
    expect(resultado.detalhes.join(" ")).toMatch(/NEX/);
  });

  it("rejeita ficha sem campos obrigatórios e lista cada campo ausente", () => {
    const json = montarJsonDoExemplo((ficha) => {
      delete ficha.nome;
      delete ficha.classe;
    });

    const resultado = esperarErro(prepararImportacaoFicha(json));
    const detalhes = resultado.detalhes.join(" | ");

    expect(detalhes).toContain("nome");
    expect(detalhes).toContain("classe");
  });
});

// ---------------------------------------------------------------------------
// Contraste do texto sobre a cor de destaque
// ---------------------------------------------------------------------------

describe("calcularContrasteForeground — legibilidade sobre o --accent", () => {
  it("usa texto escuro sobre cor de destaque clara", () => {
    expect(calcularContrasteForeground("60 90% 82%")).toBe(FOREGROUND_ESCURO);
  });

  it("usa texto claro sobre cor de destaque escura", () => {
    expect(calcularContrasteForeground("222 20% 5%")).toBe(FOREGROUND_CLARO);
  });

  it("mantém o texto escuro no destaque padrão (mesmo valor do :root)", () => {
    expect(COR_DESTAQUE_PADRAO).toBe("168 70% 45%");
    expect(calcularContrasteForeground(COR_DESTAQUE_PADRAO)).toBe(FOREGROUND_ESCURO);
  });

  it("rejeita cor de destaque fora do formato HSL", () => {
    expect(() => calcularContrasteForeground("#00ff00")).toThrow(/formato "H S% L%"/);
    expect(() => calcularContrasteForeground("168 70%")).toThrow(/Cor de destaque inválida/);
  });
});

// ---------------------------------------------------------------------------
// Conversão usada pelo seletor de tema
// ---------------------------------------------------------------------------

describe("conversão de cor do seletor de tema", () => {
  it("converte HSL para hex e volta ao mesmo HSL", () => {
    const hex = converterHslParaHex("168 70% 45%");

    expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(converterHexParaHsl(hex)).toBe("168 70% 45%");
  });

  it("aceita hex abreviado e rejeita valor inválido", () => {
    expect(converterHexParaHsl("#fff")).toBe("0 0% 100%");
    expect(() => converterHexParaHsl("verde")).toThrow(/Cor hexadecimal inválida/);
  });
});
