"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/controles";
import type { RolagemSessao } from "@/schemas/escudo";
import type { RegistroRolagem } from "@/store/rolagemStore";

type FiltroRolagem = "todas" | "publicas" | "ocultas";

interface PropsFeedRolagens {
  rolagens: RolagemSessao[];
  ehMestre: boolean;
  /**
   * Apaga a rolagem do feed da sessão. Só é oferecido ao mestre — é a regra da
   * policy `rolagens_sessao_mestre_delete` no Supabase.
   */
  aoExcluirRolagem?: (rolagem: RolagemSessao) => void | Promise<void>;
  /** Id da rolagem em exclusão (desabilita o botão e evita duplo clique). */
  excluindoId?: string | null;
}

export function FeedRolagens({
  rolagens,
  ehMestre,
  aoExcluirRolagem,
  excluindoId = null,
}: PropsFeedRolagens) {
  const [filtro, setFiltro] = useState<FiltroRolagem>("todas");
  const visiveis = useMemo(() => rolagens.filter((item) => {
    if (!ehMestre && item.ocultaMestre) return false;
    if (filtro === "publicas") return !item.ocultaMestre;
    if (filtro === "ocultas") return ehMestre && item.ocultaMestre;
    return ehMestre || !item.ocultaMestre;
  }), [rolagens, ehMestre, filtro]);

  const filtros: Array<{ id: FiltroRolagem; rotulo: string }> = [
    { id: "todas", rotulo: "Todas" },
    { id: "publicas", rotulo: "Públicas" },
    ...(ehMestre ? [{ id: "ocultas" as const, rotulo: "Ocultas" }] : []),
  ];

  return (
    <section className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-3" aria-labelledby="titulo-feed-rolagens">
      <header className="flex flex-wrap items-center justify-between gap-2"><h2 id="titulo-feed-rolagens" className="text-sm font-semibold">Rolagens recentes</h2><span className="font-[var(--font-mono)] text-[10px] tabular-nums text-muted-foreground">{visiveis.length}</span></header>
      <div className="flex flex-wrap gap-1 border-b border-border/70 pb-2" role="tablist" aria-label="Filtrar rolagens">
        {filtros.map((item) => <button key={item.id} type="button" role="tab" aria-selected={filtro === item.id} onClick={() => setFiltro(item.id)} className={"tab-link min-h-9 rounded-md px-2.5 text-xs " + (filtro === item.id ? "tab-ativa" : "text-muted-foreground")}>{item.rotulo}</button>)}
      </div>
      {visiveis.length === 0 ? <p className="py-5 text-center text-xs text-muted-foreground">Nenhuma rolagem nesta categoria.</p> : <ol className="divide-y divide-border/60">
        {visiveis.map((item) => {
          const resultado = item.resultado as RegistroRolagem;
          const teste = resultado.tipo === "teste";
          const natural = teste ? resultado.mantido : null;
          return <li key={item.id} className="anim-entrada flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5"><p className="truncate text-xs font-semibold">{item.titulo}</p>{item.ocultaMestre ? <Badge variante="neutro">Oculta</Badge> : null}</div><p className="mt-0.5 text-[10px] text-muted-foreground">{teste ? resultado.notacao : resultado.expressaoAvaliada} · {new Date(item.criadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">{teste ? resultado.rolados.map((dado, indice) => <span key={indice} className={"rounded-md border px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] tabular-nums " + (indice === resultado.rolados.indexOf(resultado.mantido) ? "border-accent/60 bg-accent/10 text-accent" : "border-border bg-muted/60 text-muted-foreground line-through opacity-60")}>{dado}</span>) : resultado.termos.flatMap((termo, indice) => termo.rolados.map((dado, numero) => <span key={indice + "-" + numero} className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] tabular-nums">{dado}</span>))}</div>
            </div>
            <div className="flex items-center gap-2">
              <strong className={"font-[var(--font-mono)] text-2xl font-bold tabular-nums " + (natural === 20 ? "fx-d20-critico text-amber-300" : natural === 1 ? "fx-d20-desastre text-red-400" : "text-foreground")}>{resultado.total}</strong>
              {ehMestre && aoExcluirRolagem ? <button type="button" onClick={() => void aoExcluirRolagem(item)} disabled={excluindoId === item.id} aria-label={"Excluir a rolagem \"" + item.titulo + "\" do feed da sessão"} title="Excluir esta rolagem do feed" className="btn-tatil inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-vital-pv/60 hover:text-vital-pv focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"><Trash2 aria-hidden="true" className="h-3.5 w-3.5" /></button> : null}
            </div>
          </li>;
        })}
      </ol>}
    </section>
  );
}
