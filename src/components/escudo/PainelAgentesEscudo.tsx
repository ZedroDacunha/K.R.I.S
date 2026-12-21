"use client";

import { RefreshCw, Users } from "lucide-react";

import { Botao } from "@/components/ui/controles";
import type { Ficha } from "@/schemas/ficha";
import { calcularResumoDerivados } from "@/lib/regras/motor";

export interface AgenteVinculadoEscudo {
  id: string;
  donoId: string;
  ficha: Ficha;
}

interface PropsPainelAgentesEscudo {
  agentes: AgenteVinculadoEscudo[];
  carregando: boolean;
  onAtualizar: () => Promise<void>;
}

export function PainelAgentesEscudo({ agentes, carregando, onAtualizar }: PropsPainelAgentesEscudo) {
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-labelledby="titulo-agentes-escudo">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="titulo-agentes-escudo" className="text-lg font-semibold">Agentes vinculados</h2>
          <p className="text-xs text-muted-foreground">Os vitais atualizam em tempo real quando a ficha sincroniza com a nuvem. Atualize para buscar vínculos novos.</p>
        </div>
        <Botao variante="contorno" tamanho="sm" onClick={() => void onAtualizar()} carregando={carregando}>
          <RefreshCw className="h-4 w-4" />Atualizar agentes
        </Botao>
      </header>
      {carregando && agentes.length === 0 ? <p role="status" className="text-sm text-muted-foreground">Carregando agentes vinculados…</p> : null}
      {!carregando && agentes.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma ficha está vinculada a esta campanha.</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {agentes.map(({ id, ficha }) => {
          const derivados = calcularResumoDerivados(ficha);
          return <article key={id} className="rounded-lg border border-border bg-background p-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{ficha.nome}</h3>
              <span className="text-xs text-muted-foreground">NEX {ficha.progressao.nex}%</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{ficha.classe} · {ficha.jogador || "Jogador não informado"}</p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-md bg-muted px-2 py-1"><p className="text-[10px] text-muted-foreground">Defesa</p><p className="font-semibold tabular-nums">{derivados.defesa}</p></div>
              <div className="rounded-md bg-muted px-2 py-1"><p className="text-[10px] text-muted-foreground">DT rituais</p><p className="font-semibold tabular-nums">{derivados.dtRitual}</p></div>
              <div className="rounded-md bg-muted px-2 py-1"><p className="text-[10px] text-muted-foreground">Deslocamento</p><p className="font-semibold tabular-nums">{derivados.deslocamento.metros} m</p></div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md bg-muted px-2 py-1"><p className="text-[10px] text-muted-foreground">PV</p><p className="text-sm font-semibold tabular-nums">{ficha.vitais.pv.atual}/{ficha.vitais.pv.max}</p></div>
              <div className="rounded-md bg-muted px-2 py-1"><p className="text-[10px] text-muted-foreground">PE</p><p className="text-sm font-semibold tabular-nums">{ficha.vitais.pe.atual}/{ficha.vitais.pe.max}</p></div>
              <div className="rounded-md bg-muted px-2 py-1"><p className="text-[10px] text-muted-foreground">SAN</p><p className="text-sm font-semibold tabular-nums">{ficha.vitais.sanidade.atual}/{ficha.vitais.sanidade.max}</p></div>
            </div>
            {ficha.condicoes.length > 0 ? <p className="mt-2 text-xs text-muted-foreground">Condições: {ficha.condicoes.map((condicao) => condicao.nome).join(", ")}</p> : null}
          </article>;
        })}
      </div>
    </section>
  );
}
