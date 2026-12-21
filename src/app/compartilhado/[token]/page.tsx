"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { BotaoImprimir } from "@/components/ficha/BotaoImprimir";
import { FichaImpressao } from "@/components/ficha/FichaImpressao";
import { obterFichaCompartilhadaPorToken } from "@/lib/supabase/compartilhamento";
import { fichaSchema, type Ficha } from "@/schemas/ficha";

export default function PaginaFichaCompartilhada() {
  const parametros = useParams<{ token: string }>();
  const token = parametros.token;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    void obterFichaCompartilhadaPorToken(token).then((resultado) => {
      if (!ativo) return;
      if (!resultado.ok) {
        setErro(resultado.erro);
        setFicha(null);
        setCarregando(false);
        return;
      }
      const validacao = fichaSchema.safeParse(resultado.dados);
      if (!validacao.success) {
        setErro("Os dados deste compartilhamento não correspondem a uma ficha válida.");
        setFicha(null);
      } else {
        setFicha(validacao.data);
        setErro(null);
      }
      setCarregando(false);
    });
    return () => {
      ativo = false;
    };
  }, [token]);

  if (carregando) {
    return <main className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">Carregando ficha compartilhada…</main>;
  }

  if (!ficha) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-xl font-semibold text-foreground">Ficha compartilhada indisponível</h1>
        <p className="mt-2 text-sm text-muted-foreground">{erro ?? "Este link é inválido ou foi revogado."}</p>
      </main>
    );
  }

  return (
    <>
      <main className="print:hidden mx-auto w-full max-w-5xl px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
          <div>
            <h1 className="text-sm font-semibold text-foreground">Ficha compartilhada</h1>
            <p className="text-xs text-muted-foreground">Visualização somente para leitura.</p>
          </div>
          <BotaoImprimir />
        </div>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-2xl font-bold text-foreground">{ficha.nome}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {ficha.jogador ? `Jogador: ${ficha.jogador} · ` : ""}
            {ficha.classe}{ficha.subclasse ? ` · ${ficha.subclasse}` : ""}
            {ficha.origem ? ` · ${ficha.origem}` : ""}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            NEX {ficha.progressao.nex}% · Patente {ficha.patente} · Prestígio {ficha.prestigio}
          </p>
        </section>
        <p className="mt-3 text-xs text-muted-foreground">O conteúdo completo será incluído na versão para impressão.</p>
      </main>
      <FichaImpressao ficha={ficha} />
    </>
  );
}
