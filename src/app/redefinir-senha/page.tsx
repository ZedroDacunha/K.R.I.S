import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import { FormularioNovaSenha } from "@/components/auth/FormularioNovaSenha";

export default function PaginaRedefinirSenha() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-9rem)] w-full max-w-md items-center px-4 py-12">
      <section className="card-interativo relative w-full overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <div className="linha-espectral absolute inset-x-0 top-0 h-px" /><div className="mb-4 flex items-center gap-3"><EmblemaElemento elemento="medo" className="h-8 w-8 text-accent" /><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">K.R.I.S</p></div>
        <h1 className="mt-2 text-2xl font-bold">Criar nova senha</h1>
        <p className="mb-6 mt-2 text-sm text-muted-foreground">Escolha uma senha nova para sua conta. Esta página só pode ser acessada com uma sessão válida do link de recuperação.</p>
        <FormularioNovaSenha />
      </section>
    </main>
  );
}
