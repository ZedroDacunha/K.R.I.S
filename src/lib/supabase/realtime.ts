import type { RealtimeChannel, RealtimePresenceState } from "@supabase/supabase-js";

import { montarTopicoCampanha } from "@/lib/escudo/logica";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import type { StatusConexao } from "@/store/sessaoStore";

export interface OpcoesCanalCampanha {
  campanhaId: string;
  usuarioId: string;
  aoAtualizarSessao?: (payload: unknown) => void;
  aoReceberRolagem?: (payload: unknown) => void;
  aoAtualizarPresenca?: (presentes: RealtimePresenceState) => void;
  aoBroadcast?: (payload: unknown) => void;
  aoMudarStatus?: (status: StatusConexao) => void;
}

export interface CanalCampanha {
  enviarBroadcastPublico: (payload: Record<string, unknown>) => Promise<boolean>;
  atualizarPresenca: (presenca?: Record<string, unknown>) => Promise<boolean>;
  encerrar: () => Promise<void>;
}

export function inscreverCanalCampanha(opcoes: OpcoesCanalCampanha): CanalCampanha | null {
  if (!supabaseEstaConfigurado()) {
    opcoes.aoMudarStatus?.("erro");
    return null;
  }

  let cliente;
  try {
    cliente = criarClienteSupabaseNavegador();
  } catch {
    opcoes.aoMudarStatus?.("erro");
    return null;
  }

  let topico: string;
  try {
    topico = montarTopicoCampanha(opcoes.campanhaId);
  } catch {
    opcoes.aoMudarStatus?.("erro");
    return null;
  }

  const canal: RealtimeChannel = cliente.channel(topico, {
    config: { private: true, presence: { key: opcoes.usuarioId } },
  });

  canal
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "sessoes_escudo",
      filter: `campanha_id=eq.${opcoes.campanhaId}`,
    }, (payload) => opcoes.aoAtualizarSessao?.(payload))
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "rolagens_sessao",
      filter: `campanha_id=eq.${opcoes.campanhaId}`,
    }, (payload) => opcoes.aoReceberRolagem?.(payload))
    .on("postgres_changes", {
      event: "DELETE",
      schema: "public",
      table: "rolagens_sessao",
      filter: `campanha_id=eq.${opcoes.campanhaId}`,
    }, (payload) => opcoes.aoReceberRolagem?.(payload))
    .on("presence", { event: "sync" }, () => {
      opcoes.aoAtualizarPresenca?.(canal.presenceState());
    })
    .on("broadcast", { event: "evento-publico" }, ({ payload }) => {
      opcoes.aoBroadcast?.(payload);
    })
    .subscribe((estado) => {
      const mapa: Record<string, StatusConexao> = {
        SUBSCRIBED: "conectado",
        CHANNEL_ERROR: "erro",
        TIMED_OUT: "erro",
        CLOSED: "desconectado",
      };
      opcoes.aoMudarStatus?.(mapa[estado] ?? "conectando");
    });

  return {
    async enviarBroadcastPublico(payload) {
      const resposta = await canal.send({ type: "broadcast", event: "evento-publico", payload });
      return resposta === "ok";
    },
    async atualizarPresenca(presenca = {}) {
      const resposta = await canal.track({ ...presenca, userId: opcoes.usuarioId });
      return resposta === "ok";
    },
    async encerrar() {
      try {
        await cliente.removeChannel(canal);
      } finally {
        opcoes.aoMudarStatus?.("desconectado");
      }
    },
  };
}
