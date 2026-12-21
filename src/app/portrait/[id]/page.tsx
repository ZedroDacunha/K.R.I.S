"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

import { BarraControlesPortrait } from "@/components/portrait/BarraControlesPortrait";
import { VisualizacaoPortrait } from "@/components/portrait/VisualizacaoPortrait";
import { obterFichaPorId } from "@/lib/db/fichas";
import { recalcularFicha } from "@/lib/regras/motor";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { lerConfigPortrait, CANAL_PORTRAIT_LOCAL } from "@/lib/portrait/config";
import type { ConfigPortrait } from "@/lib/portrait/config";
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
    const temporizador = config.atualizarSegundos > 0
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
  }, [atualizarFicha, config.atualizarSegundos]);

  useEffect(() => {
    if (config.token || typeof BroadcastChannel === "undefined") return;
    let canal: BroadcastChannel | null = null;
    try {
      canal = new BroadcastChannel(CANAL_PORTRAIT_LOCAL);
      canal.onmessage = (evento: MessageEvent<{ agenteId?: string }>) => {
        if (evento.data?.agenteId === id) void atualizarFicha();
      };
    } catch {
      canal?.close();
    }
    return () => canal?.close();
  }, [atualizarFicha, config.token, id]);

  const vitaisCalculados = useMemo(() => {
    if (!ficha) return null;
    return calcularVitaisMaximos({
      classe: ficha.classe,
      atributos: ficha.atributos,
      nex: ficha.progressao.nex,
      niveisTranscender: ficha.progressao.niveisTranscender,
      overrides: {
        pv: ficha.vitais.pv.sobrescreverMax,
        pe: ficha.vitais.pe.sobrescreverMax,
        sanidade: ficha.vitais.sanidade.sobrescreverMax,
      },
    });
  }, [ficha]);

  const alterarConfig = (parcial: Partial<ConfigPortrait>) => {
    setConfig((atual) => ({ ...atual, ...parcial }));
  };

  const classeFundo = config.fundo === "transparente"
    ? "bg-transparent"
    : config.fundo === "escuro"
      ? "bg-card"
      : "bg-background";

  return (
    <main className={`min-h-screen w-full px-3 py-3 text-foreground ${classeFundo}`}>
      <div className={`mx-auto flex w-full flex-col items-center ${config.orientacao === "vertical" ? "max-w-sm" : "max-w-3xl"}`}>
        {estado === "carregando" ? (
          <p role="status" className="rounded-lg border border-border bg-card/90 px-4 py-3 text-sm text-muted-foreground">Carregando ficha…</p>
        ) : null}
        {estado === "erro" ? (
          <div role="alert" className="w-full rounded-xl border border-border bg-card p-4 text-sm">
            <h1 className="font-semibold">Portrait indisponível</h1>
            <p className="mt-1 text-muted-foreground">{mensagem}</p>
            {!config.obs ? <Link href="/agentes" className="mt-3 inline-block text-xs underline underline-offset-4">Voltar para Agentes</Link> : null}
          </div>
        ) : null}
        {estado === "pronto" && ficha && vitaisCalculados ? (
          <VisualizacaoPortrait ficha={ficha} vitaisCalculados={vitaisCalculados} config={config} statusFonte={statusFonte} />
        ) : null}
        {!config.obs ? (
          <BarraControlesPortrait
            agenteId={id}
            config={config}
            onChange={alterarConfig}
            onAtualizar={() => void atualizarFicha()}
            statusFonte={statusFonte}
            ultimaLeitura={ultimaLeitura}
          />
        ) : null}
      </div>
    </main>
  );
}

export default function PaginaPortrait() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-transparent p-4 text-sm text-muted-foreground">Carregando Portrait…</main>}>
      <ConteudoPortrait />
    </Suspense>
  );
}
