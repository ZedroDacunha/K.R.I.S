import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

export type ResultadoFichaCompartilhada =
  | { ok: true; dados: unknown }
  | { ok: false; erro: string };

/** Lê uma ficha somente pela RPC pública de token; nunca consulta agentes como anônimo. */
export async function obterFichaCompartilhadaPorToken(token: string): Promise<ResultadoFichaCompartilhada> {
  if (!token.trim()) return { ok: false, erro: "Informe um token de compartilhamento válido." };
  if (!supabaseEstaConfigurado()) {
    return { ok: false, erro: "O Supabase não está configurado neste ambiente." };
  }

  try {
    const cliente = criarClienteSupabaseNavegador();
    const { data, error } = await cliente.rpc("obter_ficha_por_token", { p_token: token.trim() });
    if (error) return { ok: false, erro: "Não foi possível validar o link compartilhado. Verifique sua conexão e tente novamente." };
    const linha = Array.isArray(data) ? data[0] : data;
    if (!linha || typeof linha !== "object" || !("dados" in linha)) {
      return { ok: false, erro: "Este link de compartilhamento é inválido ou foi revogado." };
    }
    return { ok: true, dados: (linha as { dados: unknown }).dados };
  } catch {
    return { ok: false, erro: "Não foi possível acessar o link compartilhado. Verifique sua conexão." };
  }
}
