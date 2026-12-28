import { describe, expect, it } from "vitest";

import { recalcularFicha } from "@/lib/regras/motor";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";
import { pacoteHomebrewSchema } from "@/schemas/homebrew";

/** Cria o exemplo e aplica uma mutação tipada de forma segura. */
function mutarExemplo(mutacao: (ficha: Ficha) => Ficha): Ficha {
  return mutacao(criarExemploFichaPadrao());
}

describe("schema da ficha — exemplo padrão e recálculo", () => {
  it("criarExemploFichaPadrao() valida em fichaSchema (Combatente NEX 35%)", () => {
    const exemplo = criarExemploFichaPadrao();
    expect(fichaSchema.safeParse(exemplo).success).toBe(true);
    expect(exemplo.classe).toBe("combatente");
    expect(exemplo.progressao.nex).toBe(35);
    expect(exemplo.progressao.niveisTranscender).toEqual([30]);
  });

  it("recalcularFicha preserva os vitais 65 / 21 / 27 do Combatente NEX 35%", () => {
    const exemplo = criarExemploFichaPadrao();
    expect(exemplo.vitais.pv.max).toBe(65);
    expect(exemplo.vitais.pe.max).toBe(21);
    expect(exemplo.vitais.sanidade.max).toBe(27);

    const recalculada = recalcularFicha(exemplo);
    expect(recalculada.vitais.pv.max).toBe(65);
    expect(recalculada.vitais.pe.max).toBe(21);
    expect(recalculada.vitais.sanidade.max).toBe(27);
    // Derivados de progressão recalculados coerentemente com o NEX 35%
    expect(recalculada.progressao.passo).toBe(7);
    expect(recalculada.progressao.g).toBe(6);
    expect(recalculada.progressao.limitePePorTurno).toBe(7);
    // Resultado da recálculo continua válido no schema
    expect(fichaSchema.safeParse(recalculada).success).toBe(true);
  });

  it("roundtrip JSON (JSON.parse(JSON.stringify)) passa no schema com conteúdo idêntico", () => {
    const exemplo = criarExemploFichaPadrao();
    const roundtrip = JSON.parse(JSON.stringify(exemplo)) as Ficha;

    expect(fichaSchema.safeParse(roundtrip).success).toBe(true);
    expect(roundtrip).toEqual(exemplo);
  });
});

describe("schema da ficha — rejeições (mensagens em PT-BR)", () => {
  it("rejeita versaoSchema desconhecido (\"2.0.0\")", () => {
    const r = fichaSchema.safeParse({
      ...criarExemploFichaPadrao(),
      versaoSchema: "2.0.0",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path.includes("versaoSchema"))).toBe(true);
      expect(JSON.stringify(r.error.issues)).toContain("1.0.0");
    }
  });

  it("rejeita edicaoId vazio", () => {
    const r = fichaSchema.safeParse({
      ...criarExemploFichaPadrao(),
      edicaoId: "",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path.includes("edicaoId"))).toBe(true);
      expect(JSON.stringify(r.error.issues)).toContain("edicaoId");
    }
  });

  it("rejeita niveisTranscender: [5] (passo 5 é criação, não aumento)", () => {
    const r = fichaSchema.safeParse({
      ...criarExemploFichaPadrao(),
      progressao: { ...criarExemploFichaPadrao().progressao, niveisTranscender: [5] },
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(JSON.stringify(r.error.issues)).toContain("5");
      expect(JSON.stringify(r.error.issues)).toContain("Transcender");
    }
  });

  it("rejeita niveisTranscender: [15, 15] (valores repetidos)", () => {
    const r = fichaSchema.safeParse({
      ...criarExemploFichaPadrao(),
      progressao: { ...criarExemploFichaPadrao().progressao, niveisTranscender: [15, 15] },
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(JSON.stringify(r.error.issues)).toContain("repetidos");
    }
  });

  it("rejeita nex: 12 (fora da tabela de passos)", () => {
    const r = fichaSchema.safeParse({
      ...criarExemploFichaPadrao(),
      progressao: { ...criarExemploFichaPadrao().progressao, nex: 12 },
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path.includes("nex"))).toBe(true);
      expect(JSON.stringify(r.error.issues)).toContain("passo válido");
    }
  });
});

describe("schema da ficha — Afinidade", () => {
  it("aceita afinidadeElemento a partir de NEX 50% e mantém o campo opcional", () => {
    const semAfinidade = criarExemploFichaPadrao();
    expect(fichaSchema.safeParse(semAfinidade).success).toBe(true);
    expect(semAfinidade.progressao.afinidadeElemento).toBeUndefined();

    const comAfinidade = {
      ...semAfinidade,
      progressao: {
        ...semAfinidade.progressao,
        nex: 50,
        afinidadeElemento: "sangue" as const,
      },
    };
    expect(fichaSchema.safeParse(comAfinidade).success).toBe(true);
  });

  it("rejeita Afinidade abaixo de NEX 50%", () => {
    const exemplo = criarExemploFichaPadrao();
    const r = fichaSchema.safeParse({
      ...exemplo,
      progressao: { ...exemplo.progressao, afinidadeElemento: "morte" as const },
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(JSON.stringify(r.error.issues)).toContain("NEX 50%");
    }
  });

  it("rejeita elemento fora dos quatro elementos de Afinidade", () => {
    const exemplo = criarExemploFichaPadrao();
    const r = fichaSchema.safeParse({
      ...exemplo,
      progressao: { ...exemplo.progressao, nex: 50, afinidadeElemento: "medo" },
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(JSON.stringify(r.error.issues)).toContain("afinidadeElemento");
    }
  });
});

describe("schema da ficha — aceitações de borda", () => {
  it("aceita espacos 0 e 0.5 no inventário", () => {
    const comZero = mutarExemplo((f) => ({
      ...f,
      inventario: { ...f.inventario, itens: [{ ...f.inventario.itens[0], espacos: 0 }] },
    }));
    expect(fichaSchema.safeParse(comZero).success).toBe(true);
    expect(comZero.inventario.itens[0].espacos).toBe(0);

    const comMeio = mutarExemplo((f) => ({
      ...f,
      inventario: { ...f.inventario, itens: [{ ...f.inventario.itens[0], espacos: 0.5 }] },
    }));
    expect(fichaSchema.safeParse(comMeio).success).toBe(true);
    expect(comMeio.inventario.itens[0].espacos).toBe(0.5);
  });

  it("aceita sobrescreverMax null e 0 nos vitais", () => {
    const nulo = criarExemploFichaPadrao();
    expect(nulo.vitais.pv.sobrescreverMax).toBeNull();
    expect(fichaSchema.safeParse(nulo).success).toBe(true);

    const zero = mutarExemplo((f) => ({
      ...f,
      vitais: { ...f.vitais, pv: { ...f.vitais.pv, sobrescreverMax: 0 } },
    }));
    expect(fichaSchema.safeParse(zero).success).toBe(true);
    expect(zero.vitais.pv.sobrescreverMax).toBe(0);
  });

  it("aceita temporario 0 (e um valor temporário positivo sem alterar o máximo)", () => {
    const exemplo = criarExemploFichaPadrao();
    expect(exemplo.vitais.pv.temporario).toBe(0);
    expect(fichaSchema.safeParse(exemplo).success).toBe(true);

    const temporario = mutarExemplo((f) => ({
      ...f,
      vitais: { ...f.vitais, pv: { ...f.vitais.pv, temporario: 12 } },
    }));
    expect(fichaSchema.safeParse(temporario).success).toBe(true);
    expect(temporario.vitais.pv.temporario).toBe(12);
    expect(temporario.vitais.pv.max).toBe(65); // máximo intocado
  });

  it("aceita patente e prestigio livres (valores arbitrários do usuário)", () => {
    const livre = mutarExemplo((f) => ({
      ...f,
      patente: "Qualquer Nome Livre de Casa",
      prestigio: 42,
    }));
    expect(fichaSchema.safeParse(livre).success).toBe(true);
    expect(livre.patente).toBe("Qualquer Nome Livre de Casa");
    expect(livre.prestigio).toBe(42);
  });

  it("aceita elemento \"energia\" em ritual e referenciaPagina \"pág. 42\"", () => {
    const comRitual = mutarExemplo((f) => ({
      ...f,
      referenciaPagina: "pág. 42",
      rituais: [
        {
          id: "ritual-exemplo-1",
          nome: "Ritual Exemplo Fictício",
          elemento: "energia",
          custoPe: 3,
          descricao: "Descrição fictícia do usuário.",
          referenciaPagina: "pág. 42",
        },
      ],
    }));
    const r = fichaSchema.safeParse(comRitual);
    expect(r.success).toBe(true);
    expect(comRitual.rituais[0].elemento).toBe("energia");
    expect(comRitual.referenciaPagina).toBe("pág. 42");
  });

  it("aceita progressao.origemId como string livre (slug, homebrew ou vazio)", () => {
    for (const origemId of ["desgarrado", "minha_origem_caseira", "personalizada", ""]) {
      const ficha = mutarExemplo((atual) => ({
        ...atual,
        progressao: { ...atual.progressao, origemId },
      }));
      const resultado = fichaSchema.safeParse(ficha);
      expect(resultado.success).toBe(true);
      expect(fichaSchema.parse(ficha).progressao.origemId).toBe(origemId);
    }
  });

  it("preenche origemId vazio quando o campo está ausente (ficha antiga)", () => {
    const ficha = criarExemploFichaPadrao();
    const { origemId: _ignorado, ...progressaoSemOrigem } = ficha.progressao;

    const validada = fichaSchema.parse({ ...ficha, progressao: progressaoSemOrigem });

    expect(validada.progressao.origemId).toBe("");
    expect(validada.versaoSchema).toBe("1.0.0");
  });

  it("aceita multiplicadorCritico: 3 em ataque", () => {
    const comCritico = mutarExemplo((f) => ({
      ...f,
      ataques: [{ ...f.ataques[0], multiplicadorCritico: 3 }],
    }));
    expect(fichaSchema.safeParse(comCritico).success).toBe(true);
    expect(comCritico.ataques[0].multiplicadorCritico).toBe(3);
  });
});

describe("schema homebrew (pacote Compêndio fictício mínimo)", () => {
  const pacoteMinimo = {
    versaoSchema: "1.0.0",
    edicaoId: "op-1e",
    id: "pacote-exemplo",
    nome: "Pacote Fictício de Exemplo",
    autor: "Autor Fictício",
    criadoEm: "2026-12-19T00:00:00.000Z",
    origens: [],
    habilidades: [],
    rituais: [],
    itens: [],
  } as const;

  it("valida um pacote mínimo com listas vazias", () => {
    const r = pacoteHomebrewSchema.safeParse(pacoteMinimo);
    expect(r.success).toBe(true);
  });

  it("valida um pacote com item de espacos 0.5 e ritual energia", () => {
    const r = pacoteHomebrewSchema.safeParse({
      ...pacoteMinimo,
      itens: [
        {
          id: "item-exemplo",
          nome: "Item Leve Exemplo",
          espacos: 0.5,
          categoria: "geral",
          observacao: "",
        },
      ],
      rituais: [
        {
          id: "ritual-exemplo",
          nome: "Ritual Fictício",
          elemento: "energia",
          custoPe: 2,
          descricao: "Descrição fictícia.",
        },
      ],
    });
    expect(r.success).toBe(true);
  });

  it("rejeita versaoSchema \"2.0.0\" no pacote homebrew", () => {
    const r = pacoteHomebrewSchema.safeParse({ ...pacoteMinimo, versaoSchema: "2.0.0" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(JSON.stringify(r.error.issues)).toContain("1.0.0");
    }
  });
});
