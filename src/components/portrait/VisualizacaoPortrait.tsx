"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Dices } from "lucide-react";

import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { calcularPercentualVital, classificarEstadoVital, obterEstilosCustomPortrait, validarUrlAvatarPortrait } from "@/lib/portrait/config";
import type { ConfigPortrait, RolagemOverlayPortrait } from "@/lib/portrait/config";
import type { VitaisMaximos } from "@/lib/regras/vitais";
import { iniciaisDeNome } from "@/lib/utils/texto";
import type { Ficha } from "@/schemas/ficha";

interface PropsVisualizacaoPortrait {
  ficha: Ficha;
  vitaisCalculados: VitaisMaximos;
  config: ConfigPortrait;
  statusFonte: "local" | "nuvem" | "compartilhado";
  rolagemAtiva?: RolagemOverlayPortrait | null;
}
type Vital = { chave: "pv" | "pe" | "sanidade"; rotulo: string; atual: number; temporario: number; maximo: number; cor: string };
let sequenciaDeltaVital = 0;
type DeltaVital = { valor: number; tipo: "dano" | "cura"; id: number } | null;

function BarraVitalPortrait({ vital, delta, animacoes, preset }: { vital: Vital; delta: DeltaVital; animacoes: boolean; preset: ConfigPortrait["preset"] }) {
  const percentual = calcularPercentualVital(vital.atual, vital.maximo);
  const estado = classificarEstadoVital(vital.atual, vital.maximo);
  const alerta = estado !== "normal" && vital.chave !== "pe";
  const chaveBarra = vital.chave === "sanidade" ? "san" : vital.chave;
  const classeAnimacao = animacoes && delta ? delta.tipo === "dano" ? "portrait-anim-dano" : "portrait-anim-cura" : "";
  return (
    <div className={`relative space-y-1.5 rounded-lg border px-3 py-2 ${preset === "flutuante" ? "border-border/50 bg-transparent shadow-[0_1px_3px_rgb(0_0_0/65%)]" : alerta ? "border-[hsl(var(--estado-sobrecarga))] bg-card/80" : "border-border bg-card/70"}`}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-foreground tabular-nums">{vital.rotulo}</span>
        <span className="flex items-center gap-2 tabular-nums text-foreground">{vital.atual} / {vital.maximo}
          {vital.temporario > 0 ? <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-foreground/70">+{vital.temporario} temporário</span> : null}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${vital.rotulo}: ${vital.atual} de ${vital.maximo}`} aria-valuemin={0} aria-valuemax={Math.max(0, vital.maximo)} aria-valuenow={Math.min(vital.atual, vital.maximo)}>
        <div data-portrait-barra={chaveBarra} className={`h-full rounded-full transition-[width] duration-[var(--dur-modal)] ease-[var(--ease-out-clean)] motion-reduce:transition-none ${classeAnimacao}`} style={{ width: `${percentual}%`, backgroundColor: vital.cor }} />
      </div>
      {delta && animacoes ? <span key={delta.id} className={`absolute -right-1 -top-2 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-bold shadow-lg ${delta.tipo === "dano" ? "text-red-500" : "text-green-500"} portrait-anim-delta`}>{delta.valor > 0 ? "+" : ""}{delta.valor}</span> : null}
      {alerta ? <p className="text-[10px] uppercase tracking-wider text-foreground/70">{estado === "zerado" ? "Esgotado" : estado === "critico" ? "Estado crítico" : "Estado debilitado"}</p> : null}
    </div>
  );
}

const CLASSES_PRESET: Record<ConfigPortrait["preset"], string> = {
  padrao: "rounded-2xl border border-border/80 bg-card/95 p-4 shadow-xl backdrop-blur-sm",
  compacto: "rounded-lg border border-border/70 bg-card/90 p-2 shadow-md",
  destaque: "rounded-2xl border-2 border-accent bg-card p-5 shadow-2xl",
  dossie: "rounded-sm border-l-4 border-y border-r border-border bg-card/95 p-4 shadow-lg",
  flutuante: "border-0 bg-transparent p-2 shadow-none backdrop-blur-0",
};

export function VisualizacaoPortrait({ ficha, vitaisCalculados, config, statusFonte, rolagemAtiva = null }: PropsVisualizacaoPortrait) {
  const [falhaAvatar, setFalhaAvatar] = useState(false);
  const [deltas, setDeltas] = useState<Record<string, DeltaVital>>({ pv: null, pe: null, sanidade: null });
  const valoresAnteriores = useRef<{ pv: number; pe: number; san: number } | null>(null);
  const temporizadores = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const avatar = validarUrlAvatarPortrait(ficha.avatarUrl);
  const classe = CLASSES_POR_CHAVE[ficha.classe];

  useEffect(() => {
    const atual = { pv: ficha.vitais.pv.atual, pe: ficha.vitais.pe.atual, san: ficha.vitais.sanidade.atual };
    const anterior = valoresAnteriores.current;
    valoresAnteriores.current = atual;
    if (!anterior || !config.animacoes) {
      setDeltas({ pv: null, pe: null, sanidade: null });
      return;
    }
    const proximos: Record<string, DeltaVital> = { pv: null, pe: null, sanidade: null };
    for (const chave of ["pv", "pe", "san"] as const) {
      const diferenca = atual[chave] - anterior[chave];
      if (diferenca === 0) continue;
      const chaveEstado = chave === "san" ? "sanidade" : chave;
      proximos[chaveEstado] = { valor: diferenca, tipo: diferenca < 0 ? "dano" : "cura", id: ++sequenciaDeltaVital };
      if (temporizadores.current[chaveEstado]) clearTimeout(temporizadores.current[chaveEstado]);
      temporizadores.current[chaveEstado] = setTimeout(() => setDeltas((estado) => ({ ...estado, [chaveEstado]: null })), 1800);
    }
    setDeltas(proximos);
  }, [ficha.vitais.pv.atual, ficha.vitais.pe.atual, ficha.vitais.sanidade.atual, config.animacoes]);

  useEffect(() => () => Object.values(temporizadores.current).forEach(clearTimeout), []);

  const vitais: Vital[] = [
    { chave: "pv" as const, rotulo: "Pontos de Vida", atual: ficha.vitais.pv.atual, temporario: ficha.vitais.pv.temporario, maximo: vitaisCalculados.pv.maxEfetivo, cor: "var(--portrait-cor-pv, hsl(var(--vital-pv)))" },
    { chave: "pe" as const, rotulo: "Pontos de Esforço", atual: ficha.vitais.pe.atual, temporario: ficha.vitais.pe.temporario, maximo: vitaisCalculados.pe.maxEfetivo, cor: "var(--portrait-cor-pe, hsl(var(--vital-pe)))" },
    { chave: "sanidade" as const, rotulo: "Sanidade", atual: ficha.vitais.sanidade.atual, temporario: ficha.vitais.sanidade.temporario, maximo: vitaisCalculados.sanidade.maxEfetivo, cor: "var(--portrait-cor-san, hsl(var(--vital-sanidade)))" },
  ].filter((vital) => vital.chave === "pv" ? config.mostrarPv : vital.chave === "pe" ? config.mostrarPe : config.mostrarSan);
  const fonte = statusFonte === "local" ? "Local" : statusFonte === "nuvem" ? "Nuvem" : "Compartilhado";
  const estilos = obterEstilosCustomPortrait(config) as CSSProperties;

  return (
    <article data-portrait-raiz="" data-portrait-preset={config.preset} data-portrait-orientacao={config.orientacao}
      style={{ ...estilos, transform: "scale(var(--portrait-escala))", transformOrigin: "top center", borderRadius: "var(--portrait-raio)", color: "var(--portrait-cor-texto, hsl(var(--foreground)))", fontFamily: "var(--portrait-fonte)", backgroundColor: config.preset === "flutuante" ? "transparent" : "color-mix(in srgb, var(--portrait-cor-card, hsl(var(--card))) calc(var(--portrait-opacidade-card) * 100%), transparent)" }}
      className={`w-full overflow-hidden text-foreground ${CLASSES_PRESET[config.preset]} ${config.orientacao === "vertical" ? "max-w-sm" : "max-w-3xl"} ${config.preset === "compacto" ? "text-xs" : ""}`}>
      <div className={`flex gap-4 ${config.orientacao === "vertical" ? "flex-col" : "flex-col sm:flex-row"}`}>
        <div className={`flex min-w-0 items-center gap-3 ${config.orientacao === "vertical" ? "flex-col text-center" : ""}`}>
          {avatar && !falhaAvatar ? <img data-portrait-avatar="" src={avatar} alt="" onError={() => setFalhaAvatar(true)} className={`h-20 w-20 shrink-0 border border-border object-cover ${config.preset === "dossie" ? "rounded-sm" : "rounded-xl"}`} /> :
            <div data-portrait-avatar="" aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-xl font-bold text-foreground/70">{iniciaisDeNome(ficha.nome)}</div>}
          {config.mostrarNome ? <div className="min-w-0">
            <h1 data-portrait-nome="" style={{ color: "var(--portrait-cor-destaque, var(--portrait-cor-texto, hsl(var(--foreground))))" }} className={`break-words font-[var(--font-titulo)] font-bold leading-tight ${config.preset === "compacto" ? "text-base" : "text-xl"}`}>{ficha.nome}</h1>
            <p className="mt-1 text-xs font-medium text-foreground/80 tabular-nums">{classe.rotulo} · NEX {ficha.progressao.nex}%</p>
          </div> : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">{vitais.map((vital) => <BarraVitalPortrait key={vital.chave} vital={vital} delta={deltas[vital.chave]} animacoes={config.animacoes} preset={config.preset} />)}</div>
      </div>
      {config.mostrarCondicoes && ficha.condicoes.length > 0 ? <div data-portrait-condicoes="" className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3" aria-label="Condições ativas">
        {ficha.condicoes.map((condicao) => <span key={condicao.id} className="max-w-full break-words rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground">{condicao.nome}{condicao.duracao ? ` · ${condicao.duracao}` : ""}</span>)}
      </div> : null}
      {config.mostrarDado && rolagemAtiva ? <section data-portrait-dado="" key={rolagemAtiva.id} className={`mt-3 rounded-xl border border-accent/50 bg-card/95 p-3 shadow-xl ${config.animacoes ? "portrait-anim-dado" : ""}`}>
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground"><Dices aria-hidden="true" className="h-4 w-4" />{rolagemAtiva.titulo}</div>
        <div className="mt-1 flex items-center justify-between gap-3 tabular-nums"><div className="min-w-0"><p className="text-xs text-foreground/70">{rolagemAtiva.notacao}</p>
          {rolagemAtiva.rolados?.length ? <p className="mt-1 text-[11px] text-foreground/70">Dados: {rolagemAtiva.rolados.join(", ")}{rolagemAtiva.mantido !== undefined ? ` · Mantido: ${rolagemAtiva.mantido}` : ""}</p> : null}</div>
          <strong style={{ color: "var(--portrait-cor-destaque, hsl(var(--accent)))" }} className="text-3xl tabular-nums">{rolagemAtiva.total}</strong>
        </div>
      </section> : null}
      <p className="mt-2 text-right text-[9px] text-foreground/60">{fonte}</p>
    </article>
  );
}
