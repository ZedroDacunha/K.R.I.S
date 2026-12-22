import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { normalizarDestinoSeguro } from "@/lib/auth/destinoSeguro";

/**
 * Rotas que qualquer pessoa (sem sessão) precisa alcançar.
 *
 * `/redefinir-senha` entra aqui porque o link de recuperação abre a página
 * antes de a sessão de recovery existir: sem isso, o proxy mandava de volta
 * para `/login` e a troca de senha nunca acontecia.
 */
const ROTAS_PUBLICAS = [
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/redefinir-senha",
  "/auth/callback",
];

/** Rotas de entrada do fluxo de auth: quem já tem sessão não fica nelas. */
const ROTAS_DE_ENTRADA = ["/login", "/cadastro", "/recuperar-senha"];

function copiarCookies(origem: NextResponse, destino: NextResponse) {
  origem.cookies.getAll().forEach((cookie) => destino.cookies.set(cookie));
  for (const nome of ["cache-control", "expires", "pragma"]) {
    const valor = origem.headers.get(nome);
    if (valor) destino.headers.set(nome, valor);
  }
}

function ehRotaPublica(caminho: string): boolean {
  return ROTAS_PUBLICAS.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`));
}

export async function atualizarSessao(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const caminho = request.nextUrl.pathname;
  const rotaPublica = ehRotaPublica(caminho);

  if (!url || !chave) {
    if (rotaPublica) return NextResponse.next({ request });
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.searchParams.set("erro", "configuracao");
    return NextResponse.redirect(destino);
  }

  // Resposta base: `NextResponse.next({ request })` com a requisição já
  // atualizada pelos cookies do Supabase, para os Server Components lerem a
  // sessão na mesma requisição (RSC incluído).
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaDefinir, cabecalhos) {
        cookiesParaDefinir.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        cookiesParaDefinir.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        Object.entries(cabecalhos).forEach(([nome, valor]) => resposta.headers.set(nome, valor));
      },
    },
  });

  // `getClaims()` valida o JWT no servidor (nunca `getSession()` no servidor).
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims);

  if (!autenticado && !rotaPublica) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.searchParams.set("next", `${caminho}${request.nextUrl.search}`);
    const redirecionamento = NextResponse.redirect(destino);
    redirecionamento.headers.set("Cache-Control", "no-store");
    copiarCookies(resposta, redirecionamento);
    return redirecionamento;
  }

  if (autenticado && ROTAS_DE_ENTRADA.includes(caminho)) {
    // Destino padrão `/agentes`: voltar para `/` ou para a própria `/login`
    // deixava o usuário num vaivém de redirects (e num shell vazio).
    const destino = new URL(normalizarDestinoSeguro(request.nextUrl.searchParams.get("next")), request.url);
    const redirecionamento = NextResponse.redirect(destino);
    redirecionamento.headers.set("Cache-Control", "no-store");
    copiarCookies(resposta, redirecionamento);
    return redirecionamento;
  }

  return resposta;
}
