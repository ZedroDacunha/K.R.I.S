"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowLeftToLine, ArrowRight, ArrowRightToLine, Radio, RefreshCw, Shield, Users } from "lucide-react";

import { PainelIniciativa } from "@/components/escudo/PainelIniciativa";
import { AvisoEstado, Badge, Botao, Cartao } from "@/components/ui/controles";
import { avancarTurno, ordenarIniciativa, voltarTurno } from "@/lib/escudo/logica";
import { listarMinhasCampanhas } from "@/lib/supabase/campanhas";
import { atualizarSessaoEscudo, obterOuCriarSessaoAtiva, obterSessaoAtiva } from "@/lib/supabase/escudo";
import { inscreverCanalCampanha } from "@/lib/supabase/realtime";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { itemIniciativaSchema, sessaoEscudoSchema } from "@/schemas/escudo";
import type { Campanha } from "@/schemas/campanha";
import type { ItemIniciativa, SessaoEscudo } from "@/schemas/escudo";
import { useSessaoStore } from "@/store/sessaoStore";

type EstadoAcesso = "carregando" | "offline" | "login" | "pronto" | "erro";

function converterSessaoRealtime(payload: unknown): SessaoEscudo | null {
  if (typeof payload !== "object" || payload === null) return null;
  const registro = payload as { new?: Record<string, unknown> };
  const linha = registro.new;
  if (!linha) return null;
  const validacao = sessaoEscudoSchema.safeParse({
    id: linha.id,
    campanhaId: linha.campanha_id,
    nome: linha.nome,
    ativa: linha.ativa,
    rodadaAtual: linha.rodada_atual,
    turnoAtual: linha.turno_atual,
    iniciativa: linha.iniciativa,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
  });
  return validacao.success ? validacao.data : null;
}

export default function PaginaEscudo() {
  const parametros = useParams<{ campanhaId: string }>();
  const campanhaId = parametros.campanhaId;
  const [estadoAcesso, setEstadoAcesso] = useState<EstadoAcesso>("carregando");
  const [campanha, setCampanha] = useState<Campanha | null>(null);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [ehMestre, setEhMestre] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [statusCanal, setStatusCanal] = useState<"conectando" | "conectado" | "erro" | "desconectado">("conectando");
  const sessao = useSessaoStore((estado) => estado.sessaoEscudo);
  const presentes = useSessaoStore((estado) => estado.presentes);
  const definirSessao = useSessaoStore((estado) => estado.definirSessaoEscudo);
  const definirCampanhaAtiva = useSessaoStore((estado) => estado.definirCampanhaAtiva);
  const definirPresentes = useSessaoStore((estado) => estado.definirPresentes);
  const definirStatusConexao = useSessaoStore((estado) => estado.definirStatusConexao);
  const limparSessao = useSessaoStore((estado) => estado.limparSessao);

  const recarregarSessao = useCallback(async () => {
    if (!campanhaId) return;
    const resultado = ehMestre
      ? await obterOuCriarSessaoAtiva(campanhaId)
      : await obterSessaoAtiva(campanhaId);
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    definirSessao(resultado.dados);
  }, [campanhaId, ehMestre, definirSessao]);

  useEffect(() => {
    let ativo = true;
    async function iniciar() {
      limparSessao();
      if (!supabaseEstaConfigurado()) {
        setEstadoAcesso("offline");
        return;
      }
      try {
        const cliente = criarClienteSupabaseNavegador();
        const { data, error: erroAuth } = await cliente.auth.getUser();
        if (!ativo) return;
        if (erroAuth || !data.user) {
          setEstadoAcesso("login");
          return;
        }
        setUsuarioId(data.user.id);
        const resultado = await listarMinhasCampanhas();
        if (!ativo) return;
        if (!resultado.ok) {
          setErro(resultado.erro);
          setEstadoAcesso("erro");
          return;
        }
        const encontrada = resultado.dados.find((item) => item.id === campanhaId);
        if (!encontrada) {
          setErro("Esta campanha não está disponível para sua conta.");
          setEstadoAcesso("erro");
          return;
        }
        const mestre = encontrada.mestreId === data.user.id;
        setCampanha(encontrada);
        setEhMestre(mestre);
        definirCampanhaAtiva(campanhaId);

        const sessaoResultado = mestre
          ? await obterOuCriarSessaoAtiva(campanhaId)
          : await obterSessaoAtiva(campanhaId);
        if (!ativo) return;
        if (!sessaoResultado.ok) {
          setErro(sessaoResultado.erro);
        } else {
          definirSessao(sessaoResultado.dados);
        }

        const inscricao = await inscreverCanalCampanha({
          campanhaId,
          usuarioId: data.user.id,
          aoAtualizarSessao(payload) {
            const atualizada = converterSessaoRealtime(payload);
            if (atualizada) definirSessao(atualizada);
          },
          aoAtualizarPresenca(presenca) {
            const lista = Object.values(presenca).flat() as Array<{ userId: string }>;
            definirPresentes(lista.map((item) => ({ userId: item.userId })));
          },
          aoMudarStatus(status) {
            setStatusCanal(status);
            definirStatusConexao(status);
          },
        });
        if (!ativo) {
          if (inscricao.ok) await inscricao.dados.encerrar();
          return;
        }
        if (!inscricao.ok) {
          setErro(inscricao.erro);
          setStatusCanal("erro");
        } else {
          await inscricao.dados.atualizarPresenca();
          canalAtual = inscricao.dados;
        }
        setEstadoAcesso("pronto");
      } catch (causa) {
        if (ativo) {
          setErro(causa instanceof Error ? causa.message : "Não foi possível abrir o Escudo.");
          setEstadoAcesso("erro");
        }
      }
    }
    let canalAtual: { encerrar: () => Promise<void> } | null = null;
    void iniciar();
    return () => {
      ativo = false;
      if (canalAtual) void canalAtual.encerrar();
      limparSessao();
    };
  }, [campanhaId, definirCampanhaAtiva, definirPresentes, definirSessao, definirStatusConexao, limparSessao]);

  async function salvar(parcial: Partial<Pick<SessaoEscudo, "rodadaAtual" | "turnoAtual" | "iniciativa">>) {
    if (!sessao || !ehMestre) return;
    setSalvando(true);
    setErro(null);
    const resultado = await atualizarSessaoEscudo(sessao.id, parcial);
    if (resultado.ok) definirSessao(resultado.dados);
    else setErro(resultado.erro);
    setSalvando(false);
  }

  async function salvarIniciativa(itens: ItemIniciativa[]) {
    const ordenados = ordenarIniciativa(itens);
    const validacao = itemIniciativaSchema.array().safeParse(ordenados);
    if (!validacao.success) {
      setErro(validacao.error.issues[0]?.message ?? "Revise os participantes da iniciativa.");
      return;
    }
    await salvar({
      iniciativa: ordenados,
      turnoAtual: Math.min(sessao?.turnoAtual ?? 0, Math.max(0, ordenados.length - 1)),
    });
  }

  async function mudarTurno(direcao: "avancar" | "voltar") {
    if (!sessao) return;
    const itens = ordenarIniciativa(sessao.iniciativa);
    const posicao = direcao === "avancar"
      ? avancarTurno(sessao.rodadaAtual, sessao.turnoAtual, itens.length)
      : voltarTurno(sessao.rodadaAtual, sessao.turnoAtual, itens.length);
    await salvar(posicao);
  }

  const itens = useMemo(() => sessao ? ordenarIniciativa(sessao.iniciativa) : [], [sessao]);
  const participanteAtual = itens[sessao?.turnoAtual ?? 0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link href="/campanhas" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />Voltar para campanhas
          </Link>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">Fase 3 · Mesa em andamento</p>
            <h1 className="text-3xl font-bold tracking-tight">Escudo</h1>
            <p className="mt-1 text-sm text-muted-foreground">{campanha?.nome ?? "Carregando campanha…"}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variante={ehMestre ? "destaque" : "neutro"}>{ehMestre ? "Mestre" : "Jogador"}</Badge>
          <Badge variante={statusCanal === "conectado" ? "sucesso" : statusCanal === "erro" ? "erro" : "neutro"}>
            <Radio className="h-3 w-3" />{statusCanal === "conectado" ? "Ao vivo" : statusCanal === "erro" ? "Sem conexão" : "Conectando"}
          </Badge>
        </div>
      </header>

      {estadoAcesso === "carregando" ? <p role="status" className="py-12 text-center text-sm text-muted-foreground">Verificando acesso à campanha…</p> : null}
      {estadoAcesso === "offline" ? <AvisoEstado variante="alerta" titulo="Escudo indisponível offline">O Escudo usa a sessão compartilhada da campanha e precisa de conexão com o Supabase. Suas fichas locais continuam disponíveis em Agentes.</AvisoEstado> : null}
      {estadoAcesso === "login" ? (
        <div className="space-y-3">
          <AvisoEstado variante="info" titulo="Entre para abrir o Escudo">A sessão de jogo é compartilhada entre os membros autenticados da campanha.</AvisoEstado>
          <Link href="/login" className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground">Entrar na conta</Link>
        </div>
      ) : null}
      {estadoAcesso === "erro" ? (
        <div className="space-y-3">
          <AvisoEstado variante="erro" titulo="Não foi possível abrir esta campanha">{erro ?? "Confira sua conexão e tente novamente."}</AvisoEstado>
          <Botao variante="contorno" onClick={() => window.location.reload()}><RefreshCw className="h-4 w-4" />Tentar novamente</Botao>
        </div>
      ) : null}

      {estadoAcesso === "pronto" ? (
        <div className="space-y-5">
          {erro ? <AvisoEstado variante="erro" titulo="Atenção">{erro}</AvisoEstado> : null}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <Cartao titulo="Controle de rodada" descricao="Acompanhe quem está agindo e avance os turnos da mesa.">
              {sessao ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end gap-6">
                    <div><p className="text-xs text-muted-foreground">Rodada</p><p className="text-4xl font-bold tabular-nums">{sessao.rodadaAtual}</p></div>
                    <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Turno atual</p><p className="truncate text-lg font-semibold">{participanteAtual?.nome ?? "Nenhum participante"}</p></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Botao variante="contorno" onClick={() => void mudarTurno("voltar")} disabled={!ehMestre || salvando || itens.length === 0}><ArrowLeftToLine className="h-4 w-4" />Voltar turno</Botao>
                    <Botao onClick={() => void mudarTurno("avancar")} disabled={!ehMestre || salvando || itens.length === 0}><ArrowRight className="h-4 w-4" />Avançar turno</Botao>
                  </div>
                  {!ehMestre ? <p className="text-xs text-muted-foreground">Somente o mestre controla a rodada e a ordem de iniciativa.</p> : null}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">O mestre ainda não iniciou uma sessão nesta campanha.</p>
                  {ehMestre ? <Botao onClick={() => void recarregarSessao()}><Shield className="h-4 w-4" />Iniciar sessão</Botao> : null}
                </div>
              )}
            </Cartao>
            <Cartao titulo="Presença" descricao="Membros conectados ao Escudo agora.">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <p className="text-2xl font-semibold tabular-nums">{presentes.length}</p>
                <span className="text-sm text-muted-foreground">conectado(s)</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">A presença usa identificadores de sessão; e-mails e dados de perfil não são exibidos.</p>
            </Cartao>
          </section>

          {sessao ? (
            <Cartao>
              <PainelIniciativa itens={itens} turnoAtual={sessao.turnoAtual} somenteLeitura={!ehMestre}
                salvando={salvando} onSalvar={salvarIniciativa} />
            </Cartao>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
