"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp, Plus, RefreshCw, Swords, Users, X } from "lucide-react";

import { PainelAgentesCampanha } from "@/components/campanhas/PainelAgentesCampanha";
import { PainelConvites } from "@/components/campanhas/PainelConvites";
import { PainelMembrosCampanha } from "@/components/campanhas/PainelMembrosCampanha";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { AvisoEstado, Badge, Botao, CampoTexto, Cartao } from "@/components/ui/controles";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { criarCampanha, entrarPorCodigoConvite, excluirCampanha, listarMinhasCampanhas } from "@/lib/supabase/campanhas";
import { codigoConviteSchema, criarCampanhaSchema } from "@/schemas/campanha";
import type { Campanha } from "@/schemas/campanha";

type EstadoAcesso = "carregando" | "offline" | "login" | "pronto" | "erro";
type PainelAberto = "agentes" | "membros" | "convites";

function formatarData(data: string): string {
  const valor = new Date(data);
  if (Number.isNaN(valor.getTime())) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(valor);
}

export default function PaginaCampanhas() {
  const [estadoAcesso, setEstadoAcesso] = useState<EstadoAcesso>("carregando");
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [campanhas, setCampanhas] = useState<Campanha[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erroNome, setErroNome] = useState<string | null>(null);
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [campanhaSelecionada, setCampanhaSelecionada] = useState<string | null>(null);
  const [painelAberto, setPainelAberto] = useState<PainelAberto>("agentes");
  const [paraExcluir, setParaExcluir] = useState<Campanha | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    const resultado = await listarMinhasCampanhas();
    if (resultado.ok) {
      setCampanhas(resultado.dados);
      setErro(null);
    } else {
      setErro(resultado.erro);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    let ativo = true;
    async function verificarAcesso() {
      if (!supabaseEstaConfigurado()) {
        if (ativo) setEstadoAcesso("offline");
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
        setEstadoAcesso("pronto");
      } catch {
        if (ativo) setEstadoAcesso("erro");
      }
    }
    void verificarAcesso();
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    if (estadoAcesso === "pronto") void recarregar();
  }, [estadoAcesso, recarregar]);

  async function criar() {
    const validacao = criarCampanhaSchema.safeParse({ nome });
    if (!validacao.success) {
      setErroNome(validacao.error.issues[0]?.message ?? "Informe um nome válido.");
      return;
    }
    setErroNome(null);
    setErro(null);
    setSucesso(null);
    setCriando(true);
    const resultado = await criarCampanha(validacao.data.nome);
    if (resultado.ok) {
      setCampanhas((atuais) => [resultado.dados, ...atuais.filter((item) => item.id !== resultado.dados.id)]);
      setNome("");
      setSucesso(\`Campanha "\${resultado.dados.nome}" criada.\`);
      setCampanhaSelecionada(resultado.dados.id);
      setPainelAberto("agentes");
    } else {
      setErro(resultado.erro);
    }
    setCriando(false);
  }

  async function entrar() {
    const validacao = codigoConviteSchema.safeParse(codigo);
    if (!validacao.success) {
      setErroCodigo(validacao.error.issues[0]?.message ?? "Informe um código válido.");
      return;
    }
    setErroCodigo(null);
    setErro(null);
    setSucesso(null);
    setEntrando(true);
    const resultado = await entrarPorCodigoConvite(validacao.data);
    if (resultado.ok) {
      setCodigo("");
      setSucesso(\`Você entrou na campanha "\${resultado.dados.nome}".\`);
      await recarregar();
    } else {
      setErro(resultado.erro);
    }
    setEntrando(false);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return;
    setExcluindo(true);
    const resultado = await excluirCampanha(paraExcluir.id);
    if (resultado.ok) {
      setCampanhas((atuais) => atuais.filter((item) => item.id !== paraExcluir.id));
      if (campanhaSelecionada === paraExcluir.id) setCampanhaSelecionada(null);
      setParaExcluir(null);
      setSucesso("Campanha excluída.");
      setErro(null);
    } else {
      setErro(resultado.erro);
    }
    setExcluindo(false);
  }

  function alternarPainel(campanhaId: string, painel: PainelAberto) {
    if (campanhaSelecionada === campanhaId && painelAberto === painel) {
      setCampanhaSelecionada(null);
    } else {
      setCampanhaSelecionada(campanhaId);
      setPainelAberto(painel);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">Fase 3 · Gestão de mesas</p>
          <h1 className="text-3xl font-bold tracking-tight">Campanhas</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">Crie mesas, convide jogadores e organize as fichas compartilhadas.</p>
        </div>
        <Botao variante="contorno" onClick={() => void recarregar()} disabled={estadoAcesso !== "pronto" || carregando}>
          <RefreshCw className="h-4 w-4" />Atualizar
        </Botao>
      </header>

      {estadoAcesso === "carregando" ? <p role="status" className="py-12 text-center text-sm text-muted-foreground">Verificando conexão e sessão…</p> : null}
      {estadoAcesso === "offline" ? (
        <div className="space-y-4">
          <AvisoEstado variante="alerta" titulo="Campanhas precisam da nuvem">O Supabase não está configurado neste ambiente. As fichas locais continuam disponíveis, mas criação de campanhas, convites e sincronização exigem conexão com o Supabase.</AvisoEstado>
          <Link href="/agentes" className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium text-foreground hover:bg-muted">Voltar para Agentes</Link>
        </div>
      ) : null}
      {estadoAcesso === "login" ? (
        <div className="space-y-4">
          <AvisoEstado variante="info" titulo="Entre para acessar Campanhas">Sua conta conecta suas campanhas e permite participar de mesas compartilhadas.</AvisoEstado>
          <div className="flex flex-wrap gap-2"><Link href="/login" className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90">Entrar na conta</Link><Link href="/cadastro" className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">Criar conta</Link><Link href="/agentes" className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">Voltar para Agentes</Link></div>
        </div>
      ) : null}
      {estadoAcesso === "erro" ? <AvisoEstado variante="erro" titulo="Não foi possível verificar sua conta">Confira a configuração do Supabase e tente novamente.</AvisoEstado> : null}

      {estadoAcesso === "pronto" ? <>
        {erro ? <div className="mb-4"><AvisoEstado variante="erro" titulo="Não foi possível concluir">{erro}</AvisoEstado></div> : null}
        {sucesso ? <div className="mb-4"><AvisoEstado variante="sucesso">{sucesso}</AvisoEstado></div> : null}

        <section aria-label="Ações de campanha" className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Cartao espacamento="compacto" titulo="Criar campanha" descricao="Abra uma nova mesa e convide seus jogadores.">
            <div className="space-y-3">
              <CampoTexto id="nova-campanha-nome" rotulo="Nome da campanha" placeholder="Mesa de Teste" value={nome}
                onChange={(evento) => setNome(evento.target.value)} erro={erroNome} obrigatorio maxLength={100} />
              <Botao onClick={() => void criar()} carregando={criando}><Plus className="h-4 w-4" />Criar campanha</Botao>
            </div>
          </Cartao>
          <Cartao espacamento="compacto" titulo="Entrar com código" descricao="Cole o código de convite que recebeu do mestre.">
            <div className="space-y-3">
              <CampoTexto id="campanha-codigo-convite" rotulo="Código de convite" placeholder="Cole o código recebido" value={codigo}
                onChange={(evento) => setCodigo(evento.target.value)} erro={erroCodigo} obrigatorio autoComplete="off" />
              <Botao onClick={() => void entrar()} carregando={entrando}><Users className="h-4 w-4" />Entrar na campanha</Botao>
            </div>
          </Cartao>
        </section>

        <section aria-label="Minhas campanhas">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-xl font-semibold">Minhas campanhas</h2><p className="text-xs text-muted-foreground">{campanhas.length} campanha(s) disponível(is) para sua conta.</p></div>
            {carregando ? <span className="text-xs text-muted-foreground">Atualizando…</span> : null}
          </div>
          {carregando && campanhas.length === 0 ? <p role="status" className="py-10 text-center text-sm text-muted-foreground">Carregando campanhas…</p> : campanhas.length === 0 ? (
            <Cartao className="py-12 text-center">
              <div className="mx-auto flex max-w-md flex-col items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"><Swords className="h-6 w-6" /></span>
                <h3 className="text-lg font-semibold">Nenhuma campanha por enquanto</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">Crie sua primeira mesa acima ou cole um código de convite recebido de outro mestre.</p>
              </div>
            </Cartao>
          ) : (
            <ul className="space-y-4">
              {campanhas.map((campanha) => {
                const ehMestre = campanha.mestreId === usuarioId;
                const painelEstaAberto = campanhaSelecionada === campanha.id;
                return <li key={campanha.id}>
                  <Cartao espacamento="compacto" className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{campanha.nome}</h3><Badge variante={ehMestre ? "destaque" : "neutro"}>{ehMestre ? "Mestre" : "Jogador"}</Badge></div>
                        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Criada em {formatarData(campanha.criadoEm)}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={"/escudo/" + campanha.id} className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90"><Swords className="h-4 w-4" />Abrir Escudo</Link>
                        {ehMestre ? <Botao variante="perigo" tamanho="sm" onClick={() => setParaExcluir(campanha)}><X className="h-3.5 w-3.5" />Excluir</Botao> : null}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">A tela do Escudo será disponibilizada na próxima etapa.</p>
                    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                      <Botao variante={painelEstaAberto && painelAberto === "agentes" ? "secundario" : "contorno"} tamanho="sm" onClick={() => alternarPainel(campanha.id, "agentes")}><Swords className="h-3.5 w-3.5" />Agentes</Botao>
                      <Botao variante={painelEstaAberto && painelAberto === "membros" ? "secundario" : "contorno"} tamanho="sm" onClick={() => alternarPainel(campanha.id, "membros")}><Users className="h-3.5 w-3.5" />Membros</Botao>
                      {ehMestre ? <Botao variante={painelEstaAberto && painelAberto === "convites" ? "secundario" : "contorno"} tamanho="sm" onClick={() => alternarPainel(campanha.id, "convites")}><Plus className="h-3.5 w-3.5" />Convites</Botao> : null}
                      {painelEstaAberto ? <Botao variante="fantasma" tamanho="sm" className="ml-auto" onClick={() => setCampanhaSelecionada(null)}><ChevronUp className="h-3.5 w-3.5" />Fechar painel</Botao> : <span className="ml-auto inline-flex items-center text-xs text-muted-foreground"><ChevronDown className="h-3.5 w-3.5" />Gerenciar</span>}
                    </div>
                    {painelEstaAberto ? <div className="space-y-3">
                      {painelAberto === "agentes" ? <PainelAgentesCampanha campanhaId={campanha.id} usuarioId={usuarioId ?? ""} ehMestre={ehMestre} /> : null}
                      {painelAberto === "membros" ? <PainelMembrosCampanha campanhaId={campanha.id} mestreId={campanha.mestreId} usuarioId={usuarioId ?? ""} ehMestre={ehMestre} /> : null}
                      {painelAberto === "convites" && ehMestre ? <PainelConvites campanhaId={campanha.id} campanhaNome={campanha.nome} ehMestre={ehMestre} /> : null}
                    </div> : null}
                  </Cartao>
                </li>;
              })}
            </ul>
          )}
        </section>
      </> : null}

      <ModalConfirmacao idBase="excluir-campanha" aberto={paraExcluir !== null}
        titulo="Excluir campanha definitivamente?"
        descricao={paraExcluir ? \`A campanha "\${paraExcluir.nome}" e seus vínculos serão removidos. Esta ação não pode ser desfeita.\` : ""}
        rotuloConfirmar="Excluir campanha" varianteConfirmar="perigo" carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()} onCancelar={() => setParaExcluir(null)} />
    </div>
  );
}
