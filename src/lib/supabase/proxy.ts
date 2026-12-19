import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROTAS_PUBLICAS = ["/login", "/cadastro", "/auth/callback"];

function copiarCookies(origem: NextResponse, destino: NextResponse) {
  origem.cookies.getAll().forEach((cookie) => destino.cookies.set(cookie));
  for (const nome of ["cache-control", "expires", "pragma"]) {
    const valor = origem.headers.get(nome);
    if (valor) destino.headers.set(nome, valor);
  }
}

export async function atualizarSessao(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const caminho = request.nextUrl.pathname;
  const rotaPublica = ROTAS_PUBLICAS.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`));

  // Sem credenciais, o app falha fechado: somente as telas de autenticação ficam acessíveis.
  if (!url || !chave) {
    if (rotaPublica) return NextResponse.next({ request });
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.searchParams.set("erro", "configuracao");
    return NextResponse.redirect(destino);
  }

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

  // getClaims valida a assinatura do JWT; não confiar em getSession() no servidor.
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims);

  if (!autenticado && !rotaPublica) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.searchParams.set("next", `${caminho}${request.nextUrl.search}`);
    const redirecionamento = NextResponse.redirect(destino);
    copiarCookies(resposta, redirecionamento);
    return redirecionamento;
  }

  if (autenticado && (caminho === "/login" || caminho === "/cadastro")) {
    const solicitado = request.nextUrl.searchParams.get("next");
    const seguro = solicitado?.startsWith("/") && !solicitado.startsWith("//") ? solicitado : "/";
    const destino = new URL(seguro, request.url);
    const redirecionamento = NextResponse.redirect(destino);
    copiarCookies(resposta, redirecionamento);
    return redirecionamento;
  }

  return resposta;
}
