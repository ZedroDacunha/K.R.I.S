import { describe, expect, it } from "vitest";

import {
  aplicarAlteracaoPv,
  ajustarPvDireto,
  DT_MEDICINA_ESTABILIZAR,
  ehCondicaoSistemaFerimentos,
  encerrarInconsciente,
  encerrarMorrendo,
  estaMachucado,
  ID_CONDICAO_INCONSCIENTE,
  ID_CONDICAO_MORRENDO,
  ID_CONDICAO_MORTO,
  ID_CONDICAO_TURNOS_MORRENDO,
  lerEstadoFerimentos,
  LIMITE_TURNOS_MORRENDO,
  registrarInicioTurnoMorrendo,
  resetarTurnosMorrendoCena,
  reverterMorte,
  sincronizarCondicoesFerimentos,
  type EstadoFerimentos,
} from "@/lib/regras/ferimentos";
import type { Condicao } from "@/schemas/ficha";

function condicao(
  id: string,
  nome: string,
  duracao: string | null = null,
  descricao = ""
): Condicao {
  return { id, nome, descricao, duracao };
}

function estadoBase(parcial: Partial<EstadoFerimentos> = {}): EstadoFerimentos {
  return {
    machucado: false,
    inconsciente: false,
    morrendo: false,
    morto: false,
    turnosMorrendo: 0,
    ...parcial,
  };
}

describe("Machucado", () => {
  it("usa floor(pvMax / 2), permanece verdadeiro em 0 PV e não aplica penalidade", () => {
    expect(estaMachucado(6, 10)).toBe(false);
    expect(estaMachucado(5, 10)).toBe(true);
    expect(estaMachucado(0, 10)).toBe(true);
    expect(estaMachucado(5, 9)).toBe(false);
    expect(estaMachucado(4, 9)).toBe(true);
    expect(estaMachucado(0, 0)).toBe(false);
  });
});

describe("leitura e sincronização das condições persistidas", () => {
  it("reconhece condições antigas por nome, duração X/3 e ids sistema-*", () => {
    const antigas = [
      condicao("livre-1", "Inconsciente"),
      condicao("livre-2", "MORRENDO", "2/3 turnos na cena"),
    ];
    const estado = lerEstadoFerimentos(antigas, 0, 20);
    expect(estado.inconsciente).toBe(true);
    expect(estado.morrendo).toBe(true);
    expect(estado.morto).toBe(false);
    expect(estado.turnosMorrendo).toBe(2);

    const comMorto = [
      condicao(ID_CONDICAO_MORTO, "Morto"),
      condicao(ID_CONDICAO_TURNOS_MORRENDO, "Turnos morrendo", "3/3"),
    ];
    expect(lerEstadoFerimentos(comMorto, 0, 20)).toMatchObject({
      morto: true,
      morrendo: false,
      turnosMorrendo: 3,
    });
  });

  it("sincroniza apenas sistema-* e preserva as condições livres do usuário", () => {
    const livres = [
      condicao("livre-a", "Cambaleando", "2 turnos"),
      condicao("livre-b", "Sangrando", null, "Perde 1 PV por turno"),
    ];
    const estado = estadoBase({ inconsciente: true, morrendo: true, turnosMorrendo: 2 });
    const sincronizadas = sincronizarCondicoesFerimentos(livres, estado);

    expect(sincronizadas.slice(0, 2)).toEqual(livres);
    expect(sincronizadas.map((item) => item.id)).toEqual([
      "livre-a",
      "livre-b",
      ID_CONDICAO_INCONSCIENTE,
      ID_CONDICAO_MORRENDO,
    ]);
    expect(sincronizadas[3].duracao).toBe(`2/${LIMITE_TURNOS_MORRENDO} turnos na cena`);
    expect(sincronizadas.every((item) => item.id.startsWith("sistema-"))).toBe(false);
    expect(ehCondicaoSistemaFerimentos("sistema-ferimentos-morto")).toBe(true);
    expect(ehCondicaoSistemaFerimentos("livre-a")).toBe(false);
  });

  it("não duplica condições do sistema e mantém o contador depois de estabilizar", () => {
    const estado = estadoBase({ inconsciente: true, morrendo: true, turnosMorrendo: 1 });
    const umaVez = sincronizarCondicoesFerimentos([], estado);
    const duasVezes = sincronizarCondicoesFerimentos(umaVez, estado);

    expect(duasVezes).toEqual(umaVez);
    expect(duasVezes).toHaveLength(2);

    const estabilizado = encerrarMorrendo(estado);
    const persistido = sincronizarCondicoesFerimentos(umaVez, estabilizado);
    expect(persistido.map((item) => item.id)).toContain(ID_CONDICAO_TURNOS_MORRENDO);
    expect(persistido.map((item) => item.id)).not.toContain(ID_CONDICAO_MORRENDO);
    expect(lerEstadoFerimentos(persistido, 0, 20).turnosMorrendo).toBe(1);
  });
});

describe("aplicarAlteracaoPv", () => {
  it("aplica RD no Dano e consome PV temporários antes do PV atual", () => {
    const resultado = aplicarAlteracaoPv({
      tipo: "dano",
      valor: 10,
      resistenciaDano: 2,
      pvAtual: 20,
      pvMax: 20,
      pvTemporario: 5,
      condicoes: [],
    });

    expect(resultado.valorEfetivo).toBe(8);
    expect(resultado.absorvidoTemporario).toBe(5);
    expect(resultado.pvTemporario).toBe(0);
    expect(resultado.aplicadoNosPv).toBe(3);
    expect(resultado.pvAtual).toBe(17);
    expect(resultado.estado.morrendo).toBe(false);
  });

  it("Perda de Vida ignora RD, mas ainda consome temporários e nunca deixa PV negativo", () => {
    const resultado = aplicarAlteracaoPv({
      tipo: "perdaVida",
      valor: 9,
      resistenciaDano: 20,
      pvAtual: 3,
      pvMax: 20,
      pvTemporario: 2,
      condicoes: [],
    });

    expect(resultado.valorEfetivo).toBe(9);
    expect(resultado.absorvidoTemporario).toBe(2);
    expect(resultado.aplicadoNosPv).toBe(3);
    expect(resultado.pvAtual).toBe(0);
    expect(resultado.estado).toMatchObject({ inconsciente: true, morrendo: true });
  });

  it("chegar a 0 PV adquire Inconsciente e Morrendo juntos; cura encerra apenas Inconsciente", () => {
    const zerado = aplicarAlteracaoPv({
      tipo: "dano",
      valor: 50,
      pvAtual: 4,
      pvMax: 20,
      condicoes: [],
    });

    expect(zerado.pvAtual).toBe(0);
    expect(zerado.estado.inconsciente).toBe(true);
    expect(zerado.estado.morrendo).toBe(true);
    expect(zerado.estado.turnosMorrendo).toBe(0);

    const curado = aplicarAlteracaoPv({
      tipo: "cura",
      valor: 5,
      pvAtual: zerado.pvAtual,
      pvMax: 20,
      condicoes: zerado.condicoes,
    });

    expect(curado.pvAtual).toBe(5);
    expect(curado.estado.inconsciente).toBe(false);
    expect(curado.estado.morrendo).toBe(true);

    const estabilizado = encerrarMorrendo(curado.estado);
    expect(estabilizado.inconsciente).toBe(false);
    expect(estabilizado.morrendo).toBe(false);
    expect(estabilizado.turnosMorrendo).toBe(0);
  });

  it("dano em 0 PV reativa Morrendo sem zerar o contador da cena", () => {
    const estabilizado = estadoBase({ inconsciente: true, turnosMorrendo: 2 });
    const comCondicoes = sincronizarCondicoesFerimentos([], estabilizado);
    const resultado = aplicarAlteracaoPv({
      tipo: "dano",
      valor: 1,
      pvAtual: 0,
      pvMax: 20,
      condicoes: comCondicoes,
    });

    expect(resultado.pvAtual).toBe(0);
    expect(resultado.estado.inconsciente).toBe(true);
    expect(resultado.estado.morrendo).toBe(true);
    expect(resultado.estado.turnosMorrendo).toBe(2);
  });

  it("rejeita valor negativo ou não finito e não altera personagem morto", () => {
    expect(() =>
      aplicarAlteracaoPv({ tipo: "dano", valor: -1, pvAtual: 10, pvMax: 20 })
    ).toThrow(/maior ou igual a zero/);
    expect(() =>
      aplicarAlteracaoPv({ tipo: "dano", valor: Number.NaN, pvAtual: 10, pvMax: 20 })
    ).toThrow(/maior ou igual a zero/);

    const morto = sincronizarCondicoesFerimentos([], estadoBase({ morto: true }));
    const resultado = aplicarAlteracaoPv({
      tipo: "cura",
      valor: 10,
      pvAtual: 0,
      pvMax: 20,
      condicoes: morto,
    });
    expect(resultado.pvAtual).toBe(0);
    expect(resultado.estado.morto).toBe(true);
    expect(resultado.eventos[0]).toMatch(/reverta a morte/i);
  });
});

describe("contador de turnos morrendo e morte", () => {
  it("avança até 3/3, morre e não avança depois da morte", () => {
    let estado = estadoBase({ inconsciente: true, morrendo: true, turnosMorrendo: 0 });
    expect(registrarInicioTurnoMorrendo(estado).turnosMorrendo).toBe(1);
    estado = { ...estado, turnosMorrendo: 1 };
    expect(registrarInicioTurnoMorrendo(estado).turnosMorrendo).toBe(2);
    estado = { ...estado, turnosMorrendo: 2 };

    const morreu = registrarInicioTurnoMorrendo(estado);
    expect(morreu.turnosMorrendo).toBe(LIMITE_TURNOS_MORRENDO);
    expect(morreu.morrendo).toBe(false);
    expect(morreu.morto).toBe(true);
    expect(registrarInicioTurnoMorrendo(morreu).turnosMorrendo).toBe(LIMITE_TURNOS_MORRENDO);
  });

  it("estabilizar não zera turnos; Nova cena e reverter morte zeram", () => {
    const morrendo = estadoBase({ inconsciente: true, morrendo: true, turnosMorrendo: 2 });
    const estabilizado = encerrarMorrendo(morrendo);
    expect(estabilizado.turnosMorrendo).toBe(2);
    expect(estabilizado.inconsciente).toBe(true);

    expect(resetarTurnosMorrendoCena(estabilizado).turnosMorrendo).toBe(0);

    const morto = estadoBase({ inconsciente: true, morto: true, turnosMorrendo: 3 });
    const revertido = reverterMorte(morto);
    expect(revertido).toMatchObject({ morto: false, morrendo: false, turnosMorrendo: 0 });
  });

  it("a Matemática de estabilização usa Medicina DT 20 como constante", () => {
    expect(DT_MEDICINA_ESTABILIZAR).toBe(20);
  });
});

describe("ajustarPvDireto", () => {
  it("descer para 0 ativa os dois estados e subir para 1 encerra só a inconsciência", () => {
    const zerado = ajustarPvDireto(8, 0, 20, []);
    expect(zerado.pvAtual).toBe(0);
    expect(zerado.estado.inconsciente).toBe(true);
    expect(zerado.estado.morrendo).toBe(true);

    const acordado = ajustarPvDireto(0, 1, 20, zerado.condicoes);
    expect(acordado.pvAtual).toBe(1);
    expect(acordado.estado.inconsciente).toBe(false);
    expect(acordado.estado.morrendo).toBe(true);

    expect(encerrarInconsciente(acordado.estado).inconsciente).toBe(false);
  });

  it("respeita o máximo, nunca aceita negativo e bloqueia personagem morto", () => {
    expect(ajustarPvDireto(5, 99, 20, []).pvAtual).toBe(20);
    expect(ajustarPvDireto(5, -3, 20, []).pvAtual).toBe(0);

    const morto = sincronizarCondicoesFerimentos([], estadoBase({ morto: true }));
    const bloqueado = ajustarPvDireto(0, 5, 20, morto);
    expect(bloqueado.pvAtual).toBe(0);
    expect(bloqueado.estado.morto).toBe(true);
  });
});
