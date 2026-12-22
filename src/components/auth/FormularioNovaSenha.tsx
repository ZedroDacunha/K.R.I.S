"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { criarClienteSupabaseNavegador } from "@/lib/supabase/client";

export function FormularioNovaSenha() {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    if (senha !== confirmacao) {
      setErro("As senhas não coincidem.");
      return;
    }
    setCarregando(true);
    try {
      const supabase = criarClienteSupabaseNavegador();
      const { error } = await supabase.auth.updateUser({ password: senha });
      if (error) throw error;
      await supabase.auth.signOut();
      // Navegação completa: o App Router precisa reler os cookies (agora
      // apagados) no servidor; `router.replace` + `refresh` deixava o shell
      // vazio até um F5.
      window.location.assign("/login?senha=atualizada");
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível atualizar a senha. Solicite um novo link de recuperação.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="senha" className="text-sm font-medium">Nova senha</label>
        <input id="senha" type="password" autoComplete="new-password" value={senha} onChange={(evento) => setSenha(evento.target.value)} required minLength={8} className="input-linha min-h-11 w-full border-b border-border bg-transparent px-1 py-2.5 text-sm outline-none focus-visible:border-accent focus-visible:ring-0" />
        <p className="text-xs text-muted-foreground">Use pelo menos 8 caracteres.</p>
      </div>
      <div className="space-y-2">
        <label htmlFor="confirmacao" className="text-sm font-medium">Confirme a nova senha</label>
        <input id="confirmacao" type="password" autoComplete="new-password" value={confirmacao} onChange={(evento) => setConfirmacao(evento.target.value)} required minLength={8} className="input-linha min-h-11 w-full border-b border-border bg-transparent px-1 py-2.5 text-sm outline-none focus-visible:border-accent focus-visible:ring-0" />
      </div>
      {erro ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p> : null}
      <button type="submit" disabled={carregando} className="btn-tatil min-h-11 w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
        {carregando ? "Salvando…" : "Salvar nova senha"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-medium text-accent underline-offset-4 hover:underline">Voltar para entrar</Link>
      </p>
    </form>
  );
}
