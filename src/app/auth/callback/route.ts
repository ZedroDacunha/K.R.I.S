import { NextResponse, type NextRequest } from "next/server";
import { criarClienteSupabaseServidor } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const codigo = request.nextUrl.searchParams.get("code");
  const solicitado = request.nextUrl.searchParams.get("next");
  const destino = solicitado?.startsWith("/") && !solicitado.startsWith("//") ? solicitado : "/";
  if (codigo) {
    const supabase = await criarClienteSupabaseServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL(destino, request.url));
  }
  const urlLogin = new URL("/login", request.url);
  urlLogin.searchParams.set("erro", "confirmacao");
  return NextResponse.redirect(urlLogin);
}
