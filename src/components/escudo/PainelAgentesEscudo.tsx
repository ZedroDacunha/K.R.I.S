"use client";

import Link from "next/link";
import { RefreshCw, UserRound } from "lucide-react";

import { Botao } from "@/components/ui/controles";
import type { Ficha } from "@/schemas/ficha";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { iniciaisDeNome } from "@/lib/utils/texto";

export interface AgenteVinculadoEscudo {
  id: string;
  donoId: string;
  ficha: Ficha;
}

interface PropsPainelAgentesEscudo {
  agentes: AgenteVinculadoEscudo[];
  carregando: boolean;
  onAtualizar: () => Promise<void>;
  usuarioId: string;
}

function MicroVital({ rotulo, atual, maximo, variante }: { rotulo: string; atual: number; maximo: number; variante: "pv" | "pe" | "sanidade" }) {
  const percentual = maximo > 0 ? Math.min(100, Math.max(0, (atual / maximo) * 100)) : 0;
  const critico = atual <= 0;
  const baixo = maximo > 0 && atual > 0 && atual <= maximo / 2;
  const cor = variante === "pv" ? "bg-vital-pv" : variante === "pe" ? "bg-vital-pe" : "bg-vital-sanidade";
  const efeito = critico ? variante === "pv" ? "fx-morrendo" : variante === "sanidade" ? "fx-enlouquecendo" : "" : baixo ? variante === "pv" ? "fx-machucado" : variante === "sanidade" ? "fx-enlouquecendo" : "" : "";
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex justify-between gap-1 text-[10px]"><span className="text-muted-foreground">{rotulo}</span><span className="font-[var(--font-mono)] tabular-nums text-foreground">{atual}/{maximo}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={"vital-barra-fill h-full rounded-full " + cor + " " + efeito} style={{ width: percentual + "%" }} /></div>
    </div>
  );
}

export function PainelAgentesEscudo({ agentes, carregando, onAtualizar, usuarioId }: PropsPainelAgentesEscudo) {
  return (
    <section className="space-y-3 rounded-xl border border-border/70 bg-card/70 p-4" aria-labelledby="titulo-agentes-escudo">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="titulo-agentes-escudo" className="text-lg font-semibold">Agentes vinculados</h2>
          <p className="text-xs text-muted-foreground">Estado sincronizado das fichas vinculadas à mesa.</p>
        </div>
        <Botao variante="contorno" tamanho="sm" onClick={() => void onAtualizar()} carregando={carregando}>
          <RefreshCw className="h-4 w-4" />Atualizar agentes
        </Botao>
      </header>
      {carregando && agentes.length === 0 ? <p role="status" className="text-sm text-muted-foreground">Carregando agentes vinculados…</p> : null}
      {!carregando && agentes.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma ficha está vinculada a esta campanha.</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {agentes.map(({ id, donoId, ficha }) => {
          const derivados = calcularResumoDerivados(ficha);
          const avatar = ficha.avatarUrl?.trim() ?? "";
          return (
            <article key={id} className="card-interativo min-w-0 rounded-xl border border-border/70 bg-background/70 p-3">
              <div className="flex items-center gap-2.5">
                {avatar ? <img src={avatar} alt="" className="h-10 w-10 rounded-lg border border-border object-cover" /> : <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted font-[var(--font-mono)] text-xs font-semibold">{iniciaisDeNome(ficha.nome)}</div>}
                <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold">{ficha.nome}</h3><p className="truncate text-[11px] text-muted-foreground">{ficha.classe} · NEX {ficha.progressao.nex}%</p></div>
                <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <MicroVital rotulo="PV" atual={ficha.vitais.pv.atual} maximo={ficha.vitais.pv.max} variante="pv" />
                <MicroVital rotulo="SAN" atual={ficha.vitais.sanidade.atual} maximo={ficha.vitais.sanidade.max} variante="sanidade" />
                <MicroVital rotulo="PE" atual={ficha.vitais.pe.atual} maximo={ficha.vitais.pe.max} variante="pe" />
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
                <Resumo rotulo="Defesa" valor={String(derivados.defesa)} />
                <Resumo rotulo="DT" valor={String(derivados.dtRitual)} />
                <Resumo rotulo="PE/t" valor={String(ficha.progressao.limitePePorTurno)} />
                <Resumo rotulo="Carga" valor={derivados.carga.usado + "/" + derivados.carga.espacosMax} />
              </div>
              {ficha.condicoes.length > 0 ? <p className="mt-2 truncate text-[10px] text-muted-foreground">Condições: {ficha.condicoes.map((condicao) => condicao.nome).join(", ")}</p> : null}
              {donoId === usuarioId ? <div className="mt-3 flex gap-2 border-t border-border/70 pt-2">
                <Link href={"/agentes/" + encodeURIComponent(ficha.id)} className="btn-tatil inline-flex min-h-9 flex-1 items-center justify-center rounded-md border border-border px-2 text-xs hover:bg-muted">Abrir ficha</Link>
                <Link href={"/portrait/" + encodeURIComponent(ficha.id)} target="_blank" rel="noreferrer" className="btn-tatil inline-flex min-h-9 flex-1 items-center justify-center rounded-md border border-border px-2 text-xs hover:bg-muted">Portrait</Link>
              </div> : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Resumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return <div className="min-w-0 rounded-md bg-muted/70 px-1.5 py-1"><p className="text-[9px] text-muted-foreground">{rotulo}</p><p className="truncate font-[var(--font-mono)] text-[11px] font-semibold tabular-nums">{valor}</p></div>;
}
