/**
 * Proxy (antigo `middleware`) do Next 16 — fica em `src/proxy.ts`, no mesmo
 * nível de `src/app/`, para o Next carregá-lo. Ele só renova a sessão do
 * Supabase e protege as rotas privadas; a lógica vive em
 * `src/lib/supabase/proxy.ts`.
 *
 * O `matcher` ignora tudo o que é asset ou metadado público. Sem essas
 * exclusões, `/manifest.webmanifest` e `/robots.txt` caíam na regra de "sem
 * sessão → /login" e voltavam HTML de login no lugar do arquivo pedido.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { NextRequest } from "next/server";

import { atualizarSessao } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|_next/data|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|webmanifest)$).*)",
  ],
};
