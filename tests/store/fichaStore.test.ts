import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Ficha } from "@/schemas/ficha";
import { criarExemploFichaPadrao } from "@/schemas/ficha";

/**
 * O store grava no Dexie (`@/lib/db/fichas`), que não existe no ambiente de
 * teste. Os dois pontos de contato são dublados para controlar o momento em
 * que a gravação "termina" — é justamente aí que a corrida acontecia.
 */
const { salvarFichaMock, obterFichaPorIdMock } = vi.hoisted(() => ({
  salvarFichaMock: vi.fn(),
  obterFichaPorIdMock: vi.fn(),
}));

vi.mock("@/lib/db/fichas", () => ({
  salvarFicha: salvarFichaMock,
  obterFichaPorId: obterFichaPorIdMock,
}));

// Importado depois do mock (o `vi.mock` é elevado pelo Vitest).
import { useFichaStore } from "@/store/fichaStore";

const INSTANTE_A = "2026-12-19T10:00:00.000Z";
const INSTANTE_B = "2026-12-19T10:05:00.000Z";

function fichaBase(nome = "Agente Base"): Ficha {
  return { ...criarExemploFichaPadrao(), id: "ficha-teste", nome };
}

/** Deixa a fila do store avançar até a próxima gravação começar. */
async function liberarMicrotarefas(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  salvarFichaMock.mockReset();
  obterFichaPorIdMock.mockReset();
  useFichaStore.setState({ ficha: null, salva: true, salvando: false, erro: null });
});

describe("fichaStore — gravação da ficha", () => {
  it("não sobrescreve a edição feita enquanto o banco gravava", async () => {
    const base = fichaBase();
    useFichaStore.setState({ ficha: base, salva: false });

    let concluir: (ficha: Ficha) => void = () => undefined;
    salvarFichaMock.mockImplementationOnce(
      () => new Promise<Ficha>((resolver) => { concluir = resolver; })
    );

    const gravacao = useFichaStore.getState().salvarFichaAtual();
    await liberarMicrotarefas();

    // Usuário continua digitando com a gravação em andamento.
    useFichaStore.getState().atualizarFicha({ nome: "Digitado durante a gravação" });

    // A gravação termina com o snapshot antigo.
    concluir({ ...base, atualizadoEm: INSTANTE_A });
    await gravacao;

    const estado = useFichaStore.getState();
    expect(estado.ficha?.nome).toBe("Digitado durante a gravação");
    expect(estado.salva).toBe(false);
    expect(estado.salvando).toBe(false);
  });

  it("serializa gravações: a segunda leva o rascunho mais recente", async () => {
    const base = fichaBase();
    useFichaStore.setState({ ficha: base, salva: false });

    const conclusoes: Array<(ficha: Ficha) => void> = [];
    salvarFichaMock.mockImplementation(
      () => new Promise<Ficha>((resolver) => { conclusoes.push(resolver); })
    );

    const primeira = useFichaStore.getState().salvarFichaAtual();
    await liberarMicrotarefas();

    useFichaStore.getState().atualizarFicha({ nome: "Segunda versão" });
    const segunda = useFichaStore.getState().salvarFichaAtual();
    await liberarMicrotarefas();

    // Ainda uma única gravação em andamento: a segunda espera na fila.
    expect(salvarFichaMock).toHaveBeenCalledTimes(1);

    conclusoes[0]({ ...base, atualizadoEm: INSTANTE_A });
    await primeira;
    await liberarMicrotarefas();

    expect(salvarFichaMock).toHaveBeenCalledTimes(2);
    expect(salvarFichaMock.mock.calls[1][0].nome).toBe("Segunda versão");

    const segundaVersao = salvarFichaMock.mock.calls[1][0] as Ficha;
    conclusoes[1]({ ...segundaVersao, atualizadoEm: INSTANTE_B });
    await segunda;

    const estado = useFichaStore.getState();
    expect(estado.ficha?.nome).toBe("Segunda versão");
    expect(estado.salva).toBe(true);
    expect(estado.erro).toBeNull();
  });

  it("não reabre a ficha fechada durante a gravação", async () => {
    useFichaStore.setState({ ficha: fichaBase(), salva: false });

    let concluir: (ficha: Ficha) => void = () => undefined;
    salvarFichaMock.mockImplementationOnce(
      () => new Promise<Ficha>((resolver) => { concluir = resolver; })
    );

    const gravacao = useFichaStore.getState().salvarFichaAtual();
    await liberarMicrotarefas();

    useFichaStore.getState().limparFicha();
    concluir({ ...fichaBase(), atualizadoEm: INSTANTE_A });
    await gravacao;

    expect(useFichaStore.getState().ficha).toBeNull();
    expect(useFichaStore.getState().salvando).toBe(false);
  });

  it("mantém a alteração pendente quando a gravação falha", async () => {
    useFichaStore.setState({ ficha: fichaBase(), salva: false });
    salvarFichaMock.mockRejectedValueOnce(new Error("IndexedDB indisponível"));

    const gravacao = useFichaStore.getState().salvarFichaAtual();
    await gravacao;

    const estado = useFichaStore.getState();
    expect(estado.salva).toBe(false);
    expect(estado.salvando).toBe(false);
    expect(estado.erro).toContain("IndexedDB indisponível");
    expect(estado.ficha?.nome).toBe("Agente Base");
  });

  it("recusa gravar sem ficha aberta", async () => {
    const resultado = await useFichaStore.getState().salvarFichaAtual();

    expect(resultado).toBeNull();
    expect(salvarFichaMock).not.toHaveBeenCalled();
    expect(useFichaStore.getState().erro).toContain("Nenhuma ficha aberta");
  });
});

describe("fichaStore — migração de ficha antiga", () => {
  it("carrega a ficha sem a marca já com as prontas da classe e grava a migração", async () => {
    const antiga = { ...fichaBase(), classe: "combatente" as const, habilidades: [] };
    expect(antiga.habilidadesDeClasseSincronizadas).toBeUndefined();

    obterFichaPorIdMock.mockResolvedValueOnce(antiga);
    salvarFichaMock.mockImplementation(async (ficha: Ficha) => ficha);

    const carregada = await useFichaStore.getState().carregarFicha("ficha-teste");

    expect(carregada?.habilidades.map((item) => item.id)).toEqual(["classe:ataque_especial"]);
    expect(carregada?.habilidadesDeClasseSincronizadas).toBe(true);
    expect(salvarFichaMock).toHaveBeenCalledTimes(1);
    expect(salvarFichaMock.mock.calls[0]?.[0]).toMatchObject({
      habilidadesDeClasseSincronizadas: true,
    });
    expect(useFichaStore.getState().salva).toBe(true);
  });

  it("não mexe de novo em ficha já migrada", async () => {
    const migrada = {
      ...fichaBase(),
      habilidades: [],
      habilidadesDeClasseSincronizadas: true,
    };

    obterFichaPorIdMock.mockResolvedValueOnce(migrada);
    const carregada = await useFichaStore.getState().carregarFicha("ficha-teste");

    expect(carregada?.habilidades).toEqual([]);
    expect(salvarFichaMock).not.toHaveBeenCalled();
  });

  it("segue com a ficha migrada em memória quando a gravação falha", async () => {
    const antiga = { ...fichaBase(), habilidades: [] };
    obterFichaPorIdMock.mockResolvedValueOnce(antiga);
    salvarFichaMock.mockRejectedValueOnce(new Error("IndexedDB indisponível"));

    const carregada = await useFichaStore.getState().carregarFicha("ficha-teste");

    expect(carregada?.habilidades.map((item) => item.id)).toEqual(["classe:ataque_especial"]);
    expect(useFichaStore.getState().salva).toBe(false);
    expect(useFichaStore.getState().erro).toBeNull();
  });
});
