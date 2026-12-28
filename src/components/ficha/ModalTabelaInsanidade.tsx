"use client";

/**
 * Modal da Tabela 5.1 — Efeitos de Insanidade (`1d20`).
 *
 * O sorteio e a leitura das condições vêm de `src/lib/regras/insanidade.ts`
 * (motor puro). Este componente só coleta escopo/busca, mostra a tabela e
 * devolve o número escolhido para a ficha.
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
import { Dices, Plus, Search, Skull, X } from "lucide-react";

import { Badge, Botao, CampoTexto, cn } from "@/components/ui/controles";
import {
  lerEfeitosInsanidade,
  obterDefinicaoEfeitoInsanidade,
  rotuloDuracaoEscopo,
  sortearNumeroEfeitoInsanidade,
  TABELA_EFEITOS_INSANIDADE,
  type DefinicaoEfeitoInsanidade,
  type EscopoEfeitoInsanidade,
} from "@/lib/regras/insanidade";
import type { Condicao } from "@/schemas/ficha";

export interface PropsModalTabelaInsanidade {
  aberto: boolean;
  nomeAgente: string;
  condicoes: readonly Condicao[];
  onFechar: () => void;
  /** Adiciona uma ocorrência com o escopo escolhido. */
  onAdicionar: (numero: number, escopo: EscopoEfeitoInsanidade) => void;
}

const SELETOR_FOCAVEIS =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function normalizarTexto(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function ModalTabelaInsanidade({
  aberto,
  nomeAgente,
  condicoes,
  onFechar,
  onAdicionar,
}: PropsModalTabelaInsanidade) {
  const idGerado = useId();
  const idTitulo = `modal-tabela-insanidade-titulo-${idGerado}`;
  const idDescricao = `modal-tabela-insanidade-descricao-${idGerado}`;

  const [montado, setMontado] = useState(false);
  const [escopo, setEscopo] = useState<EscopoEfeitoInsanidade>("cena");
  const [permitirRepetido, setPermitirRepetido] = useState(false);
  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<DefinicaoEfeitoInsanidade | null>(null);
  const [resultadoAplicado, setResultadoAplicado] = useState(false);
  const [esgotado, setEsgotado] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const caixaRef = useRef<HTMLDivElement | null>(null);
  const botaoFecharRef = useRef<HTMLButtonElement | null>(null);
  const fecharRef = useRef(onFechar);

  useEffect(() => {
    setMontado(true);
  }, []);

  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto) return;
    setEscopo("cena");
    setPermitirRepetido(false);
    setBusca("");
    setResultado(null);
    setResultadoAplicado(false);
    setEsgotado(false);
    setMensagem(null);
  }, [aberto]);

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

  const ativos = useMemo(() => lerEfeitosInsanidade(condicoes), [condicoes]);
  const numerosAtivos = useMemo(
    () => new Set(ativos.map((efeito) => efeito.numero)),
    [ativos]
  );
  const todosAtivos = numerosAtivos.size >= TABELA_EFEITOS_INSANIDADE.length;
  const semCandidatos = todosAtivos && !permitirRepetido;

  const termo = normalizarTexto(busca);
  const tabelaFiltrada = useMemo(() => {
    if (termo.length === 0) return TABELA_EFEITOS_INSANIDADE;
    return TABELA_EFEITOS_INSANIDADE.filter((efeito) => {
      const texto = normalizarTexto(
        `${efeito.numero} ${efeito.tituloCurto} ${efeito.descricao}`
      );
      return texto.includes(termo);
    });
  }, [termo]);

  const sortear = (aplicarDireto = false) => {
    const sorteio = sortearNumeroEfeitoInsanidade(ativos, {
      permitirRepetido,
      rng: Math.random,
    });

    if (sorteio.numero === null) {
      setResultado(null);
      setEsgotado(true);
      setMensagem(
        "Todos os 20 efeitos já estão ativos. Marque \"Permitir repetir efeito já ativo\" para rolar novamente."
      );
      return;
    }

    const definicao = obterDefinicaoEfeitoInsanidade(sorteio.numero);
    setResultado(definicao);
    setResultadoAplicado(aplicarDireto);
    setEsgotado(false);
    setMensagem(
      aplicarDireto
        ? `Efeito #${sorteio.numero} aplicado na ficha (${rotuloDuracaoEscopo(escopo)}).`
        : null
    );

    if (aplicarDireto && definicao) {
      onAdicionar(definicao.numero, escopo);
    }
  };

  const aplicar = () => {
    if (!resultado || resultadoAplicado) return;
    onAdicionar(resultado.numero, escopo);
    setResultadoAplicado(true);
    setMensagem(
      `Efeito #${resultado.numero} aplicado na ficha (${rotuloDuracaoEscopo(escopo)}).`
    );
  };

  const adicionarManual = (efeito: DefinicaoEfeitoInsanidade) => {
    onAdicionar(efeito.numero, escopo);
    setMensagem(
      `Efeito #${efeito.numero} adicionado (${rotuloDuracaoEscopo(escopo)}).`
    );
  };

  if (!montado || !aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 print:hidden">
      <div
        aria-hidden="true"
        onClick={() => fecharRef.current()}
        className="absolute inset-0 bg-background/85 backdrop-blur-sm"
      />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idDescricao}
        className={cn(
          "modal-entrada relative flex max-h-[min(92dvh,52rem)] w-[min(48rem,calc(100vw-1.5rem))] flex-col overflow-hidden",
          "rounded-xl border border-border bg-card text-foreground shadow-[0_24px_60px_rgb(0_0_0_/_0.55)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 id={idTitulo} className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Skull aria-hidden="true" className="h-4 w-4 shrink-0 text-vital-sanidade" />
              Tabela 5.1 — Efeitos de Insanidade
            </h2>
            <p id={idDescricao} className="mt-0.5 text-[11px] text-muted-foreground">
              {nomeAgente} · {ativos.length}{" "}
              {ativos.length === 1 ? "efeito ativo" : "efeitos ativos"} · 1d20
            </p>
          </div>
          <button
            ref={botaoFecharRef}
            type="button"
            onClick={() => fecharRef.current()}
            aria-label="Fechar Tabela de Insanidade"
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
          <section aria-label="Sorteio da Tabela de Insanidade" className="space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Efeitos interpretativos, sem penalidades numéricas automáticas. Ao ficar Perturbado,
              o novo efeito entra como <strong className="text-foreground">Fim da cena</strong>; ao
              ficar Enlouquecendo, os efeitos de cena passam para o{" "}
              <strong className="text-foreground">Fim da missão</strong>.
            </p>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Escopo inicial
              </p>
              <div
                role="group"
                aria-label="Escopo inicial do efeito"
                className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2"
              >
                {(["cena", "missao"] as const).map((valor) => {
                  const selecionado = escopo === valor;
                  return (
                    <button
                      key={valor}
                      type="button"
                      aria-pressed={selecionado}
                      onClick={() => setEscopo(valor)}
                      className={cn(
                        "inline-flex min-h-11 items-center justify-center rounded-lg border px-3 py-2 text-xs font-medium",
                        "transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                        selecionado
                          ? "border-vital-sanidade/60 bg-vital-sanidade/15 text-vital-sanidade"
                          : "border-border bg-background/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {valor === "cena"
                        ? "Fim da cena — Perturbado"
                        : "Fim da missão — Enlouquecendo"}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={permitirRepetido}
                onChange={(evento) => setPermitirRepetido(evento.target.checked)}
                className="h-4 w-4 accent-[hsl(var(--vital-sanidade))]"
              />
              Permitir repetir efeito já ativo
            </label>

            {semCandidatos ? (
              <p
                role="status"
                className="rounded-lg border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-3 py-2 text-xs leading-relaxed text-estado-sobrecarga"
              >
                Os 20 efeitos já estão ativos. Marque “Permitir repetir efeito já ativo” para
                sortear novamente ou remova uma ocorrência na ficha.
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Botao
                className="min-h-11"
                onClick={() => sortear(false)}
                disabled={semCandidatos}
                title={semCandidatos ? "Todos os 20 efeitos já estão ativos" : "Rolar 1d20"}
              >
                <Dices aria-hidden="true" className="h-4 w-4" />
                Rolar 1d20
              </Botao>
              <Botao
                variante="contorno"
                className="min-h-11"
                onClick={() => sortear(true)}
                disabled={semCandidatos}
                title="Sorteia e adiciona imediatamente com o escopo escolhido"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Sortear direto e aplicar
              </Botao>
            </div>

            {(resultado || esgotado || mensagem) && (
              <section
                aria-label="Resultado do sorteio"
                aria-live="polite"
                className="rounded-lg border border-vital-sanidade/35 bg-vital-sanidade/10 p-3"
              >
                {resultado ? (
                  <>
                    <p className="font-[var(--font-mono)] text-3xl font-bold tabular-nums text-vital-sanidade">
                      {String(resultado.numero).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-foreground">
                      Insanidade #{resultado.numero} — {resultado.tituloCurto}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {resultado.descricao}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-vital-sanidade">
                      {rotuloDuracaoEscopo(escopo)}
                    </p>
                    <Botao
                      className="mt-3 min-h-11"
                      onClick={aplicar}
                      disabled={resultadoAplicado}
                      title={
                        resultadoAplicado
                          ? "Este resultado já foi adicionado à ficha"
                          : "Adicionar este resultado à ficha"
                      }
                    >
                      {resultadoAplicado ? "Aplicado na ficha" : "Aplicar na ficha"}
                    </Botao>
                  </>
                ) : esgotado ? (
                  <p className="text-sm font-medium text-estado-sobrecarga">
                    Todos os 20 efeitos já estão ativos.
                  </p>
                ) : null}
                {mensagem ? (
                  <p className="mt-2 text-xs font-medium text-foreground">{mensagem}</p>
                ) : null}
              </section>
            )}
          </section>

          <section aria-label="Tabela 5.1 completa" className="mt-5 space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Tabela 5.1 (1–20)
              </h3>
              <span className="text-[10px] tabular-nums text-muted-foreground">
                {numerosAtivos.size}/20 números ativos
              </span>
            </div>

            <CampoTexto
              id={`${idGerado}-busca`}
              rotulo="Buscar efeito"
              type="search"
              placeholder="Número ou palavra-chave (ex.: memória)"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              className="min-h-11"
            />

            {tabelaFiltrada.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                Nenhum efeito corresponde à busca.
              </p>
            ) : (
              <ul className="space-y-2">
                {tabelaFiltrada.map((efeito) => {
                  const ativo = numerosAtivos.has(efeito.numero);
                  return (
                    <li
                      key={efeito.numero}
                      className={cn(
                        "rounded-lg border bg-background/60 p-3",
                        ativo ? "border-vital-sanidade/40" : "border-border"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
                            <span className="font-[var(--font-mono)] tabular-nums text-vital-sanidade">
                              {String(efeito.numero).padStart(2, "0")}
                            </span>
                            <span>{efeito.tituloCurto}</span>
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {efeito.descricao}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          {ativo ? <Badge variante="sucesso">Ativo</Badge> : null}
                          {!ativo || permitirRepetido ? (
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              className="min-h-11 print:hidden"
                              onClick={() => adicionarManual(efeito)}
                              aria-label={`Adicionar Insanidade #${efeito.numero} — ${efeito.tituloCurto}`}
                              title={
                                ativo
                                  ? "Adicionar outra ocorrência deste número"
                                  : "Adicionar este efeito à ficha"
                              }
                            >
                              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                              Adicionar
                            </Botao>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
          <Botao variante="contorno" className="min-h-11" onClick={() => fecharRef.current()}>
            Fechar
          </Botao>
        </footer>
      </div>
    </div>,
    document.body
  );
}
