"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

import { cn } from "@/components/ui/controles";
import { estaMachucado } from "@/lib/regras/ferimentos";
import { estaPerturbado } from "@/lib/regras/sanidade";

export type VarianteVital = "pv" | "pe" | "sanidade";

const CLASSES_VITAL: Record<VarianteVital, { barra: string; texto: string; rotulo: string }> = {
  pv: { barra: "bg-vital-pv", texto: "text-vital-pv", rotulo: "VIDA" },
  pe: { barra: "bg-vital-pe", texto: "text-vital-pe", rotulo: "ESFORÇO" },
  sanidade: { barra: "bg-vital-sanidade", texto: "text-vital-sanidade", rotulo: "SANIDADE" },
};

export interface PropsBarraVital {
  rotulo: string;
  atual: number;
  maximo: number;
  temporario?: number;
  variante: VarianteVital;
  compacta?: boolean;
  sobrescreverMax?: number | null;
  onAlterarAtual?: (valor: number) => void;
  onAlterarTemporario?: (valor: number) => void;
  onAlterarMaximo?: (valor: number | null) => void;
  /** Ação compacta no cabeçalho, alinhada ao rótulo do vital. */
  acaoCabecalho?: ReactNode;
  /** Conteúdo extra no popover de ajustes (ex.: decomposição da Sanidade). */
  detalhesMaximo?: ReactNode;
}

export function BarraVital({
  rotulo,
  atual,
  maximo,
  temporario = 0,
  variante,
  compacta = false,
  sobrescreverMax = null,
  onAlterarAtual,
  onAlterarTemporario,
  onAlterarMaximo,
  acaoCabecalho,
  detalhesMaximo,
}: PropsBarraVital) {
  const id = useId();
  const [ajustesAbertos, setAjustesAbertos] = useState(false);
  const [editandoAtual, setEditandoAtual] = useState(false);
  const [rascunhoAtual, setRascunhoAtual] = useState(String(atual));
  const [rascunhoTemporario, setRascunhoTemporario] = useState(String(temporario));
  const [rascunhoMaximo, setRascunhoMaximo] = useState(sobrescreverMax === null ? "" : String(sobrescreverMax));
  const classes = CLASSES_VITAL[variante];
  const maximoSeguro = Math.max(0, maximo);
  const percentual = maximoSeguro > 0 ? Math.min(100, Math.max(0, (atual / maximoSeguro) * 100)) : 0;
  const editavel = Boolean(onAlterarAtual);
  const critico = atual <= 0;
  // Em 0, os estados críticos (Morrendo/Enlouquecendo) já resumem a condição;
  // os badges de limiar evitam duplicar a informação na HUD.
  const machucado = variante === "pv" && atual > 0 && estaMachucado(atual, maximoSeguro);
  const perturbado =
    variante === "sanidade" && atual > 0 && estaPerturbado(atual, maximoSeguro);
  const efeito = critico
    ? variante === "pv" ? "fx-morrendo" : variante === "sanidade" ? "fx-enlouquecendo" : ""
    : machucado ? "fx-machucado" : perturbado ? "fx-enlouquecendo" : "";

  // Pop discreto a cada mudança de valor (nunca no primeiro render).
  const valorAnterior = useRef(atual);
  const [pulso, setPulso] = useState(0);
  useEffect(() => {
    if (valorAnterior.current === atual) return;
    valorAnterior.current = atual;
    setPulso((contagem) => contagem + 1);
  }, [atual]);

  const confirmarAtual = () => {
    const valor = Number(rascunhoAtual);
    if (Number.isFinite(valor)) onAlterarAtual?.(Math.max(0, Math.min(maximoSeguro, Math.trunc(valor))));
    setEditandoAtual(false);
  };

  const ajustar = (delta: number) => onAlterarAtual?.(Math.max(0, Math.min(maximoSeguro, atual + delta)));

  return (
    <section className={cn("min-w-0 space-y-1.5", compacta && "space-y-1")} aria-label={rotulo}>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span className={cn("text-[10px] font-semibold uppercase tracking-[0.16em]", classes.texto)}>{classes.rotulo}</span>
        <div className="flex flex-wrap items-center justify-end gap-1">
          {acaoCabecalho}
          {critico && variante === "pv" ? <span className="rounded-full border border-vital-pv/30 px-1.5 py-0.5 text-[9px] text-vital-pv">0 PV — Crítico</span> : null}
          {critico && variante === "sanidade" ? <span className="rounded-full border border-vital-sanidade/30 px-1.5 py-0.5 text-[9px] text-vital-sanidade">0 SAN — Crítico</span> : null}
          {machucado ? <span className="rounded-full border border-vital-pv/25 px-1.5 py-0.5 text-[9px] text-vital-pv">Machucado</span> : null}
          {perturbado ? <span className="rounded-full border border-vital-sanidade/25 px-1.5 py-0.5 text-[9px] text-vital-sanidade">Perturbado</span> : null}
          {sobrescreverMax !== null ? <span className="rounded-full border border-border px-1.5 py-0.5 text-[9px] text-muted-foreground">Sobrescrito</span> : null}
        </div>
      </div>

      <div className={cn("relative flex min-h-11 items-center overflow-hidden rounded-lg border border-border bg-muted/70", compacta && "min-h-8")}>
        <div className="pointer-events-none absolute inset-0">
          <div className={cn("vital-barra-fill h-full rounded-r-md opacity-35", classes.barra, efeito)} style={{ width: `${percentual}%` }} />
        </div>
        {editavel ? (
          <>
            <button type="button" aria-label={`Diminuir ${rotulo} em 5`} onClick={() => ajustar(-5)} className="btn-tatil z-10 min-h-11 min-w-11 text-sm text-muted-foreground hover:text-foreground sm:min-h-10 sm:min-w-9">«</button>
            <button type="button" aria-label={`Diminuir ${rotulo} em 1`} onClick={() => ajustar(-1)} className="btn-tatil z-10 min-h-11 min-w-11 text-sm text-muted-foreground hover:text-foreground sm:min-h-10 sm:min-w-8">‹</button>
          </>
        ) : null}
        <div className="z-10 min-w-0 flex-1 text-center">
          {editandoAtual ? (
            <input
              autoFocus
              aria-label={`Valor atual de ${rotulo}`}
              type="number"
              min={0}
              max={maximoSeguro}
              value={rascunhoAtual}
              onChange={(evento) => setRascunhoAtual(evento.target.value)}
              onBlur={confirmarAtual}
              onKeyDown={(evento) => {
                if (evento.key === "Enter") confirmarAtual();
                if (evento.key === "Escape") setEditandoAtual(false);
              }}
              className="w-20 border-b border-accent bg-transparent text-center font-[var(--font-mono)] text-sm font-semibold tabular-nums outline-none"
            />
          ) : (
            <button
              type="button"
              disabled={!editavel}
              onClick={() => { setRascunhoAtual(String(atual)); setEditandoAtual(true); }}
              aria-label={`Editar valor atual de ${rotulo}: ${atual} de ${maximoSeguro}`}
              className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-foreground disabled:cursor-default"
            >
              <span key={pulso} className={cn("inline-block", pulso > 0 && "anim-valor-pop")}>
                {atual}
              </span>{" "}
              <span className="text-muted-foreground">/ {maximoSeguro}</span>
              {temporario > 0 ? <span className="ml-1 text-[10px] text-muted-foreground">+{temporario} temp.</span> : null}
            </button>
          )}
        </div>
        {editavel ? (
          <>
            <button type="button" aria-label={`Aumentar ${rotulo} em 1`} onClick={() => ajustar(1)} className="btn-tatil z-10 min-h-11 min-w-11 text-sm text-muted-foreground hover:text-foreground sm:min-h-10 sm:min-w-8">›</button>
            <button type="button" aria-label={`Aumentar ${rotulo} em 5`} onClick={() => ajustar(5)} className="btn-tatil z-10 min-h-11 min-w-11 text-sm text-muted-foreground hover:text-foreground sm:min-h-10 sm:min-w-9">»</button>
          </>
        ) : null}
      </div>

      <div role="progressbar" aria-label={`${rotulo}: ${atual} de ${maximoSeguro}`} aria-valuemin={0} aria-valuemax={maximoSeguro} aria-valuenow={Math.min(atual, maximoSeguro)} className="h-1 overflow-hidden rounded-full bg-muted">
        <div className={cn("vital-barra-fill h-full rounded-full", classes.barra, efeito)} style={{ width: `${percentual}%` }} />
      </div>

      {onAlterarTemporario || onAlterarMaximo ? (
        <div className="space-y-0.5">
          <div className="flex justify-end">
            <button
              type="button"
              aria-expanded={ajustesAbertos}
              aria-controls={`${id}-ajustes`}
              aria-label="Ajustar máximo e temporário"
              title="Ajustar máximo e temporário"
              onClick={() => setAjustesAbertos((valor) => !valor)}
              className="btn-tatil inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transicao-ui hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
          <div id={`${id}-ajustes`} data-aberto={ajustesAbertos} className="acordeao">
            <div className="acordeao-conteudo">
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background p-2">
                {onAlterarTemporario ? (
                  <label className="space-y-1 text-[10px] text-muted-foreground">
                    Temporário
                    <input type="number" min={0} value={rascunhoTemporario} onChange={(evento) => setRascunhoTemporario(evento.target.value)} onBlur={() => { const valor = Number(rascunhoTemporario); if (Number.isFinite(valor)) onAlterarTemporario(Math.max(0, Math.trunc(valor))); }} className="input-linha min-h-9 w-full font-[var(--font-mono)] text-xs tabular-nums text-foreground" />
                  </label>
                ) : null}
                {onAlterarMaximo ? (
                  <label className="space-y-1 text-[10px] text-muted-foreground">
                    Sobrescrever máximo
                    <input type="number" min={0} value={rascunhoMaximo} onChange={(evento) => setRascunhoMaximo(evento.target.value)} onBlur={() => { const valor = rascunhoMaximo.trim() === "" ? null : Number(rascunhoMaximo); if (valor === null || Number.isFinite(valor)) onAlterarMaximo(valor === null ? null : Math.max(0, Math.trunc(valor))); }} className="input-linha min-h-9 w-full font-[var(--font-mono)] text-xs tabular-nums text-foreground" />
                  </label>
                ) : null}
                {onAlterarMaximo && sobrescreverMax !== null ? <button type="button" onClick={() => { setRascunhoMaximo(""); onAlterarMaximo(null); }} className="btn-tatil col-span-2 min-h-9 rounded-md border border-border px-2 text-xs text-muted-foreground hover:text-foreground">Restaurar automático</button> : null}
              </div>
              {detalhesMaximo ? <div className="mt-1.5">{detalhesMaximo}</div> : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
