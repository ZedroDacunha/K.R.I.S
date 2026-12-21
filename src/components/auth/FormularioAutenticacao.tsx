"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

interface PropsFormularioAutenticacao {
  modo: "entrar" | "cadastrar";
}

function obterOrigemAplicacao(): string {
  const origemAtual = typeof window !== "undefined" ? window.location.origin : "";
  const origem = (origemAtual || process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/+$/, "");
  if (!origem) {
    throw new Error("A origem pública da aplicação não está configurada.");
  }
  return origem;
}

export function FormularioAutenticacao({ modo }: PropsFormularioAutenticacao) {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const cadastro = modo === "cadastrar";

  async function enviarFormulario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setMensagem(null);
    if (!supabaseEstaConfigurado()) {
      setErro("O Supabase ainda não foi configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY conforme o guia do projeto.");
      return;
    }
    setCarregando(true);
    try {
      const supabase = criarClienteSupabaseNavegador();
      if (cadastro) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: {
            data: { nome: nome.trim() },
            emailRedirectTo: `${obterOrigemAplicacao()}/auth/callback`,
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setMensagem("Cadastro iniciado. Confira seu e-mail para confirmar a conta e concluir o acesso.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        const solicitado = new URLSearchParams(window.location.search).get("next");
        const destino = solicitado?.startsWith("/") && !solicitado.startsWith("//") ? solicitado : "/";
        router.replace(destino);
        router.refresh();
      }
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível concluir a autenticação. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario} className="space-y-5">
      {cadastro ? (
        <div className="space-y-2">
          <label htmlFor="nome" className="text-sm font-medium">Nome</label>
          <input id="nome" name="nome" autoComplete="name" value={nome} onChange={(evento) => setNome(evento.target.value)} required maxLength={80} className="input-linha min-h-11 w-full border-b border-border bg-transparent px-1 py-2.5 text-sm outline-none focus-visible:border-accent focus-visible:ring-0" />
        </div>
      ) : null}
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(evento) => setEmail(evento.target.value)} required className="input-linha min-h-11 w-full border-b border-border bg-transparent px-1 py-2.5 text-sm outline-none focus-visible:border-accent focus-visible:ring-0" />
      </div>
      <div className="space-y-2">
        <label htmlFor="senha" className="text-sm font-medium">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete={cadastro ? "new-password" : "current-password"} value={senha} onChange={(evento) => setSenha(evento.target.value)} required minLength={6} className="input-linha min-h-11 w-full border-b border-border bg-transparent px-1 py-2.5 text-sm outline-none focus-visible:border-accent focus-visible:ring-0" />
        {cadastro ? <p className="text-xs text-muted-foreground">Use pelo menos 6 caracteres.</p> : null}
      </div>
      {erro ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p> : null}
      {mensagem ? <p role="status" className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground">{mensagem}</p> : null}
      <button type="submit" disabled={carregando} className="btn-tatil min-h-11 w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
        {carregando ? "Aguarde…" : cadastro ? "Criar conta" : "Entrar"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        {cadastro ? "Já tem uma conta? " : "Ainda não tem uma conta? "}
        <Link href={cadastro ? "/login" : "/cadastro"} className="font-medium text-accent underline-offset-4 hover:underline">{cadastro ? "Entrar" : "Criar conta"}</Link>
      </p>
    </form>
  );
}
