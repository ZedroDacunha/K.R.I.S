import { beforeEach, describe, expect, it } from "vitest";

import { useSessaoStore } from "@/store/sessaoStore";
import type { Ameaca, RolagemSessao } from "@/schemas/escudo";

const campanhaId = "11111111-1111-4111-8111-111111111111";
const usuarioId = "22222222-2222-4222-8222-222222222222";

function criarRolagem(id: string, criadoEm: string): RolagemSessao {
  return {
    id,
    campanhaId,
    usuarioId,
    agenteId: null,
    titulo: `Rolagem ${id}`,
    resultado: {
      tipo: "expressao",
      id: `resultado-${id}`,
      criadoEm,
      titulo: `Rolagem ${id}`,
      total: 10,
    } as RolagemSessao["resultado"],
    ocultaMestre: false,
    criadoEm,
  };
}

function criarAmeaca(id: string): Ameaca {
  return {
    id,
    campanhaId,
    donoId: usuarioId,
    dados: {
      nome: `Ameaça ${id}`,
      descricao: "",
      pvAtual: 5,
      pvMax: 5,
      defesa: 10,
      deslocamento: 6,
      notas: "",
      ataques: [],
    },
    visivelJogadores: false,
    criadoEm: "2026-12-21T10:00:00.000Z",
    atualizadoEm: "2026-12-21T10:00:00.000Z",
  };
}

beforeEach(() => {
  useSessaoStore.getState().limparSessao();
});

describe("sessaoStore — histórico de rolagens ao vivo", () => {
  it("deduplica rolagens pelo id e mantém a mais recente no topo", () => {
    const estado = useSessaoStore.getState();
    estado.adicionarRolagem(criarRolagem("antiga", "2026-12-21T10:00:00.000Z"));
    estado.adicionarRolagem(criarRolagem("recente", "2026-12-21T11:00:00.000Z"));
    estado.adicionarRolagem(criarRolagem("antiga", "2026-12-21T09:00:00.000Z"));

    const rolagens = useSessaoStore.getState().rolagens;
    expect(rolagens.map((item) => item.id)).toEqual(["recente", "antiga"]);
    expect(rolagens).toHaveLength(2);
  });

  it("respeita o teto de 100 rolagens", () => {
    const adicionar = useSessaoStore.getState().adicionarRolagem;
    for (let indice = 0; indice < 105; indice += 1) {
      adicionar(criarRolagem(
        `rolagem-${indice}`,
        new Date(Date.UTC(2026, 11, 21, 0, indice)).toISOString()
      ));
    }

    const rolagens = useSessaoStore.getState().rolagens;
    expect(rolagens).toHaveLength(100);
    expect(rolagens[0].id).toBe("rolagem-104");
    expect(rolagens[99].id).toBe("rolagem-5");
  });
});

describe("sessaoStore — ameaças", () => {
  it("insere ou substitui uma ameaça pelo mesmo id e permite removê-la", () => {
    const estado = useSessaoStore.getState();
    estado.upsertAmeaca(criarAmeaca("ameaca-1"));
    estado.upsertAmeaca({ ...criarAmeaca("ameaca-1"), dados: { ...criarAmeaca("ameaca-1").dados, nome: "Nome Atualizado" } });
    estado.upsertAmeaca(criarAmeaca("ameaca-2"));

    expect(useSessaoStore.getState().ameacas).toHaveLength(2);
    expect(useSessaoStore.getState().ameacas[1].dados.nome).toBe("Nome Atualizado");

    useSessaoStore.getState().removerAmeaca("ameaca-2");
    expect(useSessaoStore.getState().ameacas.map((item) => item.id)).toEqual(["ameaca-1"]);
  });
});

describe("sessaoStore — limpeza", () => {
  it("limpa a sessão e redefine estado, conexão, presença e erro", () => {
    const estado = useSessaoStore.getState();
    estado.definirCampanhaAtiva(campanhaId);
    estado.definirAmeacas([criarAmeaca("ameaca-1")]);
    estado.adicionarRolagem(criarRolagem("rolagem-1", "2026-12-21T11:00:00.000Z"));
    estado.definirPresentes([{ userId: usuarioId }]);
    estado.definirStatusConexao("erro", "Falha de conexão");
    estado.limparSessao();

    expect(useSessaoStore.getState()).toMatchObject({
      campanhaIdAtiva: null,
      sessaoEscudo: null,
      ameacas: [],
      rolagens: [],
      presentes: [],
      statusConexao: "desconectado",
      erro: null,
    });
  });
});
