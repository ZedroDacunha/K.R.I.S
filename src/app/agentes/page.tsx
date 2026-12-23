"use client";

/**
 * Painel de Agentes — lista as fichas salvas no IndexedDB local.
 *
 * Busca, filtro por classe, importação JSON (com tratamento de conflito),
 * duplicação, exportação e exclusão confirmada. Os vitais exibidos são os
 * gravados pelo motor na última gravação.
 *
 * O menu da engrenagem vive num portal em `document.body` com `position:
 * fixed` e `z-[120]`: dentro do cartão ele era cortado pelo `overflow-hidden`
 * do `article`, e agora nunca é recortado nem some atrás de outro card.
 *
 * Sincronização automática com a nuvem:
 * - com Supabase configurado **e** sessão ativa, a página dispara sozinha uma
 *   `sincronizarFichas()` ao carregar e em toda mudança de auth para logado;
 * - uma `ref` de "em voo" impede execuções duplicadas (inclui a montagem dupla
 *   do React Strict Mode e o par INITIAL_SESSION + SIGNED_IN);
 * - o callback de `onAuthStateChange` só agenda o trabalho
 *   (`setTimeout(0)`): chamar o cliente do Supabase de dentro dele trava o
 *   lock interno da biblioteca;
 * - ao terminar, a lista do Dexie é recarregada, então as fichas que vieram da
 *   nuvem aparecem na hora, sem F5 e sem clicar em nada;
 * - erro de rede/RLS/invalidação aparece em aviso discreto, nunca engolido —
 *   e nunca apaga ficha local (mesclagem é só "baixar" e "enviar").
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Eye, Plus, RefreshCw, Search, Settings, Trash2 } from "lucide-react";
import { EmblemaElemento } from "@/components/tema/EmblemaElemento";

import { ImportarFichaJson } from "@/components/ficha/ImportarFichaJson";
import {
  AvisoEstado,
  Badge,
  Botao,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { baixarFichaJson } from "@/lib/db/exportar";
import { duplicarFicha, excluirFicha, listarFichas } from "@/lib/db/fichas";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { sincronizarFichas } from "@/lib/supabase/sincronizacao";
import { descreverResultadoSincronizacao } from "@/lib/supabase/mesclagem";
import { formatarDataHora } from "@/lib/utils/data";
import { iniciaisDeNome, normalizarTexto } from "@/lib/utils/texto";
import type { Ficha } from "@/schemas/ficha";
import { PainelRegrasOpcionais } from "@/components/config/PainelRegrasOpcionais";
import { contarRegrasOpcionaisAtivas, REGRAS_OPCIONAIS_PADRAO } from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";
import { lerRegrasGlobais, salvarRegrasGlobais } from "@/lib/config/regrasOpcionaisStorage";

type FiltroClasse = "todas" | ChaveClasse;

interface OpcaoFiltro {
  valor: FiltroClasse;
  rotulo: string;
}

const OPCOES_CLASSE: readonly OpcaoFiltro[] = [
  { valor: "todas", rotulo: "Todas as classes" },
  { valor: "combatente", rotulo: "Combatente" },
  { valor: "especialista", rotulo: "Especialista" },
  { valor: "ocultista", rotulo: "Ocultista" },
];

/** Largura do menu da engrenagem (`w-44`). */
const LARGURA_MENU_ACOES = 176;
/** Folga entre o menu e as bordas da viewport. */
const MARGEM_MENU = 8;
/** Altura estimada do menu (4 itens + padding) para decidir abrir para cima. */
const ALTURA_MENU_ESTIMADA = 184;
/** Distância entre o botão da engrenagem e o menu. */
const ESPACO_MENU = 6;

interface PosicaoMenuAcoes {
  esquerda: number;
  largura: number;
  /** `top` quando abre para baixo; `bottom` quando abre para cima. */
  topo?: number;
  base?: number;
  acima: boolean;
}

const CLASSES_ITEM_MENU =
  "flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-foreground " +
  "transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

interface PropsMenuAcoesAgente {
  ficha: Ficha;
  duplicando: boolean;
  onDuplicar: () => void;
  onExportar: () => void;
  onExcluir: () => void;
}

/**
 * Engrenagem do card + menu de ações em portal.
 *
 * A posição vem do `getBoundingClientRect()` do botão: borda direita alinhada
 * à borda direita do menu, presa dentro da viewport com 8 px de margem, e
 * abertura automática para cima quando não há espaço suficiente abaixo.
 */
function MenuAcoesAgente({ ficha, duplicando, onDuplicar, onExportar, onExcluir }: PropsMenuAcoesAgente) {
  const idPainel = `${useId()}-acoes`;
  const raizRef = useRef<HTMLDivElement | null>(null);
  const botaoRef = useRef<HTMLButtonElement | null>(null);
  const painelRef = useRef<HTMLDivElement | null>(null);

  const [aberto, setAberto] = useState(false);
  const [posicao, setPosicao] = useState<PosicaoMenuAcoes | null>(null);

  const fechar = useCallback(() => {
    setAberto(false);
    setPosicao(null);
  }, []);

  const medir = useCallback(() => {
    const botao = botaoRef.current;
    if (!botao) return;

    const retangulo = botao.getBoundingClientRect();
    const larguraViewport = window.innerWidth;
    const alturaViewport = window.innerHeight;

    const largura = Math.min(LARGURA_MENU_ACOES, larguraViewport - MARGEM_MENU * 2);
    const esquerda = Math.max(
      MARGEM_MENU,
      Math.min(retangulo.right - largura, larguraViewport - largura - MARGEM_MENU)
    );

    const espacoAbaixo = alturaViewport - retangulo.bottom - ESPACO_MENU - MARGEM_MENU;
    const espacoAcima = retangulo.top - ESPACO_MENU - MARGEM_MENU;
    const acima = espacoAbaixo < ALTURA_MENU_ESTIMADA && espacoAcima > espacoAbaixo;

    setPosicao(
      acima
        ? {
            esquerda,
            largura,
            base: Math.max(MARGEM_MENU, alturaViewport - retangulo.top + ESPACO_MENU),
            acima,
          }
        : { esquerda, largura, topo: retangulo.bottom + ESPACO_MENU, acima }
    );
  }, []);

  // Mede ao abrir (o painel só é montado depois de ter posição calculada).
  useEffect(() => {
    if (!aberto) {
      setPosicao(null);
      return;
    }
    medir();
  }, [aberto, medir]);

  // Reposiciona em resize e em qualquer scroll.
  useEffect(() => {
    if (!aberto) return;

    const reposicionar = () => medir();
    window.addEventListener("resize", reposicionar);
    window.addEventListener("scroll", reposicionar, true);
    return () => {
      window.removeEventListener("resize", reposicionar);
      window.removeEventListener("scroll", reposicionar, true);
    };
  }, [aberto, medir]);

  // Fecha com clique fora (ignorando o gatilho e o portal) e com Escape.
  useEffect(() => {
    if (!aberto) return;

    const aoClicarFora = (evento: MouseEvent) => {
      const alvo = evento.target as Node | null;
      if (!alvo) return;
      if (raizRef.current?.contains(alvo)) return;
      if (painelRef.current?.contains(alvo)) return;
      fechar();
    };
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.preventDefault();
      fechar();
      botaoRef.current?.focus();
    };

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [aberto, fechar]);

  const painel =
    aberto && posicao && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={painelRef}
            id={idPainel}
            role="menu"
            aria-label={`Ações de ${ficha.nome}`}
            style={{
              left: posicao.esquerda,
              width: posicao.largura,
              ...(posicao.acima ? { bottom: posicao.base } : { top: posicao.topo }),
            }}
            className={cn(
              "fixed z-[120] flex flex-col gap-0.5 p-1.5 opacity-100",
              "rounded-xl border border-white/10 bg-popover text-foreground",
              "shadow-2xl shadow-black/80 print:hidden"
            )}
          >
            <Link
              href={`/agentes/${ficha.id}`}
              role="menuitem"
              className={CLASSES_ITEM_MENU}
              onClick={fechar}
            >
              <Eye aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Abrir Ficha
            </Link>
            <button
              type="button"
              role="menuitem"
              className={CLASSES_ITEM_MENU}
              onClick={() => {
                fechar();
                onDuplicar();
              }}
              disabled={duplicando}
            >
              <Copy aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              {duplicando ? "Duplicando…" : "Duplicar"}
            </button>
            <button
              type="button"
              role="menuitem"
              className={CLASSES_ITEM_MENU}
              onClick={() => {
                fechar();
                onExportar();
              }}
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Exportar JSON
            </button>
            <button
              type="button"
              role="menuitem"
              className={cn(CLASSES_ITEM_MENU, "text-vital-pv hover:bg-vital-pv/10")}
              onClick={() => {
                fechar();
                onExcluir();
              }}
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              Excluir
            </button>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={raizRef} className="relative shrink-0">
      <button
        ref={botaoRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idPainel : undefined}
        aria-label={`Ações de ${ficha.nome}`}
        onClick={() => (aberto ? fechar() : setAberto(true))}
        className="btn-tatil flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Settings aria-hidden="true" className="h-4 w-4" />
      </button>
      {painel}
    </div>
  );
}

export default function PaginaAgentes() {
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [filtroClasse, setFiltroClasse] = useState<FiltroClasse>("todas");
  const [paraExcluir, setParaExcluir] = useState<Ficha | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [duplicandoId, setDuplicandoId] = useState<string | null>(null);
  const [painelRegrasAberto, setPainelRegrasAberto] = useState(false);
  const [regrasGlobais, setRegrasGlobais] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });

  // Nuvem: sessão ativa, rodada em andamento e avisos da última sincronização.
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [errosNuvem, setErrosNuvem] = useState<string[]>([]);
  const [resumoNuvem, setResumoNuvem] = useState<string | null>(null);
  const sincronizacaoEmVooRef = useRef(false);

  useEffect(() => { setRegrasGlobais(lerRegrasGlobais()); }, []);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      const lista = await listarFichas();
      setFichas(lista);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  /**
   * Roda uma sincronização completa e recarrega a lista local.
   * A trava `sincronizacaoEmVooRef` garante uma única rodada por vez.
   */
  const sincronizarAgora = useCallback(async () => {
    if (sincronizacaoEmVooRef.current) return;
    if (!supabaseEstaConfigurado()) return;

    sincronizacaoEmVooRef.current = true;
    setSincronizando(true);

    try {
      const resultado = await sincronizarFichas();
      setErrosNuvem(resultado.erros);
      // O que a rodada mudou (baixadas/enviadas/excluídas) — `null` se nada mudou.
      setResumoNuvem(resultado.ok ? descreverResultadoSincronizacao(resultado) : null);

      // Recarrega sempre que a nuvem respondeu: mesmo com zero baixadas é
      // bom reler, porque o envio pode ter marcado fichas como sincronizadas.
      if (resultado.ok) await recarregar();
    } catch (causa) {
      setErrosNuvem([
        causa instanceof Error
          ? causa.message
          : "Não foi possível sincronizar com a nuvem. As fichas deste navegador continuam intactas.",
      ]);
    } finally {
      sincronizacaoEmVooRef.current = false;
      setSincronizando(false);
    }
  }, [recarregar]);

  // Sessão + sincronização automática (carregamento inicial e login).
  useEffect(() => {
    if (!supabaseEstaConfigurado()) return;

    let ativo = true;
    const supabase = criarClienteSupabaseNavegador();

    const agendar = () => {
      // Fora do callback do Supabase: chamar o cliente dentro de
      // `onAuthStateChange` pode travar o lock interno da biblioteca.
      window.setTimeout(() => {
        if (ativo) void sincronizarAgora();
      }, 0);
    };

    void supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error || !data.user) {
          setUsuarioId(null);
          return;
        }
        setUsuarioId(data.user.id);
        agendar();
      })
      .catch(() => {
        if (ativo) setUsuarioId(null);
      });

    const { data: ouvinte } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (!ativo) return;
      setUsuarioId(sessao?.user.id ?? null);
      if (!sessao) {
        // Saindo da conta: só a sessão em memória é limpa. As fichas locais
        // permanecem no Dexie — nenhum dado do usuário é apagado.
        setErrosNuvem([]);
        return;
      }
      if (evento === "SIGNED_IN" || evento === "INITIAL_SESSION" || evento === "TOKEN_REFRESHED") {
        agendar();
      }
    });

    return () => {
      ativo = false;
      ouvinte.subscription.unsubscribe();
    };
  }, [sincronizarAgora]);

  const filtradas = useMemo(() => {
    const termo = normalizarTexto(busca);

    return fichas.filter((ficha) => {
      if (filtroClasse !== "todas" && ficha.classe !== filtroClasse) return false;
      if (termo.length === 0) return true;

      const campos = [
        ficha.nome,
        ficha.jogador,
        ficha.origem,
        ficha.subclasse ?? "",
        CLASSES_POR_CHAVE[ficha.classe].rotulo,
      ];
      return campos.some((campo) => normalizarTexto(campo).includes(termo));
    });
  }, [fichas, busca, filtroClasse]);

  const duplicar = async (ficha: Ficha) => {
    setDuplicandoId(ficha.id);
    setErro(null);
    try {
      await duplicarFicha(ficha.id);
      await recarregar();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setDuplicandoId(null);
    }
  };

  const exportar = (ficha: Ficha) => {
    try {
      baixarFichaJson(ficha);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;

    setExcluindo(true);
    try {
      await excluirFicha(paraExcluir.id);
      setParaExcluir(null);
      await recarregar();

      // Exclusão registrada: tenta remover a cópia da nuvem agora mesmo. Se a
      // rodada falhar (offline), a lápide local remove na próxima sincronização.
      if (usuarioId && supabaseEstaConfigurado()) void sincronizarAgora();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setExcluindo(false);
    }
  };

  return (
<main className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <header className="mb-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Arquivo pessoal</p>
            <h1 className="mt-1 font-[var(--font-titulo)] text-3xl font-bold tracking-tight">Agentes</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-[var(--font-titulo)] text-base font-semibold tabular-nums">Agentes: {fichas.length}</span>
              {filtradas.length !== fichas.length ? <span className="ml-2 text-xs tabular-nums">· {filtradas.length} exibidos</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {usuarioId ? (
              <Botao
                variante="contorno"
                onClick={() => void sincronizarAgora()}
                disabled={sincronizando}
                aria-busy={sincronizando || undefined}
                title="Buscar as fichas da conta na nuvem e enviar o que ainda não subiu"
              >
                <RefreshCw aria-hidden="true" className={cn("h-4 w-4", sincronizando && "animate-spin")} />
                {sincronizando ? "Sincronizando…" : "Sincronizar"}
              </Botao>
            ) : null}
            <Botao variante="contorno" onClick={() => setPainelRegrasAberto(true)}>
              <Settings aria-hidden="true" className="h-4 w-4" /> Regras
              {contarRegrasOpcionaisAtivas(regrasGlobais) > 0 ? <Badge variante="destaque">{contarRegrasOpcionaisAtivas(regrasGlobais)}</Badge> : null}
            </Botao>
            <ImportarFichaJson aoImportar={() => void recarregar()} />
            <Link href="/agentes/novo" className="btn-tatil inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground">
              <Plus aria-hidden="true" className="h-4 w-4" /> Novo Agente
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          <label htmlFor="agentes-busca" className="sr-only">Buscar agentes</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="agentes-busca" value={busca} onChange={(evento) => setBusca(evento.target.value)} placeholder="Buscar por nome, jogador, origem ou classe"
              className="min-h-11 w-full rounded-xl border border-border bg-input py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20" />
          </div>
          <div role="tablist" aria-label="Filtrar por classe" className="flex gap-5 overflow-x-auto border-b border-border">
            {OPCOES_CLASSE.map((opcao) => <button key={opcao.valor} type="button" role="tab" aria-selected={filtroClasse === opcao.valor}
              onClick={() => setFiltroClasse(opcao.valor)} className={filtroClasse === opcao.valor ? "tab-link tab-ativa min-h-10 whitespace-nowrap text-sm" : "tab-link min-h-10 whitespace-nowrap text-sm"}>
              {opcao.valor === "todas" ? "Todas" : opcao.rotulo}
            </button>)}
          </div>
        </div>
      </header>
      {sincronizando && errosNuvem.length === 0 ? (
        <p role="status" className="mb-4 text-xs text-muted-foreground">Sincronizando fichas com a nuvem…</p>
      ) : null}
      {!sincronizando && errosNuvem.length === 0 && resumoNuvem ? (
        <p role="status" className="mb-4 text-xs text-muted-foreground">{resumoNuvem}</p>
      ) : null}
      {errosNuvem.length > 0 ? (
        <div className="mb-4">
          <AvisoEstado variante="alerta" titulo="Sincronização com a nuvem incompleta">
            <ul className="list-disc space-y-1 pl-4">
              {errosNuvem.map((mensagem) => (
                <li key={mensagem}>{mensagem}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs leading-relaxed">
              Nenhuma ficha foi apagada: o que está neste navegador continua salvo e será enviado na próxima tentativa. Se o erro persistir, saia e entre de novo na conta.
            </p>
          </AvisoEstado>
        </div>
      ) : null}
      {erro ? <div className="mb-4"><AvisoEstado variante="erro" titulo="Algo deu errado">{erro}</AvisoEstado></div> : null}
      {carregando ? <p role="status" className="py-16 text-center text-sm text-muted-foreground">Carregando fichas…</p> :
        fichas.length === 0 ? (
          <section className="anim-entrada rounded-2xl border border-dashed border-border px-5 py-14 text-center">
            <EmblemaElemento elemento="padrao" className="mx-auto mb-4 h-12 w-12 text-accent/60" />
            <h2 className="font-[var(--font-titulo)] text-xl font-semibold">Seu arquivo começa aqui</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Nenhuma ficha local ainda.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/agentes/novo" className="btn-tatil inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground"><Plus className="h-4 w-4" /> Novo Agente</Link>
              <ImportarFichaJson aoImportar={() => void recarregar()} variante="contorno" />
            </div>
          </section>
        ) : filtradas.length === 0 ? (
          <AvisoEstado variante="info" titulo="Nenhum agente encontrado">Ajuste a busca ou selecione outra classe para continuar.</AvisoEstado>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtradas.map((ficha, indice) => {
              const classe = CLASSES_POR_CHAVE[ficha.classe];
              const pv = ficha.vitais.pv;
              const san = ficha.vitais.sanidade;
              const pe = ficha.vitais.pe;
              const percentual = (atual: number, maximo: number) => maximo > 0 ? Math.max(0, Math.min(100, atual / maximo * 100)) : 0;
              const estado = pv.atual <= 0 ? "Morrendo" : san.atual <= 0 ? "Enlouquecendo" : pv.max > 0 && pv.atual <= Math.floor(pv.max / 2) ? "Machucado" : null;
              return (
                <li key={ficha.id} style={{ "--indice": indice } as import("react").CSSProperties} className="anim-entrada anim-stagger">
                  <article className="card-interativo group flex min-h-52 rounded-2xl border border-border bg-card">
                    <div className="relative w-[34%] min-w-28 max-w-40 overflow-hidden rounded-l-2xl bg-muted">
                      {ficha.avatarUrl ? <img src={ficha.avatarUrl} alt={`Retrato de ${ficha.nome}`} className="h-full min-h-52 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> :
                        <div className="flex h-full min-h-52 items-center justify-center bg-gradient-to-br from-accent/20 via-muted to-background">
                          <span className="font-[var(--font-titulo)] text-3xl font-semibold tracking-widest text-accent/80">{iniciaisDeNome(ficha.nome)}</span>
                          <EmblemaElemento elemento="padrao" className="absolute -bottom-4 -right-4 h-24 w-24 text-accent/10" />
                        </div>}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate font-[var(--font-titulo)] text-lg font-semibold leading-tight" title={ficha.nome}>{ficha.nome}</h2>
                          <p className="mt-1 truncate font-[var(--font-mono)] text-[10px] uppercase tracking-wide text-muted-foreground" title={`${classe.rotulo}${ficha.subclasse ? ` · ${ficha.subclasse}` : ""} · NEX ${ficha.progressao.nex}%`}>{classe.rotulo}{ficha.subclasse ? ` · ${ficha.subclasse}` : ""} · NEX {ficha.progressao.nex}%</p>
                        </div>
                        <MenuAcoesAgente
                          ficha={ficha}
                          duplicando={duplicandoId === ficha.id}
                          onDuplicar={() => void duplicar(ficha)}
                          onExportar={() => exportar(ficha)}
                          onExcluir={() => setParaExcluir(ficha)}
                        />
                      </div>
                      <p className="mt-1 truncate text-[10px] text-muted-foreground">Registrado em <span className="tabular-nums">{formatarDataHora(ficha.atualizadoEm)}</span></p>
                      <div className="mt-3 space-y-2">
                        {([{ nome: "PV", valor: pv.atual, maximo: pv.max, cor: "bg-vital-pv" }, { nome: "SAN", valor: san.atual, maximo: san.max, cor: "bg-vital-sanidade" }, { nome: "PE", valor: pe.atual, maximo: pe.max, cor: "bg-vital-pe" }] as const).map((vital) => (
                          <div key={vital.nome} className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 text-[10px]">
                            <span className="font-[var(--font-mono)] text-muted-foreground">{vital.nome}</span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={`vital-barra-fill h-full rounded-full ${vital.cor}`} style={{ width: `${percentual(vital.valor, vital.maximo)}%` }} /></div>
                            <span className="whitespace-nowrap font-[var(--font-mono)] tabular-nums text-muted-foreground">{vital.valor}/{vital.maximo}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                        {estado ? <span className={estado === "Morrendo" || estado === "Enlouquecendo" ? "truncate text-[10px] font-medium text-vital-pv" : "truncate text-[10px] text-muted-foreground"}>{estado}</span> : <span className="truncate text-[10px] text-muted-foreground">Em atividade</span>}
                        <Link href={`/agentes/${ficha.id}`} className="btn-tatil inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground"><Eye className="h-3.5 w-3.5" />Acessar Ficha</Link>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      <PainelRegrasOpcionais aberto={painelRegrasAberto} modo="global" aoFechar={() => setPainelRegrasAberto(false)}
        aoAplicar={(regras) => { salvarRegrasGlobais(regras); setRegrasGlobais(regras); }} />
      <ModalConfirmacao idBase="excluir-agente" aberto={paraExcluir !== null} titulo="Excluir este agente?"
        descricao={paraExcluir ? `A ficha "${paraExcluir.nome}" será removida deste navegador e também da sua conta na nuvem. Exporte um JSON antes se quiser manter uma cópia.` : ""}
        rotuloConfirmar="Excluir definitivamente" rotuloCancelar="Manter ficha" varianteConfirmar="perigo" carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()} onCancelar={() => setParaExcluir(null)} />
    </main>
  );
}
