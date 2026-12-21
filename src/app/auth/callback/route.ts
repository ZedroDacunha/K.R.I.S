import { NextResponse, type NextRequest } from "next/server";
import { criarClienteSupabaseServidor } from "@/lib/supabase/server";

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
  const destino = solicitado?.startsWith("/") && !solicitado.startsWith("//") ? solicitado : "/";
  const origem = obterOrigemRequisicao(request);

  if (codigo) {
    const supabase = await criarClienteSupabaseServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL(destino, origem));
  }
  const urlLogin = new URL("/login", origem);
  urlLogin.searchParams.set("erro", "confirmacao");
  return NextResponse.redirect(urlLogin);
}
