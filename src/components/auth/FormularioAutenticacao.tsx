"use client";

/**
 * Formulário de entrar/criar conta.
 *
 * Por que **navegação completa** (`window.location.assign`) e não
 * `router.replace` + `router.refresh`:
 *
 * - o `App Router` só enxerga a sessão em um novo carregamento do servidor;
 *   `router.replace` dispara uma busca RSC imediatamente depois de o cliente
 *   do Supabase gravar os cookies e, com o `router.refresh()` logo em seguida,
 *   as duas transições disputam a mesma navegação;
 * - pior: a rota `/login` que o `refresh()` revalida passa a ser redirecionada
 *   pelo proxy (agora existe sessão) para `/agentes`, e a resposta do redirect
 *   chega quando o roteador já trocou de URL — o resultado é o shell escuro
 *   sem conteúdo, a "tela preta" que só some no F5.
 *
 * Com `window.location.assign` o documento inteiro é recarregado: o servidor
 * lê os cookies recém-gravados, o proxy libera a rota e a página já nasce
 * renderizada. O destino vem de `normalizarDestinoSeguro`, então `?next=`
 * nunca é redirect aberto nem volta para a própria `/login`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { normalizarDestinoSeguro } from "@/lib/auth/destinoSeguro";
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

/** Lê `?next=` da URL atual e devolve apenas um caminho interno seguro. */
function obterDestinoSeguro(): string {
  if (typeof window === "undefined") return normalizarDestinoSeguro(null);
  return normalizarDestinoSeguro(new URLSearchParams(window.location.search).get("next"));
}

export function FormularioAutenticacao({ modo }: PropsFormularioAutenticacao) {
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
            emailRedirectTo: `${obterOrigemAplicacao()}/auth/callback?next=${encodeURIComponent(obterDestinoSeguro())}`,
          },
        });
        if (error) throw error;

        if (data.session) {
          // Sessão já válida (confirmação de e-mail desligada no projeto):
          // recarrega o documento para o servidor enxergar os cookies.
          window.location.assign(obterDestinoSeguro());
          return;
        }

        setMensagem("Cadastro iniciado. Confira seu e-mail para confirmar a conta e concluir o acesso.");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;

      // Navegação completa: sem depender do cache do App Router.
      window.location.assign(obterDestinoSeguro());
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
      {erro ? <p role="alert" className="rounded-lg border border-vital-pv/40 bg-vital-pv/10 px-3 py-2 text-sm text-vital-pv">{erro}</p> : null}
      {mensagem ? <p role="status" className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground">{mensagem}</p> : null}
      <button type="submit" disabled={carregando} className="btn-tatil min-h-11 w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
        {carregando ? "Aguarde…" : cadastro ? "Criar conta" : "Entrar"}
      </button>
      <div className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-muted-foreground">
        <span>{cadastro ? "Já tem uma conta?" : "Ainda não tem uma conta?"}</span>
        <Link
          href={cadastro ? "/login" : "/cadastro"}
          className="inline-flex min-h-11 items-center rounded px-1 font-medium text-accent underline-offset-4 transicao-ui duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] hover:underline"
        >
          {cadastro ? "Entrar" : "Criar conta"}
        </Link>
      </div>
    </form>
  );
}
