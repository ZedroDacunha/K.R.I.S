/**
 * `GET /auth/callback` — troca o `code` do link de confirmação/recovery por uma
 * sessão.
 *
 * Dois cuidados que evitam a "tela preta" depois de confirmar o e-mail:
 *
 * 1. a resposta é **sempre** um `NextResponse.redirect(...)` criado com a
 *    origem real da requisição (`x-forwarded-host`/`x-forwarded-proto` no
 *    Vercel), nunca com `localhost` fixo;
 * 2. os cookies que o `@supabase/ssr` gravou durante
 *    `exchangeCodeForSession` são anexados **nessa** resposta de redirect. Se
 *    dependessem só do `cookies()` do `next/headers`, o redirect sairia sem
 *    eles e a navegação seguinte cairia de novo em `/login`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { NextResponse, type NextRequest } from "next/server";

import { normalizarDestinoSeguro } from "@/lib/auth/destinoSeguro";
import { criarClienteSupabaseServidor } from "@/lib/supabase/server";
import type { CookieDeSessao } from "@/lib/supabase/server";

/** Origem pública da requisição, respeitando o proxy da Vercel. */
function obterOrigemRequisicao(request: NextRequest): URL {
  const hostEncaminhado = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const protocoloEncaminhado = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const urlRequisicao = new URL(request.url);
  const host = hostEncaminhado || request.headers.get("host") || urlRequisicao.host;
  const protocoloInformado = (protocoloEncaminhado || urlRequisicao.protocol.replace(":", "")).replace(/:$/, "");
  const protocolo = protocoloInformado === "https" ? "https" : "http";

  let origem = new URL(`${protocolo}://${host}`);
  if (
    process.env.NODE_ENV === "production" &&
    ["localhost", "127.0.0.1", "::1"].includes(origem.hostname)
  ) {
    const origemConfigurada = process.env.NEXT_PUBLIC_APP_URL;
    if (origemConfigurada) origem = new URL(origemConfigurada);
  }
  return origem;
}

export async function GET(request: NextRequest) {
  const codigo = request.nextUrl.searchParams.get("code");
  const solicitado = request.nextUrl.searchParams.get("next");
  const destino = normalizarDestinoSeguro(solicitado);
  const origem = obterOrigemRequisicao(request);

  const cookiesDeSessao: CookieDeSessao[] = [];

  /** Monta o redirect final já com os cookies de sessão anexados. */
  const redirecionar = (caminho: string): NextResponse => {
    const resposta = NextResponse.redirect(new URL(caminho, origem));
    // Impede que um proxy/CDN sirva a página protegida em cache sem sessão.
    resposta.headers.set("Cache-Control", "no-store");
    for (const cookie of cookiesDeSessao) {
      resposta.cookies.set(cookie.name, cookie.value, cookie.options);
    }
    return resposta;
  };

  if (codigo) {
    try {
      const supabase = await criarClienteSupabaseServidor({
        aoDefinirCookies: (definidos) => {
          cookiesDeSessao.length = 0;
          cookiesDeSessao.push(...definidos);
        },
      });
      const { error } = await supabase.auth.exchangeCodeForSession(codigo);
      if (!error) return redirecionar(destino);
    } catch {
      // Supabase ausente ou falha de rede: cai no aviso de confirmação abaixo.
    }
  }

  const urlLogin = new URL("/login", origem);
  urlLogin.searchParams.set("erro", "confirmacao");
  const respostaErro = NextResponse.redirect(urlLogin);
  respostaErro.headers.set("Cache-Control", "no-store");
  for (const cookie of cookiesDeSessao) {
    respostaErro.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  return respostaErro;
}
