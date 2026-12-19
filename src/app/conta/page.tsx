import Link from "next/link";
import { redirect } from "next/navigation";

import { FormularioPerfil } from "@/components/auth/FormularioPerfil";
import { criarClienteSupabaseServidor } from "@/lib/supabase/server";

export default async function PaginaConta() {
  const supabase = await criarClienteSupabaseServidor();
  const { data: { user }, error: erroUsuario } = await supabase.auth.getUser();

  if (erroUsuario || !user) redirect("/login");

  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="mx-auto flex min-h-[calc(100vh-9rem)] w-full max-w-xl flex-col px-4 py-10 md:py-14">
      <Link href="/" className="mb-6 w-fit text-sm text-accent underline-offset-4 hover:underline">← Voltar ao início</Link>
      <section className="w-full rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">K.R.I.S</p>
        <h1 className="mt-2 text-2xl font-bold">Minha conta</h1>
        <p className="mb-6 mt-2 text-sm text-muted-foreground">Gerencie as informações básicas do seu perfil.</p>
        <div className="mb-5 space-y-1">
          <p className="text-sm font-medium">E-mail</p>
          <p className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground">{user.email}</p>
          <p className="text-xs text-muted-foreground">O e-mail é usado para entrar e não pode ser alterado nesta tela.</p>
        </div>
        <FormularioPerfil usuarioId={user.id} nomeInicial={perfil?.nome ?? user.user_metadata?.nome ?? ""} />
      </section>
    </main>
  );
}
