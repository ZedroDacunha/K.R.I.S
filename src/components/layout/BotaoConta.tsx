"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";

export function BotaoConta() {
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
  if (!supabaseEstaConfigurado()) return <span className="rounded-full border border-border px-3 py-2 text-xs font-medium text-muted-foreground" aria-label="Modo local">Local</span>;
  if (!email) return <Link href="/login" className="rounded-full border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-accent/60 hover:text-accent"><UserRound aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />Entrar</Link>;
  const iniciais = email.split("@")[0].slice(0, 2).toUpperCase();
  return <div className="flex items-center gap-2"><span title={email} aria-label={email} className="grid h-8 w-8 place-items-center rounded-full border border-accent/40 bg-accent/10 font-mono text-[11px] text-accent">{iniciais}</span><button type="button" onClick={() => void sair()} className="rounded-full border border-border p-2 text-muted-foreground transition-colors hover:border-vital-pv/60 hover:text-vital-pv" aria-label="Sair da conta"><LogOut aria-hidden="true" className="h-3.5 w-3.5" /></button></div>;
}
