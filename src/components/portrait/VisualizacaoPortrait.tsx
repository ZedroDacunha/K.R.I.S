"use client";

import { useState } from "react";

import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { calcularPercentualVital, classificarEstadoVital, validarUrlAvatarPortrait } from "@/lib/portrait/config";
import type { ConfigPortrait } from "@/lib/portrait/config";
import type { VitaisMaximos } from "@/lib/regras/vitais";
import { iniciaisDeNome } from "@/lib/utils/texto";
import type { Ficha } from "@/schemas/ficha";

interface PropsVisualizacaoPortrait {
  ficha: Ficha;
  vitaisCalculados: VitaisMaximos;
  config: ConfigPortrait;
  statusFonte: "local" | "nuvem" | "compartilhado";
}

type Vital = {
  chave: "pv" | "pe" | "sanidade";
  rotulo: string;
  atual: number;
  temporario: number;
  maximo: number;
  cor: string;
};

function BarraVitalPortrait({ vital }: { vital: Vital }) {
  const percentual = calcularPercentualVital(vital.atual, vital.maximo);
  const estado = classificarEstadoVital(vital.atual, vital.maximo);
  const alerta = estado !== "normal" && vital.chave !== "pe";
  return (
    <div className={`space-y-1.5 rounded-lg border px-3 py-2 ${alerta ? "border-[hsl(var(--estado-sobrecarga))] bg-card/80" : "border-border bg-card/70"}`}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-foreground">{vital.rotulo}</span>
        <span className="flex items-center gap-2 tabular-nums text-foreground">
          {vital.atual} / {vital.maximo}
          {vital.temporario > 0 ? <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">+{vital.temporario} temporário</span> : null}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`${vital.rotulo}: ${vital.atual} de ${vital.maximo}`}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, vital.maximo)}
        aria-valuenow={Math.min(vital.atual, vital.maximo)}
      >
        <div className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${percentual}%`, backgroundColor: vital.cor }} />
      </div>
      {alerta ? <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{estado === "zerado" ? "Esgotado" : estado === "critico" ? "Estado crítico" : "Estado debilitado"}</p> : null}
    </div>
  );
}

export function VisualizacaoPortrait({ ficha, vitaisCalculados, config, statusFonte }: PropsVisualizacaoPortrait) {
  const [falhaAvatar, setFalhaAvatar] = useState(false);
  const avatar = validarUrlAvatarPortrait(ficha.avatarUrl);
  const classe = CLASSES_POR_CHAVE[ficha.classe];
  const vitais: Vital[] = [
    { chave: "pv" as const, rotulo: "Pontos de Vida", atual: ficha.vitais.pv.atual, temporario: ficha.vitais.pv.temporario, maximo: vitaisCalculados.pv.maxEfetivo, cor: "hsl(var(--vital-pv))" },
    { chave: "pe" as const, rotulo: "Pontos de Esforço", atual: ficha.vitais.pe.atual, temporario: ficha.vitais.pe.temporario, maximo: vitaisCalculados.pe.maxEfetivo, cor: "hsl(var(--vital-pe))" },
    { chave: "sanidade" as const, rotulo: "Sanidade", atual: ficha.vitais.sanidade.atual, temporario: ficha.vitais.sanidade.temporario, maximo: vitaisCalculados.sanidade.maxEfetivo, cor: "hsl(var(--vital-sanidade))" },
  ].filter((vital) => vital.chave === "pv" ? config.mostrarPv : vital.chave === "pe" ? config.mostrarPe : config.mostrarSan);
  const fonte = statusFonte === "local" ? "Local" : statusFonte === "nuvem" ? "Nuvem" : "Compartilhado";

  return (
    <article className={`w-full overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-4 text-foreground shadow-xl backdrop-blur-sm ${config.orientacao === "vertical" ? "max-w-sm" : "max-w-3xl"}`}>
      <div className={`flex gap-4 ${config.orientacao === "vertical" ? "flex-col" : "flex-col sm:flex-row"}`}>
        <div className={`flex min-w-0 items-center gap-3 ${config.orientacao === "vertical" ? "flex-col text-center" : ""}`}>
          {avatar && !falhaAvatar ? (
            <img src={avatar} alt="" onError={() => setFalhaAvatar(true)} className="h-20 w-20 shrink-0 rounded-xl border border-border object-cover" />
          ) : (
            <div aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-xl font-bold text-muted-foreground">
              {iniciaisDeNome(ficha.nome)}
            </div>
          )}
          {config.mostrarNome ? (
            <div className="min-w-0">
              <h1 className="break-words text-xl font-bold leading-tight">{ficha.nome}</h1>
              <p className="mt-1 text-xs text-muted-foreground">{classe.rotulo} · NEX {ficha.progressao.nex}%</p>
            </div>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {vitais.map((vital) => <BarraVitalPortrait key={vital.chave} vital={vital} />)}
        </div>
      </div>
      {config.mostrarCondicoes && ficha.condicoes.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3" aria-label="Condições ativas">
          {ficha.condicoes.map((condicao) => (
            <span key={condicao.id} className="rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground">{condicao.nome}</span>
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-right text-[9px] text-muted-foreground/70">{fonte}</p>
    </article>
  );
}
