import type { User } from "@supabase/supabase-js";

import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

export type ResultadoSupabase<T> =
  | { ok: true; dados: T }
  | { ok: false; erro: string };

export type ClienteSupabaseNavegador = ReturnType<typeof criarClienteSupabaseNavegador>;

/** Mensagem única para sessão ausente/vencida — sempre aponta o caminho de volta. */
export const MENSAGEM_SESSAO_EXPIRADA =
  "Sua sessão não está ativa. Entre novamente em /login para continuar.";

/** Erro do PostgREST/supabase-js com os campos que realmente usamos. */
type CausaSupabase = {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
  status?: number;
};

/**
 * Traduções de códigos do Postgres/PostgREST que aparecem com frequência no
 * fluxo de campanhas. Sempre em PT-BR e sem esconder a mensagem original.
 */
const MENSAGENS_POR_CODIGO: Record<string, string> = {
  "42501":
    "O banco recusou esta ação por permissão (RLS). Se a sua sessão estiver antiga, entre novamente em /login e repita a ação.",
  "23503":
    "O registro referenciado ainda não existe na nuvem. Sincronize a ficha antes de vinculá-la à campanha.",
  "23505": "Este registro já existe na nuvem.",
  "23514": "Algum valor não atende às regras do banco. Revise o formulário e tente novamente.",
  "22P02": "Algum identificador enviado é inválido. Atualize a página e tente novamente.",
  "42P01": "A estrutura esperada não existe no banco. Rode as migrações e tente novamente.",
  "PGRST301": MENSAGEM_SESSAO_EXPIRADA,
  "PGRST302": MENSAGEM_SESSAO_EXPIRADA,
};

const PADROES_DE_SESSAO =
  /jwt|token|session|sess[aã]o|refresh|expired|expirad|not authenticated|sem autentica/i;

function ehSessaoExpirada(causa: CausaSupabase): boolean {
  if (causa.status === 401) return true;
  const texto = `${causa.message ?? ""} ${causa.details ?? ""}`;
  return PADROES_DE_SESSAO.test(texto);
}

/**
 * Converte um erro do Supabase em texto legível em PT-BR.
 *
 * - sessão expirada/ausente → mensagem única com `/login`;
 * - códigos conhecidos (`42501`, `23503`, `23505`…) → explicação em PT-BR;
 * - qualquer outro erro → mantém a mensagem original (e o código), para nada
 *   ser engolido silenciosamente.
 */
export function erroDeResposta(causa: CausaSupabase | null, padrao: string): string {
  if (!causa) return padrao;

  if (ehSessaoExpirada(causa)) return MENSAGEM_SESSAO_EXPIRADA;

  const mensagem = causa.message?.trim();
  const traduzida = causa.code ? MENSAGENS_POR_CODIGO[causa.code] : undefined;

  if (traduzida) {
    if (mensagem && mensagem !== traduzida) return `${traduzida} Detalhe técnico: ${mensagem}`;
    return traduzida;
  }

  if (mensagem) return causa.code ? `${mensagem} (código ${causa.code})` : mensagem;
  return causa.code ? `${padrao} (código ${causa.code})` : padrao;
}

/**
 * Executa uma operação que exige sessão ativa.
 *
 * Confirma o usuário com `auth.getUser()` (valida o JWT direto no servidor do
 * Supabase) antes de entregar o cliente para a operação — nenhuma requisição é
 * enviada com `auth.uid()` nulo.
 */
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
      return { ok: false, erro: erroDeResposta(error, MENSAGEM_SESSAO_EXPIRADA) };
    }

    const dados = await operacao(cliente, data.user);
    return { ok: true, dados };
  } catch (causa) {
    if (causa instanceof Error) return { ok: false, erro: causa.message };
    return { ok: false, erro: erroDeResposta(causa as CausaSupabase, "Não foi possível concluir a operação no Supabase.") };
  }
}
