/**
 * Destino de redirecionamento pós-autenticação.
 *
 * O parâmetro `next` chega em `/login?next=...` vindo do proxy (`src/proxy.ts`)
 * quando a pessoa tentou abrir uma rota protegida sem sessão. Ele **nunca**
 * pode virar um redirect aberto, então aqui só passa caminho relativo interno:
 *
 * - precisa começar com `/`;
 * - `//host` e `/\host` são rejeitados (o navegador os trata como URL externa);
 * - qualquer barra invertida, caractere de controle, esquema (`https:`) ou
 *   `://` no meio é rejeitado;
 * - rotas do próprio fluxo de autenticação viram o padrão, senão o usuário
 *   acabaria de entrar e cairia de novo em `/login` (laço de redirect que
 *   termina em tela vazia).
 *
 * Módulo puro: nenhuma dependência de React, Next ou Supabase, para poder ser
 * usado no cliente, no servidor e nos testes.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Destino padrão quando nada seguro foi informado. */
export const DESTINO_AUTH_PADRAO = "/agentes";

/** Rotas do fluxo de autenticação: nunca são destino de pós-login. */
const ROTAS_DE_AUTH: readonly string[] = [
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/redefinir-senha",
  "/auth",
];

/**
 * Normaliza o destino informado em `?next=`.
 *
 * @param bruto valor cru vindo da URL (pode ser `null`/vazio).
 * @param padrao destino de fallback (padrão: `/agentes`).
 */
export function normalizarDestinoSeguro(
  bruto: string | null | undefined,
  padrao: string = DESTINO_AUTH_PADRAO
): string {
  if (typeof bruto !== "string") return padrao;

  const candidato = bruto.trim();
  if (candidato.length === 0) return padrao;

  // Só caminho absoluto interno: `/algo`.
  if (!candidato.startsWith("/")) return padrao;

  // Protocolo-relativo (`//evil.com`) e a variante com barra invertida, que
  // alguns navegadores normalizam para `//evil.com`.
  if (candidato.startsWith("//") || candidato.startsWith("/\\")) return padrao;

  // Barra invertida em qualquer posição, caracteres de controle e esquema.
  if (/[\u0000-\u001f\u007f\\]/.test(candidato)) return padrao;
  if (candidato.includes("://")) return padrao;

  // Rota pura (sem query/hash) para comparar com o fluxo de autenticação.
  const rota = candidato.split(/[?#]/)[0].toLowerCase();
  if (ROTAS_DE_AUTH.some((rotaDeAuth) => rota === rotaDeAuth || rota.startsWith(`${rotaDeAuth}/`))) {
    return padrao;
  }

  return candidato;
}
