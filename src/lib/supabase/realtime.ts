import type { RealtimeChannel, RealtimePresenceState } from "@supabase/supabase-js";

import { montarTopicoCampanha } from "@/lib/escudo/logica";
import {
  criarPayloadAmeacaOculta,
  EVENTO_BROADCAST_AMEACA_OCULTA,
  lerPayloadAmeacaOculta,
} from "@/lib/escudo/realtimeHandlers";
import { executarComUsuario } from "@/lib/supabase/resultado";
import type { ResultadoSupabase } from "@/lib/supabase/resultado";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import type { StatusConexao } from "@/store/sessaoStore";

export type StatusConexaoRealtime = StatusConexao;

export interface OpcoesCanalCampanha {
  campanhaId: string;
  usuarioId: string;
  aoAtualizarSessao?: (payload: unknown) => void;
  aoReceberRolagem?: (payload: unknown) => void;
  aoAtualizarPresenca?: (presentes: RealtimePresenceState) => void;
  aoBroadcast?: (payload: unknown) => void;
  aoMudarStatus?: (status: StatusConexao) => void;
  aoAtualizarAmeaca?: (evento: "INSERT" | "UPDATE" | "DELETE", registro: Record<string, unknown>) => void;
  aoAtualizarAgente?: (registro: Record<string, unknown>) => void;
  aoOcultarAmeaca?: (ameacaId: string) => void;
}

export interface CanalCampanha {
  enviarBroadcastPublico: (payload: Record<string, unknown>) => Promise<boolean>;
  notificarAmeacaOculta: (ameacaId: string) => void;
  atualizarPresenca: (presenca?: Record<string, unknown>) => Promise<boolean>;
  encerrar: () => Promise<void>;
}

export async function inscreverCanalCampanha(
  opcoes: OpcoesCanalCampanha
): Promise<ResultadoSupabase<CanalCampanha>> {
  let topico: string;
  try {
    topico = montarTopicoCampanha(opcoes.campanhaId);
  } catch (causa) {
    opcoes.aoMudarStatus?.("erro");
    return {
      ok: false,
      erro: causa instanceof Error ? causa.message : "O identificador da campanha é inválido.",
    };
  }

  return executarComUsuario(async (cliente, usuario) => {
    if (usuario.id !== opcoes.usuarioId) {
      throw new Error("O usuário informado não corresponde à sessão autenticada.");
    }

    const canal: RealtimeChannel = cliente.channel(topico, {
      config: { private: true, presence: { key: opcoes.usuarioId } },
    });
    let canalPronto = false;
    const avisosPendentes: string[] = [];
    const enviarAvisoOculto = (ameacaId: string) => {
      const payload = criarPayloadAmeacaOculta(ameacaId);
      if (!payload) return;
      void canal.send({ type: "broadcast", event: EVENTO_BROADCAST_AMEACA_OCULTA, payload });
    };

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
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "ameacas",
        filter: `campanha_id=eq.${opcoes.campanhaId}`,
      }, (payload) => {
        const evento = payload.eventType;
        if (evento !== "INSERT" && evento !== "UPDATE" && evento !== "DELETE") return;
        const registro = evento === "DELETE" ? payload.old : payload.new;
        if (registro && typeof registro === "object") {
          opcoes.aoAtualizarAmeaca?.(evento, registro as Record<string, unknown>);
        }
      })
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "agentes",
      }, (payload) => {
        if (payload.new && typeof payload.new === "object") {
          opcoes.aoAtualizarAgente?.(payload.new as Record<string, unknown>);
        }
      })
      .on("broadcast", { event: EVENTO_BROADCAST_AMEACA_OCULTA }, ({ payload }) => {
        const ameacaId = lerPayloadAmeacaOculta(payload);
        if (ameacaId) opcoes.aoOcultarAmeaca?.(ameacaId);
      })
      .on("presence", { event: "sync" }, () => {
        opcoes.aoAtualizarPresenca?.(canal.presenceState());
      })
      .on("broadcast", { event: "evento-publico" }, ({ payload }) => {
        opcoes.aoBroadcast?.(payload);
      })
      .subscribe((estado) => {
        canalPronto = estado === "SUBSCRIBED";
        if (canalPronto && avisosPendentes.length > 0) {
          for (const ameacaId of avisosPendentes.splice(0)) enviarAvisoOculto(ameacaId);
        }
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
      notificarAmeacaOculta(ameacaId) {
        if (!criarPayloadAmeacaOculta(ameacaId)) return;
        if (!canalPronto) { avisosPendentes.push(ameacaId); return; }
        enviarAvisoOculto(ameacaId);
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
  });
}

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function inscreverAgenteRealtime(
  agenteId: string,
  aoAtualizar: (registro: Record<string, unknown>) => void,
  aoMudarStatus?: (status: StatusConexaoRealtime) => void
): { encerrar: () => void } {
  if (!supabaseEstaConfigurado() || !UUID_VALIDO.test(agenteId)) {
    aoMudarStatus?.("desconectado");
    return { encerrar: () => undefined };
  }

  let canalAtual: RealtimeChannel | null = null;
  let clienteAtual: ReturnType<typeof criarClienteSupabaseNavegador> | null = null;
  let encerrado = false;

  void (async () => {
    const resultado = await executarComUsuario(async (cliente) => {
      if (encerrado) return;
      clienteAtual = cliente;
      const canal = cliente.channel(`agente-live:${agenteId}`);
      canal.on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "agentes",
        filter: `id=eq.${agenteId}`,
      }, (payload) => {
        if (!encerrado && payload.new && typeof payload.new === "object") {
          aoAtualizar(payload.new as Record<string, unknown>);
        }
      }).subscribe((estado) => {
        const mapa: Record<string, StatusConexaoRealtime> = {
          SUBSCRIBED: "conectado",
          CHANNEL_ERROR: "erro",
          TIMED_OUT: "erro",
          CLOSED: "desconectado",
        };
        aoMudarStatus?.(mapa[estado] ?? "conectando");
      });
      canalAtual = canal;
      if (encerrado) await cliente.removeChannel(canal);
    });
    if (!resultado.ok && !encerrado) {
      aoMudarStatus?.("erro");
    }
  })().catch(() => {
    if (!encerrado) aoMudarStatus?.("erro");
  });

  return {
    encerrar() {
      encerrado = true;
      const canal = canalAtual;
      canalAtual = null;
      if (canal && clienteAtual) void clienteAtual.removeChannel(canal);
    },
  };
}
