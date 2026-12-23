"use client";

/**
 * Tela 2 de 7 — Origem, em formato de seleção de personagem.
 *
 * Uma origem por vez, com palco próprio:
 * - fundo dinâmico (arte opcional + fallback atmosférico em CSS), vinheta e
 *   `blur` isolados por `isolation: isolate` + `overflow-hidden`;
 * - coluna de informações (contador, faixa de 2d20, nome, descrição, perícias
 *   e poder) e coluna de arte do personagem;
 * - navegação circular por setas, teclado (`ArrowLeft`/`ArrowRight`) e swipe;
 * - `Sortear (2d20)`, `Ver todas` (busca + grade) e `Selecionar e continuar`.
 *
 * Regras de arquitetura:
 * - **zero fórmula aqui**: catálogo em `src/lib/regras/origens.ts`, aplicação no
 *   rascunho em `./estadoWizard`, artes em `./artesOrigem`;
 * - apenas `transform`/`opacity` animam (o CSS global desliga tudo em
 *   `prefers-reduced-motion: reduce`);
 * - nenhuma arte é obrigatória: `onError` troca a imagem por CSS/silhueta, sem
 *   ícone de imagem quebrada.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
  LayoutGrid,
  Search,
  UserRound,
  X,
} from "lucide-react";

import { Botao, CLASSES_CAMPO, SelectCampo, cn } from "@/components/ui/controles";
import { PERICIAS } from "@/lib/dados/pericias";
import type { ChavePericia } from "@/lib/dados/pericias";
import { calcularBasesClasse } from "@/lib/regras/classes";
import {
  descreverBonusOrigem,
  ID_ORIGEM_PERSONALIZADA,
  ORIGENS_OP_1E,
  resistenciaMentalOrigem,
  resolverOrigemPor2d20,
  rolar2d20,
} from "@/lib/regras/origens";
import type { DefinicaoOrigem, FrequenciaPoder } from "@/lib/regras/origens";
import { calcularProgressao } from "@/lib/regras/progressao";
import { normalizarTexto } from "@/lib/utils/texto";

import {
  acentoRgbDaOrigem,
  iniciaisOrigem,
  obterArteOrigem,
  posicaoComoCss,
} from "./artesOrigem";
import { PERICIAS_DA_ORIGEM, aplicarOrigemPersonalizada, aplicarOrigemPronta } from "./estadoWizard";
import type { PropsEtapaWizard } from "./tipos";

/** Props da tela: as comuns do Wizard + o avanço opcional do orquestrador. */
export interface PropsEtapaOrigem extends PropsEtapaWizard {
  /** Chamado depois de gravar a origem — leva para as perícias da origem. */
  aoAvancar?: () => void;
}

/** Total de origens do catálogo (navegação circular). */
const TOTAL_ORIGENS = ORIGENS_OP_1E.length;

/** Distância mínima (px) para contar como swipe. */
const LIMIAR_SWIPE = 50;

/** Direção da última navegação — decide o sentido das animações. */
type Direcao = "proxima" | "anterior";

/** Rótulo do uso do poder; `null` = uso livre. */
const ROTULO_FREQUENCIA: Record<FrequenciaPoder, string | null> = {
  livre: null,
  turno: "1x/turno",
  cena: "1x/cena",
  sessao: "1x/sessão",
  missao: "1x/missão",
  interludio: "interlúdio",
};

/** Opções de perícia para a origem personalizada. */
const OPCOES_PERICIA = PERICIAS.map((pericia) => ({
  valor: pericia.chave,
  rotulo: `${pericia.nome} (${pericia.atributoPadrao.toUpperCase()})`,
}));

/** Vinheta que garante contraste do texto sobre qualquer arte. */
const VINHETA =
  "linear-gradient(90deg, rgba(4,4,8,0.94) 0%, rgba(4,4,8,0.78) 42%, rgba(4,4,8,0.34) 68%, rgba(4,4,8,0.12) 100%)," +
  "linear-gradient(180deg, rgba(4,4,8,0.72) 0%, rgba(4,4,8,0.10) 34%, rgba(4,4,8,0.16) 62%, rgba(4,4,8,0.86) 100%)";

/** Textura discreta do fallback (linhas finíssimas, sem imagem). */
const TEXTURA =
  "repeating-linear-gradient(115deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 7px)";

/** `"2–8"` a partir da faixa de 2d20. */
function rotuloFaixa(origem: DefinicaoOrigem): string {
  const [minimo, maximo] = origem.faixa2d20;
  return minimo === maximo ? String(minimo) : `${minimo}–${maximo}`;
}

/** `1` → `"01"`. */
function doisDigitos(valor: number): string {
  return String(valor).padStart(2, "0");
}

/** Índice da origem já escolhida (ou a primeira, Acadêmico). */
function indiceDaEscolha(origemId: string): number {
  const indice = ORIGENS_OP_1E.findIndex((origem) => origem.id === origemId);
  return indice >= 0 ? indice : 0;
}

/** Fundo atmosférico do fallback, matizado pelo acento RGB da origem. */
function gradienteFallback(acentoRgb: string): string {
  return (
    `radial-gradient(115% 85% at 18% 12%, rgba(${acentoRgb}, 0.30) 0%, transparent 58%),` +
    `radial-gradient(90% 70% at 82% 88%, rgba(${acentoRgb}, 0.16) 0%, transparent 62%),` +
    "linear-gradient(155deg, hsl(240 10% 10%) 0%, hsl(240 12% 6%) 55%, hsl(240 14% 3%) 100%)"
  );
}

/**
 * Camada de fundo (arte opcional + fallback).
 *
 * Fica dentro do palco e é sempre montada com `key` do id: trocar de origem
 * monta uma camada nova por cima e anima a anterior para fora (`saindo`).
 */
function CamadaFundo({ origemId, saindo = false }: { origemId: string; saindo?: boolean }) {
  const arte = obterArteOrigem(origemId);
  const acentoRgb = acentoRgbDaOrigem(origemId);
  const [falhou, setFalhou] = useState(false);
  // Sem entrada no manifesto nada é requisitado: zero 404 no console.
  const fundo = falhou ? undefined : arte?.fundo;

  return (
    <div
      aria-hidden="true"
      className={cn("absolute inset-0", saindo ? "palco-fundo-sai" : "palco-fundo-entra")}
    >
      <div className="absolute inset-0" style={{ backgroundImage: gradienteFallback(acentoRgb) }} />
      <div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: TEXTURA }} />
      {fundo ? (
        <img
          src={fundo}
          alt=""
          draggable={false}
          decoding="async"
          onError={() => setFalhou(true)}
          style={{
            objectPosition: posicaoComoCss(arte?.posicaoFundo),
            // A classe já traz 0.55; arte mais escura pede luz própria no manifesto.
            ...(arte?.brilhoFundo
              ? { filter: `blur(5px) brightness(${arte.brilhoFundo}) saturate(0.85)` }
              : null),
          }}
          className="h-full w-full scale-105 object-cover blur-[5px] brightness-[0.55] saturate-[0.85]"
        />
      ) : null}
    </div>
  );
}

/** Silhueta discreta quando a arte do personagem ainda não existe. */
function SilhuetaPersonagem({ origem, acento }: { origem: DefinicaoOrigem; acento: string }) {
  return (
    <div
      className="relative flex h-[17rem] w-[11.5rem] flex-col items-center justify-end rounded-t-[5.5rem] rounded-b-2xl border border-white/10 bg-gradient-to-b from-white/[0.07] via-white/[0.02] to-transparent sm:h-[20rem] sm:w-[13rem]"
      style={{ boxShadow: `inset 0 -60px 70px -50px rgba(${acento}, 0.65)` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-14 text-center font-[var(--font-mono)] text-6xl font-bold tracking-tight text-white/10"
      >
        {iniciaisOrigem(origem.nome)}
      </span>
      <UserRound aria-hidden="true" className="mb-7 h-9 w-9 text-white/15" />
    </div>
  );
}

/** Arte do personagem (PNG transparente) ou a silhueta de fallback. */
function ArtePersonagem({ origem }: { origem: DefinicaoOrigem }) {
  const arte = obterArteOrigem(origem.id);
  const acento = acentoRgbDaOrigem(origem.id);
  const [falhou, setFalhou] = useState(false);

  // Sem arte no manifesto (ou arquivo removido depois): silhueta, nunca <img>.
  if (!arte?.personagem || falhou) {
    return <SilhuetaPersonagem origem={origem} acento={acento} />;
  }

  return (
    <img
      src={arte.personagem}
      alt={arte.altPersonagem ?? `Ilustração da origem ${origem.nome}`}
      draggable={false}
      decoding="async"
      onError={() => setFalhou(true)}
      style={{
        objectPosition: posicaoComoCss(arte.posicaoPersonagem),
        maskImage: "linear-gradient(to bottom, #000 76%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 76%, transparent 100%)",
      }}
      className="max-h-[17rem] w-auto max-w-full object-contain object-bottom drop-shadow-[0_20px_42px_rgba(0,0,0,0.7)] sm:max-h-[24rem]"
    />
  );
}

/** Tela 2 — palco de seleção da Origem. */
export function EtapaOrigem({ rascunho, atualizar, aoAvancar }: PropsEtapaOrigem) {
  const [modo, setModo] = useState<"carrossel" | "personalizada">(() =>
    rascunho.origemId === ID_ORIGEM_PERSONALIZADA ? "personalizada" : "carrossel"
  );
  const [indice, setIndice] = useState(() => indiceDaEscolha(rascunho.origemId));
  const [direcao, setDirecao] = useState<Direcao>("proxima");
  const [idAnterior, setIdAnterior] = useState<string | null>(null);
  const [verTodas, setVerTodas] = useState(false);
  const [busca, setBusca] = useState("");
  const [sorteio, setSorteio] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [montado, setMontado] = useState(false);

  const inicioSwipe = useRef<{ x: number; y: number } | null>(null);

  const origem = ORIGENS_OP_1E[indice] ?? ORIGENS_OP_1E[0];
  const acentoRgb = acentoRgbDaOrigem(origem.id);

  /** Impacto automático no motor (só leitura, nada é recalculado aqui). */
  const impacto = useMemo(() => {
    const { passo } = calcularProgressao(rascunho.nex);
    const sanidadeInicialClasse = calcularBasesClasse(rascunho.classe, rascunho.atributos, 5).sanidadeBase;
    return descreverBonusOrigem(origem.id, {
      passo,
      sanidadeInicialClasse,
      resistenciaMental: resistenciaMentalOrigem(origem.id, rascunho.atributos.int),
    });
  }, [origem.id, rascunho.nex, rascunho.classe, rascunho.atributos]);

  // A especialização entra junto do nome ("Profissão (Cozinheiro)"), como no material.
  const periciasDoCatalogo = origem.pericias.map((chave) => {
    const nome = PERICIAS.find((pericia) => pericia.chave === chave)?.nome ?? chave;
    const detalhe = origem.detalhePericias?.[chave];
    return detalhe ? `${nome} (${detalhe})` : nome;
  });
  const selecionada = rascunho.origemId === origem.id;

  useEffect(() => {
    setMontado(true);
  }, []);

  /**
   * Grava a origem no rascunho.
   *
   * Passa **só** os campos que a escolha altera, para não sobrescrever nada que
   * outra etapa tenha mexido (o rascunho é do orquestrador).
   */
  const gravarOrigem = useCallback(
    (definicao: DefinicaoOrigem) => {
      const completo = aplicarOrigemPronta(rascunho, definicao);
      atualizar({
        origemId: completo.origemId,
        origem: completo.origem,
        referenciaPaginaOrigem: completo.referenciaPaginaOrigem,
        habilidadeOrigem: completo.habilidadeOrigem,
        periciasOrigem: completo.periciasOrigem,
      });
      setErro(null);
    },
    [rascunho, atualizar]
  );

  /** Navega para um índice (circular), guardando a direção e a camada que sai. */
  const irParaIndice = useCallback(
    (alvo: number, dir: Direcao) => {
      const normalizado = ((alvo % TOTAL_ORIGENS) + TOTAL_ORIGENS) % TOTAL_ORIGENS;
      if (normalizado === indice) return;
      setIdAnterior(origem.id);
      setDirecao(dir);
      setIndice(normalizado);
      setSorteio(null);
      gravarOrigem(ORIGENS_OP_1E[normalizado]);
    },
    [indice, origem.id, gravarOrigem]
  );

  const proxima = useCallback(() => irParaIndice(indice + 1, "proxima"), [indice, irParaIndice]);
  const anterior = useCallback(() => irParaIndice(indice - 1, "anterior"), [indice, irParaIndice]);

  /** Pré-carrega fundo e personagem das vizinhas (clique nas setas instantâneo). */
  useEffect(() => {
    if (typeof window === "undefined") return;

    for (const deslocamento of [-1, 1]) {
      const vizinha = ORIGENS_OP_1E[(indice + deslocamento + TOTAL_ORIGENS) % TOTAL_ORIGENS];
      const arte = obterArteOrigem(vizinha.id);
      for (const url of [arte?.fundo, arte?.personagem]) {
        if (!url) continue;
        const imagem = new window.Image();
        imagem.src = url;
      }
    }
  }, [indice]);

  /** Teclado: setas trocam de origem; Esc fecha a grade. */
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape" && verTodas) {
        setVerTodas(false);
        return;
      }
      if (verTodas || modo === "personalizada") return;

      const alvo = evento.target as HTMLElement | null;
      const digitando =
        alvo !== null &&
        (alvo.tagName === "INPUT" ||
          alvo.tagName === "TEXTAREA" ||
          alvo.tagName === "SELECT" ||
          alvo.isContentEditable);
      if (digitando) return;

      if (evento.key === "ArrowLeft") {
        evento.preventDefault();
        anterior();
      } else if (evento.key === "ArrowRight") {
        evento.preventDefault();
        proxima();
      }
    };

    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [anterior, proxima, verTodas, modo]);

  const iniciarSwipe = (evento: React.PointerEvent<HTMLDivElement>) => {
    if (evento.pointerType === "mouse") return;
    inicioSwipe.current = { x: evento.clientX, y: evento.clientY };
  };

  const terminarSwipe = (evento: React.PointerEvent<HTMLDivElement>) => {
    const inicio = inicioSwipe.current;
    inicioSwipe.current = null;
    if (!inicio) return;

    const deslocamentoX = evento.clientX - inicio.x;
    const deslocamentoY = evento.clientY - inicio.y;
    if (Math.abs(deslocamentoX) < LIMIAR_SWIPE) return;
    if (Math.abs(deslocamentoX) < Math.abs(deslocamentoY)) return;

    if (deslocamentoX < 0) proxima();
    else anterior();
  };

  const sortear = () => {
    try {
      const valor = rolar2d20();
      const sorteada = resolverOrigemPor2d20(valor);
      if (!sorteada) {
        setErro(`Nenhuma origem para o resultado ${valor} de 2d20.`);
        return;
      }

      const alvo = ORIGENS_OP_1E.findIndex((item) => item.id === sorteada.id);
      irParaIndice(alvo, alvo >= indice ? "proxima" : "anterior");
      // Caiu na origem que já está aberta: o índice não muda, então grava aqui.
      if (alvo === indice) gravarOrigem(sorteada);

      setSorteio(`2d20 → ${valor} · ${sorteada.nome}`);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const escolherNaGrade = (definicao: DefinicaoOrigem) => {
    const alvo = ORIGENS_OP_1E.findIndex((item) => item.id === definicao.id);
    setVerTodas(false);
    setBusca("");
    irParaIndice(alvo, alvo >= indice ? "proxima" : "anterior");
    if (alvo === indice) gravarOrigem(definicao);
  };

  const entrarNoModoPersonalizado = () => {
    setVerTodas(false);
    setBusca("");
    setModo("personalizada");
    setErro(null);
    if (rascunho.origemId !== ID_ORIGEM_PERSONALIZADA) {
      atualizar(aplicarOrigemPersonalizada(rascunho));
    }
  };

  const confirmar = () => {
    if (modo === "personalizada") {
      const nome = rascunho.origem.trim();
      if (nome.length === 0) {
        setErro("Informe o nome da origem personalizada.");
        return;
      }
      if (rascunho.periciasOrigem.length !== PERICIAS_DA_ORIGEM) {
        setErro(`Escolha as ${PERICIAS_DA_ORIGEM} perícias da origem.`);
        return;
      }
      setErro(null);
      aoAvancar?.();
      return;
    }

    gravarOrigem(origem);
    aoAvancar?.();
  };

  const definirPericia = (posicao: 0 | 1, chave: string) => {
    const escolhas: Array<ChavePericia | undefined> = [
      rascunho.periciasOrigem[0],
      rascunho.periciasOrigem[1],
    ];
    escolhas[posicao] = chave.length > 0 ? (chave as ChavePericia) : undefined;

    const limpas = escolhas.filter((item): item is ChavePericia => item !== undefined);
    atualizar({ periciasOrigem: [...new Set(limpas)] });
    setErro(null);
  };

  const origensFiltradas = useMemo(() => {
    const termo = normalizarTexto(busca);
    if (termo.length === 0) return ORIGENS_OP_1E;
    return ORIGENS_OP_1E.filter(
      (item) =>
        normalizarTexto(item.nome).includes(termo) ||
        normalizarTexto(item.descricaoCurta).includes(termo) ||
        normalizarTexto(item.descricaoLonga ?? "").includes(termo) ||
        normalizarTexto(item.poder.nome).includes(termo)
    );
  }, [busca]);

  const rotuloCusto = origem.poder.custoPe && origem.poder.custoPe > 0
    ? `${origem.poder.custoPe} PE`
    : "Passiva";
  const rotuloUso = origem.poder.frequencia ? ROTULO_FREQUENCIA[origem.poder.frequencia] : null;

  const grade =
    verTodas && montado
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Todas as origens"
            className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(evento) => {
              if (evento.target === evento.currentTarget) setVerTodas(false);
            }}
          >
            <div className="modal-entrada relative w-full max-w-3xl rounded-2xl border border-white/10 bg-popover p-4 text-foreground shadow-2xl shadow-black/80 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                    Tabela de origens
                  </p>
                  <h3 className="font-[var(--font-titulo)] text-lg font-semibold">
                    Escolha direto ({TOTAL_ORIGENS})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setVerTodas(false)}
                  aria-label="Fechar a lista de origens"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>

              <div className="relative mt-3">
                <label htmlFor="origem-grade-busca" className="sr-only">
                  Buscar origem
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  id="origem-grade-busca"
                  type="search"
                  autoComplete="off"
                  autoFocus
                  placeholder="Buscar por nome, poder ou descrição"
                  value={busca}
                  onChange={(evento) => setBusca(evento.target.value)}
                  className={cn(CLASSES_CAMPO, "pl-8")}
                />
              </div>

              <ul className="mt-3 grid max-h-[52vh] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3">
                {origensFiltradas.map((item) => {
                  const ativa = item.id === rascunho.origemId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={ativa}
                        onClick={() => escolherNaGrade(item)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-[13px] transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          ativa
                            ? "border-accent/60 bg-accent/15 text-accent"
                            : "border-border bg-card/60 text-foreground hover:border-border-forte hover:bg-muted"
                        )}
                      >
                        <span className="min-w-0 truncate">{item.nome}</span>
                        <span className="shrink-0 font-[var(--font-mono)] text-[10px] text-muted-foreground">
                          {rotuloFaixa(item)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {origensFiltradas.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Nenhuma origem encontrada.</p>
              ) : null}

              <button
                type="button"
                onClick={entrarNoModoPersonalizado}
                className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-border-forte px-3 py-2.5 text-left text-[13px] text-foreground transition-colors hover:border-accent/60 hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Origem personalizada (homebrew)</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  if (modo === "personalizada") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Origem personalizada
          </p>
          <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">
            Criar a própria origem
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Sem bônus automáticos: nome, as {PERICIAS_DA_ORIGEM} perícias treinadas e o poder ficam
            como você escrever.
          </p>
        </header>

        <div className="space-y-4 rounded-xl border border-border bg-card/60 p-4">
          <div className="space-y-1.5">
            <label
              htmlFor="origem-personalizada-nome"
              className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Nome da origem <span className="text-vital-pv">*</span>
            </label>
            <input
              id="origem-personalizada-nome"
              type="text"
              autoComplete="off"
              aria-required
              placeholder="Ex.: Jornalista investigativo"
              value={rascunho.origem}
              onChange={(evento) => atualizar({ origem: evento.target.value })}
              className="input-linha w-full px-0 py-2 text-base text-foreground placeholder:text-muted-foreground/60"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <SelectCampo
              id="origem-personalizada-pericia-1"
              rotulo="Perícia treinada 1"
              value={rascunho.periciasOrigem[0] ?? ""}
              placeholder="Escolha uma perícia"
              opcoes={OPCOES_PERICIA.map((opcao) => ({
                ...opcao,
                desabilitada: opcao.valor === rascunho.periciasOrigem[1],
              }))}
              onChange={(evento) => definirPericia(0, evento.target.value)}
            />
            <SelectCampo
              id="origem-personalizada-pericia-2"
              rotulo="Perícia treinada 2"
              value={rascunho.periciasOrigem[1] ?? ""}
              placeholder="Escolha uma perícia"
              opcoes={OPCOES_PERICIA.map((opcao) => ({
                ...opcao,
                desabilitada: opcao.valor === rascunho.periciasOrigem[0],
              }))}
              onChange={(evento) => definirPericia(1, evento.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="origem-personalizada-poder"
              className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Poder da origem (opcional)
            </label>
            <input
              id="origem-personalizada-poder"
              type="text"
              autoComplete="off"
              placeholder="Ex.: Fonte alternativa"
              value={rascunho.habilidadeOrigem.nome}
              onChange={(evento) =>
                atualizar({
                  habilidadeOrigem: { ...rascunho.habilidadeOrigem, nome: evento.target.value },
                })
              }
              className="input-linha w-full px-0 py-2 text-base text-foreground placeholder:text-muted-foreground/60"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="origem-personalizada-descricao"
              className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              Descrição curta (opcional)
            </label>
            <textarea
              id="origem-personalizada-descricao"
              rows={3}
              placeholder="Uma ou duas linhas com as suas palavras."
              value={rascunho.habilidadeOrigem.descricao}
              onChange={(evento) =>
                atualizar({
                  habilidadeOrigem: {
                    ...rascunho.habilidadeOrigem,
                    descricao: evento.target.value,
                  },
                })
              }
              className={cn(CLASSES_CAMPO, "resize-y")}
            />
          </div>
        </div>

        {erro ? (
          <p role="alert" className="text-xs text-vital-pv">
            {erro}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => {
              setModo("carrossel");
              setErro(null);
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Voltar à seleção visual
          </button>
          <Botao tamanho="md" onClick={confirmar}>
            Selecionar e continuar
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </div>

        {grade}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className="palco-origem relative isolate overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-black/50"
        aria-roledescription="carrossel"
        aria-label={`Origem ${indice + 1} de ${TOTAL_ORIGENS}: ${origem.nome}`}
        onPointerDown={iniciarSwipe}
        onPointerUp={terminarSwipe}
        onPointerCancel={() => {
          inicioSwipe.current = null;
        }}
      >
        {/* Camada 0 — fundo dinâmico */}
        <div className="absolute inset-0 -z-20">
          {idAnterior && idAnterior !== origem.id ? (
            <CamadaFundo key={`fundo-sai-${idAnterior}`} origemId={idAnterior} saindo />
          ) : null}
          <CamadaFundo key={`fundo-${origem.id}`} origemId={origem.id} />
        </div>
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: VINHETA }} />

        <div className="relative flex min-h-[27rem] flex-col sm:min-h-[32rem]">
          <div className="relative flex-1 px-14 py-6 sm:px-16 sm:py-8 md:px-20 md:py-10">
            <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
              {/* Coluna 1 — informações */}
              <div
                key={`texto-${origem.id}`}
                data-direcao={direcao}
                className="palco-texto min-w-0 space-y-4"
              >
                <div className="flex flex-wrap items-center gap-2 font-[var(--font-mono)] text-[11px] uppercase tracking-wide text-white/70">
                  <span className="tabular-nums text-white">
                    {doisDigitos(indice + 1)} / {TOTAL_ORIGENS}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="rounded-full border border-white/15 bg-black/40 px-2 py-0.5">
                    2d20: {rotuloFaixa(origem)}
                  </span>
                  <span className="text-white/50">{origem.referenciaPagina}</span>
                  {selecionada ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-accent/50 bg-accent/20 px-2 py-0.5 text-accent">
                      <Check aria-hidden="true" className="h-3 w-3" />
                      escolhida
                    </span>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <h2 className="font-[var(--font-titulo)] text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-4xl">
                    {origem.nome}
                  </h2>
                  <p className="max-w-prose text-pretty text-sm leading-relaxed text-white/75">
                    {origem.descricaoLonga ?? origem.descricaoCurta}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    Perícias treinadas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {origem.escolhaLivrePericias ? (
                      <span className="inline-flex items-center rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[12px] text-white/85 backdrop-blur-sm">
                        {PERICIAS_DA_ORIGEM} à escolha no próximo passo
                      </span>
                    ) : (
                      periciasDoCatalogo.map((nome) => (
                        <span
                          key={nome}
                          className="inline-flex items-center rounded-full border border-pericia-treinada/40 bg-pericia-treinada/15 px-2.5 py-1 text-[12px] font-medium text-pericia-treinada"
                        >
                          {nome}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div
                  className="rounded-xl border bg-black/45 p-3 backdrop-blur-sm"
                  style={{
                    borderColor: `rgba(${acentoRgb}, 0.24)`,
                    boxShadow: `inset 0 1px 0 rgba(${acentoRgb}, 0.10)`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{origem.poder.nome}</p>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-[var(--font-mono)] text-[10px] uppercase tracking-wide text-white/80">
                        {rotuloCusto}
                      </span>
                      {rotuloUso ? (
                        <span className="inline-flex items-center rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-[var(--font-mono)] text-[10px] uppercase tracking-wide text-white/60">
                          {rotuloUso}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-white/70">
                    {origem.poder.descricaoCurta}
                  </p>
                  {impacto.length > 0 ? (
                    <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-white/45">
                      {impacto.map((linha) => (
                        <span key={linha}>{linha}</span>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Coluna 2 — arte do personagem */}
              <div className="pointer-events-none relative flex min-h-[13rem] items-end justify-center md:min-h-[22rem]">
                <div
                  key={`arte-${origem.id}`}
                  data-direcao={direcao}
                  className="palco-arte flex w-full items-end justify-center"
                >
                  <ArtePersonagem origem={origem} />
                </div>
              </div>
            </div>

            {/* Setas laterais */}
            <button
              type="button"
              onClick={anterior}
              aria-label="Origem anterior"
              className="absolute left-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/80 backdrop-blur-sm transition-colors hover:border-white/35 hover:bg-black/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:left-2.5 sm:h-12 sm:w-12"
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={proxima}
              aria-label="Próxima origem"
              className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/80 backdrop-blur-sm transition-colors hover:border-white/35 hover:bg-black/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:right-2.5 sm:h-12 sm:w-12"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          {/* Barra inferior do palco */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/45 px-3 py-3 backdrop-blur-sm sm:px-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={sortear}
                title="Sorteia uma origem pela tabela de 2d20"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 text-[12px] font-medium text-white/85 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                Sortear (2d20)
              </button>
              <button
                type="button"
                onClick={() => setVerTodas(true)}
                title="Ver as 26 origens de uma vez"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 text-[12px] font-medium text-white/85 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
                Ver todas
              </button>
            </div>

            <div className="flex items-center gap-2">
              <p aria-live="polite" className="hidden text-[11px] text-white/55 sm:block">
                {sorteio ?? (selecionada ? "Origem escolhida" : "Escolha e continue")}
              </p>
              <Botao tamanho="sm" onClick={confirmar} className="min-h-9">
                Selecionar e continuar
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Botao>
            </div>
          </div>
        </div>

        <p aria-live="polite" className="sr-only">
          {`Origem ${indice + 1} de ${TOTAL_ORIGENS}: ${origem.nome}. ${origem.descricaoCurta}`}
        </p>
      </div>

      {erro ? (
        <p role="alert" className="text-xs text-vital-pv">
          {erro}
        </p>
      ) : null}

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
        <ArrowLeft aria-hidden="true" className="h-3 w-3" />
        setas, teclado ou deslize para navegar
        <ArrowRight aria-hidden="true" className="h-3 w-3" />
      </p>

      {grade}
    </div>
  );
}
