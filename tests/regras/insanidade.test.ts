import { describe, expect, it } from "vitest";

import {
  adicionarEfeitoInsanidade,
  alternarEscopoEfeitoInsanidade,
  encerrarEfeitosInsanidadeCena,
  encerrarTodosEfeitosInsanidade,
  lerEfeitosInsanidade,
  promoverEfeitosParaMissao,
  removerEfeitoInsanidade,
  ROTULO_DURACAO_CENA,
  ROTULO_DURACAO_MISSAO,
  sortearNumeroEfeitoInsanidade,
  TABELA_EFEITOS_INSANIDADE,
} from "@/lib/regras/insanidade";
import { criarExemploFichaPadrao, fichaSchema, type Condicao } from "@/schemas/ficha";

function condicao(id: string, nome = "Condição livre", duracao: string | null = null): Condicao {
  return { id, nome, descricao: "Texto livre do usuário", duracao };
}

function condicoesComNumeros(numeros: readonly number[]): Condicao[] {
  return numeros.reduce<Condicao[]>(
    (atuais, numero) => adicionarEfeitoInsanidade(atuais, numero, "cena").condicoes,
    []
  );
}

describe("Tabela 5.1 — integridade do catálogo", () => {
  it("tem exatamente 20 efeitos numerados de 1 a 20, sem duplicatas e com textos", () => {
    expect(TABELA_EFEITOS_INSANIDADE).toHaveLength(20);
    expect(TABELA_EFEITOS_INSANIDADE.map((efeito) => efeito.numero)).toEqual(
      Array.from({ length: 20 }, (_, indice) => indice + 1)
    );

    const numeros = new Set(TABELA_EFEITOS_INSANIDADE.map((efeito) => efeito.numero));
    expect(numeros.size).toBe(20);

    for (const efeito of TABELA_EFEITOS_INSANIDADE) {
      expect(efeito.tituloCurto.trim().length).toBeGreaterThan(0);
      expect(efeito.descricao.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("Tabela 5.1 — ciclo Cena → Missão → nova cena", () => {
  it("acumula efeitos, promove ao enlouquecer e encerra cada escopo corretamente", () => {
    // Agente Teste fica perturbado e recebe #3 como efeito de cena.
    let condicoes: Condicao[] = [];
    condicoes = adicionarEfeitoInsanidade(condicoes, 3, "cena").condicoes;
    let ativos = lerEfeitosInsanidade(condicoes);
    expect(ativos).toHaveLength(1);
    expect(ativos[0]).toMatchObject({
      numero: 3,
      tituloCurto: "Vozes monstruosas",
      escopo: "cena",
    });
    expect(condicoes[0]?.duracao).toBe(ROTULO_DURACAO_CENA);

    // Fica enlouquecendo: #3 passa para o fim da missão.
    const promocao = promoverEfeitosParaMissao(condicoes);
    condicoes = promocao.condicoes;
    expect(promocao.promovidos).toBe(1);
    ativos = lerEfeitosInsanidade(condicoes);
    expect(ativos[0]).toMatchObject({ numero: 3, escopo: "missao" });
    expect(condicoes[0]?.duracao).toBe(ROTULO_DURACAO_MISSAO);

    // Em outra cena, recebe #12 como efeito de cena; ambos coexistem.
    condicoes = adicionarEfeitoInsanidade(condicoes, 12, "cena").condicoes;
    ativos = lerEfeitosInsanidade(condicoes);
    expect(ativos).toHaveLength(2);
    expect(ativos.map((efeito) => [efeito.numero, efeito.escopo])).toEqual([
      [3, "missao"],
      [12, "cena"],
    ]);

    // Encerrar a cena remove apenas #12.
    const fimDaCena = encerrarEfeitosInsanidadeCena(condicoes);
    condicoes = fimDaCena.condicoes;
    expect(fimDaCena.removidos).toBe(1);
    expect(lerEfeitosInsanidade(condicoes)).toEqual([
      expect.objectContaining({ numero: 3, escopo: "missao" }),
    ]);

    // Nova cena ainda Perturbado: #7 entra como cena e acumula com #3 de missão.
    condicoes = adicionarEfeitoInsanidade(condicoes, 7, "cena").condicoes;
    expect(lerEfeitosInsanidade(condicoes).map((efeito) => [efeito.numero, efeito.escopo])).toEqual([
      [3, "missao"],
      [7, "cena"],
    ]);

    // Encerrar a missão remove #3 e #7.
    const fimDaMissao = encerrarTodosEfeitosInsanidade(condicoes);
    expect(fimDaMissao.removidos).toBe(2);
    expect(lerEfeitosInsanidade(fimDaMissao.condicoes)).toEqual([]);
  });
});

describe("Tabela 5.1 — sorteio 1d20 determinístico", () => {
  it("mapeia os extremos do rng para 1 e 20", () => {
    expect(sortearNumeroEfeitoInsanidade([], { rng: () => 0 }).numero).toBe(1);
    expect(sortearNumeroEfeitoInsanidade([], { rng: () => 0.9999 }).numero).toBe(20);
  });

  it("sorteia o único número faltante quando 19 já estão ativos", () => {
    const condicoes = condicoesComNumeros(
      Array.from({ length: 19 }, (_, indice) => indice + 1)
    );
    const ativos = lerEfeitosInsanidade(condicoes);
    expect(ativos).toHaveLength(19);

    const sorteio = sortearNumeroEfeitoInsanidade(ativos, { rng: () => 0 });
    expect(sorteio).toEqual({ numero: 20, esgotado: false });
  });

  it("retorna esgotado sem loop quando os 20 já estão ativos e repetição está desligada", () => {
    const ativos = lerEfeitosInsanidade(
      condicoesComNumeros(Array.from({ length: 20 }, (_, indice) => indice + 1))
    );

    expect(
      sortearNumeroEfeitoInsanidade(ativos, { permitirRepetido: false, rng: () => 0 })
    ).toEqual({ numero: null, esgotado: true });
  });

  it("permite repetir e gera uma nova sequência sem colidir com o id anterior", () => {
    let condicoes = condicoesComNumeros(Array.from({ length: 20 }, (_, indice) => indice + 1));
    const ativos = lerEfeitosInsanidade(condicoes);

    const sorteio = sortearNumeroEfeitoInsanidade(ativos, {
      permitirRepetido: true,
      rng: () => 0,
    });
    expect(sorteio.numero).toBe(1);

    const comRepeticao = adicionarEfeitoInsanidade(condicoes, 1, "cena");
    condicoes = comRepeticao.condicoes;
    expect(comRepeticao.adicionado.id).toBe("sistema-insanidade-efeito-01-2");
    expect(comRepeticao.adicionado.sequencia).toBe(2);
    expect(lerEfeitosInsanidade(condicoes).filter((efeito) => efeito.numero === 1)).toHaveLength(2);
  });
});

describe("Tabela 5.1 — alternância e remoção individual", () => {
  it("alterna #12 de cena para missão e remove só uma ocorrência duplicada", () => {
    let condicoes = adicionarEfeitoInsanidade([], 12, "cena").condicoes;
    condicoes = adicionarEfeitoInsanidade(condicoes, 12, "cena").condicoes;
    const [primeira, segunda] = lerEfeitosInsanidade(condicoes);
    expect(primeira?.id).toBe("sistema-insanidade-efeito-12-1");
    expect(segunda?.id).toBe("sistema-insanidade-efeito-12-2");

    const alternado = alternarEscopoEfeitoInsanidade(condicoes, primeira!.id);
    condicoes = alternado.condicoes;
    expect(alternado.alterado).toBe(true);
    expect(lerEfeitosInsanidade(condicoes).find((efeito) => efeito.id === primeira!.id)?.escopo).toBe(
      "missao"
    );

    const removido = removerEfeitoInsanidade(condicoes, primeira!.id);
    expect(removido.removido).toBe(true);
    expect(lerEfeitosInsanidade(removido.condicoes)).toEqual([
      expect.objectContaining({ id: segunda!.id, escopo: "cena" }),
    ]);
  });
});

describe("Tabela 5.1 — preservação e schema 1.0.0", () => {
  it("preserva condições livres e de Ferimentos após todas as operações", () => {
    const livres: Condicao[] = [
      condicao("livre-1", "Cambaleando", "2 turnos"),
      condicao("livre-2", "Sob observação", "até o fim da cena"),
    ];
    const ferimentos: Condicao[] = [
      condicao("sistema-inconsciente", "Inconsciente"),
      condicao("sistema-morrendo", "Morrendo", "1/3 turnos na cena"),
      condicao("sistema-turnos-morrendo", "Turnos morrendo", "1/3"),
    ];
    const base = [...livres, ...ferimentos];

    let condicoes = adicionarEfeitoInsanidade(base, 3, "cena").condicoes;
    condicoes = adicionarEfeitoInsanidade(condicoes, 12, "missao").condicoes;
    condicoes = promoverEfeitosParaMissao(condicoes).condicoes;
    condicoes = encerrarEfeitosInsanidadeCena(condicoes).condicoes;
    condicoes = adicionarEfeitoInsanidade(condicoes, 7, "missao").condicoes;
    condicoes = removerEfeitoInsanidade(condicoes, "sistema-insanidade-efeito-07-1").condicoes;

    expect(condicoes.slice(0, base.length)).toEqual(base);
    for (const preservada of [...livres, ...ferimentos]) {
      expect(condicoes).toContainEqual(preservada);
    }
  });

  it("produz uma ficha que passa em fichaSchema.safeParse sem alterar versaoSchema", () => {
    const ficha = criarExemploFichaPadrao();
    const condicoes = adicionarEfeitoInsanidade(
      [
        condicao("livre-1", "Cambaleando", "2 turnos"),
        condicao("sistema-morrendo", "Morrendo", "1/3 turnos na cena"),
      ],
      4,
      "missao"
    ).condicoes;

    const resultado = fichaSchema.safeParse({ ...ficha, condicoes });
    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.versaoSchema).toBe("1.0.0");
      expect(resultado.data.condicoes.some((item) => item.id === "sistema-morrendo")).toBe(true);
      expect(
        resultado.data.condicoes.some((item) => item.id === "sistema-insanidade-efeito-04-1")
      ).toBe(true);
    }
  });
});

describe("Tabela 5.1 — tolerância a dados legados/corrompidos", () => {
  it("ignora ids malformados sem lançar erro", () => {
    const condicoes: Condicao[] = [
      condicao("sistema-insanidade-efeito-99-1", "Número fora da tabela"),
      condicao("sistema-insanidade-efeito-04", "Sem sequência"),
      condicao("sistema-insanidade-efeito-04-0", "Sequência zero"),
      condicao("abc", "Id qualquer"),
      condicao("sistema-sanidade-enlouquecendo", "Enlouquecendo"),
    ];

    expect(() => lerEfeitosInsanidade(condicoes)).not.toThrow();
    expect(lerEfeitosInsanidade(condicoes)).toEqual([]);
  });

  it("reconhece duração sem acento e com maiúsculas", () => {
    const condicoes = adicionarEfeitoInsanidade([], 19, "missao").condicoes.map((item) => ({
      ...item,
      duracao: "FIM DA MISSAO",
    }));

    expect(lerEfeitosInsanidade(condicoes)[0]?.escopo).toBe("missao");
  });

  it("rejeita números fora de 1 a 20 ao adicionar", () => {
    expect(() => adicionarEfeitoInsanidade([], 0)).toThrow(/1 a 20/);
    expect(() => adicionarEfeitoInsanidade([], 21)).toThrow(/1 a 20/);
    expect(() => adicionarEfeitoInsanidade([], 3.5)).toThrow(/1 a 20/);
  });
});
