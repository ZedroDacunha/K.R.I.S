/**
 * Regras do ritual Descarnar e da condição contínua Hemorragia.
 *
 * Testes 100% mecânicos e em PT-BR, com RNG injetável. O agente de teste
 * nunca usa nomes ou textos de nenhum livro externo.
 */
import { describe, expect, it } from "vitest";

import {
  aplicarCondicaoHemorragia,
  BONUS_ATAQUE_CORPO_A_CORPO_VERDADEIRA,
  dividirDanoMetadeMetade,
  lerCondicoesHemorragia,
  processarTurnoHemorragia,
  removerCondicaoHemorragia,
  resolverImpactoDescarnar,
  EXPRESSAO_DANO_CONTINGENTE_BASICA,
  EXPRESSAO_DANO_CONTINGENTE_DISCENTE,
  SUCESSOS_PARA_ENCERRAR_HEMORRAGIA,
} from "@/lib/regras/condicoesContinuas";
import {
  calcularCustoConjuracao,
  validarPreRequisitosConjuracao,
} from "@/lib/regras/rituais";
import {
  ehCondicaoSistemaContinua,
  PREFIXO_CONDICAO_CONTINUA,
} from "@/lib/regras/condicoesContinuas";
import type { Condicao, Ritual } from "@/schemas/ficha";
import { criarExemploFichaPadrao, fichaSchema } from "@/schemas/ficha";

/** Ritual Descarnar no formato da ficha, igual ao catálogo. */
function ritualDescarnar(): Ritual {
  return {
    id: "descarnar",
    nome: "Descarnar",
    elemento: "sangue",
    circulo: 2,
    custoPe: 3,
    descricao:
      "Causa dano direto dividido entre corte e Sangue e impõe uma condição de dano contínuo.",
    referenciaPagina: null,
    execucao: "padrao",
    alcance: "toque",
    tipoEfeito: "alvo",
    alvo: "1 ser",
    duracaoTipo: "instantanea",
    periciaResistencia: "fortitude",
    efeitoResistencia: "parcial",
    expressaoDano: "6d8",
    discente: {
      custoExtraPe: 3,
      descricao: "Muda o dano direto para 10d8 e o dano contínuo para 4d8.",
      circuloMinimo: 3,
      exigeAfinidade: false,
    },
    verdadeira: {
      custoExtraPe: 7,
      descricao:
        "Muda o alcance para pessoal e a duração para sustentada; ataques corpo a corpo recebem +4d8 e aplicam Hemorragia básica (2d8).",
      circuloMinimo: 3,
      exigeAfinidade: true,
    },
  };
}

describe("descarnar — divisão de dano entre corte e Sangue", () => {
  it("divide valores pares igualmente", () => {
    expect(dividirDanoMetadeMetade(20)).toEqual({ corte: 10, sangue: 10 });
  });

  it("coloca o resto no Sangue em valores ímpares", () => {
    expect(dividirDanoMetadeMetade(21)).toEqual({ corte: 10, sangue: 11 });
  });

  it("retorna zero para valores inválidos", () => {
    expect(dividirDanoMetadeMetade(-5)).toEqual({ corte: 0, sangue: 0 });
    expect(dividirDanoMetadeMetade(0)).toEqual({ corte: 0, sangue: 0 });
  });
});

describe("descarnar — impacto e resistência inicial", () => {
  it("falha na resistência aplica dano total e condição contínua (2d8)", () => {
    const resultado = resolverImpactoDescarnar({
      forma: "basica",
      totalDano: 28,
      passouResistenciaInicial: false,
    });

    expect(resultado.expressaoDanoBase).toBe("6d8");
    expect(resultado.expressaoDanoContingente).toBe(EXPRESSAO_DANO_CONTINGENTE_BASICA);
    expect(resultado.danoAplicado).toBe(28);
    expect(resultado.divisao).toEqual({ corte: 14, sangue: 14 });
    expect(resultado.aplicouCondicaoContinua).toBe(true);
    expect(resultado.modoSustentado).toBe(false);
  });

  it("passa na resistência aplica metade do dano e não impõe condição", () => {
    const resultado = resolverImpactoDescarnar({
      forma: "basica",
      totalDano: 29,
      passouResistenciaInicial: true,
    });

    expect(resultado.danoAplicado).toBe(14);
    expect(resultado.divisao).toEqual({ corte: 7, sangue: 7 });
    expect(resultado.aplicouCondicaoContinua).toBe(false);
  });

  it("forma discente usa dano 10d8 e condição contínua 4d8", () => {
    const resultado = resolverImpactoDescarnar({
      forma: "discente",
      totalDano: 40,
      passouResistenciaInicial: false,
    });

    expect(resultado.expressaoDanoBase).toBe("10d8");
    expect(resultado.expressaoDanoContingente).toBe(EXPRESSAO_DANO_CONTINGENTE_DISCENTE);
    expect(resultado.aplicouCondicaoContinua).toBe(true);
  });

  it("forma verdadeira ativa modo sustentado com bônus corpo a corpo 4d8 e condição 2d8", () => {
    const resultado = resolverImpactoDescarnar({
      forma: "verdadeira",
      totalDano: 20,
      passouResistenciaInicial: false,
    });

    expect(resultado.modoSustentado).toBe(true);
    expect(resultado.bonusAtaqueCorpoACorpo).toBe(BONUS_ATAQUE_CORPO_A_CORPO_VERDADEIRA);
    expect(resultado.expressaoDanoContingente).toBe(EXPRESSAO_DANO_CONTINGENTE_BASICA);
    expect(resultado.aplicouCondicaoContinua).toBe(true);
  });
});

describe("descarnar — custos e pré-requisitos", () => {
  const ritual = ritualDescarnar();

  it("cobra 3 PE na forma básica", () => {
    const custo = calcularCustoConjuracao({
      circulo: 2,
      forma: "basica",
      discente: ritual.discente,
      verdadeira: ritual.verdadeira,
    });
    expect(custo.custoTotal).toBe(3);
  });

  it("cobra 6 PE na forma discente e bloqueia abaixo do círculo mínimo", () => {
    const custo = calcularCustoConjuracao({
      circulo: 2,
      forma: "discente",
      discente: ritual.discente,
      verdadeira: ritual.verdadeira,
    });
    expect(custo.custoTotal).toBe(6);

    const validacao = validarPreRequisitosConjuracao({
      ritual,
      forma: "discente",
      custoTotalPe: 6,
      circuloMaximoDisponivel: 2,
      limitePePorTurno: 10,
      temComponentes: true,
      maoLivre: true,
      ehMarcado: false,
      afinidadeElemento: "sangue",
    });
    expect(validacao.valido).toBe(false);
    expect(validacao.erros.some((erro) => erro.includes("círculo"))).toBe(true);
  });

  it("cobra 10 PE na forma verdadeira e exige círculo 3 e afinidade com Sangue", () => {
    const custo = calcularCustoConjuracao({
      circulo: 2,
      forma: "verdadeira",
      discente: ritual.discente,
      verdadeira: ritual.verdadeira,
    });
    expect(custo.custoTotal).toBe(10);

    const semAfinidade = validarPreRequisitosConjuracao({
      ritual,
      forma: "verdadeira",
      custoTotalPe: 10,
      circuloMaximoDisponivel: 3,
      limitePePorTurno: 11,
      temComponentes: true,
      maoLivre: true,
      ehMarcado: false,
      afinidadeElemento: null,
    });
    expect(semAfinidade.valido).toBe(false);
    expect(semAfinidade.erros.some((erro) => erro.includes("Afinidade"))).toBe(true);

    const comAfinidade = validarPreRequisitosConjuracao({
      ritual,
      forma: "verdadeira",
      custoTotalPe: 10,
      circuloMaximoDisponivel: 3,
      limitePePorTurno: 11,
      temComponentes: true,
      maoLivre: true,
      ehMarcado: false,
      afinidadeElemento: "sangue",
    });
    expect(comAfinidade.valido).toBe(true);
  });
});

describe("hemorragia — persistência e ciclo de turno", () => {
  it("aplica a condição com expressão 2d8 e preserva condições livres", () => {
    const condicoesBase: Condicao[] = [
      {
        id: "livre-1",
        nome: "Enfraquecido",
        descricao: "Condição livre do usuário.",
        duracao: null,
      },
    ];

    const { condicoes, id, adicionada } = aplicarCondicaoHemorragia(
      condicoesBase,
      "2d8",
      15
    );

    expect(adicionada).toBe(true);
    expect(ehCondicaoSistemaContinua(id)).toBe(true);
    expect(id.startsWith(PREFIXO_CONDICAO_CONTINUA)).toBe(true);
    expect(condicoes.find((item) => item.id === "livre-1")).toEqual(condicoesBase[0]);

    const leituras = lerCondicoesHemorragia(condicoes);
    expect(leituras).toHaveLength(1);
    expect(leituras[0]).toMatchObject({
      expressaoDano: "2d8",
      sucessosConsecutivos: 0,
      dt: 15,
    });
  });

  it("completa o ciclo de 2 sucessos seguidos: passa, falha, passa, passa encerra", () => {
    const { condicoes: comHemorragia, id } = aplicarCondicaoHemorragia([], "2d8");

    // Passou: 1/2
    let resultado = processarTurnoHemorragia(comHemorragia, id, {
      passouFortitude: true,
    });
    expect(resultado.encerrada).toBe(false);
    expect(resultado.deveRolarDano).toBe(false);
    expect(lerCondicoesHemorragia(resultado.condicoes)[0].sucessosConsecutivos).toBe(1);

    // Falhou: rola dano e zera para 0/2
    resultado = processarTurnoHemorragia(resultado.condicoes, id, {
      passouFortitude: false,
    });
    expect(resultado.deveRolarDano).toBe(true);
    expect(resultado.expressaoDano).toBe("2d8");
    expect(resultado.encerrada).toBe(false);
    expect(lerCondicoesHemorragia(resultado.condicoes)[0].sucessosConsecutivos).toBe(0);

    // Passou: 1/2
    resultado = processarTurnoHemorragia(resultado.condicoes, id, {
      passouFortitude: true,
    });
    expect(lerCondicoesHemorragia(resultado.condicoes)[0].sucessosConsecutivos).toBe(1);

    // Passou: 2/2 — encerra e remove
    resultado = processarTurnoHemorragia(resultado.condicoes, id, {
      passouFortitude: true,
    });
    expect(resultado.encerrada).toBe(true);
    expect(resultado.deveRolarDano).toBe(false);
    expect(lerCondicoesHemorragia(resultado.condicoes)).toHaveLength(0);
  });

  it("remove apenas a condição do id informado", () => {
    const { condicoes: comHemorragia, id } = aplicarCondicaoHemorragia([], "2d8");
    const condicoes = removerCondicaoHemorragia(comHemorragia, id);
    expect(condicoes).toHaveLength(0);
  });

  it("ignora condições malformadas no leitor", () => {
    const malformada: Condicao = {
      id: `${PREFIXO_CONDICAO_CONTINUA}99`,
      nome: "Hemorragia sem expressão",
      descricao: "Sem expressão de dano.",
      duracao: null,
    };
    expect(lerCondicoesHemorragia([malformada])).toHaveLength(0);
  });
});

describe("descarnar — preservação de condições e retrocompatibilidade", () => {
  it("mantém condições livres, de ferimentos e de insanidade com fichaSchema válida em 1.0.0", () => {
    const base = criarExemploFichaPadrao();
    const { condicoes } = aplicarCondicaoHemorragia(base.condicoes, "4d8", 18);

    const condicoesMisturada: Condicao[] = [
      {
        id: "livro-1",
        nome: "Condição livre",
        descricao: "Mantida.",
        duracao: null,
      },
      {
        id: "sistema-ferimentos-inconsciente",
        nome: "Inconsciente",
        descricao: "Ferimentos.",
        duracao: null,
      },
      {
        id: "sistema-insanidade-efeito-04-1",
        nome: "Efeito de insanidade",
        descricao: "Insanidade.",
        duracao: "Fim da cena",
      },
      ...condicoes,
    ];

    const parsed = fichaSchema.safeParse({
      ...base,
      condicoes: condicoesMisturada,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.condicoes).toHaveLength(condicoesMisturada.length);
    }

    const leituras = lerCondicoesHemorragia(condicoesMisturada);
    expect(leituras).toHaveLength(1);
    expect(leituras[0].expressaoDano).toBe("4d8");
    expect(
      condicoesMisturada.some((item) => item.id === "livro-1")
    ).toBe(true);
    expect(
      condicoesMisturada.some((item) => item.id === "sistema-ferimentos-inconsciente")
    ).toBe(true);
    expect(
      condicoesMisturada.some((item) => item.id === "sistema-insanidade-efeito-04-1")
    ).toBe(true);
  });

  it("usado pelo ritual no catálogo mantém SUCESSOS_PARA_ENCERRAR_HEMORRAGIA em 2", () => {
    expect(SUCESSOS_PARA_ENCERRAR_HEMORRAGIA).toBe(2);
  });
});
