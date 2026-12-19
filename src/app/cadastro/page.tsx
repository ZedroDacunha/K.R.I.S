import { FormularioAutenticacao } from "@/components/auth/FormularioAutenticacao";

export default function PaginaCadastro() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-9rem)] w-full max-w-md items-center px-4 py-12">
      <section className="w-full rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">K.R.I.S</p>
        <h1 className="mt-2 text-2xl font-bold">Criar sua conta</h1>
        <p className="mb-6 mt-2 text-sm text-muted-foreground">Cadastre-se para começar a acessar o K.R.I.S com sua conta.</p>
        <FormularioAutenticacao modo="cadastrar" />
      </section>
    </main>
  );
}
