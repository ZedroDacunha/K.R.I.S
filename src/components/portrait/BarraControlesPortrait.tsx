"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, RefreshCw } from "lucide-react";

import { gerarSnippetCssObs, lerConfigPortrait, montarUrlPortrait, validarCorHexSegura, validarUuidSimples } from "@/lib/portrait/config";
import type { ConfigPortrait } from "@/lib/portrait/config";

interface PropsBarraControlesPortrait {
  agenteId: string;
  config: ConfigPortrait;
  onChange: (parcial: Partial<ConfigPortrait>) => void;
  onAtualizar: () => void;
  statusFonte: "local" | "nuvem" | "compartilhado";
  ultimaLeitura: string | null;
  onTestarDado: () => void;
  onTestarVital: (vital: "pv" | "pe" | "san", delta: number) => void;
}

const CORES: Array<{ chave: "corDestaque" | "corPv" | "corPe" | "corSan" | "corTexto" | "corCard"; rotulo: string; padrao: string }> = [
  { chave: "corDestaque", rotulo: "Destaque", padrao: "#16a085" },
  { chave: "corPv", rotulo: "PV", padrao: "#dc4545" },
  { chave: "corPe", rotulo: "PE", padrao: "#3989dc" },
  { chave: "corSan", rotulo: "Sanidade", padrao: "#9870d5" },
  { chave: "corTexto", rotulo: "Texto", padrao: "#f2f2f2" },
  { chave: "corCard", rotulo: "Cartão", padrao: "#171b25" },
];

export function BarraControlesPortrait({ agenteId, config, onChange, onAtualizar, statusFonte, ultimaLeitura, onTestarDado, onTestarVital }: PropsBarraControlesPortrait) {
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState<string | null>(null);
  const [urlManual, setUrlManual] = useState<string | null>(null);
  const [cssCopiado, setCssCopiado] = useState(false);
  const [campanhaIdTexto, setCampanhaIdTexto] = useState(config.campanhaId ?? "");

  useEffect(() => setCampanhaIdTexto(config.campanhaId ?? ""), [config.campanhaId]);

  async function copiarTexto(texto: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(texto);
        return true;
      }
      const campo = document.createElement("textarea");
      campo.value = texto;
      campo.setAttribute("readonly", "");
      campo.style.position = "fixed";
      campo.style.opacity = "0";
      document.body.appendChild(campo);
      campo.select();
      const sucesso = document.execCommand("copy");
      campo.remove();
      return sucesso;
    } catch {
      return false;
    }
  }

  async function copiarUrl() {
    const url = `${window.location.origin}${montarUrlPortrait(agenteId, { ...config, obs: true })}`;
    setErroCopia(null);
    setUrlManual(null);
    if (await copiarTexto(url)) {
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } else {
      setCopiado(false);
      setUrlManual(url);
      setErroCopia("A cópia automática falhou. Selecione o endereço abaixo e copie manualmente.");
    }
  }

  async function copiarCss() {
    const sucesso = await copiarTexto(gerarSnippetCssObs(config));
    setCssCopiado(sucesso);
    window.setTimeout(() => setCssCopiado(false), 1800);
  }

  function restaurarVisual() {
    const padrao = lerConfigPortrait(new URLSearchParams());
    onChange({
      preset: padrao.preset, fonte: padrao.fonte, escala: padrao.escala, raio: padrao.raio,
      opacidadeCard: padrao.opacidadeCard, corDestaque: null, corPv: null, corPe: null,
      corSan: null, corTexto: null, corCard: null, mostrarDado: padrao.mostrarDado,
      animacoes: padrao.animacoes,
    });
  }

  const origem = statusFonte === "local" ? "Local" : statusFonte === "nuvem" ? "Nuvem" : "Link compartilhado";

  return (
    <section className="card-interativo mx-auto mt-4 w-full max-w-3xl space-y-3 rounded-xl border border-border/70 bg-card/80 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Controles do Portrait</h2>
        <Link href={`/agentes/${encodeURIComponent(agenteId)}`} className="text-xs text-foreground/70 underline underline-offset-4 hover:text-foreground">Voltar à ficha</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-xs text-foreground/70">Fundo
          <select value={config.fundo} onChange={(evento) => onChange({ fundo: evento.target.value as ConfigPortrait["fundo"] })} className="input-linha min-h-10 w-full border-b border-border bg-transparent px-1 py-2 text-foreground">
            <option value="transparente">Transparente</option><option value="escuro">Escuro</option><option value="tema">Tema</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-foreground/70">Orientação
          <select value={config.orientacao} onChange={(evento) => onChange({ orientacao: evento.target.value as ConfigPortrait["orientacao"] })} className="input-linha min-h-10 w-full border-b border-border bg-transparent px-1 py-2 text-foreground">
            <option value="horizontal">Horizontal</option><option value="vertical">Vertical</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-foreground/70">Atualização remota
          <select value={config.atualizarSegundos} onChange={(evento) => onChange({ atualizarSegundos: Number(evento.target.value) })} className="h-9 w-full rounded-lg border border-border bg-card px-2 text-foreground">
            <option value={0}>Manual</option><option value={3}>3s</option><option value={5}>5s</option><option value={10}>10s</option><option value={30}>30s</option>
          </select>
        </label>
        <div className="flex items-end"><button type="button" onClick={onAtualizar} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs hover:bg-muted"><RefreshCw className="h-3.5 w-3.5" />Atualizar agora</button></div>
      </div>

      <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
        <legend className="mb-2 text-xs text-foreground/70">Exibir</legend>
        {([
          ["mostrarNome", "Nome"], ["mostrarPv", "PV"], ["mostrarPe", "PE"],
          ["mostrarSan", "Sanidade"], ["mostrarCondicoes", "Condições"],
        ] as const).map(([chave, rotulo]) => <label key={chave} className="inline-flex items-center gap-1.5 text-xs"><input type="checkbox" checked={config[chave]} onChange={(evento) => onChange({ [chave]: evento.target.checked })} className="accent-[hsl(var(--accent))]" />{rotulo}</label>)}
      </fieldset>

      <label className="block space-y-1 text-xs text-foreground/70">Token de compartilhamento
        <input value={config.token ?? ""} onChange={(evento) => onChange({ token: evento.target.value.trim() || null })} placeholder="Cole o token somente-leitura" autoComplete="off" spellCheck={false} className="h-9 w-full rounded-lg border border-border bg-card px-3 text-foreground placeholder:text-foreground/50" />
      </label>
      <p className="rounded-lg border border-border bg-muted/50 p-2 text-[11px] leading-relaxed text-foreground/70">
        Sem <code>?token=</code>, a Fonte do OBS precisa de login ou de um token ativo. O IndexedDB é isolado por navegador e o RLS bloqueia leitura anônima de <code>public.agentes</code>.
      </p>

      <details className="rounded-lg border border-border p-3" open>
        <summary className="cursor-pointer font-semibold">Aparência e presets</summary>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs text-foreground/70">Preset
            <select value={config.preset} onChange={(evento) => onChange({ preset: evento.target.value as ConfigPortrait["preset"] })} className="h-9 w-full rounded-lg border border-border bg-card px-2 text-foreground">
              <option value="padrao">Padrão — Escuro equilibrado</option><option value="compacto">Compacto — Canto de tela</option>
              <option value="destaque">Destaque — Stream</option><option value="dossie">Dossiê — Ficha investigativa</option><option value="flutuante">Flutuante — Sem cartão</option>
            </select>
          </label>
          <label className="space-y-1 text-xs text-foreground/70">Fonte
            <select value={config.fonte} onChange={(evento) => onChange({ fonte: evento.target.value as ConfigPortrait["fonte"] })} className="h-9 w-full rounded-lg border border-border bg-card px-2 text-foreground">
              <option value="padrao">Padrão</option><option value="serif">Serifada</option><option value="mono">Monoespaçada</option><option value="display">Display</option>
            </select>
          </label>
          <label className="space-y-1 text-xs text-foreground/70">Escala: {config.escala.toFixed(2)}
            <input type="range" min="0.75" max="1.5" step="0.05" value={config.escala} onChange={(evento) => onChange({ escala: Math.min(1.5, Math.max(0.75, Number(evento.target.value))) })} className="w-full" />
          </label>
          <label className="space-y-1 text-xs text-foreground/70">Raio: {config.raio}px
            <input type="range" min="0" max="32" step="1" value={config.raio} onChange={(evento) => onChange({ raio: Math.min(32, Math.max(0, Number(evento.target.value))) })} className="w-full" />
          </label>
          <label className="space-y-1 text-xs text-foreground/70">Opacidade do cartão: {Math.round(config.opacidadeCard * 100)}%
            <input type="range" min="0" max="1" step="0.05" value={config.opacidadeCard} onChange={(evento) => onChange({ opacidadeCard: Math.min(1, Math.max(0, Number(evento.target.value))) })} className="w-full" disabled={config.preset === "flutuante"} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={config.mostrarDado} onChange={(evento) => onChange({ mostrarDado: evento.target.checked })} />Mostrar rolagens</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={config.animacoes} onChange={(evento) => onChange({ animacoes: evento.target.checked })} />Animações</label>
        </div>
      </details>

      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer font-semibold">Cores personalizadas</summary>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CORES.map(({ chave, rotulo, padrao }) => <div key={chave} className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor={`portrait-${chave}`}>{rotulo}</label>
            <div className="flex items-center gap-2"><input id={`portrait-${chave}`} type="color" value={validarCorHexSegura(config[chave])?.slice(0, 7) ?? padrao} onChange={(evento) => onChange({ [chave]: validarCorHexSegura(evento.target.value) })} className="h-8 w-10 cursor-pointer rounded border border-border bg-card p-0.5" />
              {config[chave] ? <button type="button" onClick={() => onChange({ [chave]: null })} className="text-[10px] underline">Padrão</button> : null}
            </div>
          </div>)}
        </div>
      </details>

      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer font-semibold">Rolagens ao vivo (opcional)</summary>
        <label className="mt-3 block space-y-1 text-xs text-foreground/70">UUID da campanha
          <input value={campanhaIdTexto} onChange={(evento) => { const valor = evento.target.value; setCampanhaIdTexto(valor); if (validarUuidSimples(valor)) onChange({ campanhaId: valor }); else if (!valor.trim()) onChange({ campanhaId: null }); }} onBlur={() => { if (campanhaIdTexto && !validarUuidSimples(campanhaIdTexto)) setCampanhaIdTexto(config.campanhaId ?? ""); }} placeholder="00000000-0000-4000-8000-000000000000" spellCheck={false} className="h-9 w-full rounded-lg border border-border bg-card px-3 text-foreground" />
        </label>
        <p className="mt-2 text-[11px] leading-relaxed text-foreground/70">Rolagens locais no mesmo navegador funcionam sem login. Rolagens de campanha exigem sessão autenticada e participação autorizada. Rolagens ocultas do mestre nunca aparecem neste overlay.</p>
      </details>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onTestarDado} className="rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted">Testar dado</button>
        <button type="button" onClick={() => onTestarVital("pv", -5)} className="rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted">Testar dano (-5)</button>
        <button type="button" onClick={() => onTestarVital("pv", 5)} className="rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted">Testar cura (+5)</button>
        <button type="button" onClick={restaurarVisual} className="rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted">Restaurar visual</button>
      </div>

      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer font-semibold">CSS para OBS (Custom CSS)</summary>
        <textarea readOnly value={gerarSnippetCssObs(config)} rows={15} className="mt-3 w-full rounded-lg border border-border bg-background p-3 font-mono text-[11px] text-foreground" />
        <button type="button" onClick={() => void copiarCss()} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-accent-foreground"><Copy className="h-3.5 w-3.5" />{cssCopiado ? "CSS copiado" : "Copiar CSS"}</button>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-foreground/70">Origem: <strong className="text-foreground">{origem}</strong>{ultimaLeitura ? <span> · Última leitura: {new Date(ultimaLeitura).toLocaleTimeString("pt-BR")}</span> : null}</div>
        <button type="button" onClick={() => void copiarUrl()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3 font-medium text-accent-foreground hover:opacity-90"><Copy className="h-3.5 w-3.5" />{copiado ? "Copiado" : "Copiar URL para OBS"}</button>
      </div>
      {erroCopia ? <p role="status" className="text-xs text-foreground/70">{erroCopia}</p> : null}
      {urlManual ? <input aria-label="URL do Portrait para copiar manualmente" readOnly value={urlManual} onFocus={(evento) => evento.currentTarget.select()} className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs text-foreground" /> : null}
    </section>
  );
}
