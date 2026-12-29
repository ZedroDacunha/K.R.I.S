"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

import { BarraControlesPortrait } from "@/components/portrait/BarraControlesPortrait";
import { VisualizacaoPortrait } from "@/components/portrait/VisualizacaoPortrait";
import { obterFichaPorId } from "@/lib/db/fichas";
import { recalcularFicha } from "@/lib/regras/motor";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { lerConfigPortrait, CANAL_PORTRAIT_LOCAL, lerMensagemCanalPortrait } from "@/lib/portrait/config";
import type { ConfigPortrait, RolagemOverlayPortrait } from "@/lib/portrait/config";
import { inscreverAgenteRealtime, inscreverCanalCampanha, type StatusConexaoRealtime } from "@/lib/supabase/realtime";
import { obterFichaCompartilhadaPorToken } from "@/lib/supabase/compartilhamento";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

type FontePortrait = "local" | "nuvem" | "compartilhado";
type EstadoPortrait = "carregando" | "pronto" | "erro";

function validarERecalcular(dados: unknown, id: string): Ficha {
  const validacao = fichaSchema.safeParse(dados);
  if (!validacao.success) throw new Error("A ficha recebida está inválida ou em formato incompatível.");
  if (validacao.data.id !== id) throw new Error("O link não corresponde à ficha solicitada.");
  return recalcularFicha(validacao.data);
}

function ConteudoPortrait() {
  const parametros = useParams<{ id: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const searchParams = useSearchParams();
  const configInicial = useMemo(() => lerConfigPortrait(new URLSearchParams(searchParams.toString())), [searchParams]);
  const [config, setConfig] = useState<ConfigPortrait>(configInicial);
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [estado, setEstado] = useState<EstadoPortrait>("carregando");
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [statusFonte, setStatusFonte] = useState<FontePortrait>(configInicial.token ? "compartilhado" : "local");
  const [ultimaLeitura, setUltimaLeitura] = useState<string | null>(null);
  const [statusRealtime, setStatusRealtime] = useState<StatusConexaoRealtime>("desconectado");
  const [rolagemAtiva, setRolagemAtiva] = useState<RolagemOverlayPortrait | null>(null);
  const [vitalPreview, setVitalPreview] = useState<{ pv: number; pe: number; san: number } | null>(null);
  const temporizadorRolagem = useRef<ReturnType<typeof setTimeout> | null>(null);
  const temporizadorPreview = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setConfig(configInicial), [configInicial]);

  const atualizarFicha = useCallback(async () => {
    if (!id) return;
    setMensagem(null);
    try {
      if (config.token) {
        setStatusFonte("compartilhado");
        const compartilhada = await obterFichaCompartilhadaPorToken(config.token);
        if (!compartilhada.ok) throw new Error(compartilhada.erro);
        const validada = validarERecalcular(compartilhada.dados, id);
        setFicha(validada);
        setEstado("pronto");
        setUltimaLeitura(new Date().toISOString());
        return;
      }

      const local = await obterFichaPorId(id).catch(() => null);
      if (local) {
        const validada = validarERecalcular(local, id);
        setFicha(validada);
        setStatusFonte("local");
        setEstado("pronto");
        setUltimaLeitura(new Date().toISOString());
        return;
      }

      if (!supabaseEstaConfigurado()) {
        throw new Error("Ficha não encontrada neste navegador. Para abrir uma ficha de outro dispositivo, entre na conta ou use um link de compartilhamento ativo.");
      }

      const cliente = criarClienteSupabaseNavegador();
      const { data: autenticacao, error: erroAuth } = await cliente.auth.getUser();
      if (erroAuth || !autenticacao.user) {
        throw new Error("Ficha não encontrada localmente. Entre na conta que possui a ficha ou use um token de compartilhamento ativo.");
      }

      const { data, error } = await cliente
        .from("agentes")
        .select("id,dados")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error("Não foi possível ler a ficha na nuvem. Verifique sua conexão e suas permissões.");
      if (!data) throw new Error("Ficha não encontrada ou sua conta não tem permissão para acessá-la.");
      const validada = validarERecalcular(data.dados, id);
      setFicha(validada);
      setStatusFonte("nuvem");
      setEstado("pronto");
      setUltimaLeitura(new Date().toISOString());
    } catch (causa) {
      setFicha(null);
      setEstado("erro");
      setMensagem(causa instanceof Error ? causa.message : "Não foi possível carregar esta ficha.");
    }
  }, [config.token, id]);

  useEffect(() => {
    let ativo = true;
    setEstado("carregando");
    void atualizarFicha().finally(() => {
      if (!ativo) return;
    });
    return () => { ativo = false; };
  }, [atualizarFicha]);

  useEffect(() => {
    if (config.fundo === "transparente") {
      document.documentElement.dataset.portraitTransparente = "true";
    } else {
      delete document.documentElement.dataset.portraitTransparente;
    }
    return () => {
      delete document.documentElement.dataset.portraitTransparente;
    };
  }, [config.fundo]);

  useEffect(() => {
    const usarPolling = statusFonte !== "nuvem" || statusRealtime !== "conectado";
    const temporizador = usarPolling && config.atualizarSegundos > 0
      ? window.setInterval(() => {
          if (!document.hidden) void atualizarFicha();
        }, config.atualizarSegundos * 1000)
      : null;
    const aoMudarVisibilidade = () => {
      if (!document.hidden) void atualizarFicha();
    };
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      if (temporizador !== null) window.clearInterval(temporizador);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, [atualizarFicha, config.atualizarSegundos, statusFonte, statusRealtime]);

  useEffect(() => {
    if (statusFonte !== "nuvem" || config.token || !supabaseEstaConfigurado() || !id) {
      setStatusRealtime("desconectado");
      return;
    }
    let ativo = true;
    const inscricao = inscreverAgenteRealtime(id, (registro) => {
      if (!ativo) return;
      const validacao = fichaSchema.safeParse(registro.dados);
      if (!validacao.success || validacao.data.id !== id) return;
      try {
        const atualizada = recalcularFicha(validacao.data);
        setFicha(atualizada);
        setUltimaLeitura(new Date().toISOString());
        setEstado("pronto");
      } catch {
        // Payload incompatível é ignorado; o polling de segurança permanece ativo.
      }
    }, (status) => { if (ativo) setStatusRealtime(status); });
    return () => { ativo = false; inscricao.encerrar(); };
  }, [config.token, id, statusFonte]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    let canal: BroadcastChannel | null = null;
    try {
      canal = new BroadcastChannel(CANAL_PORTRAIT_LOCAL);
      canal.onmessage = (evento: MessageEvent<unknown>) => {
        const mensagem = lerMensagemCanalPortrait(evento.data);
        if (!mensagem || mensagem.agenteId !== id) return;
        if (mensagem.tipo === "atualizar") {
          void atualizarFicha();
          return;
        }
        if (!config.mostrarDado) return;
        if (temporizadorRolagem.current) clearTimeout(temporizadorRolagem.current);
        setRolagemAtiva(mensagem.rolagem);
        temporizadorRolagem.current = setTimeout(() => setRolagemAtiva(null), 5000);
      };
    } catch {
      canal?.close();
    }
    return () => canal?.close();
  }, [atualizarFicha, config.mostrarDado, config.token, id]);

  useEffect(() => () => {
    if (temporizadorRolagem.current) clearTimeout(temporizadorRolagem.current);
    if (temporizadorPreview.current) clearTimeout(temporizadorPreview.current);
  }, []);

  useEffect(() => {
    if (!config.campanhaId || !config.mostrarDado || !supabaseEstaConfigurado()) return;
    let ativo = true;
    let encerrar: (() => Promise<void>) | null = null;
    async function assinarRolagens() {
      try {
        const cliente = criarClienteSupabaseNavegador();
        const { data, error } = await cliente.auth.getUser();
        if (error || !data.user || !ativo) return;
        const inscricao = await inscreverCanalCampanha({
          campanhaId: config.campanhaId as string,
          usuarioId: data.user.id,
          aoReceberRolagem(payload) {
            if (!ativo || !payload || typeof payload !== "object") return;
            const evento = payload as { eventType?: string; new?: Record<string, unknown> };
            if (evento.eventType && evento.eventType !== "INSERT") return;
            const linha = evento.new;
            if (!linha || linha.agente_id !== id || linha.oculta_mestre !== false) return;
            const resultado = linha.resultado;
            if (!resultado || typeof resultado !== "object") return;
            const registro = resultado as Record<string, unknown>;
            const tipo = registro.tipo;
            const rolados = tipo === "teste" && Array.isArray(registro.rolados)
              ? registro.rolados.filter((valor): valor is number => typeof valor === "number" && Number.isFinite(valor))
              : tipo === "expressao" && Array.isArray(registro.termos)
                ? registro.termos.flatMap((termo) => termo && typeof termo === "object" && Array.isArray((termo as Record<string, unknown>).rolados)
                  ? ((termo as Record<string, unknown>).rolados as unknown[]).filter((valor): valor is number => typeof valor === "number" && Number.isFinite(valor))
                  : [])
                : [];
            const notacao = tipo === "teste"
              ? String(registro.notacao ?? "Teste")
              : String(registro.expressaoAvaliada ?? registro.expressaoOriginal ?? "Expressão");
            const total = registro.total;
            if (typeof total !== "number" || !Number.isFinite(total)) return;
            const rolagem: RolagemOverlayPortrait = {
              id: String(linha.id ?? `${linha.criado_em ?? Date.now()}-${total}`),
              titulo: String(linha.titulo ?? registro.titulo ?? "Rolagem"),
              notacao,
              total,
              rolados,
              mantido: tipo === "teste" && typeof registro.mantido === "number" ? registro.mantido : undefined,
              criadoEm: String(linha.criado_em ?? new Date().toISOString()),
            };
            if (temporizadorRolagem.current) clearTimeout(temporizadorRolagem.current);
            setRolagemAtiva(rolagem);
            temporizadorRolagem.current = setTimeout(() => setRolagemAtiva(null), 5000);
          },
        });
        if (inscricao.ok) {
          if (!ativo) await inscricao.dados.encerrar();
          else encerrar = inscricao.dados.encerrar;
        }
      } catch {
        // A ausência de sessão ou de acesso à campanha não afeta o Portrait local.
      }
    }
    void assinarRolagens();
    return () => {
      ativo = false;
      if (encerrar) void encerrar();
    };
  }, [config.campanhaId, config.mostrarDado, id]);

  const testarDado = () => {
    const bytes = new Uint32Array(1);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
    const total = (bytes[0] % 20) + 1;
    const rolagem: RolagemOverlayPortrait = {
      id: `previa-${Date.now()}`, titulo: "Dado de prévia", notacao: "1d20", total,
      rolados: [total], criadoEm: new Date().toISOString(),
    };
    if (temporizadorRolagem.current) clearTimeout(temporizadorRolagem.current);
    setRolagemAtiva(rolagem);
    temporizadorRolagem.current = setTimeout(() => setRolagemAtiva(null), 5000);
  };

  const testarVital = (vital: "pv" | "pe" | "san", delta: number) => {
    if (!ficha) return;
    const base = vitalPreview ?? {
      pv: ficha.vitais.pv.atual, pe: ficha.vitais.pe.atual, san: ficha.vitais.sanidade.atual,
    };
    setVitalPreview({ ...base, [vital]: Math.max(0, base[vital] + delta) });
    if (temporizadorPreview.current) clearTimeout(temporizadorPreview.current);
    temporizadorPreview.current = setTimeout(() => setVitalPreview(null), 2500);
  };

  const vitaisCalculados = useMemo(() => {
    if (!ficha) return null;
    return calcularVitaisMaximos({
      classe: ficha.classe,
      atributos: ficha.atributos,
      nex: ficha.progressao.nex,
      niveisTranscender: ficha.progressao.niveisTranscender,
      perdaSanidadePermanente: ficha.vitais.sanidade.perdaPermanente,
      origemId: ficha.progressao.origemId,
      trilhaId: ficha.trilhaId,
      overrides: {
        pv: ficha.vitais.pv.sobrescreverMax,
        pe: ficha.vitais.pe.sobrescreverMax,
        sanidade: ficha.vitais.sanidade.sobrescreverMax,
      },
    });
  }, [ficha]);

  const fichaPreview = useMemo(() => vitalPreview && ficha ? {
    ...ficha,
    vitais: {
      ...ficha.vitais,
      pv: { ...ficha.vitais.pv, atual: vitalPreview.pv },
      pe: { ...ficha.vitais.pe, atual: vitalPreview.pe },
      sanidade: { ...ficha.vitais.sanidade, atual: vitalPreview.san },
    },
  } : ficha, [ficha, vitalPreview]);

  const alterarConfig = (parcial: Partial<ConfigPortrait>) => {
    setConfig((atual) => ({ ...atual, ...parcial }));
  };

  const classeFundo = config.fundo === "transparente"
    ? "bg-transparent"
    : config.fundo === "escuro"
      ? "bg-card"
      : "bg-muted";

  return (
    <main className={`min-h-screen w-full px-3 py-3 text-foreground ${classeFundo}`}>
      <div className={`mx-auto flex w-full flex-col items-center ${config.orientacao === "vertical" ? "max-w-sm" : "max-w-3xl"}`}>
        {estado === "carregando" ? (
          <p role="status" className="rounded-lg border border-border bg-card/90 px-4 py-3 text-sm text-foreground/70">Carregando ficha…</p>
        ) : null}
        {estado === "erro" ? (
          <div role="alert" className="w-full rounded-xl border border-border bg-card p-4 text-sm">
            <h1 className="font-semibold">Portrait indisponível</h1>
            <p className="mt-1 text-foreground/70">{mensagem}</p>
            {!config.obs ? <Link href="/agentes" className="mt-3 inline-block text-xs underline underline-offset-4">Voltar para Agentes</Link> : null}
          </div>
        ) : null}
        {estado === "pronto" && ficha && vitaisCalculados ? (
          <VisualizacaoPortrait ficha={fichaPreview ?? ficha} vitaisCalculados={vitaisCalculados} config={config} statusFonte={statusFonte} rolagemAtiva={rolagemAtiva} />
        ) : null}
        {!config.obs ? (
          <BarraControlesPortrait
            agenteId={id}
            config={config}
            onChange={alterarConfig}
            onAtualizar={() => void atualizarFicha()}
            statusFonte={statusFonte}
            ultimaLeitura={ultimaLeitura}
            onTestarDado={testarDado}
            onTestarVital={testarVital}
          />
        ) : null}
      </div>
    </main>
  );
}

export default function PaginaPortrait() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-transparent p-4 text-sm text-foreground/70">Carregando Portrait…</main>}>
      <ConteudoPortrait />
    </Suspense>
  );
}
