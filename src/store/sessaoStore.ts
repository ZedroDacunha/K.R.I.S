import { create } from "zustand";

import type { Ameaca, RolagemSessao, SessaoEscudo } from "@/schemas/escudo";

export type StatusConexao = "desconectado" | "conectando" | "conectado" | "erro";

export interface PresencaSessao {
  userId: string;
  [chave: string]: unknown;
}

export interface EstadoSessao {
  campanhaIdAtiva: string | null;
  sessaoEscudo: SessaoEscudo | null;
  ameacas: Ameaca[];
  rolagens: RolagemSessao[];
  presentes: PresencaSessao[];
  statusConexao: StatusConexao;
  erro: string | null;
  definirCampanhaAtiva: (campanhaId: string | null) => void;
  definirSessaoEscudo: (sessao: SessaoEscudo | null) => void;
  definirAmeacas: (ameacas: Ameaca[]) => void;
  upsertAmeaca: (ameaca: Ameaca) => void;
  removerAmeaca: (ameacaId: string) => void;
  definirRolagens: (rolagens: RolagemSessao[]) => void;
  adicionarRolagem: (rolagem: RolagemSessao) => void;
  removerRolagem: (rolagemId: string) => void;
  definirPresentes: (presentes: PresencaSessao[]) => void;
  definirStatusConexao: (status: StatusConexao, erro?: string | null) => void;
  limparSessao: () => void;
}

const LIMITE_ROLAGENS_SESSAO = 100;

function ordenarRolagens(rolagens: RolagemSessao[]): RolagemSessao[] {
  const unicas = new Map<string, RolagemSessao>();
  for (const rolagem of rolagens) {
    if (!unicas.has(rolagem.id)) unicas.set(rolagem.id, rolagem);
  }
  return [...unicas.values()]
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .slice(0, LIMITE_ROLAGENS_SESSAO);
}

export const useSessaoStore = create<EstadoSessao>()((set) => ({
  campanhaIdAtiva: null,
  sessaoEscudo: null,
  ameacas: [],
  rolagens: [],
  presentes: [],
  statusConexao: "desconectado",
  erro: null,

  definirCampanhaAtiva(campanhaId) {
    set({ campanhaIdAtiva: campanhaId });
  },

  definirSessaoEscudo(sessaoEscudo) {
    set({ sessaoEscudo });
  },

  definirAmeacas(ameacas) {
    set({ ameacas: [...ameacas] });
  },

  upsertAmeaca(ameaca) {
    set((estado) => ({
      ameacas: [
        ameaca,
        ...estado.ameacas.filter((item) => item.id !== ameaca.id),
      ],
    }));
  },

  removerAmeaca(ameacaId) {
    set((estado) => ({ ameacas: estado.ameacas.filter((item) => item.id !== ameacaId) }));
  },

  definirRolagens(rolagens) {
    set({ rolagens: ordenarRolagens(rolagens) });
  },

  adicionarRolagem(rolagem) {
    set((estado) => ({
      rolagens: ordenarRolagens([rolagem, ...estado.rolagens]),
    }));
  },

  removerRolagem(rolagemId) {
    set((estado) => ({ rolagens: estado.rolagens.filter((item) => item.id !== rolagemId) }));
  },

  definirPresentes(presentes) {
    set({ presentes: [...presentes] });
  },

  definirStatusConexao(statusConexao, erro = null) {
    set({ statusConexao, erro });
  },

  limparSessao() {
    set({
      campanhaIdAtiva: null,
      sessaoEscudo: null,
      ameacas: [],
      rolagens: [],
      presentes: [],
      statusConexao: "desconectado",
      erro: null,
    });
  },
}));
