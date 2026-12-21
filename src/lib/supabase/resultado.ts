import type { User } from "@supabase/supabase-js";

import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

export type ResultadoSupabase<T> =
  | { ok: true; dados: T }
  | { ok: false; erro: string };

export type ClienteSupabaseNavegador = ReturnType<typeof criarClienteSupabaseNavegador>;

export async function executarComUsuario<T>(
  operacao: (cliente: ClienteSupabaseNavegador, usuario: User) => Promise<T>
): Promise<ResultadoSupabase<T>> {
  if (!supabaseEstaConfigurado()) {
    return {
      ok: false,
      erro: "O Supabase não está configurado neste ambiente. Configure as variáveis públicas para continuar.",
    };
  }

  try {
    const cliente = criarClienteSupabaseNavegador();
    const { data, error } = await cliente.auth.getUser();
    if (error || !data.user) {
      return { ok: false, erro: "É necessário estar autenticado para realizar esta operação." };
    }

    const dados = await operacao(cliente, data.user);
    return { ok: true, dados };
  } catch (causa) {
    return {
      ok: false,
      erro: causa instanceof Error ? causa.message : "Não foi possível concluir a operação no Supabase.",
    };
  }
}

export function erroDeResposta(causa: { message?: string } | null, padrao: string): string {
  return causa?.message || padrao;
}
