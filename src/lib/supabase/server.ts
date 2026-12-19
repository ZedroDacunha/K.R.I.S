import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function criarClienteSupabaseServidor() {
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
        try {
          cookiesParaDefinir.forEach(({ name, value, options }) => armazenamentoCookies.set(name, value, options));
        } catch {
          // Server Components não podem gravar cookies; o proxy atualiza a sessão.
        }
      },
    },
  });
}
