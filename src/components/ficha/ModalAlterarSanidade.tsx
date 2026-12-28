"use client";

/**
 * Modal de Dano Mental e Cura de Sanidade.
 *
 * A conta inteira vem de `aplicarAlteracaoSanidade` (motor puro em
 * `src/lib/regras/sanidade.ts`); este arquivo só coleta os números, mostra a
 * prévia em tempo real e devolve a solicitação para a ficha.
 *
 * Acessibilidade: portal em `document.body`, `role="dialog"`, `aria-modal`,
 * foco contido com `Tab`, `Escape` e clique no fundo fecham, o scroll do
 * documento fica travado e o foco volta ao gatilho. `print:hidden` mantém a
 * impressão limpa e `modal-entrada` respeita `prefers-reduced-motion`.
 *
 * Apenas tokens CSS; sem radix/shadcn e sem dependência nova.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HeartPulse, ShieldAlert, Skull, X } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { AvisoEstado, Botao, cn } from "@/components/ui/controles";
import {
  aplicarAlteracaoSanidade,
  type EntradaAlteracaoSanidade,
  type EstadoSanidade,
  type ResultadoAlteracaoSanidade,
  type TipoAlteracaoSanidade,
} from "@/lib/regras/sanidade";
import type { Condicao } from "@/schemas/ficha";

/** Parte da entrada que o modal fornece; o estado atual fica na ficha. */
export type SolicitacaoAlteracaoSanidade = Omit<
  EntradaAlteracaoSanidade,
  "sanAtual" | "sanMax" | "sanTemporario" | "condicoes"
>;

export interface PropsModalAlterarSanidade {
  aberto: boolean;
  /** Aba inicial: Dano Mental ou Cura. */
  abaInicial?: TipoAlteracaoSanidade;
  nomeAgente: string;
  sanAtual: number;
  sanMax: number;
  sanTemporario: number;
  condicoes: readonly Condicao[];
  estado: EstadoSanidade;
  onFechar: () => void;
  /** Aplica na ficha e devolve o resultado já calculado pelo motor. */
  onAplicar: (solicitacao: SolicitacaoAlteracaoSanidade) => ResultadoAlteracaoSanidade;
}

interface AbaModal {
  id: TipoAlteracaoSanidade;
  rotulo: string;
  descricao: string;
  Icone: typeof ShieldAlert;
}

const ABAS: AbaModal[] = [
  {
    id: "danoMental",
    rotulo: "Dano Mental",
    descricao:
      "Dano Mental reduz a Sanidade, passa pela Resistência Mental e consome a SAN temporária antes da atual.",
    Icone: ShieldAlert,
  },
  {
    id: "cura",
    rotulo: "Cura",
    descricao:
      "A cura é limitada à Sanidade máxima e encerra Enlouquecendo e a estabilização, mas não reverte Insano.",
    Icone: HeartPulse,
  },
];

const SELETOR_FOCAVEIS =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

export function ModalAlterarSanidade({
  aberto,
  abaInicial = "danoMental",
  nomeAgente,
  sanAtual,
  sanMax,
  sanTemporario,
  condicoes,
  estado,
  onFechar,
  onAplicar,
}: PropsModalAlterarSanidade) {
  const idGerado = useId();
  const idTitulo = `modal-alterar-sanidade-titulo-${idGerado}`;
  const idDescricao = `modal-alterar-sanidade-descricao-${idGerado}`;

  const [montado, setMontado] = useState(false);
  const [tipo, setTipo] = useState<TipoAlteracaoSanidade>(abaInicial);
  const [valor, setValor] = useState(0);
  const [resistenciaMental, setResistenciaMental] = useState(0);
  const [ignorarTemporarios, setIgnorarTemporarios] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const caixaRef = useRef<HTMLDivElement | null>(null);
  const botaoFecharRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMontado(true);
  }, []);

  const fecharRef = useRef(onFechar);
  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto) return;
    setTipo(abaInicial);
    setValor(0);
    setResistenciaMental(0);
    setIgnorarTemporarios(false);
    setErro(null);
  }, [aberto, abaInicial]);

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

  const aba = ABAS.find((item) => item.id === tipo) ?? ABAS[0];
  const ehCura = tipo === "cura";
  const podeAplicar = valor > 0 && !estado.insano;

  const previa = useMemo(() => {
    if (!aberto || estado.insano) return null;
    try {
      return aplicarAlteracaoSanidade({
        tipo,
        valor,
        sanAtual,
        sanMax,
        sanTemporario,
        condicoes,
        resistenciaMental: tipo === "danoMental" ? resistenciaMental : 0,
        ignorarTemporarios: ehCura ? false : ignorarTemporarios,
      });
    } catch {
      return null;
    }
  }, [
    aberto,
    condicoes,
    estado.insano,
    ehCura,
    ignorarTemporarios,
    resistenciaMental,
    sanAtual,
    sanMax,
    sanTemporario,
    tipo,
    valor,
  ]);

  const aplicar = () => {
    if (!podeAplicar) return;
    try {
      onAplicar({
        tipo,
        valor,
        resistenciaMental: tipo === "danoMental" ? resistenciaMental : 0,
        ignorarTemporarios: ehCura ? false : ignorarTemporarios,
      });
      fecharRef.current();
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    }
  };

  if (!montado || !aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 print:hidden">
      <div
        aria-hidden="true"
        onClick={() => fecharRef.current()}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
      />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idDescricao}
        className={cn(
          "modal-entrada relative flex max-h-[min(90dvh,44rem)] w-[min(34rem,calc(100vw-1.5rem))] flex-col overflow-hidden",
          "rounded-xl border border-border bg-card text-foreground shadow-[0_24px_60px_rgb(0_0_0_/_0.55)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-base font-semibold text-foreground">
              Alterar Sanidade
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {nomeAgente} · SAN {sanAtual}/{sanMax}
              {sanTemporario > 0 ? ` · +${sanTemporario} temporária` : ""}
            </p>
          </div>
          <button
            ref={botaoFecharRef}
            type="button"
            onClick={() => fecharRef.current()}
            aria-label="Fechar alteração de Sanidade"
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border",
              "text-muted-foreground transicao-ui hover:bg-muted hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <p id={idDescricao} className="text-xs leading-relaxed text-muted-foreground">
            Dano Mental pode reduzir a SAN a 0 e iniciar Enlouquecendo. A prévia usa a mesma regra da
            ficha: SAN nunca fica negativa e a SAN temporária é consumida antes da atual.
          </p>

          {estado.insano ? (
            <div className="mt-3">
              <AvisoEstado variante="erro" titulo="Personagem insano">
                Reverta a insanidade na aba Descrição apenas para corrigir um engano antes de alterar a
                Sanidade.
              </AvisoEstado>
            </div>
          ) : null}

          <div
            role="tablist"
            aria-label="Tipo de alteração de Sanidade"
            className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2"
          >
            {ABAS.map((item) => {
              const selecionada = item.id === tipo;
              const Icone = item.Icone;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selecionada}
                  disabled={estado.insano}
                  onClick={() => setTipo(item.id)}
                  className={cn(
                    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium",
                    "transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    selecionada
                      ? "border-accent/60 bg-accent/15 text-accent"
                      : "border-border bg-background/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                    estado.insano && "cursor-not-allowed opacity-50"
                  )}
                >
                  <Icone aria-hidden="true" className="h-4 w-4" />
                  {item.rotulo}
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{aba.descricao}</p>

          <div className="mt-4 space-y-3">
            <CampoNumeroFicha
              id={`${idGerado}-valor`}
              rotulo={ehCura ? "Quantidade de cura" : "Dano mental recebido"}
              valor={valor}
              onValor={setValor}
              minimo={0}
              desabilitado={estado.insano}
              dica={
                ehCura
                  ? "A cura é limitada à Sanidade máxima."
                  : "Valor inteiro e maior ou igual a zero. A prévia mostra o resultado antes de aplicar."
              }
            />

            {tipo === "danoMental" ? (
              <CampoNumeroFicha
                id={`${idGerado}-resistencia`}
                rotulo="Resistência Mental"
                valor={resistenciaMental}
                onValor={setResistenciaMental}
                minimo={0}
                desabilitado={estado.insano}
                dica="A Resistência Mental reduz apenas o Dano Mental."
              />
            ) : null}

            {!ehCura ? (
              <label
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2",
                  "text-xs text-foreground",
                  estado.insano && "cursor-not-allowed opacity-50"
                )}
              >
                <input
                  type="checkbox"
                  checked={ignorarTemporarios}
                  disabled={estado.insano}
                  onChange={(evento) => setIgnorarTemporarios(evento.target.checked)}
                  className="h-4 w-4 accent-[hsl(var(--vital-sanidade))]"
                />
                Ignorar SAN temporária
              </label>
            ) : null}
          </div>

          <section
            aria-label="Prévia da alteração"
            className="mt-4 rounded-lg border border-border bg-muted/35 p-3"
          >
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Prévia
            </h3>
            {estado.insano ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-vital-sanidade">
                <Skull aria-hidden="true" className="h-4 w-4" />
                Alterações bloqueadas enquanto Insano estiver ativo.
              </p>
            ) : previa ? (
              <div className="mt-1 space-y-2">
                <p className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-foreground">
                  SAN {sanAtual} → {previa.sanAtual}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    / {sanMax}
                    {previa.sanTemporario > 0 ? ` · +${previa.sanTemporario} temporária` : ""}
                  </span>
                </p>

                {ehCura ? (
                  <p className="text-xs text-muted-foreground">
                    Cura efetiva: <strong className="text-foreground">{previa.valorEfetivo}</strong>
                  </p>
                ) : (
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <div>
                      <dt>Dano após resistência</dt>
                      <dd className="font-[var(--font-mono)] tabular-nums text-foreground">
                        {previa.valorEfetivo}
                      </dd>
                    </div>
                    <div>
                      <dt>Absorvido por temporária</dt>
                      <dd className="font-[var(--font-mono)] tabular-nums text-foreground">
                        {previa.absorvidoTemporario}
                      </dd>
                    </div>
                    <div>
                      <dt>Aplicado à SAN</dt>
                      <dd className="font-[var(--font-mono)] tabular-nums text-foreground">
                        {previa.aplicadoNaSanidade}
                      </dd>
                    </div>
                    <div>
                      <dt>SAN temporária restante</dt>
                      <dd className="font-[var(--font-mono)] tabular-nums text-foreground">
                        {previa.sanTemporario}
                      </dd>
                    </div>
                  </dl>
                )}

                {previa.eventos.length > 0 ? (
                  <ul className="space-y-1 text-[11px] leading-snug text-muted-foreground">
                    {previa.eventos.map((evento) => (
                      <li key={evento}>{evento}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">
                Informe um valor válido para ver a prévia.
              </p>
            )}
          </section>

          {erro ? (
            <div className="mt-3">
              <AvisoEstado variante="erro" titulo="Alteração não aplicada">
                {erro}
              </AvisoEstado>
            </div>
          ) : null}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
          <Botao variante="contorno" className="min-h-11" onClick={() => fecharRef.current()}>
            Cancelar
          </Botao>
          <Botao
            className="min-h-11"
            onClick={aplicar}
            disabled={!podeAplicar}
            title={estado.insano ? "Reverta a insanidade antes de alterar a SAN" : undefined}
          >
            {ehCura ? "Aplicar cura" : "Aplicar dano mental"}
          </Botao>
        </footer>
      </div>
    </div>,
    document.body
  );
}
