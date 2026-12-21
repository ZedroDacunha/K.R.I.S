"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, RefreshCw } from "lucide-react";

import { montarUrlPortrait } from "@/lib/portrait/config";
import type { ConfigPortrait } from "@/lib/portrait/config";

interface PropsBarraControlesPortrait {
  agenteId: string;
  config: ConfigPortrait;
  onChange: (parcial: Partial<ConfigPortrait>) => void;
  onAtualizar: () => void;
  statusFonte: "local" | "nuvem" | "compartilhado";
  ultimaLeitura: string | null;
}

export function BarraControlesPortrait({
  agenteId,
  config,
  onChange,
  onAtualizar,
  statusFonte,
  ultimaLeitura,
}: PropsBarraControlesPortrait) {
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState<string | null>(null);
  const [urlManual, setUrlManual] = useState<string | null>(null);

  async function copiarUrl() {
    const url = `${window.location.origin}${montarUrlPortrait(agenteId, { ...config, obs: true })}`;
    setErroCopia(null);
    setUrlManual(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const campo = document.createElement("textarea");
        campo.value = url;
        campo.setAttribute("readonly", "");
        campo.style.position = "fixed";
        campo.style.opacity = "0";
        document.body.appendChild(campo);
        campo.select();
        const sucesso = document.execCommand("copy");
        campo.remove();
        if (!sucesso) throw new Error("A cópia automática não está disponível neste navegador.");
      }
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
      setCopiado(false);
      setUrlManual(url);
      setErroCopia("A cópia automática falhou. Selecione o endereço abaixo e copie manualmente.");
    }
  }

  const origem = statusFonte === "local" ? "Local" : statusFonte === "nuvem" ? "Nuvem" : "Link compartilhado";

  return (
    <section className="mx-auto mt-4 w-full max-w-3xl space-y-3 rounded-xl border border-border bg-card p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Controles do Portrait</h2>
        <Link href={`/agentes/${encodeURIComponent(agenteId)}`} className="text-xs text-foreground/70 underline underline-offset-4 hover:text-foreground">Voltar à ficha</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-xs text-foreground/70">Fundo
          <select value={config.fundo} onChange={(evento) => onChange({ fundo: evento.target.value as ConfigPortrait["fundo"] })} className="h-9 w-full rounded-lg border border-border bg-card px-2 text-foreground">
            <option value="transparente">Transparente</option>
            <option value="escuro">Escuro</option>
            <option value="tema">Tema</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-foreground/70">Orientação
          <select value={config.orientacao} onChange={(evento) => onChange({ orientacao: evento.target.value as ConfigPortrait["orientacao"] })} className="h-9 w-full rounded-lg border border-border bg-card px-2 text-foreground">
            <option value="horizontal">Horizontal</option>
            <option value="vertical">Vertical</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-foreground/70">Atualização remota
          <select value={config.atualizarSegundos} onChange={(evento) => onChange({ atualizarSegundos: Number(evento.target.value) })} className="h-9 w-full rounded-lg border border-border bg-card px-2 text-foreground">
            <option value={0}>Manual</option>
            <option value={3}>3s</option>
            <option value={5}>5s</option>
            <option value={10}>10s</option>
            <option value={30}>30s</option>
          </select>
        </label>
        <div className="flex items-end">
          <button type="button" onClick={onAtualizar} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs hover:bg-muted">
            <RefreshCw className="h-3.5 w-3.5" />Atualizar agora
          </button>
        </div>
      </div>

      <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
        <legend className="mb-2 text-xs text-foreground/70">Exibir</legend>
        {([
          ["mostrarNome", "Nome"],
          ["mostrarPv", "PV"],
          ["mostrarPe", "PE"],
          ["mostrarSan", "Sanidade"],
          ["mostrarCondicoes", "Condições"],
        ] as const).map(([chave, rotulo]) => (
          <label key={chave} className="inline-flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={config[chave]} onChange={(evento) => onChange({ [chave]: evento.target.checked })} className="accent-[hsl(var(--accent))]" />
            {rotulo}
          </label>
        ))}
      </fieldset>

      <label className="block space-y-1 text-xs text-foreground/70">Token de compartilhamento
        <input value={config.token ?? ""} onChange={(evento) => onChange({ token: evento.target.value.trim() || null })} placeholder="Cole o token somente-leitura" autoComplete="off" spellCheck={false} className="h-9 w-full rounded-lg border border-border bg-card px-3 text-foreground placeholder:text-foreground/50" />
      </label>
      <p className="rounded-lg border border-border bg-muted/50 p-2 text-[11px] leading-relaxed text-foreground/70">
        Sem <code>?token=</code>, a Fonte do OBS precisa de login ou de um token ativo. O IndexedDB é isolado por navegador e o RLS bloqueia leitura anônima de <code>public.agentes</code>.
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-foreground/70">
          Origem: <strong className="text-foreground">{origem}</strong>
          {ultimaLeitura ? <span> · Última leitura: {new Date(ultimaLeitura).toLocaleTimeString("pt-BR")}</span> : null}
        </div>
        <button type="button" onClick={() => void copiarUrl()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3 font-medium text-accent-foreground hover:opacity-90">
          <Copy className="h-3.5 w-3.5" />{copiado ? "Copiado" : "Copiar URL para OBS"}
        </button>
      </div>
      {erroCopia ? <p role="status" className="text-xs text-foreground/70">{erroCopia}</p> : null}
      {urlManual ? <input aria-label="URL do Portrait para copiar manualmente" readOnly value={urlManual} onFocus={(evento) => evento.currentTarget.select()} className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs text-foreground" /> : null}
    </section>
  );
}
