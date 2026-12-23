"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowLeftToLine, ArrowRight, ArrowRightToLine, Radio, RefreshCw, Shield, Swords, Users } from "lucide-react";

import { PainelAmeacasEscudo } from "@/components/escudo/PainelAmeacasEscudo";
import { PainelAgentesEscudo, type AgenteVinculadoEscudo } from "@/components/escudo/PainelAgentesEscudo";
import { PainelIniciativa } from "@/components/escudo/PainelIniciativa";
import { RoladorSessao } from "@/components/escudo/RoladorSessao";
import { FeedRolagens } from "@/components/escudo/FeedRolagens";
import { AvisoEstado, Badge, Botao, Cartao } from "@/components/ui/controles";
import { avancarTurno, ordenarIniciativa, voltarTurno } from "@/lib/escudo/logica";
import { converterRegistroAgenteRealtime, converterRegistroAmeacaRealtime, extrairIdExclusaoRealtime } from "@/lib/escudo/realtimeHandlers";
import { listarAtribuicoesCampanha, listarMinhasCampanhas } from "@/lib/supabase/campanhas";
import {
  atualizarSessaoEscudo,
  enviarRolagemSessao,
  excluirRolagemSessao,
  listarAmeacasCampanha,
  listarRolagensSessao,
  obterOuCriarSessaoAtiva,
  obterSessaoAtiva,
} from "@/lib/supabase/escudo";
import { inscreverCanalCampanha } from "@/lib/supabase/realtime";
import type { CanalCampanha } from "@/lib/supabase/realtime";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { itemIniciativaSchema, sessaoEscudoSchema } from "@/schemas/escudo";
import type { Campanha } from "@/schemas/campanha";
import type { ItemIniciativa, RolagemSessao, SessaoEscudo } from "@/schemas/escudo";
import type { RegistroRolagem } from "@/store/rolagemStore";
import { useSessaoStore } from "@/store/sessaoStore";

type EstadoAcesso = "carregando" | "offline" | "login" | "pronto" | "erro";
type AbaEscudo = "iniciativa" | "ameacas";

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
  const [erroAmeacas, setErroAmeacas] = useState<string | null>(null);
  const [carregandoAmeacas, setCarregandoAmeacas] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [excluindoRolagemId, setExcluindoRolagemId] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaEscudo>("iniciativa");
  const [statusCanal, setStatusCanal] = useState<"conectando" | "conectado" | "erro" | "desconectado">("conectando");
  const [agentesVinculados, setAgentesVinculados] = useState<AgenteVinculadoEscudo[]>([]);
  const [carregandoAgentes, setCarregandoAgentes] = useState(false);
  const idsAgentesVinculadosRef = useRef<Set<string>>(new Set());
  const canalCampanhaRef = useRef<CanalCampanha | null>(null);

  const sessao = useSessaoStore((estado) => estado.sessaoEscudo);
  const presentes = useSessaoStore((estado) => estado.presentes);
  const ameacas = useSessaoStore((estado) => estado.ameacas);
  const definirSessao = useSessaoStore((estado) => estado.definirSessaoEscudo);
  const definirCampanhaAtiva = useSessaoStore((estado) => estado.definirCampanhaAtiva);
  const definirPresentes = useSessaoStore((estado) => estado.definirPresentes);
  const definirAmeacas = useSessaoStore((estado) => estado.definirAmeacas);
  const upsertAmeaca = useSessaoStore((estado) => estado.upsertAmeaca);
  const removerAmeaca = useSessaoStore((estado) => estado.removerAmeaca);
  const adicionarRolagem = useSessaoStore((estado) => estado.adicionarRolagem);
  const removerRolagem = useSessaoStore((estado) => estado.removerRolagem);
  const rolagens = useSessaoStore((estado) => estado.rolagens);
  const definirRolagens = useSessaoStore((estado) => estado.definirRolagens);
  const definirStatusConexao = useSessaoStore((estado) => estado.definirStatusConexao);
  const limparSessao = useSessaoStore((estado) => estado.limparSessao);

  const recarregarAgentes = useCallback(async () => {
    if (!campanhaId || !supabaseEstaConfigurado()) return;
    setCarregandoAgentes(true);
    const atribuicoes = await listarAtribuicoesCampanha(campanhaId);
    if (!atribuicoes.ok) { setErro(atribuicoes.erro); setCarregandoAgentes(false); return; }
    const ids = new Set(atribuicoes.dados.map((item) => item.agenteId));
    idsAgentesVinculadosRef.current = ids;
    if (ids.size === 0) { setAgentesVinculados([]); setCarregandoAgentes(false); return; }
    try {
      const cliente = criarClienteSupabaseNavegador();
      const { data, error } = await cliente.from("agentes").select("id,dono_id,dados").in("id", [...ids]);
      if (error) throw new Error(error.message);
      setAgentesVinculados((data ?? []).flatMap((registro) => {
        const agente = converterRegistroAgenteRealtime(registro, ids);
        return agente ? [agente] : [];
      }));
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível atualizar os agentes vinculados.");
    } finally { setCarregandoAgentes(false); }
  }, [campanhaId]);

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

  const recarregarAmeacas = useCallback(async () => {
    if (!campanhaId || !supabaseEstaConfigurado()) return;
    setCarregandoAmeacas(true);
    setErroAmeacas(null);
    const resultado = await listarAmeacasCampanha(campanhaId);
    if (resultado.ok) {
      definirAmeacas(resultado.dados);
    } else {
      setErroAmeacas(resultado.erro);
    }
    setCarregandoAmeacas(false);
  }, [campanhaId, definirAmeacas]);

  useEffect(() => {
    let ativo = true;
    async function iniciar() {
      limparSessao();
      setCarregandoAmeacas(true);
      if (!supabaseEstaConfigurado()) {
        setCarregandoAmeacas(false);
        setEstadoAcesso("offline");
        return;
      }
      try {
        const cliente = criarClienteSupabaseNavegador();
        const { data, error: erroAuth } = await cliente.auth.getUser();
        if (!ativo) return;
        if (erroAuth || !data.user) {
          setCarregandoAmeacas(false);
          setEstadoAcesso("login");
          return;
        }
        setUsuarioId(data.user.id);
        const resultado = await listarMinhasCampanhas();
        if (!ativo) return;
        if (!resultado.ok) {
          setErro(resultado.erro);
          setCarregandoAmeacas(false);
          setEstadoAcesso("erro");
          return;
        }
        const encontrada = resultado.dados.find((item) => item.id === campanhaId);
        if (!encontrada) {
          setErro("Esta campanha não está disponível para sua conta.");
          setCarregandoAmeacas(false);
          setEstadoAcesso("erro");
          return;
        }
        const mestre = encontrada.mestreId === data.user.id;
        setCampanha(encontrada);
        setEhMestre(mestre);
        definirCampanhaAtiva(campanhaId);

        const [sessaoResultado, ameacasResultado, rolagensResultado] = await Promise.all([
          mestre ? obterOuCriarSessaoAtiva(campanhaId) : obterSessaoAtiva(campanhaId),
          listarAmeacasCampanha(campanhaId),
          listarRolagensSessao(campanhaId),
        ]);
        if (!ativo) return;
        if (!sessaoResultado.ok) {
          setErro(sessaoResultado.erro);
        } else {
          definirSessao(sessaoResultado.dados);
        }
        if (rolagensResultado.ok) definirRolagens(rolagensResultado.dados);
        if (ameacasResultado.ok) {
          definirAmeacas(ameacasResultado.dados);
          setErroAmeacas(null);
        } else {
          setErroAmeacas(ameacasResultado.erro);
        }
        setCarregandoAmeacas(false);
        await recarregarAgentes();

        const inscricao = await inscreverCanalCampanha({
          campanhaId,
          usuarioId: data.user.id,
          aoAtualizarSessao(payload) {
            const atualizada = converterSessaoRealtime(payload);
            if (atualizada) definirSessao(atualizada);
          },
          aoAtualizarAgente(registro) {
            const agente = converterRegistroAgenteRealtime(registro, idsAgentesVinculadosRef.current);
            if (agente) setAgentesVinculados((atuais) => atuais.map((item) => item.id === agente.id ? agente : item));
          },
          aoAtualizarAmeaca(evento, registro) {
            if (evento === "DELETE") {
              const idExcluido = extrairIdExclusaoRealtime({ old: registro });
              if (idExcluido) removerAmeaca(idExcluido);
              return;
            }
            const ameaca = converterRegistroAmeacaRealtime(registro, campanhaId);
            if (ameaca && (mestre || ameaca.visivelJogadores)) upsertAmeaca(ameaca);
          },
          aoOcultarAmeaca(ameacaId) { if (!mestre) removerAmeaca(ameacaId); },
          aoReceberRolagem() {
            void listarRolagensSessao(campanhaId).then((resultado) => {
              if (resultado.ok) definirRolagens(resultado.dados);
            });
          },
          aoAtualizarPresenca(presenca) {
            const usuariosPresentes = Object.keys(presenca).map((userId) => ({ userId }));
            definirPresentes(usuariosPresentes);
          },
          aoMudarStatus(status) {
            setStatusCanal(status);
            definirStatusConexao(status);
            if (status === "conectado") { void recarregarAmeacas(); void recarregarAgentes(); }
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
          canalCampanhaRef.current = inscricao.dados;
        }
        setEstadoAcesso("pronto");
      } catch (causa) {
        if (ativo) {
          setErro(causa instanceof Error ? causa.message : "Não foi possível abrir o Escudo.");
          setCarregandoAmeacas(false);
          setEstadoAcesso("erro");
        }
      }
    }
    let canalAtual: { encerrar: () => Promise<void> } | null = null;
    void iniciar();
    return () => {
      ativo = false;
      if (canalAtual) void canalAtual.encerrar();
      canalCampanhaRef.current = null;
      limparSessao();
    };
  }, [campanhaId, definirAmeacas, definirCampanhaAtiva, definirPresentes, definirRolagens, definirSessao, definirStatusConexao, limparSessao, recarregarAgentes, recarregarAmeacas, removerAmeaca, upsertAmeaca]);

  useEffect(() => {
    if (estadoAcesso !== "pronto") return;
    function aoMudarVisibilidade() {
      if (document.visibilityState === "visible") { void recarregarAmeacas(); void recarregarAgentes(); }
    }
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => document.removeEventListener("visibilitychange", aoMudarVisibilidade);
  }, [estadoAcesso, recarregarAmeacas, recarregarAgentes]);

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

  async function adicionarAmeacaNaIniciativa(item: ItemIniciativa) {
    if (!sessao || !ehMestre) {
      setErro("Somente o mestre pode adicionar ameaças à iniciativa.");
      return;
    }
    const ordenados = ordenarIniciativa([...sessao.iniciativa, item]);
    const validacao = itemIniciativaSchema.array().safeParse(ordenados);
    if (!validacao.success) {
      setErro(validacao.error.issues[0]?.message ?? "Não foi possível adicionar a ameaça à iniciativa.");
      return;
    }
    await salvar({
      iniciativa: ordenados,
      turnoAtual: Math.min(sessao.turnoAtual, Math.max(0, ordenados.length - 1)),
    });
  }

  async function enviarRolagemDeAmeaca(registro: RegistroRolagem, ocultaMestre: boolean) {
    const resultado = await enviarRolagemSessao({
      campanhaId,
      agenteId: null,
      titulo: registro.titulo,
      resultado: registro,
      ocultaMestre,
    });
    if (resultado.ok) {
      adicionarRolagem(resultado.dados);
    } else {
      setErro(resultado.erro);
      throw new Error(resultado.erro);
    }
  }

  /**
   * Remove uma rolagem do feed da sessão. A policy `rolagens_sessao_mestre_delete`
   * já limita a exclusão ao mestre; o botão só aparece para ele.
   */
  async function excluirRolagemDoFeed(rolagem: RolagemSessao) {
    if (!ehMestre) return;
    setExcluindoRolagemId(rolagem.id);
    setErro(null);
    const resultado = await excluirRolagemSessao(rolagem.id);
    if (resultado.ok) removerRolagem(rolagem.id);
    else setErro(resultado.erro);
    setExcluindoRolagemId(null);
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
      <header className="anim-entrada mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
        <div className="space-y-2">
          <Link href="/campanhas" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />Voltar para campanhas
          </Link>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">Fase 3 · Mesa em andamento</p>
            <h1 className="font-[var(--font-titulo)] text-3xl font-bold tracking-tight">Escudo</h1>
            <p className="mt-1 text-sm text-muted-foreground">{campanha?.nome ?? "Carregando campanha…"}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {participanteAtual?.tipo === "agente" && participanteAtual.referenciaId ? (
            <Link href={`/portrait/${encodeURIComponent(participanteAtual.referenciaId)}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-xs hover:bg-muted">Portrait do agente</Link>
          ) : null}
          <Badge variante={ehMestre ? "destaque" : "neutro"}>{ehMestre ? "Mestre" : "Jogador"}</Badge>
          <Badge variante={statusCanal === "conectado" ? "sucesso" : statusCanal === "erro" ? "erro" : "neutro"}><span aria-hidden="true" className={"mr-1.5 inline-block h-2 w-2 rounded-full " + (statusCanal === "conectado" ? "animate-pulse bg-emerald-400" : statusCanal === "erro" ? "bg-red-400" : "animate-pulse bg-amber-400")} /><Radio className="h-3 w-3" />{statusCanal === "conectado" ? "Conectado" : statusCanal === "erro" ? "Erro" : "Conectando..."}</Badge><Badge variante="neutro"><Users className="h-3 w-3" />Online ({presentes.length})</Badge>
        </div>
      </header>

      {estadoAcesso === "carregando" ? <p role="status" className="py-12 text-center text-sm text-muted-foreground">Verificando acesso à campanha…</p> : null}
      {estadoAcesso === "offline" ? <AvisoEstado variante="alerta" titulo="Escudo indisponível offline">Precisa de conexão com o Supabase.</AvisoEstado> : null}
      {estadoAcesso === "login" ? (
        <div className="space-y-3">
          <AvisoEstado variante="info" titulo="Entre para abrir o Escudo">A sessão é compartilhada entre os membros da campanha.</AvisoEstado>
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
            <Cartao className="card-interativo" titulo="Controle de rodada">
              {sessao ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end gap-6">
                    <div><p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Rodada</p><p className="font-[var(--font-mono)] text-4xl font-bold tabular-nums text-accent">{sessao.rodadaAtual}</p></div>
                    <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Turno atual</p><p className="truncate text-lg font-semibold">{participanteAtual?.nome ?? "Nenhum participante"}</p></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Botao variante="contorno" onClick={() => void mudarTurno("voltar")} disabled={!ehMestre || salvando || itens.length === 0}><ArrowLeftToLine className="h-4 w-4" />Anterior</Botao>
                    <Botao onClick={() => void mudarTurno("avancar")} disabled={!ehMestre || salvando || itens.length === 0}><ArrowRight className="h-4 w-4" />Próximo turno</Botao>
                    <Botao variante="contorno" onClick={() => sessao ? void salvarIniciativa(sessao.iniciativa) : undefined} disabled={!ehMestre || salvando || itens.length === 0}><RefreshCw className="h-4 w-4" />Ordenar</Botao>
                  </div>
                  {!ehMestre ? <p className="text-xs text-muted-foreground">Somente o mestre controla a rodada.</p> : null}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">O mestre ainda não iniciou uma sessão nesta campanha.</p>
                  {ehMestre ? <Botao onClick={() => void recarregarSessao()}><Shield className="h-4 w-4" />Iniciar sessão</Botao> : null}
                </div>
              )}
            </Cartao>
            <Cartao titulo="Presença">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <p className="text-2xl font-semibold tabular-nums">{presentes.length}</p>
                <span className="text-sm text-muted-foreground">conectado(s)</span>
              </div>
            </Cartao>
          </section>

          {ehMestre ? <PainelAgentesEscudo agentes={agentesVinculados} carregando={carregandoAgentes} onAtualizar={recarregarAgentes} usuarioId={usuarioId ?? ""} /> : null}

          <nav className="flex flex-wrap gap-2 border-b border-border pb-2" aria-label="Seções do Escudo">
            <Botao variante={abaAtiva === "iniciativa" ? "primario" : "contorno"} tamanho="sm"
              aria-pressed={abaAtiva === "iniciativa"} onClick={() => setAbaAtiva("iniciativa")}>
              <Shield className="h-4 w-4" />Iniciativa
            </Botao>
            <Botao variante={abaAtiva === "ameacas" ? "primario" : "contorno"} tamanho="sm"
              aria-pressed={abaAtiva === "ameacas"} onClick={() => setAbaAtiva("ameacas")}>
              <Swords className="h-4 w-4" />Ameaças
            </Botao>
          </nav>

          {abaAtiva === "iniciativa" ? (
            sessao ? (
              <Cartao>
                <PainelIniciativa itens={itens} turnoAtual={sessao.turnoAtual} rodadaAtual={sessao.rodadaAtual} somenteLeitura={!ehMestre}
                  salvando={salvando} onSalvar={salvarIniciativa} />
              </Cartao>
            ) : (
              <Cartao>
                <p className="text-sm text-muted-foreground">A sessão ainda não foi iniciada.</p>
              </Cartao>
            )
          ) : (
            <Cartao>
              <PainelAmeacasEscudo
                campanhaId={campanhaId}
                usuarioId={usuarioId ?? ""}
                ehMestre={ehMestre}
                ameacas={ameacas}
                carregando={carregandoAmeacas}
                erro={erroAmeacas}
                onAtualizarAmeacas={recarregarAmeacas}
                onUpsertAmeaca={upsertAmeaca}
                onRemoverAmeaca={removerAmeaca}
                aoOcultarAmeaca={(ameacaId) => canalCampanhaRef.current?.notificarAmeacaOculta(ameacaId)}
                onAdicionarNaIniciativa={adicionarAmeacaNaIniciativa}
                onEnviarRolagem={enviarRolagemDeAmeaca}
              />
            </Cartao>
          )}
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            <RoladorSessao ehMestre={ehMestre} enviando={salvando} onEnviar={enviarRolagemDeAmeaca} />
            <FeedRolagens
              rolagens={rolagens}
              ehMestre={ehMestre}
              aoExcluirRolagem={excluirRolagemDoFeed}
              excluindoId={excluindoRolagemId}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
