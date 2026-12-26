import { LogoKris } from "@/components/layout/LogoKris";
import Link from "next/link";
import { FormularioAutenticacao } from "@/components/auth/FormularioAutenticacao";

export default function PaginaLogin() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-9rem)] w-full max-w-md items-center px-4 py-12">
      <section className="anim-entrada relative w-full overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <div className="linha-espectral absolute inset-x-0 top-0 h-px" /><div className="mb-4 flex items-center gap-3"><LogoKris className="h-8 w-8 shrink-0" /><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">K.R.I.S</p></div>
        <h1 className="mt-2 text-2xl font-bold">Entrar na sua conta</h1>
        <p className="mb-6 mt-2 text-sm text-muted-foreground">Entre para acessar suas fichas e as áreas protegidas da aplicação.</p>
        <FormularioAutenticacao modo="entrar" />
        <p className="mt-2 text-center text-sm text-muted-foreground">
          <Link
            href="/recuperar-senha"
            className="inline-flex min-h-11 items-center rounded px-1 font-medium text-accent underline-offset-4 transicao-ui duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] hover:underline"
          >
            Esqueci minha senha
          </Link>
        </p>
      </section>
    </main>
  );
}
