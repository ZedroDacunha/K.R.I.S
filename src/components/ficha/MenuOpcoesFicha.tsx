"use client";

/**
 * Menu "Opções" da ficha (`/agentes/[id]`).
 *
 * Toda ação secundária do cabeçalho vive aqui, para o topo da ficha ficar
 * limpo: salvamento local, envio para a nuvem, auto-envio, edição de
 * identidade, regras opcionais, link compartilhado, Portrait, exportação,
 * impressão e a zona de perigo.
 *
 * Regras deste arquivo:
 *  - só tokens CSS (`bg-card`, `border-border`, `text-vital-pv`…), sem
 *    radix/shadcn e sem dependências novas;
 *  - o painel é `role="dialog"`, posicionado de forma absoluta (não empurra o
 *    layout), fecha com clique fora, `Escape` e devolve o foco ao botão;
 *  - nenhuma fórmula de regra: a ficha chega pronta do motor;
 *  - falha de nuvem nunca reverte o salvamento local — vira aviso curto e um
 *    ponto discreto no botão `Opções`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CloudUpload,
  Dices,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Printer,
  Save,
  Share2,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";

import { Badge, Botao, cn } from "@/components/ui/controles";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import type { Ficha } from "@/schemas/ficha";

/** Situação do salvamento local exibida dentro de `Opções`. */
export type StatusSalvamento = "salvo" | "salvando" | "pendente" | "erro";

/** Situação do envio para a nuvem (oculto quando não há sessão). */
export type StatusNuvem = "oculto" | "pronto" | "enviando" | "sincronizado" | "erro";

export interface PropsMenuOpcoesFicha {
  ficha: Ficha;
  statusSalvamento: StatusSalvamento;
  erroSalvamento?: string | null;
  /** `true` quando o Supabase está configurado e existe usuário autenticado. */
  nuvemDisponivel: boolean;
  usuarioId: string | null;
  statusNuvem: StatusNuvem;
  erroNuvem: string | null;
  autoEnviarNuvem: boolean;
  onAlternarAutoEnviar: (ativado: boolean) => void;
  /** Salva a ficha agora no IndexedDB. */
  onSalvarAgora: () => void;
  /** Envia para a nuvem e devolve o resultado (usado também pelo link). */
  onEnviarNuvem: () => Promise<{ ok: boolean; erro?: string }>;
  onEditarIdentidade: () => void;
  onAbrirRegras: () => void;
  onExportarJson: () => void;
  onAbrirRolagens: () => void;
  onAbrirExclusao: () => void;
  regrasAtivasCount?: number;
}

const ROTULO_LOCAL: Record<StatusSalvamento, { texto: string; classe: string }> = {
  salvo: { texto: "Salvo", classe: "text-muted-foreground" },
  salvando: { texto: "Salvando…", classe: "text-estado-sobrecarga" },
  pendente: { texto: "Pendente", classe: "text-estado-sobrecarga" },
  erro: { texto: "Erro", classe: "text-vital-pv" },
};

const ROTULO_NUVEM: Record<Exclude<StatusNuvem, "oculto">, { texto: string; classe: string }> = {
  pronto: { texto: "Pronta", classe: "text-muted-foreground" },
  enviando: { texto: "Enviando…", classe: "text-estado-sobrecarga" },
  sincronizado: { texto: "Sincronizado", classe: "text-muted-foreground" },
  erro: { texto: "Erro", classe: "text-vital-pv" },
};

const CLASSES_ITEM =
  "flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-xs text-foreground " +
  "transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const CLASSES_ROTULO_SECAO =
  "px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

const INTERVALO_SELO_LINK = 2000;

/** Token URL-safe de 32 caracteres (acima do mínimo de 16 exigido pela RPC). */
function gerarTokenCompartilhamento(): string {
  const alfabeto = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (valor) => alfabeto[valor % alfabeto.length]).join("");
}

/** Botão `Opções` + painel com salvamento, ações e zona de perigo. */
export function MenuOpcoesFicha({
  ficha,
  statusSalvamento,
  erroSalvamento,
  nuvemDisponivel,
  usuarioId,
  statusNuvem,
  erroNuvem,
  autoEnviarNuvem,
  onAlternarAutoEnviar,
  onSalvarAgora,
  onEnviarNuvem,
  onEditarIdentidade,
  onAbrirRegras,
  onExportarJson,
  onAbrirRolagens,
  onAbrirExclusao,
  regrasAtivasCount = 0,
}: PropsMenuOpcoesFicha) {
  const idBase = useId();
  const idPainel = `${idBase}-painel`;
  const raizRef = useRef<HTMLDivElement | null>(null);
  const botaoRef = useRef<HTMLButtonElement | null>(null);
  const painelRef = useRef<HTMLDivElement | null>(null);
  const seloLinkRef = useRef<number | null>(null);

  const [aberto, setAberto] = useState(false);
  const [avisoDispensado, setAvisoDispensado] = useState(false);
  const [linkGerado, setLinkGerado] = useState<string | null>(null);
  const [gerandoLink, setGerandoLink] = useState(false);
  const [erroLink, setErroLink] = useState<string | null>(null);
  const [linkCopiado, setLinkCopiado] = useState(false);

  const ocupado = statusSalvamento === "salvando" || statusNuvem === "enviando";
  const falhou = statusSalvamento === "erro" || (nuvemDisponivel && statusNuvem === "erro");
  const detalheFalha = statusSalvamento === "erro" ? erroSalvamento : erroNuvem;

  const fechar = useCallback(() => {
    setAberto(false);
    botaoRef.current?.focus();
  }, []);

  // Fecha com clique fora e com Escape; devolve o foco ao botão.
  useEffect(() => {
    if (!aberto) return;

    const aoClicarFora = (evento: MouseEvent) => {
      if (!raizRef.current?.contains(evento.target as Node)) fechar();
    };
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.preventDefault();
      fechar();
    };

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [aberto, fechar]);

  // Foco no painel ao abrir (leitura por leitor de tela e Escape imediato).
  useEffect(() => {
    if (aberto) painelRef.current?.focus();
  }, [aberto]);

  // Um aviso novo volta a aparecer mesmo que o anterior tenha sido dispensado.
  useEffect(() => {
    setAvisoDispensado(false);
  }, [erroSalvamento, erroNuvem]);

  // Link de outra ficha não vale para esta.
  useEffect(() => {
    setLinkGerado(null);
    setErroLink(null);
    setGerandoLink(false);
    setLinkCopiado(false);
  }, [ficha.id]);

  useEffect(() => {
    return () => {
      if (seloLinkRef.current !== null) window.clearTimeout(seloLinkRef.current);
    };
  }, []);

  const salvarAgora = () => {
    onSalvarAgora();
  };

  const enviarParaNuvem = () => {
    void onEnviarNuvem();
  };

  const gerarLink = async () => {
    if (!supabaseEstaConfigurado()) {
      setErroLink("O Supabase não está configurado neste ambiente.");
      return;
    }
    if (!usuarioId) {
      setErroLink("Entre na sua conta para gerar um link compartilhado.");
      return;
    }

    setGerandoLink(true);
    setErroLink(null);
    setLinkCopiado(false);

    try {
      // O link aponta para a cópia da nuvem: garante a ficha lá antes do token.
      const envio = await onEnviarNuvem();
      if (!envio.ok) {
        setErroLink(envio.erro ?? "Não foi possível enviar a ficha para a nuvem.");
        return;
      }

      const cliente = criarClienteSupabaseNavegador();
      const { data: existentes, error: erroConsulta } = await cliente
        .from("compartilhamentos")
        .select("token")
        .eq("agente_id", ficha.id)
        .eq("ativo", true)
        .limit(1);

      if (erroConsulta) {
        setErroLink("Não foi possível consultar os links existentes. Tente novamente.");
        return;
      }

      const existente =
        Array.isArray(existentes) && existentes.length > 0
          ? String((existentes[0] as { token?: unknown }).token ?? "")
          : "";

      let token = existente;
      if (token.length === 0) {
        token = gerarTokenCompartilhamento();
        const { error: erroInsert } = await cliente.from("compartilhamentos").insert({
          agente_id: ficha.id,
          dono_id: usuarioId,
          token,
          ativo: true,
        });
        if (erroInsert) {
          setErroLink("Não foi possível criar o link compartilhado. Tente novamente.");
          return;
        }
      }

      setLinkGerado(`${window.location.origin}/compartilhado/${token}`);
    } catch {
      setErroLink("Não foi possível criar o link compartilhado. Verifique sua conexão.");
    } finally {
      setGerandoLink(false);
    }
  };

  const copiarLink = async () => {
    if (!linkGerado) return;
    try {
      if (!navigator.clipboard) throw new Error("Clipboard indisponível");
      await navigator.clipboard.writeText(linkGerado);
      setLinkCopiado(true);
      setErroLink(null);
      if (seloLinkRef.current !== null) window.clearTimeout(seloLinkRef.current);
      seloLinkRef.current = window.setTimeout(() => setLinkCopiado(false), INTERVALO_SELO_LINK);
    } catch {
      setErroLink("Não foi possível copiar automaticamente. Selecione o link acima.");
    }
  };

  const imprimir = () => {
    if (typeof window !== "undefined" && typeof window.print === "function") window.print();
  };

  const ponto = ocupado ? "ocupado" : falhou ? "erro" : "nenhum";
  const caminhoLink = linkGerado ? linkGerado.replace(/^https?:\/\/[^/]+/, "") : "";

  return (
    <div ref={raizRef} className="relative print:hidden">
      <button
        ref={botaoRef}
        type="button"
        onClick={() => (aberto ? fechar() : setAberto(true))}
        aria-expanded={aberto}
        aria-haspopup="dialog"
        aria-controls={aberto ? idPainel : undefined}
        aria-label={
          falhou ? `Opções da ficha — falha ao salvar: ${detalheFalha ?? "erro desconhecido"}` : "Opções da ficha"
        }
        title={falhou ? detalheFalha ?? "Falha ao salvar" : "Opções"}
        className={cn(
          "relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5",
          "text-xs font-medium text-foreground transition-colors hover:bg-muted",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
      >
        <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
        Opções
        {ponto === "nenhum" ? null : (
          <span
            aria-hidden="true"
            className={cn(
              "absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-background",
              ponto === "ocupado" ? "animate-pulse bg-estado-sobrecarga" : "bg-vital-pv"
            )}
          />
        )}
      </button>

      {aberto ? (
        <div
          ref={painelRef}
          id={idPainel}
          role="dialog"
          aria-label="Opções da ficha"
          tabIndex={-1}
          className={cn(
            "absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-[75vh] w-[min(21rem,calc(100vw-1.5rem))]",
            "overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-foreground",
            "shadow-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )}
        >
          {/* 1. Salvamento & Nuvem */}
          <section aria-label="Salvamento e nuvem">
            <p className={CLASSES_ROTULO_SECAO}>Salvamento &amp; nuvem</p>
            <div className="space-y-0.5 px-2 pb-1 text-[11px] text-muted-foreground">
              <p className="flex items-center justify-between gap-2">
                <span>Local</span>
                <span className={cn("font-medium", ROTULO_LOCAL[statusSalvamento].classe)}>
                  {ROTULO_LOCAL[statusSalvamento].texto}
                </span>
              </p>
              {nuvemDisponivel && statusNuvem !== "oculto" ? (
                <p className="flex items-center justify-between gap-2">
                  <span>Nuvem</span>
                  <span className={cn("font-medium", ROTULO_NUVEM[statusNuvem].classe)}>
                    {ROTULO_NUVEM[statusNuvem].texto}
                  </span>
                </p>
              ) : null}
            </div>

            {erroSalvamento && statusSalvamento === "erro" ? (
              <p role="alert" className="mx-2 mb-1 rounded-md border border-vital-pv/40 bg-vital-pv/10 px-2 py-1 text-[11px] leading-snug text-vital-pv">
                {erroSalvamento}
              </p>
            ) : null}
            {nuvemDisponivel && statusNuvem === "erro" && erroNuvem ? (
              <p role="alert" className="mx-2 mb-1 rounded-md border border-vital-pv/40 bg-vital-pv/10 px-2 py-1 text-[11px] leading-snug text-vital-pv">
                {erroNuvem}
              </p>
            ) : null}

            {nuvemDisponivel ? (
              <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                <span id={`${idBase}-auto-rotulo`} className="text-xs text-foreground">
                  Auto-enviar na nuvem
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoEnviarNuvem}
                  aria-labelledby={`${idBase}-auto-rotulo`}
                  onClick={() => onAlternarAutoEnviar(!autoEnviarNuvem)}
                  className={cn(
                    "relative h-5 w-9 shrink-0 rounded-full border transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    autoEnviarNuvem ? "border-accent/60 bg-accent/70" : "border-border bg-muted"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-0.5 h-3.5 w-3.5 rounded-full bg-foreground transition-transform",
                      autoEnviarNuvem ? "translate-x-[1.15rem]" : "translate-x-[0.15rem]"
                    )}
                  />
                </button>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-1.5 px-1.5 py-1">
              <Botao
                variante="contorno"
                tamanho="sm"
                onClick={salvarAgora}
                carregando={statusSalvamento === "salvando"}
                className="flex-1"
              >
                <Save aria-hidden="true" className="h-3.5 w-3.5" />
                Salvar agora
              </Botao>
              {nuvemDisponivel ? (
                <Botao
                  variante="contorno"
                  tamanho="sm"
                  onClick={enviarParaNuvem}
                  carregando={statusNuvem === "enviando"}
                  className="flex-1"
                >
                  <CloudUpload aria-hidden="true" className="h-3.5 w-3.5" />
                  Enviar
                </Botao>
              ) : null}
            </div>
          </section>

          <div className="my-1 border-t border-border" />

          {/* 2. Ações da ficha */}
          <section aria-label="Ações da ficha">
            <p className={CLASSES_ROTULO_SECAO}>Ações da ficha</p>

            <button
              type="button"
              className={CLASSES_ITEM}
              onClick={() => {
                fechar();
                onEditarIdentidade();
              }}
            >
              <UserRound aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Editar identidade
            </button>

            <button
              type="button"
              className={CLASSES_ITEM}
              onClick={() => {
                fechar();
                onAbrirRegras();
              }}
            >
              <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Regras opcionais
              {regrasAtivasCount > 0 ? (
                <Badge variante="destaque" className="ml-auto px-1.5 py-0 text-[9px]">
                  {regrasAtivasCount}
                </Badge>
              ) : null}
            </button>

            <button
              type="button"
              className={CLASSES_ITEM}
              onClick={() => void gerarLink()}
              disabled={gerandoLink}
              aria-busy={gerandoLink || undefined}
            >
              {gerandoLink ? (
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              ) : (
                <Share2 aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              Compartilhar link
            </button>

            {linkGerado || erroLink ? (
              <div className="mx-1.5 mb-1 space-y-1 rounded-lg border border-border bg-background/70 p-2">
                {linkGerado ? (
                  <>
                    <input
                      readOnly
                      value={linkGerado}
                      aria-label="Link compartilhado da ficha"
                      onFocus={(evento) => evento.target.select()}
                      className="w-full rounded-md border border-border bg-input px-1.5 py-1 font-[var(--font-mono)] text-[10px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <Botao variante="contorno" tamanho="sm" onClick={() => void copiarLink()}>
                        {linkCopiado ? (
                          <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                        )}
                        {linkCopiado ? "Copiado" : "Copiar link"}
                      </Botao>
                      <Link
                        href={caminhoLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                        Abrir
                      </Link>
                    </div>
                  </>
                ) : null}
                {erroLink ? (
                  <p role="alert" className="text-[11px] leading-snug text-vital-pv">
                    {erroLink}
                  </p>
                ) : null}
              </div>
            ) : null}

            <Link
              href={`/portrait/${encodeURIComponent(ficha.id)}`}
              target="_blank"
              rel="noreferrer"
              className={CLASSES_ITEM}
              onClick={fechar}
            >
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Portrait OBS
            </Link>

            <button
              type="button"
              className={CLASSES_ITEM}
              onClick={() => {
                onExportarJson();
                fechar();
              }}
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Exportar JSON
            </button>

            <button
              type="button"
              className={CLASSES_ITEM}
              onClick={() => {
                imprimir();
                fechar();
              }}
            >
              <Printer aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Imprimir / PDF
            </button>

            <button
              type="button"
              className={CLASSES_ITEM}
              onClick={() => {
                onAbrirRolagens();
                fechar();
              }}
            >
              <Dices aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
              Histórico de rolagens
            </button>
          </section>

          <div className="my-1 border-t border-border" />

          {/* 3. Zona de perigo */}
          <section aria-label="Zona de perigo">
            <p className={CLASSES_ROTULO_SECAO}>Zona de perigo</p>
            <button
              type="button"
              className={cn(CLASSES_ITEM, "text-vital-pv hover:bg-vital-pv/10")}
              onClick={() => {
                fechar();
                onAbrirExclusao();
              }}
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              Excluir ficha
            </button>
          </section>
        </div>
      ) : null}

      {/* Aviso fino e dispensável quando o menu está fechado e algo falhou. */}
      {!aberto && falhou && !avisoDispensado ? (
        <div
          role="alert"
          className={cn(
            "fixed bottom-3 left-1/2 z-50 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2",
            "rounded-lg border border-vital-pv/40 bg-card/95 px-2.5 py-1.5 text-[11px] shadow-xl backdrop-blur print:hidden"
          )}
        >
          <TriangleAlert aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-vital-pv" />
          <span className="truncate text-vital-pv">
            {statusSalvamento === "erro" ? "Erro ao salvar" : "Erro ao enviar"}
          </span>
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="shrink-0 underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ver detalhes
          </button>
          <button
            type="button"
            onClick={() => setAvisoDispensado(true)}
            aria-label="Dispensar aviso"
            className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="h-3 w-3" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
