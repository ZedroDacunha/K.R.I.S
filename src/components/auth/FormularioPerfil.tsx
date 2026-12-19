"use client";

import { useState, type FormEvent } from "react";
import { criarClienteSupabaseNavegador } from "@/lib/supabase/client";

interface PropsFormularioPerfil {
  usuarioId: string;
  nomeInicial: string;
}

export function FormularioPerfil({ usuarioId, nomeInicial }: PropsFormularioPerfil) {
  const [nome, setNome] = useState(nomeInicial);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nomeLimpo = nome.trim();
    setErro(null);
    setSucesso(false);
    if (!nomeLimpo || nomeLimpo.length > 80) {
      setErro("Informe um nome entre 1 e 80 caracteres.");
      return;
    }

    setCarregando(true);
    try {
      const supabase = criarClienteSupabaseNavegador();
      const { error: erroBanco } = await supabase
        .from("perfis")
        .upsert({ id: usuarioId, nome: nomeLimpo }, { onConflict: "id" });
      if (erroBanco) throw erroBanco;
      setNome(nomeLimpo);
      setSucesso(true);
    } catch {
      setErro("Não foi possível salvar seu perfil. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="nome-perfil" className="text-sm font-medium">Nome de exibição</label>
        <input
          id="nome-perfil"
          name="nome"
          autoComplete="name"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          required
          maxLength={80}
          className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="text-xs text-muted-foreground">Esse nome fica associado à sua conta K.R.I.S.</p>
      </div>
      {erro ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p> : null}
      {sucesso ? <p role="status" className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground">Perfil atualizado.</p> : null}
      <button
        type="submit"
        disabled={carregando}
        className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {carregando ? "Salvando…" : "Salvar alterações"}
      </button>
    </form>
  );
}
