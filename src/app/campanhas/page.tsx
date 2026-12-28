"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, ChevronDown, Plus, RefreshCw, Swords, Users, Trash2, Ticket, X } from "lucide-react";
import { EmblemaElemento, type ElementoKris } from "@/components/tema/EmblemaElemento";

import { PainelAgentesCampanha } from "@/components/campanhas/PainelAgentesCampanha";
import { PainelConvites } from "@/components/campanhas/PainelConvites";
import { PainelMembrosCampanha } from "@/components/campanhas/PainelMembrosCampanha";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { AvisoEstado, Botao, CampoTexto } from "@/components/ui/controles";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { criarCampanha, entrarPorCodigoConvite, excluirCampanha, listarMinhasCampanhas } from "@/lib/supabase/campanhas";
import { codigoConviteSchema, criarCampanhaSchema } from "@/schemas/campanha";
import type { Campanha } from "@/schemas/campanha";

type EstadoAcesso = "carregando" | "offline" | "login" | "pronto" | "erro";
type PainelAberto = "agentes" | "membros" | "convites";
const ELEMENTOS_CAPA: ElementoKris[] = ["padrao", "sangue", "conhecimento", "energia", "morte", "medo"];
function indiceCapa(id: string): number { let hash = 0; for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0; return Math.abs(hash) % ELEMENTOS_CAPA.length; }

function formatarData(data: string): string {
  const valor = new Date(data);
  if (Number.isNaN(valor.getTime())) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }).format(valor);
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
  const [formularioTopo, setFormularioTopo] = useState<"criar" | "entrar" | null>(null);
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
      setSucesso(`Campanha "${resultado.dados.nome}" criada.`);
      setErro(resultado.dados.aviso ?? null);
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
      const { nome, jaParticipava, ehMestre } = resultado.dados;
      setCodigo("");
      setSucesso(
        jaParticipava
          ? ehMestre
            ? `Você já é o mestre da campanha "${nome}".`
            : `Você já participa da campanha "${nome}".`
          : `Você entrou na campanha "${nome}".`
      );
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
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Gestão de mesas</p><h1 className="mt-1 font-[var(--font-titulo)] text-3xl font-bold tracking-tight">Campanhas</h1><p className="mt-1 text-sm text-muted-foreground"><span className="font-[var(--font-titulo)] text-base font-semibold tabular-nums">Campanhas: {campanhas.length}</span></p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-tatil inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground" onClick={() => setFormularioTopo(formularioTopo === "criar" ? null : "criar")}><Plus className="h-4 w-4" />Nova Campanha</button>
          <button type="button" className="btn-tatil inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:bg-muted" onClick={() => setFormularioTopo(formularioTopo === "entrar" ? null : "entrar")}><Ticket className="h-4 w-4" />Entrar com Código</button>
          <button type="button" aria-label="Atualizar campanhas" className="btn-tatil flex h-10 w-10 items-center justify-center rounded-lg border border-border" onClick={() => void recarregar()} disabled={estadoAcesso !== "pronto" || carregando}><RefreshCw className="h-4 w-4" /></button>
        </div>
      </header>

      {formularioTopo ? <section data-aberto="true" className="acordeao mb-6 rounded-2xl border border-border bg-card p-4" aria-label={formularioTopo === "criar" ? "Criar campanha" : "Entrar em campanha"}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-[var(--font-titulo)] font-semibold">{formularioTopo === "criar" ? "Nova mesa" : "Entrar com código"}</h2><button type="button" className="btn-tatil flex h-10 w-10 items-center justify-center rounded-lg hover:bg-muted" aria-label="Fechar painel" onClick={() => setFormularioTopo(null)}><X className="h-4 w-4" /></button></div>
        <div className="acordeao-conteudo grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          {formularioTopo === "criar" ? <><CampoTexto id="nova-campanha-nome" rotulo="Nome da campanha" placeholder="Mesa de Teste" value={nome} onChange={(evento) => setNome(evento.target.value)} erro={erroNome} obrigatorio maxLength={100} /><Botao className="self-end" onClick={() => void criar()} carregando={criando}><Plus className="h-4 w-4" />Criar campanha</Botao></> :
          <><CampoTexto id="campanha-codigo-convite" rotulo="Código de convite" placeholder="Cole o código recebido" value={codigo} onChange={(evento) => setCodigo(evento.target.value)} erro={erroCodigo} obrigatorio autoComplete="off" /><Botao className="self-end" onClick={() => void entrar()} carregando={entrando}><Users className="h-4 w-4" />Entrar na campanha</Botao></>}
        </div>
      </section> : null}

      {estadoAcesso === "carregando" ? <p role="status" className="py-12 text-center text-sm text-muted-foreground">Verificando conexão e sessão…</p> : null}
      {estadoAcesso === "offline" ? <div className="space-y-4"><AvisoEstado variante="alerta" titulo="Campanhas precisam da nuvem">Supabase não configurado neste ambiente.</AvisoEstado><Link href="/agentes" className="btn-tatil inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm">Voltar para Agentes</Link></div> : null}
      {estadoAcesso === "login" ? <div className="space-y-4"><AvisoEstado variante="info" titulo="Entre para acessar Campanhas">Campanhas ficam vinculadas à sua conta.</AvisoEstado><div className="flex flex-wrap gap-2"><Link href="/login" className="btn-tatil inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground">Entrar na conta</Link><Link href="/cadastro" className="btn-tatil inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm">Criar conta</Link><Link href="/agentes" className="btn-tatil inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm">Voltar para Agentes</Link></div></div> : null}
      {estadoAcesso === "erro" ? <AvisoEstado variante="erro" titulo="Não foi possível verificar sua conta">Confira a configuração do Supabase e tente novamente.</AvisoEstado> : null}

      {estadoAcesso === "pronto" ? <>
        {erro ? <div className="mb-3"><AvisoEstado variante="erro" titulo="Não foi possível concluir">{erro}</AvisoEstado></div> : null}
        {sucesso ? <div className="mb-3"><AvisoEstado variante="sucesso">{sucesso}</AvisoEstado></div> : null}
        {carregando && campanhas.length === 0 ? <p role="status" className="py-10 text-center text-sm text-muted-foreground">Carregando campanhas…</p> : campanhas.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-border px-5 py-14 text-center"><Swords className="mx-auto mb-3 h-8 w-8 text-accent/70" /><h2 className="font-[var(--font-titulo)] text-xl font-semibold">Nenhuma campanha</h2></section>
        ) : <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {campanhas.map((campanha, indice) => {
            const ehMestre = campanha.mestreId === usuarioId;
            const painelEstaAberto = campanhaSelecionada === campanha.id;
            const elemento = ELEMENTOS_CAPA[indiceCapa(campanha.id)];
            const corElemento = elemento === "padrao" ? "var(--accent)" : `var(--elemento-${elemento})`;
            return <li key={campanha.id} style={{ "--indice": indice } as import("react").CSSProperties} className="anim-entrada anim-stagger">
              <article className="card-interativo overflow-hidden rounded-2xl border border-border bg-card">
                <div className="relative aspect-video overflow-hidden" style={{ background: `radial-gradient(ellipse at 18% 18%, hsl(${corElemento} / .42), transparent 58%), radial-gradient(ellipse at 82% 75%, hsl(var(--accent) / .24), transparent 55%), linear-gradient(135deg, hsl(var(--background)), hsl(var(--card)))` }}>
                  <EmblemaElemento elemento={elemento} className="absolute -right-5 -top-8 h-48 w-48 text-foreground/10 opacity-10" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/15 to-transparent" />
                  <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-background/60 px-2.5 py-1 text-xs backdrop-blur"><Users className="h-3.5 w-3.5" /><span className="tabular-nums">Mesa</span></div>
                  {ehMestre ? <button type="button" aria-label={`Excluir campanha ${campanha.nome}`} onClick={() => setParaExcluir(campanha)} className="btn-tatil absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-border/50 bg-background/60 text-muted-foreground backdrop-blur hover:text-vital-pv"><Trash2 className="h-4 w-4" /></button> : null}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                    <div className="min-w-0"><h2 className="truncate font-[var(--font-titulo)] text-xl font-semibold">{campanha.nome}</h2><p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground"><CalendarDays className="h-3 w-3" />Iniciada em {formatarData(campanha.criadoEm)} <span>·</span> {ehMestre ? "Mestre" : "Jogador"}</p></div>
                    <Link href={"/escudo/" + campanha.id} className="btn-tatil inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground"><Swords className="h-3.5 w-3.5" />Acessar</Link>
                  </div>
                </div>
                <div className="p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(["agentes", "membros", ...(ehMestre ? ["convites"] : [])] as PainelAberto[]).map((painel) => <button key={painel} type="button" aria-expanded={painelEstaAberto && painelAberto === painel} onClick={() => alternarPainel(campanha.id, painel)} className={painelEstaAberto && painelAberto === painel ? "tab-link tab-ativa min-h-10 px-3 text-xs" : "tab-link min-h-10 px-3 text-xs"}>{painel === "agentes" ? "Agentes" : painel === "membros" ? "Membros" : "Convites"}<ChevronDown className={`seta-acordeao ml-1 inline h-3 w-3 ${painelEstaAberto && painelAberto === painel ? "rotate-180" : ""}`} /></button>)}
                  </div>
                  {painelEstaAberto ? <div className="acordeao" data-aberto="true"><div className="acordeao-conteudo mt-3 border-t border-border pt-3">
                    {painelAberto === "agentes" ? <PainelAgentesCampanha campanhaId={campanha.id} usuarioId={usuarioId ?? ""} ehMestre={ehMestre} /> : null}
                    {painelAberto === "membros" ? <PainelMembrosCampanha campanhaId={campanha.id} mestreId={campanha.mestreId} usuarioId={usuarioId ?? ""} ehMestre={ehMestre} /> : null}
                    {painelAberto === "convites" && ehMestre ? <PainelConvites campanhaId={campanha.id} campanhaNome={campanha.nome} ehMestre={ehMestre} /> : null}
                  </div></div> : null}
                </div>
              </article>
            </li>;
          })}
        </ul>}
      </> : null}
      <ModalConfirmacao idBase="excluir-campanha" aberto={paraExcluir !== null} titulo="Excluir campanha definitivamente?"
        descricao={paraExcluir ? `A campanha "${paraExcluir.nome}" e seus vínculos serão removidos. Esta ação não pode ser desfeita.` : ""}
        rotuloConfirmar="Excluir campanha" varianteConfirmar="perigo" carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()} onCancelar={() => setParaExcluir(null)} />
    </main>
  );
}
