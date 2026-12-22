import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Cookie de sessão que o Supabase pediu para gravar. */
export interface CookieDeSessao {
  name: string;
  value: string;
  options?: CookieOptions;
}

export interface OpcoesClienteServidor {
  /**
   * Recebe cada cookie que o Supabase grava (login, refresh, troca de código).
   *
   * Usado no `GET /auth/callback`: ali a resposta final é um
   * `NextResponse.redirect(...)` criado depois da troca de código, e os
   * cookies precisam ser anexados **nessa** resposta — sem isso a sessão não
   * chega ao navegador e a próxima navegação volta para `/login`.
   */
  aoDefinirCookies?: (cookies: readonly CookieDeSessao[]) => void;
}

export async function criarClienteSupabaseServidor(opcoes: OpcoesClienteServidor = {}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) {
    throw new Error("Supabase não configurado. Preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }
  const armazenamentoCookies = await cookies();
  return createServerClient(url, chave, {
    cookies: {
      getAll() {
        return armazenamentoCookies.getAll();
      },
      setAll(cookiesParaDefinir) {
        // Entrega ao chamador (ex.: `/auth/callback`) antes de qualquer coisa:
        // a resposta redirecionada é quem precisa carregar esses cookies.
        opcoes.aoDefinirCookies?.(
          cookiesParaDefinir.map(({ name, value, options }) => ({ name, value, options }))
        );

        try {
          cookiesParaDefinir.forEach(({ name, value, options }) => armazenamentoCookies.set(name, value, options));
        } catch {
          // Server Components não podem gravar cookies; o proxy atualiza a sessão.
        }
      },
    },
  });
}
