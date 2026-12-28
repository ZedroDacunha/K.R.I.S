"use client";

/**
 * Modal/Drawer de **Progressão & NEX**.
 *
 * Concentra os três blocos que antes ocupavam a coluna esquerda da ficha:
 *  1. `CONCESSÕES DO NEX` — aumentos de atributo, graus de treinamento,
 *     Versatilidade e a frase de perícias por marco;
 *  2. `TRANSCENDER` — os 19 passos de NEX 10% a 99%, com o total de Sanidade
 *     aplicado;
 *  3. `AFINIDADE` — escolha permanente do elemento em NEX 50%;
 *  4. `PROGRESSÃO DA CLASSE` — os marcos da classe até 99%.
 *
 * Nada de regra mora aqui: os números chegam prontos de
 * `resumoConcessoesNex` / `calcularPenalidadeTranscender` e os marcos vêm de
 * `marcosDaClasse`. O componente só desenha e chama `onAlternarTranscender`.
 *
 * Acessibilidade: `role="dialog"`, `aria-modal`, `aria-labelledby`, foco
 * inicial no botão fechar, contenção de foco com `Tab`, `Escape` e clique no
 * fundo fecham, o foco volta para o gatilho e o scroll do fundo fica travado.
 * `print:hidden` esconde o portal na impressão A4; `modal-entrada` já é
 * desligado por `@media (prefers-reduced-motion: reduce)` no `globals.css`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, TrendingUp, X } from "lucide-react";

import { Badge, cn } from "@/components/ui/controles";
import { PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { marcosDaClasse } from "@/lib/dados/habilidades";
import {
  ELEMENTOS_AFINIDADE,
  NEX_MINIMO_AFINIDADE,
  podeEscolherAfinidade,
  ROTULO_ELEMENTO_AFINIDADE,
  rotuloAfinidade,
  type ElementoAfinidade,
} from "@/lib/regras/afinidade";
import {
  descricoesConcessoes,
  type ResumoConcessoesNex,
} from "@/lib/regras/concessoesNex";
import type { ResultadoTranscender } from "@/lib/regras/transcender";
import type { Ficha } from "@/schemas/ficha";

/** Seletor dos elementos que recebem foco com `Tab` (contenção de foco). */
const SELETOR_FOCAVEIS =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface PropsConteudoProgressaoNex {
  ficha: Ficha;
  concessoes: ResumoConcessoesNex;
  transcender: ResultadoTranscender;
  /** Penalidade de Sanidade por nível de Transcender da classe atual. */
  penalidadePorNivel: number;
  onAlternarTranscender: (passo: number) => void;
  /** Define a Afinidade uma única vez, quando o NEX permite. */
  onDefinirAfinidade?: (elemento: ElementoAfinidade) => void;
  /** Ficha compartilhada: mostra tudo, mas não deixa marcar/desmarcar. */
  somenteLeitura?: boolean;
}

/**
 * Frase de apoio das concessões de grau de treinamento.
 *
 * Antes de qualquer marco alcançado ela só anuncia a regra; depois, conta
 * quantos marcos já caíram — o mesmo texto que existia no painel.
 */
function resumoGrausTreinamento(concessoes: ResumoConcessoesNex): string {
  if (concessoes.graus.concedidos === 0) {
    return `${concessoes.graus.porMarco} perícias sobem de grau a partir do NEX 35%.`;
  }
  const marcos = concessoes.graus.concedidos === 1 ? "marco alcançado" : "marcos alcançados";
  return `${concessoes.graus.porMarco} perícias por marco (${concessoes.graus.base} + Int), ${concessoes.graus.concedidos} ${marcos}.`;
}

/** Bloco `CONCESSÕES DO NEX` em três cartões, um por concessão. */
export function GradeConcessoes({
  concessoes,
  classe,
}: {
  concessoes: ResumoConcessoesNex;
  /** Classe da ficha: muda o texto literal das dicas (5 + Int no Especialista). */
  classe: Ficha["classe"];
}) {
  const descricoes = descricoesConcessoes(classe);

  return (
    <section className="space-y-2" aria-label="Concessões do NEX">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Concessões do NEX
      </h3>
      <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div
          className={cn(
            "min-w-0 rounded-lg border px-2.5 py-2",
            concessoes.aumentos.excedente > 0
              ? "border-estado-sobrecarga/45 bg-estado-sobrecarga/10"
              : "border-border bg-background/60"
          )}
          title={descricoes.aumentoAtributo}
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Aumentos de atributo
          </p>
          <p className="mt-0.5 whitespace-nowrap font-[var(--font-mono)] text-sm font-semibold tabular-nums text-foreground">
            {concessoes.aumentos.aplicados}/{concessoes.aumentos.concedidos}
          </p>
        </div>
        <div
          className={cn(
            "min-w-0 rounded-lg border px-2.5 py-2",
            concessoes.graus.excedente > 0
              ? "border-estado-sobrecarga/45 bg-estado-sobrecarga/10"
              : "border-border bg-background/60"
          )}
          title={descricoes.grauTreinamento}
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Graus de treinamento
          </p>
          <p className="mt-0.5 whitespace-nowrap font-[var(--font-mono)] text-sm font-semibold tabular-nums text-foreground">
            {concessoes.graus.usados}/{concessoes.graus.vagas}
          </p>
        </div>
        <div
          className={cn(
            "min-w-0 rounded-lg border px-2.5 py-2",
            concessoes.versatilidade
              ? "border-accent/45 bg-accent/10"
              : "border-border bg-background/60"
          )}
          title={descricoes.versatilidade}
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Versatilidade
          </p>
          <p className="mt-0.5 whitespace-nowrap text-sm font-semibold text-foreground">
            {concessoes.versatilidade ? "Liberada" : "NEX 50%"}
          </p>
        </div>
      </div>
      <p className="text-xs leading-snug text-muted-foreground">
        {resumoGrausTreinamento(concessoes)}
      </p>
      {concessoes.avisos.length > 0 ? (
        <ul className="space-y-1" role="alert">
          {concessoes.avisos.map((aviso) => (
            <li key={aviso} className="text-xs leading-snug text-estado-sobrecarga">
              {aviso}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** Bloco `TRANSCENDER`: cabeçalho com o total aplicado + grade de passos. */
export function GradeTranscender({
  ficha,
  transcender,
  penalidadePorNivel,
  onAlternarTranscender,
  somenteLeitura = false,
}: {
  ficha: Ficha;
  transcender: ResultadoTranscender;
  penalidadePorNivel: number;
  onAlternarTranscender: (passo: number) => void;
  somenteLeitura?: boolean;
}) {
  const nexAtual = ficha.progressao.nex;

  return (
    <section className="space-y-2" aria-label="Transcender">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Transcender
        </h3>
        <Badge
          variante={transcender.penalidadeAplicada > 0 ? "alerta" : "neutro"}
          className="whitespace-nowrap tabular-nums"
        >
          −{transcender.penalidadeAplicada} SAN aplicados
        </Badge>
      </div>

      <div
        className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4"
        role="group"
        aria-label="Níveis de Transcender"
      >
        {PASSOS_TRANSCENDER.map((passo) => {
          const marcado = ficha.progressao.niveisTranscender.includes(passo);
          const pendente = passo > nexAtual;
          // Marcado acima do NEX continua marcado (`aria-pressed`), mas o
          // visual de "futuro" manda: nada de pintar de ativo o que ainda não
          // desconta Sanidade.
          const aplicado = marcado && !pendente;
          const rotulo = `NEX ${passo}% · −${penalidadePorNivel} SAN${
            pendente ? " · pendente" : aplicado ? " · aplicado" : ""
          }`;

          return (
            <button
              key={passo}
              type="button"
              aria-pressed={marcado}
              aria-label={rotulo}
              disabled={somenteLeitura}
              onClick={() => onAlternarTranscender(passo)}
              title={
                somenteLeitura
                  ? "Ficha somente leitura: não é possível alterar o Transcender"
                  : pendente
                    ? `Pendente: só tem efeito quando o NEX chegar a ${passo}%`
                    : `Desconta ${penalidadePorNivel} de Sanidade`
              }
              className={cn(
                "flex min-h-[46px] min-w-0 w-full flex-col items-start justify-center gap-0.5 rounded-lg border px-2.5 py-1.5 text-left",
                "transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                aplicado
                  ? "border-accent/60 bg-accent/15 text-foreground"
                  : "border-border bg-background/70 text-foreground hover:bg-muted",
                pendente && "opacity-55",
                somenteLeitura && "cursor-not-allowed hover:bg-background/70"
              )}
            >
              <span className="flex w-full items-center justify-between gap-1">
                <span className="whitespace-nowrap font-[var(--font-mono)] text-xs font-semibold tabular-nums">
                  NEX {passo}%
                </span>
                {marcado ? (
                  <Check
                    aria-hidden="true"
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      aplicado ? "text-accent" : "text-muted-foreground"
                    )}
                  />
                ) : null}
              </span>
              <span className="whitespace-nowrap text-[10px] tabular-nums text-muted-foreground">
                {pendente ? `−${penalidadePorNivel} · pendente` : `−${penalidadePorNivel} SAN`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Bloco `AFINIDADE`: escolha permanente do elemento em NEX 50%. */
export function BlocoAfinidade({
  ficha,
  onDefinirAfinidade,
  somenteLeitura = false,
}: {
  ficha: Ficha;
  onDefinirAfinidade?: (elemento: ElementoAfinidade) => void;
  somenteLeitura?: boolean;
}) {
  const escolhido = rotuloAfinidade(ficha.progressao);
  const disponivel = podeEscolherAfinidade(ficha.progressao.nex);

  return (
    <section className="space-y-2" aria-label="Afinidade">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Afinidade
        </h3>
        <Badge variante={escolhido ? "sucesso" : disponivel ? "alerta" : "neutro"}>
          {escolhido
            ? `Afinidade: ${escolhido}`
            : disponivel
              ? "Escolha disponível"
              : `NEX ${NEX_MINIMO_AFINIDADE}%`}
        </Badge>
      </div>

      {escolhido ? (
        <p className="text-xs leading-snug text-muted-foreground">
          A conexão com <strong className="text-foreground">{escolhido}</strong> foi escolhida e não
          pode ser alterada. Rituais desse elemento dispensam componentes ritualísticos.
        </p>
      ) : disponivel ? (
        <>
          <p className="text-xs leading-snug text-muted-foreground">
            Escolha um elemento. A decisão é permanente e passa a valer quando você receber o próximo
            poder paranormal.
          </p>
          <div className="grid min-w-0 grid-cols-2 gap-2" role="group" aria-label="Elemento da Afinidade">
            {ELEMENTOS_AFINIDADE.map((elemento) => (
              <button
                key={elemento}
                type="button"
                disabled={somenteLeitura || !onDefinirAfinidade}
                onClick={() => onDefinirAfinidade?.(elemento)}
                title={
                  somenteLeitura
                    ? "Ficha somente leitura: não é possível definir a Afinidade"
                    : `Escolher ${ROTULO_ELEMENTO_AFINIDADE[elemento]} como Afinidade permanente`
                }
                className={cn(
                  "min-h-11 rounded-lg border border-border bg-background/70 px-2.5 py-2 text-xs font-medium text-foreground",
                  "transicao-ui hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  "focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                  (somenteLeitura || !onDefinirAfinidade) &&
                    "cursor-not-allowed opacity-50 hover:bg-background/70"
                )}
              >
                {ROTULO_ELEMENTO_AFINIDADE[elemento]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-xs leading-snug text-muted-foreground">
          A conexão com um elemento é escolhida ao alcançar NEX {NEX_MINIMO_AFINIDADE}%.
        </p>
      )}
    </section>
  );
}

/** Bloco `PROGRESSÃO DA CLASSE`: marcos da classe até 99%. */
export function ListaMarcos({ ficha }: { ficha: Ficha }) {
  const marcos = marcosDaClasse(ficha.classe);
  if (marcos.length === 0) return null;

  return (
    <section className="space-y-2" aria-label="Progressão da classe">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Progressão da classe ({marcos.length})
      </h3>
      <ul className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2">
        {marcos.map((marco) => {
          const atual = marco.nex <= ficha.progressao.nex;
          return (
            <li
              key={`${marco.nex}-${marco.nome}`}
              className={cn(
                "flex items-baseline gap-2 border-b border-border/50 py-1 text-[11px] last:border-b-0",
                atual ? "text-foreground" : "text-muted-foreground/80"
              )}
            >
              <span
                className={cn(
                  "w-10 shrink-0 font-[var(--font-mono)] tabular-nums",
                  atual ? "text-accent" : "text-muted-foreground"
                )}
              >
                {marco.nex}%
              </span>
              <span className={cn("min-w-0", atual && "font-semibold")}>
                {marco.nome}
                {marco.detalhe ? (
                  <span className="font-normal text-muted-foreground"> ({marco.detalhe})</span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Conteúdo do modal (exportado para teste sem portal). */
export function ConteudoProgressaoNex({
  ficha,
  concessoes,
  transcender,
  penalidadePorNivel,
  onAlternarTranscender,
  onDefinirAfinidade,
  somenteLeitura = false,
}: PropsConteudoProgressaoNex) {
  return (
    <div className="space-y-5 p-4 sm:p-5">
      <GradeConcessoes concessoes={concessoes} classe={ficha.classe} />
      <GradeTranscender
        ficha={ficha}
        transcender={transcender}
        penalidadePorNivel={penalidadePorNivel}
        onAlternarTranscender={onAlternarTranscender}
        somenteLeitura={somenteLeitura}
      />
      <BlocoAfinidade
        ficha={ficha}
        onDefinirAfinidade={onDefinirAfinidade}
        somenteLeitura={somenteLeitura}
      />
      <ListaMarcos ficha={ficha} />
    </div>
  );
}

export interface PropsModalProgressaoNex extends PropsConteudoProgressaoNex {
  /** Controla a visibilidade (o estado mora em quem usa). */
  aberto: boolean;
  /** Chamado ao fechar por `Escape`, clique no fundo ou botão fechar. */
  onFechar: () => void;
  /** Nome da classe, para o subtítulo `Classe · NEX atual%`. */
  rotuloClasse: string;
}

/** Modal (portal no `document.body`) com o conteúdo de Progressão & NEX. */
export function ModalProgressaoNex({
  aberto,
  onFechar,
  rotuloClasse,
  ...conteudo
}: PropsModalProgressaoNex) {
  const idGerado = useId();
  const idTitulo = `progressao-nex-titulo-${idGerado}`;

  const caixaRef = useRef<HTMLDivElement | null>(null);
  const botaoFecharRef = useRef<HTMLButtonElement | null>(null);

  // `createPortal` só existe no cliente: no SSR o primeiro render é vazio.
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    setMontado(true);
  }, []);

  // O callback muda a cada render do pai; guardar em ref evita reexecutar o
  // efeito (e reposicionar o foco) a cada digitação na ficha.
  const fecharRef = useRef(onFechar);
  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto || typeof document === "undefined") return;

    const elementoAnterior = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botaoFecharRef.current?.focus();

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        fecharRef.current();
        return;
      }

      if (evento.key !== "Tab") return;

      const focaveis = caixaRef.current?.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS);
      if (!focaveis || focaveis.length === 0) return;

      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      const ativo = document.activeElement;

      if (evento.shiftKey && ativo === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && ativo === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", aoPressionarTecla);

    return () => {
      document.removeEventListener("keydown", aoPressionarTecla);
      document.body.style.overflow = overflowAnterior;
      elementoAnterior?.focus();
    };
  }, [aberto]);

  if (!montado || !aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 print:hidden">
      {/* Fundo: clique fora fecha. Sem `onMouseDown` em bolha para não fechar
          ao arrastar a seleção de dentro do modal. */}
      <div
        aria-hidden="true"
        onClick={() => fecharRef.current()}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className={cn(
          "modal-entrada relative flex max-h-[min(88dvh,48rem)] w-[min(44rem,calc(100vw-1.5rem))] flex-col overflow-hidden",
          "rounded-xl border border-border bg-popover text-foreground shadow-2xl shadow-black/80",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-sm font-semibold text-foreground">
              Progressão & NEX
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {rotuloClasse} · NEX {conteudo.ficha.progressao.nex}%
            </p>
          </div>
          <button
            ref={botaoFecharRef}
            type="button"
            onClick={() => fecharRef.current()}
            aria-label="Fechar progressão e NEX"
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border",
              "text-muted-foreground transicao-ui hover:bg-muted hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
              "sm:h-9 sm:w-9"
            )}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <ConteudoProgressaoNex {...conteudo} />
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5 sm:px-5">
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
            <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
            {conteudo.somenteLeitura ? "Somente leitura" : "Alterações salvas na ficha"}
          </span>
          <button
            type="button"
            onClick={() => fecharRef.current()}
            className={cn(
              "inline-flex h-11 items-center rounded-lg border border-border px-3 text-xs text-foreground sm:h-9",
              "transicao-ui hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
            )}
          >
            Fechar
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}
