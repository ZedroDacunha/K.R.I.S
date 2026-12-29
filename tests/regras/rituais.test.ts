import { describe, expect, it } from "vitest";

import { criarRngSequencia } from "@/lib/regras/rng";
import { calcularResultadoTeste } from "@/lib/regras/teste";
import {
  avaliarCustoParanormal,
  calcularCustoConjuracao,
  calcularDtAreaNaoPercebida,
  calcularDtConcentracao,
  calcularDtCustoParanormal,
  calcularLimiteRituaisAprendidos,
  contarRituaisPorOrigem,
  obterCirculoMaximoOcultista,
  obterCustoBaseRitual,
  obterRegrasSustentacao,
  validarPreRequisitosConjuracao,
} from "@/lib/regras/rituais";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";
import type { Ritual } from "@/schemas/ficha";

/** Ritual fictício dos testes — nenhum texto ou nome do livro. */
function armaAtroz(): Ritual {
  return {
    id: "ritual-teste-arma-atroz",
    nome: "Arma Atroz",
    elemento: "sangue",
    circulo: 1,
    custoPe: 1,
    descricao: "Uma arma fictícia de teste.",
    referenciaPagina: null,
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    duracaoTipo: "cena",
    discente: {
      custoExtraPe: 3,
      descricao: "Versão discente fictícia.",
    },
    verdadeira: {
      custoExtraPe: 5,
      descricao: "Versão verdadeira fictícia.",
    },
  };
}

const PARAMS_CONJURACAO_BASE = {
  circuloMaximoDisponivel: 2,
  limitePePorTurno: 5,
  temComponentes: true,
  maoLivre: true,
  ehMarcado: false,
  afinidadeElemento: null,
} as const;

describe("custos e círculos dos rituais", () => {
  it("usa a tabela de custo 1/3/6/10 e limita o círculo do Ocultista por NEX", () => {
    expect(obterCustoBaseRitual(1)).toBe(1);
    expect(obterCustoBaseRitual(2)).toBe(3);
    expect(obterCustoBaseRitual(3)).toBe(6);
    expect(obterCustoBaseRitual(4)).toBe(10);
    expect(() => obterCustoBaseRitual(5)).toThrow(/Círculo de ritual inválido/);

    expect(obterCirculoMaximoOcultista(5)).toBe(1);
    expect(obterCirculoMaximoOcultista(20)).toBe(1);
    expect(obterCirculoMaximoOcultista(24)).toBe(1);
    expect(obterCirculoMaximoOcultista(25)).toBe(2);
    expect(obterCirculoMaximoOcultista(50)).toBe(2);
    expect(obterCirculoMaximoOcultista(55)).toBe(3);
    expect(obterCirculoMaximoOcultista(80)).toBe(3);
    expect(obterCirculoMaximoOcultista(85)).toBe(4);
    expect(obterCirculoMaximoOcultista(99)).toBe(4);
  });

  it("calcula o custo das formas sem deixar o total abaixo de zero", () => {
    const ritual = armaAtroz();
    expect(
      calcularCustoConjuracao({
        circulo: 1,
        forma: "basica",
        discente: ritual.discente,
        verdadeira: ritual.verdadeira,
      }).custoTotal
    ).toBe(1);
    expect(
      calcularCustoConjuracao({
        circulo: 1,
        forma: "discente",
        discente: ritual.discente,
        verdadeira: ritual.verdadeira,
      }).custoTotal
    ).toBe(4);
    expect(
      calcularCustoConjuracao({
        circulo: 1,
        forma: "verdadeira",
        discente: ritual.discente,
        verdadeira: ritual.verdadeira,
      }).custoTotal
    ).toBe(6);
    expect(
      calcularCustoConjuracao({
        circulo: 1,
        forma: "verdadeira",
        discente: ritual.discente,
        verdadeira: ritual.verdadeira,
        reducaoPe: 99,
      }).custoTotal
    ).toBe(0);
    expect(() => calcularCustoConjuracao({ circulo: 1, forma: "discente" })).toThrow(
      /não possui a forma Discente/
    );
  });

  it("conta rituais por origem com o limite de Aprender Ritual igual ao Intelecto", () => {
    expect(calcularLimiteRituaisAprendidos(3)).toBe(3);
    expect(calcularLimiteRituaisAprendidos(-2)).toBe(0);

    const rituais = [
      { origemAprendizado: "classe" as const },
      { origemAprendizado: "aprender_ritual" as const },
      { origemAprendizado: "aprender_ritual" as const },
      {},
    ];
    const contagem = contarRituaisPorOrigem(rituais, 2);
    expect(contagem).toMatchObject({
      total: 4,
      classe: 1,
      aprenderRitual: 2,
      outro: 1,
      limiteAprenderRitual: 2,
      excedeuLimite: false,
      temOrigemDesconhecida: true,
    });

    const excedida = contarRituaisPorOrigem(
      [
        { origemAprendizado: "aprender_ritual" as const },
        { origemAprendizado: "aprender_ritual" as const },
        { origemAprendizado: "aprender_ritual" as const },
      ],
      2
    );
    expect(excedida.excedeuLimite).toBe(true);
  });

  it("resolve o exemplo Arma Atroz em NEX 25% com limite de 5 PE", () => {
    const ritual = armaAtroz();

    const basica = calcularCustoConjuracao({
      circulo: 1,
      forma: "basica",
      discente: ritual.discente,
      verdadeira: ritual.verdadeira,
    });
    const discente = calcularCustoConjuracao({
      circulo: 1,
      forma: "discente",
      discente: ritual.discente,
      verdadeira: ritual.verdadeira,
    });
    const verdadeira = calcularCustoConjuracao({
      circulo: 1,
      forma: "verdadeira",
      discente: ritual.discente,
      verdadeira: ritual.verdadeira,
    });

    expect([basica.custoTotal, discente.custoTotal, verdadeira.custoTotal]).toEqual([1, 4, 6]);

    const validar = (forma: "basica" | "discente" | "verdadeira", custo: number) =>
      validarPreRequisitosConjuracao({
        ritual,
        forma,
        custoTotalPe: custo,
        ...PARAMS_CONJURACAO_BASE,
      });

    expect(validar("basica", basica.custoTotal).valido).toBe(true);
    expect(validar("discente", discente.custoTotal).valido).toBe(true);
    const bloqueada = validar("verdadeira", verdadeira.custoTotal);
    expect(bloqueada.valido).toBe(false);
    expect(bloqueada.erros.join(" ")).toContain("excede o limite de 5 PE");
  });
});

describe("Medo e Custo do Paranormal", () => {
  it("aplica as regras especiais de Medo sem componentes, afinidade ou resistência", () => {
    const ritualMedo: Ritual = {
      id: "ritual-teste-medo",
      nome: "Sussurro de Teste",
      elemento: "medo",
      circulo: 1,
      custoPe: 1,
      descricao: "Ritual fictício de Medo.",
      referenciaPagina: null,
      duracaoTipo: "instantanea",
    };

    const semMarcado = validarPreRequisitosConjuracao({
      ritual: ritualMedo,
      forma: "basica",
      custoTotalPe: 1,
      ...PARAMS_CONJURACAO_BASE,
      temComponentes: false,
    });
    expect(semMarcado.valido).toBe(false);
    expect(semMarcado.erros.join(" ")).toContain("Marcado pelo Outro Lado");

    const marcado = validarPreRequisitosConjuracao({
      ritual: ritualMedo,
      forma: "basica",
      custoTotalPe: 1,
      ...PARAMS_CONJURACAO_BASE,
      temComponentes: false,
      ehMarcado: true,
    });
    expect(marcado.valido).toBe(true);
    expect(marcado.ritualDeMedo).toBe(true);
    expect(marcado.avisos.join(" ")).toContain("sem teste de resistência");

    const custo = avaliarCustoParanormal({
      elemento: "medo",
      forma: "verdadeira",
      custoTotalPe: 6,
    });
    expect(custo).toMatchObject({
      ritualDeMedo: true,
      exigeTeste: false,
      dt: null,
      passou: null,
      perdaSanidadeAtual: 6,
      perdaSanidadePermanente: 3,
      falhaPor5OuMais: false,
    });
  });

  it("usa DT 20 + PE e distingue falha por 4 de falha por 5 ou mais", () => {
    expect(calcularDtCustoParanormal(3)).toBe(23);
    expect(calcularDtAreaNaoPercebida(3)).toBe(23);

    const passou = avaliarCustoParanormal({
      elemento: "sangue",
      forma: "basica",
      custoTotalPe: 3,
      resultadoTeste: 23,
    });
    expect(passou).toMatchObject({
      dt: 23,
      passou: true,
      perdaSanidadeAtual: 0,
      perdaSanidadePermanente: 0,
      falhaPor5OuMais: false,
    });

    const falhaCurta = avaliarCustoParanormal({
      elemento: "sangue",
      forma: "basica",
      custoTotalPe: 3,
      resultadoTeste: 19,
    });
    expect(falhaCurta).toMatchObject({
      dt: 23,
      passou: false,
      perdaSanidadeAtual: 3,
      perdaSanidadePermanente: 0,
      falhaPor5OuMais: false,
    });

    const falhaGrave = avaliarCustoParanormal({
      elemento: "sangue",
      forma: "basica",
      custoTotalPe: 3,
      resultadoTeste: 18,
    });
    expect(falhaGrave).toMatchObject({
      dt: 23,
      passou: false,
      perdaSanidadeAtual: 3,
      perdaSanidadePermanente: 1,
      falhaPor5OuMais: true,
    });
  });
});

describe("concentração e sustentação", () => {
  it("calcula as DTs de concentração e perde automaticamente ao sofrer dano", () => {
    expect(calcularDtConcentracao(3, "ruim")).toMatchObject({
      dt: 18,
      exigeTeste: true,
      perdeAutomaticamente: false,
    });
    expect(calcularDtConcentracao(3, "terrivel")).toMatchObject({
      dt: 23,
      exigeTeste: true,
    });
    expect(calcularDtConcentracao(3, "dano")).toMatchObject({
      dt: null,
      exigeTeste: false,
      perdeAutomaticamente: true,
    });
    expect(calcularDtConcentracao(3, "nenhuma")).toMatchObject({
      dt: null,
      exigeTeste: false,
    });
  });

  it("rola concentração com RNG determinístico e compara com a DT", () => {
    const teste = calcularResultadoTeste({
      atributo: 2,
      grau: "treinado",
      nex: 25,
      bonusExtras: 0,
      rng: criarRngSequencia([15, 4]),
    });
    expect(teste.notacao).toBe("2d20kh1");
    expect(teste.rolados).toEqual([15, 4]);
    expect(teste.total).toBe(20);
    expect(teste.total >= 18).toBe(true);
  });

  it("permite apenas um ritual sustentado e cobra 1 PE por turno", () => {
    const ativo = [
      { id: "r1", nome: "Ritual Um", sustentadoAtivo: true, duracaoTipo: "sustentada" as const },
      { id: "r2", nome: "Ritual Dois", sustentadoAtivo: false, duracaoTipo: "sustentada" as const },
    ];

    expect(obterRegrasSustentacao(ativo, "r1")).toMatchObject({
      ritualSustentadoId: "r1",
      custoManutencaoPe: 1,
      podeManter: true,
      podeSustentar: false,
    });

    const segundo = obterRegrasSustentacao(ativo, "r2");
    expect(segundo.podeSustentar).toBe(false);
    expect(segundo.motivoBloqueio).toContain("já está sustentado");

    const livre = obterRegrasSustentacao(
      [{ id: "r2", nome: "Ritual Dois", sustentadoAtivo: false, duracaoTipo: "sustentada" }],
      "r2"
    );
    expect(livre.podeSustentar).toBe(true);
    expect(livre.ritualSustentadoId).toBeNull();
  });
});

describe("Sanidade permanente e retrocompatibilidade do schema", () => {
  const baseVitais = {
    classe: "combatente" as const,
    atributos: { agi: 2, for: 1, int: 2, pre: 1, vig: 3 },
    nex: 35,
    niveisTranscender: [30],
  };

  it("subtrai a perda permanente da Sanidade máxima sem mudar o comportamento padrão", () => {
    const semPerda = calcularVitaisMaximos(baseVitais);
    const semParametro = calcularVitaisMaximos({ ...baseVitais, perdaSanidadePermanente: 0 });
    expect(semParametro.sanidade.maxEfetivo).toBe(semPerda.sanidade.maxEfetivo);
    expect(semPerda.detalhesSanidade.perdaPermanente).toBe(0);

    const comPerda = calcularVitaisMaximos({ ...baseVitais, perdaSanidadePermanente: 5 });
    expect(comPerda.sanidade.calculado).toBe(Math.max(0, semPerda.sanidade.calculado - 5));
    expect(comPerda.detalhesSanidade).toMatchObject({
      base: semPerda.detalhesSanidade.base,
      penalidadeTranscender: semPerda.detalhesSanidade.penalidadeTranscender,
      perdaPermanente: 5,
      calculado: comPerda.sanidade.calculado,
    });

    const zerada = calcularVitaisMaximos({ ...baseVitais, perdaSanidadePermanente: 999 });
    expect(zerada.sanidade.calculado).toBe(0);
  });

  it("valida ficha antiga sem os campos novos e preenche a perda permanente com zero", () => {
    const bruta = JSON.parse(JSON.stringify(criarExemploFichaPadrao())) as Record<string, unknown>;
    const vitais = bruta.vitais as { sanidade: Record<string, unknown> };
    delete vitais.sanidade.perdaPermanente;
    bruta.rituais = [
      {
        id: "ritual-antigo",
        nome: "Ritual Antigo",
        elemento: "generico",
        custoPe: 1,
        descricao: "",
        referenciaPagina: null,
      },
    ];

    const ficha = fichaSchema.parse(bruta);
    expect(ficha.vitais.sanidade.perdaPermanente).toBe(0);
    expect(ficha.rituais[0]).toMatchObject({
      id: "ritual-antigo",
      elemento: "generico",
      custoPe: 1,
    });
    expect(ficha.rituais[0].circulo).toBeUndefined();
    expect(ficha.rituais[0].origemAprendizado).toBeUndefined();
  });

  it("aceita os campos novos opcionais e rejeita círculo fora de 1–4", () => {
    const base = criarExemploFichaPadrao();
    const ritual = armaAtroz();
    const valida = fichaSchema.parse({ ...base, rituais: [ritual] });
    expect(valida.rituais[0]).toMatchObject({
      circulo: 1,
      execucao: "padrao",
      discente: { custoExtraPe: 3 },
    });

    const invalida = fichaSchema.safeParse({
      ...base,
      rituais: [{ ...ritual, circulo: 5 }],
    });
    expect(invalida.success).toBe(false);
  });
});
