"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

export function AcaoConta() {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    if (!supabaseEstaConfigurado()) return;
    const supabase = criarClienteSupabaseNavegador();
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: ouvinte } = supabase.auth.onAuthStateChange((_evento, sessao) => setEmail(sessao?.user.email ?? null));
    return () => ouvinte.subscription.unsubscribe();
  }, []);

  async function sair() {
    const supabase = criarClienteSupabaseNavegador();
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  if (!email) {
    return <Link href="/login" className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Entrar</Link>;
  }
  return (
    <div className="flex items-center gap-2">
      <Link href="/conta" className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Minha conta</Link>
      <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:inline" title={email}>{email}</span>
      <button type="button" onClick={() => void sair()} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Sair</button>
    </div>
  );
}
