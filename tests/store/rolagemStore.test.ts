import { beforeEach, describe, expect, it } from "vitest";

import { LIMITE_HISTORICO_ROLAGENS, useRolagemStore } from "@/store/rolagemStore";
import type { NovaRolagem } from "@/store/rolagemStore";

function entradaTeste(titulo = "Perícia: Percepção"): NovaRolagem {
  return {
    tipo: "teste",
    titulo,
    notacao: "2d20kh1",
    atributoValor: 2,
    rolados: [15, 8],
    mantido: 15,
    descartados: [8],
    grau: "treinado",
    bonusGrau: 5,
    bonusExtras: 0,
    total: 20,
    parametrosRepeticao: {
      titulo,
      atributo: 2,
      grau: "treinado",
      nex: 50,
      bonusExtras: 0,
      somenteTreinada: false,
      chavePericia: "percepcao",
    },
  };
}

function entradaExpressao(): NovaRolagem {
  return {
    tipo: "expressao",
    titulo: "Dano da arma",
    expressaoOriginal: "2d6+4",
    expressaoAvaliada: "2d6+4",
    multiplicadorCritico: 1,
    termos: [
      { rotulo: "2d6", sinal: 1, rolados: [4, 5], subtotal: 9 },
      { rotulo: "4", sinal: 1, rolados: [], subtotal: 4 },
    ],
    total: 13,
    parametrosRepeticao: { titulo: "Dano da arma", expressao: "2d6+4", multiplicadorCritico: 1 },
  };
}

beforeEach(() => {
  useRolagemStore.setState({ historico: [], aberto: false });
});

describe("rolagemStore — registro do histórico", () => {
  it("gera id e criadoEm ISO e abre a gaveta", () => {
    const registro = useRolagemStore.getState().registrarRolagem(entradaTeste());

    expect(registro.id.length).toBeGreaterThan(0);
    expect(Number.isNaN(new Date(registro.criadoEm).getTime())).toBe(false);
    expect(useRolagemStore.getState().aberto).toBe(true);
    expect(useRolagemStore.getState().historico).toHaveLength(1);
  });

  it("mantém a entrada mais recente primeiro", () => {
    const estado = useRolagemStore.getState();
    estado.registrarRolagem(entradaTeste("Primeira"));
    estado.registrarRolagem(entradaTeste("Segunda"));

    const historico = useRolagemStore.getState().historico;
    expect(historico.map((item) => item.titulo)).toEqual(["Segunda", "Primeira"]);
  });

  it(`respeita o teto de ${LIMITE_HISTORICO_ROLAGENS} entradas`, () => {
    const estado = useRolagemStore.getState();
    for (let i = 0; i < LIMITE_HISTORICO_ROLAGENS + 5; i += 1) {
      estado.registrarRolagem(entradaTeste(`Rolagem ${i}`));
    }

    const historico = useRolagemStore.getState().historico;
    expect(historico).toHaveLength(LIMITE_HISTORICO_ROLAGENS);
    // As 5 mais antigas (Rolagem 0..4) são descartadas: o topo é a 55ª e a
    // última posição é a 6ª entrada registrada.
    expect(historico[0].titulo).toBe(`Rolagem ${LIMITE_HISTORICO_ROLAGENS + 4}`);
    expect(historico[historico.length - 1].titulo).toBe("Rolagem 5");
    expect(historico.some((item) => item.titulo === "Rolagem 0")).toBe(false);
  });
});

describe("rolagemStore — abrir, fechar e limpar", () => {
  it("altera o estado da gaveta sem tocar no histórico", () => {
    const estado = useRolagemStore.getState();
    estado.registrarRolagem(entradaTeste());

    estado.fecharGaveta();
    expect(useRolagemStore.getState().aberto).toBe(false);

    estado.abrirGaveta();
    expect(useRolagemStore.getState().aberto).toBe(true);

    estado.alternarGaveta();
    expect(useRolagemStore.getState().aberto).toBe(false);

    expect(useRolagemStore.getState().historico).toHaveLength(1);
  });

  it("limpa o histórico mantendo a gaveta como está", () => {
    const estado = useRolagemStore.getState();
    estado.registrarRolagem(entradaTeste());
    estado.limparHistorico();

    expect(useRolagemStore.getState().historico).toEqual([]);
    expect(useRolagemStore.getState().aberto).toBe(true);
  });
});

describe("rolagemStore — rolar novamente", () => {
  it("reexecuta um teste com o motor real e registra uma nova entrada", () => {
    const estado = useRolagemStore.getState();
    const original = estado.registrarRolagem(entradaTeste());

    const resultado = useRolagemStore.getState().repetirRolagem(original.id);
    expect(resultado.ok).toBe(true);

    const historico = useRolagemStore.getState().historico;
    expect(historico).toHaveLength(2);

    const nova = historico[0];
    expect(nova.tipo).toBe("teste");
    if (nova.tipo !== "teste") return;

    expect(nova.notacao).toBe("2d20kh1");
    expect(nova.rolados).toHaveLength(2);
    expect(nova.mantido).toBe(Math.max(...nova.rolados));
    expect(nova.total).toBe(nova.mantido + nova.bonusGrau + nova.bonusExtras);
    expect(nova.id).not.toBe(original.id);
  });

  it("reexecuta uma expressão a partir dos metadados salvos", () => {
    const estado = useRolagemStore.getState();
    const original = estado.registrarRolagem(entradaExpressao());

    const resultado = useRolagemStore.getState().repetirRolagem(original.id);
    expect(resultado.ok).toBe(true);

    const nova = useRolagemStore.getState().historico[0];
    expect(nova.tipo).toBe("expressao");
    if (nova.tipo !== "expressao") return;

    expect(nova.expressaoOriginal).toBe("2d6+4");
    expect(nova.expressaoAvaliada).toBe("2d6+4");
    expect(nova.termos[0].rolados).toHaveLength(2);
    // 2d6 (2..12) + 4 fixo
    expect(nova.total).toBeGreaterThanOrEqual(6);
    expect(nova.total).toBeLessThanOrEqual(16);
  });

  it("devolve erro em PT-BR quando o id não existe no histórico", () => {
    const resultado = useRolagemStore.getState().repetirRolagem("id-inexistente");

    expect(resultado.ok).toBe(false);
    expect(resultado.erro).toMatch(/não encontrada/i);
    expect(useRolagemStore.getState().historico).toEqual([]);
  });
});
