import { describe, expect, it } from "vitest";

import {
  aplicarAlteracaoSanidade,
  ajustarSanidadeDireto,
  estabilizarEnlouquecendo,
  estaPerturbado,
  ID_CONDICAO_ENLOUQUECENDO,
  ID_CONDICAO_ESTABILIZADO,
  ID_CONDICAO_INSANO,
  ID_CONDICAO_RODADAS_ENLOUQUECENDO,
  lerEstadoSanidade,
  LIMITE_RODADAS_ENLOUQUECENDO,
  limiarPerturbado,
  registrarRodadaEnlouquecendo,
  resetarRodadasEnlouquecendoCena,
  reverterInsanidade,
  sincronizarCondicoesSanidade,
  type EstadoSanidade,
} from "@/lib/regras/sanidade";
import type { Condicao } from "@/schemas/ficha";

function condicao(
  id: string,
  nome: string,
  duracao: string | null = null,
  descricao = ""
): Condicao {
  return { id, nome, descricao, duracao };
}

function estadoBase(parcial: Partial<EstadoSanidade> = {}): EstadoSanidade {
  return {
    perturbado: false,
    enlouquecendo: false,
    estabilizado: false,
    insano: false,
    rodadasEnlouquecendo: 0,
    ...parcial,
  };
}

describe("Perturbado", () => {
  it("usa 'menos da metade' de forma estrita e não aplica penalidade", () => {
    expect(estaPerturbado(6, 10)).toBe(false);
    expect(estaPerturbado(5, 10)).toBe(false);
    expect(estaPerturbado(4, 10)).toBe(true);
    expect(estaPerturbado(0, 10)).toBe(true);
    expect(estaPerturbado(14, 27)).toBe(false);
    expect(estaPerturbado(13, 27)).toBe(true);
    expect(estaPerturbado(0, 0)).toBe(false);
  });

  it("expõe o maior inteiro ainda perturbado", () => {
    expect(limiarPerturbado(10)).toBe(4);
    expect(limiarPerturbado(27)).toBe(13);
    expect(limiarPerturbado(28)).toBe(13);
    expect(limiarPerturbado(1)).toBe(0);
    expect(limiarPerturbado(0)).toBe(0);
  });
});

describe("leitura e sincronização das condições", () => {
  it("reconhece condições antigas por nome, duração X/3 e ids sistema-*", () => {
    const antigas = [
      condicao("livre-1", "Enlouquecendo", "2/3 rodadas na cena"),
      condicao("livre-2", "Enlouquecimento estabilizado"),
    ];
    const estado = lerEstadoSanidade(antigas, 0, 20);
    expect(estado.enlouquecendo).toBe(false);
    expect(estado.estabilizado).toBe(true);
    expect(estado.rodadasEnlouquecendo).toBe(2);

    const comInsano = [
      condicao(ID_CONDICAO_INSANO, "Insano"),
      condicao(ID_CONDICAO_RODADAS_ENLOUQUECENDO, "Rodadas enlouquecendo", "2/3"),
    ];
    expect(lerEstadoSanidade(comInsano, 0, 20)).toMatchObject({
      insano: true,
      enlouquecendo: false,
      rodadasEnlouquecendo: 3,
    });
  });

  it("chegar a 0 SAN sem estabilização inicia Enlouquecendo", () => {
    const estado = lerEstadoSanidade([], 0, 20);
    expect(estado).toMatchObject({
      perturbado: true,
      enlouquecendo: true,
      estabilizado: false,
      insano: false,
      rodadasEnlouquecendo: 0,
    });
  });

  it("a terceira rodada persistida vira Insano e preserva condições de Ferimentos", () => {
    const condicoes = [
      condicao("livre", "Cambaleando"),
      condicao("sistema-ferimentos-morto", "Morto"),
      condicao(ID_CONDICAO_ENLOUQUECENDO, "Enlouquecendo", "3/3 rodadas"),
    ];
    const estado = lerEstadoSanidade(condicoes, 0, 20);
    expect(estado.insano).toBe(true);
    expect(estado.enlouquecendo).toBe(false);

    const sincronizadas = sincronizarCondicoesSanidade(condicoes, estado);
    expect(sincronizadas.map((item) => item.id)).toEqual([
      "livre",
      "sistema-ferimentos-morto",
      ID_CONDICAO_INSANO,
    ]);
  });

  it("não duplica condições e preserva o contador ao estabilizar", () => {
    const estado = estadoBase({ enlouquecendo: true, rodadasEnlouquecendo: 1 });
    const umaVez = sincronizarCondicoesSanidade([], estado);
    const duasVezes = sincronizarCondicoesSanidade(umaVez, estado);
    expect(duasVezes).toEqual(umaVez);
    expect(duasVezes.map((item) => item.id)).toContain(ID_CONDICAO_ENLOUQUECENDO);

    const estabilizado = estabilizarEnlouquecendo(estado);
    const persistido = sincronizarCondicoesSanidade(umaVez, estabilizado);
    expect(persistido.map((item) => item.id)).toContain(ID_CONDICAO_ESTABILIZADO);
    expect(persistido.map((item) => item.id)).not.toContain(ID_CONDICAO_ENLOUQUECENDO);
    expect(lerEstadoSanidade(persistido, 0, 20)).toMatchObject({
      estabilizado: true,
      rodadasEnlouquecendo: 1,
    });
  });

  it("SAN acima de 0 limpa Enlouquecendo e estabilização", () => {
    const estado = lerEstadoSanidade(
      [condicao(ID_CONDICAO_ENLOUQUECENDO, "Enlouquecendo", "2/3")],
      1,
      20
    );
    expect(estado).toMatchObject({
      enlouquecendo: false,
      estabilizado: false,
      insano: false,
      rodadasEnlouquecendo: 0,
    });
  });
});

describe("dano mental e cura", () => {
  it("aplica Resistência Mental e consome SAN temporária antes da atual", () => {
    const resultado = aplicarAlteracaoSanidade({
      tipo: "danoMental",
      valor: 10,
      resistenciaMental: 2,
      sanAtual: 20,
      sanMax: 20,
      sanTemporario: 5,
      condicoes: [],
    });

    expect(resultado.sanAtual).toBe(17);
    expect(resultado.sanTemporario).toBe(0);
    expect(resultado.valorEfetivo).toBe(8);
    expect(resultado.absorvidoTemporario).toBe(5);
    expect(resultado.aplicadoNaSanidade).toBe(3);
    expect(resultado.estado.perturbado).toBe(false);
  });

  it("ao chegar a 0 SAN inicia Enlouquecendo e grava a condição", () => {
    const resultado = aplicarAlteracaoSanidade({
      tipo: "danoMental",
      valor: 9,
      sanAtual: 8,
      sanMax: 20,
      condicoes: [],
    });

    expect(resultado.sanAtual).toBe(0);
    expect(resultado.estado).toMatchObject({
      perturbado: true,
      enlouquecendo: true,
      rodadasEnlouquecendo: 0,
    });
    expect(resultado.condicoes.map((item) => item.id)).toContain(ID_CONDICAO_ENLOUQUECENDO);
    expect(resultado.eventos.join(" ")).toContain("enlouquecendo");
  });

  it("não altera personagem Insano", () => {
    const condicoes = [condicao(ID_CONDICAO_INSANO, "Insano")];
    const resultado = aplicarAlteracaoSanidade({
      tipo: "danoMental",
      valor: 5,
      sanAtual: 0,
      sanMax: 20,
      condicoes,
    });

    expect(resultado.sanAtual).toBe(0);
    expect(resultado.estado.insano).toBe(true);
    expect(resultado.valorEfetivo).toBe(0);
    expect(resultado.eventos.join(" ")).toContain("insano");
  });

  it("cura encerra Enlouquecendo, estabilização e o contador", () => {
    const condicoes = [
      condicao(ID_CONDICAO_ESTABILIZADO, "Enlouquecimento estabilizado", "2/3"),
    ];
    const resultado = aplicarAlteracaoSanidade({
      tipo: "cura",
      valor: 4,
      sanAtual: 0,
      sanMax: 20,
      condicoes,
    });

    expect(resultado.sanAtual).toBe(4);
    expect(resultado.estado).toMatchObject({
      perturbado: true,
      enlouquecendo: false,
      estabilizado: false,
      rodadasEnlouquecendo: 0,
    });
    expect(resultado.condicoes.map((item) => item.id)).not.toContain(ID_CONDICAO_ESTABILIZADO);
  });
});

describe("edição direta", () => {
  it("descer para 0 inicia Enlouquecendo; subir encerra", () => {
    const zero = ajustarSanidadeDireto(5, 0, 20, []);
    expect(zero.sanAtual).toBe(0);
    expect(zero.estado.enlouquecendo).toBe(true);

    const recuperado = ajustarSanidadeDireto(0, 1, 20, zero.condicoes);
    expect(recuperado.sanAtual).toBe(1);
    expect(recuperado.estado.enlouquecendo).toBe(false);
  });

  it("limita ao máximo e não altera Insano", () => {
    expect(ajustarSanidadeDireto(2, 999, 20, []).sanAtual).toBe(20);
    const insano = ajustarSanidadeDireto(
      0,
      10,
      20,
      [condicao(ID_CONDICAO_INSANO, "Insano")]
    );
    expect(insano.sanAtual).toBe(0);
    expect(insano.estado.insano).toBe(true);
  });
});

describe("contagem de rodadas", () => {
  it("na terceira rodada vira Insano", () => {
    let estado = estadoBase({ enlouquecendo: true });
    estado = registrarRodadaEnlouquecendo(estado);
    expect(estado.rodadasEnlouquecendo).toBe(1);
    estado = registrarRodadaEnlouquecendo(estado);
    expect(estado.rodadasEnlouquecendo).toBe(2);
    estado = registrarRodadaEnlouquecendo(estado);
    expect(estado).toMatchObject({
      rodadasEnlouquecendo: LIMITE_RODADAS_ENLOUQUECENDO,
      enlouquecendo: false,
      insano: true,
    });
  });

  it("não avança depois de estabilizar ou ficar insano", () => {
    const estabilizado = estabilizarEnlouquecendo(
      estadoBase({ enlouquecendo: true, rodadasEnlouquecendo: 1 })
    );
    expect(registrarRodadaEnlouquecendo(estabilizado)).toMatchObject({
      rodadasEnlouquecendo: 1,
      estabilizado: true,
    });

    const insano = estadoBase({ insano: true, rodadasEnlouquecendo: 3 });
    expect(registrarRodadaEnlouquecendo(insano)).toMatchObject({
      rodadasEnlouquecendo: 3,
      insano: true,
    });
  });

  it("Nova cena zera o contador sem curar", () => {
    const estado = resetarRodadasEnlouquecendoCena(
      estadoBase({ enlouquecendo: true, rodadasEnlouquecendo: 2 })
    );
    expect(estado).toMatchObject({
      enlouquecendo: true,
      rodadasEnlouquecendo: 0,
    });
  });

  it("reverter Insano com SAN 0 estabiliza; com SAN > 0 limpa o estado", () => {
    const comSanZero = reverterInsanidade(estadoBase({ insano: true, rodadasEnlouquecendo: 3 }), 0);
    expect(comSanZero).toMatchObject({
      insano: false,
      enlouquecendo: false,
      estabilizado: true,
      rodadasEnlouquecendo: 0,
    });

    const comSan = reverterInsanidade(estadoBase({ insano: true, rodadasEnlouquecendo: 3 }), 4);
    expect(comSan).toMatchObject({
      insano: false,
      enlouquecendo: false,
      estabilizado: false,
    });
  });
});
