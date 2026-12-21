"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

function obterOrigemAplicacao(): string {
  const origemAtual = typeof window !== "undefined" ? window.location.origin : "";
  const origem = (origemAtual || process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/+$/, "");
  if (!origem) {
    throw new Error("A origem pública da aplicação não está configurada.");
  }
  return origem;
}

export function FormularioRecuperacaoSenha() {
  const [email, setEmail] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    if (!supabaseEstaConfigurado()) {
      setErro("O Supabase ainda não foi configurado neste ambiente.");
      return;
    }

    setCarregando(true);
    try {
      const supabase = criarClienteSupabaseNavegador();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${obterOrigemAplicacao()}/auth/callback?next=/redefinir-senha`,
      });
      if (error) throw error;
      // Mensagem neutra para não revelar se o endereço está cadastrado.
      setEnviado(true);
    } catch {
      setErro("Não foi possível enviar a solicitação agora. Aguarde um pouco e tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="space-y-5">
      {enviado ? (
        <p role="status" className="rounded-lg border border-border bg-muted px-3 py-3 text-sm text-foreground">
          Se existir uma conta associada a esse e-mail, enviaremos um link para redefinir sua senha. Verifique também a caixa de spam.
        </p>
      ) : (
        <form onSubmit={enviar} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">E-mail da sua conta</label>
            <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(evento) => setEmail(evento.target.value)} required className="input-linha min-h-11 w-full border-b border-border bg-transparent px-1 py-2.5 text-sm outline-none focus-visible:border-accent focus-visible:ring-0" />
          </div>
          {erro ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p> : null}
          <button type="submit" disabled={carregando} className="btn-tatil min-h-11 w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {carregando ? "Enviando…" : "Enviar link de recuperação"}
          </button>
        </form>
      )}
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-medium text-accent underline-offset-4 hover:underline">Voltar para entrar</Link>
      </p>
    </div>
  );
}
