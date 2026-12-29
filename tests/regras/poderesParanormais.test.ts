import { describe, expect, it } from "vitest";

import {
  PODERES_PARANORMAIS,
  poderParanormalPorChave,
} from "@/lib/dados/habilidades/poderesParanormais";
import { poderCombatePorChave } from "@/lib/dados/habilidades/poderesCombate";
import { adicionarPoderCombate } from "@/lib/regras/poderesCombate";
import {
  adicionarPoderParanormal,
  chaveDoPoderParanormal,
  contarPoderesDoElemento,
  ehPoderParanormal,
  ehTranscender,
  idPoderParanormal,
  pendenciasDoPoderParanormal,
  poderesParanormaisEscolhidos,
  podeEscolherPoderParanormal,
  resumoVagasParanormais,
  totalTranscender,
} from "@/lib/regras/poderesParanormais";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha, Habilidade } from "@/schemas/ficha";

function poder(chave: string) {
  const encontrado = poderParanormalPorChave(chave);
  if (!encontrado) throw new Error(`Poder de teste ausente: ${chave}`);
  return encontrado;
}

function comTranscender(quantidade: number, nex = 50): Ficha {
  let ficha: Ficha = {
    ...criarExemploFichaPadrao(),
    progressao: { ...criarExemploFichaPadrao().progressao, nex },
  };

  for (let indice = 0; indice < quantidade; indice += 1) {
    const resultado = adicionarPoderCombate(ficha, poderCombatePorChave("transcender")!);
    expect(resultado.erro).toBeNull();
    ficha = resultado.ficha;
  }

  return ficha;
}

function adicionar(ficha: Ficha, chave: string) {
  const resultado = adicionarPoderParanormal(ficha, poder(chave));
  expect(resultado.erro).toBeNull();
  return resultado.ficha;
}

describe("catálogo de poderes paranormais", () => {
  it("tem 28 poderes, chaves únicas e elementos coerentes", () => {
    expect(PODERES_PARANORMAIS).toHaveLength(28);
    expect(new Set(PODERES_PARANORMAIS.map((item) => item.chave)).size).toBe(28);

    const elementos = new Set(PODERES_PARANORMAIS.map((item) => item.elemento));
    expect([...elementos].sort()).toEqual(
      ["conhecimento", "energia", "morte", "sangue"].sort()
    );

    for (const item of PODERES_PARANORMAIS) {
      expect(item.nome.trim().length).toBeGreaterThan(0);
      expect(item.descricao.trim().length).toBeGreaterThan(0);
      expect(item.resumo.trim().length).toBeGreaterThan(0);
      expect(item.referenciaPagina).toBe("Cap. 6 — Poderes paranormais");
      if (item.requisitoElemento) {
        expect(item.requisitoElemento.elemento).toBe(item.elemento);
      }
    }
  });

  it("reconhece ids e ocorrências de Transcender em todas as classes", () => {
    expect(ehTranscender("poder:transcender")).toBe(true);
    expect(ehTranscender("poder:transcender:2")).toBe(true);
    expect(ehTranscender("poder_esp:transcender")).toBe(true);
    expect(ehTranscender("poder_ocu:transcender:3")).toBe(true);
    expect(ehTranscender("poder:transcender_falso")).toBe(false);

    const habilidade: Habilidade = {
      id: idPoderParanormal("sangue_vivo", 2),
      nome: "Sangue Vivo (Afinidade)",
      descricao: "",
      custo: null,
      referenciaPagina: null,
    };
    expect(ehPoderParanormal(habilidade.id)).toBe(true);
    expect(chaveDoPoderParanormal(habilidade.id)).toBe("sangue_vivo");
    expect(idPoderParanormal("sangue_vivo", 1)).toBe("poder_par:sangue_vivo");
    expect(habilidade.id).toBe("poder_par:sangue_vivo:2");
  });
});

describe("vagas de Transcender", () => {
  it("exige Transcender antes de qualquer poder paranormal", () => {
    const ficha = criarExemploFichaPadrao();
    const consulta = podeEscolherPoderParanormal(ficha, poder("arma_de_sangue"));

    expect(consulta.ok).toBe(false);
    expect(consulta.erro).toContain("Adicione Transcender");
    expect(resumoVagasParanormais(ficha)).toEqual({ usadas: 0, total: 0, livres: 0 });
  });

  it("cada Transcender libera exatamente um poder", () => {
    let ficha = comTranscender(1);
    expect(totalTranscender(ficha)).toBe(1);
    expect(resumoVagasParanormais(ficha)).toEqual({ usadas: 0, total: 1, livres: 1 });

    ficha = adicionar(ficha, "arma_de_sangue");
    expect(resumoVagasParanormais(ficha)).toEqual({ usadas: 1, total: 1, livres: 0 });
    expect(poderesParanormaisEscolhidos(ficha)).toHaveLength(1);

    const excedente = adicionarPoderParanormal(ficha, poder("sangue_de_ferro"));
    expect(excedente.erro).toContain("Todos os 1 Transcender");
  });

  it("soma Transcender de Combatente, Especialista e Ocultista", () => {
    const base = criarExemploFichaPadrao();
    const ficha: Ficha = {
      ...base,
      habilidades: [
        ...base.habilidades,
        { id: "poder:transcender", nome: "Transcender", descricao: "", custo: null, referenciaPagina: null },
        { id: "poder_esp:transcender:2", nome: "Transcender", descricao: "", custo: null, referenciaPagina: null },
        { id: "poder_ocu:transcender", nome: "Transcender", descricao: "", custo: null, referenciaPagina: null },
      ],
    };

    expect(totalTranscender(ficha)).toBe(3);
    expect(resumoVagasParanormais(ficha).livres).toBe(3);
  });
});

describe("pré-requisitos de elemento", () => {
  it('"Morte 2" conta outros poderes de Morte, não a própria escolha', () => {
    let ficha = comTranscender(3);
    ficha = adicionar(ficha, "resistir_morte");
    ficha = adicionar(ficha, "aprender_ritual_morte");

    expect(contarPoderesDoElemento(ficha, "morte")).toBe(2);
    expect(podeEscolherPoderParanormal(ficha, poder("surto_temporal")).ok).toBe(true);
  });

  it("bloqueia o poder de elemento quando faltam os outros poderes", () => {
    const ficha = comTranscender(1);
    const pendencias = pendenciasDoPoderParanormal(ficha, poder("surto_temporal"));

    expect(pendencias.map((item) => item.texto).join(" ")).toContain(
      "Precisa de 2 outro(s) poder(es) de Morte (atual 0)."
    );
  });

  it("não conta a cópia do próprio poder como outro poder do elemento", () => {
    let ficha = comTranscender(3);
    ficha = adicionar(ficha, "resistir_sangue");
    ficha = adicionar(ficha, "arma_de_sangue");

    expect(contarPoderesDoElemento(ficha, "sangue", "arma_de_sangue")).toBe(1);
    expect(contarPoderesDoElemento(ficha, "sangue")).toBe(2);
  });
});

describe("repetição e Afinidade", () => {
  it("Aprender Ritual é repetível e cada escolha ocupa uma vaga", () => {
    let ficha = comTranscender(2);
    ficha = adicionar(ficha, "aprender_ritual_energia");
    ficha = adicionar(ficha, "aprender_ritual_energia");

    const escolhidos = poderesParanormaisEscolhidos(ficha);
    expect(escolhidos).toHaveLength(2);
    expect(escolhidos.map((item) => item.ocorrencia)).toEqual([1, 2]);
    expect(escolhidos[1]?.id).toBe("poder_par:aprender_ritual_energia:2");
    expect(escolhidos[1]?.afinidade).toBe(false);
  });

  it("a segunda escolha de um poder só é liberada com Afinidade no elemento", () => {
    let ficha = comTranscender(2);
    ficha = adicionar(ficha, "arma_de_sangue");

    const semAfinidade = adicionarPoderParanormal(ficha, poder("arma_de_sangue"));
    expect(semAfinidade.erro).toContain("exige Afinidade com Sangue");

    const comAfinidade: Ficha = {
      ...ficha,
      progressao: { ...ficha.progressao, nex: 50, afinidadeElemento: "sangue" },
    };
    const resultado = adicionarPoderParanormal(comAfinidade, poder("arma_de_sangue"));
    expect(resultado.erro).toBeNull();
    expect(resultado.ficha.habilidades.at(-1)?.nome).toBe("Arma de Sangue (Afinidade)");
    expect(resultado.ficha.habilidades.at(-1)?.descricao).toContain(
      "Afinidade: a arma se torna parte permanente de você"
    );
  });

  it("não deixa aplicar a Afinidade duas vezes no mesmo poder", () => {
    let ficha = comTranscender(3, 50);
    ficha = {
      ...ficha,
      progressao: { ...ficha.progressao, afinidadeElemento: "sangue" },
    };
    ficha = adicionar(ficha, "arma_de_sangue");
    ficha = adicionar(ficha, "arma_de_sangue");

    const terceira = adicionarPoderParanormal(ficha, poder("arma_de_sangue"));
    expect(terceira.erro).toContain("já foi escolhido");
  });

  it("Resistir a um elemento também pode receber a Afinidade do elemento", () => {
    let ficha = comTranscender(2, 50);
    ficha = {
      ...ficha,
      progressao: { ...ficha.progressao, afinidadeElemento: "morte" },
    };
    ficha = adicionar(ficha, "resistir_morte");
    const segunda = adicionarPoderParanormal(ficha, poder("resistir_morte"));

    expect(segunda.erro).toBeNull();
    expect(segunda.ficha.habilidades.at(-1)?.nome).toBe("Resistir a Morte (Afinidade)");
    expect(segunda.ficha.habilidades.at(-1)?.descricao).toContain(
      "Afinidade: aumenta a resistência para 20."
    );
  });
});
