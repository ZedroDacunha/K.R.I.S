"use client";

/**
 * Modal de escolha da **trilha de classe**.
 *
 * Mostra uma trilha por cartão — nome, descrição, pré-requisitos e os quatro
 * poderes com o NEX de cada um (marcando o que o NEX atual já liberou) — para
 * a escolha deixar de ser uma lista suspensa de nomes soltos.
 *
 * Nada de regra mora aqui: o catálogo vem de `dados/habilidades/trilhas` e a
 * decisão (escolher/sem trilha/autoral) sobe por `onEscolher`.
 *
 * Acessibilidade: `role="dialog"`, `aria-modal`, `aria-labelledby`, foco
 * inicial no botão fechar, `Escape` e clique no fundo fecham, o foco volta
 * para o gatilho e o scroll do fundo fica travado (`usarModalFixo`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";

import { Badge, Botao, cn } from "@/components/ui/controles";
import type { ChaveClasse } from "@/lib/dados/classes";
import { trilhasDaClasse } from "@/lib/dados/habilidades/trilhas";

import { ATRIBUTO_FOCO_INICIAL, usarModalFixo } from "./modalFixo";

export interface PropsModalTrilhas {
  aberto: boolean;
  classe: ChaveClasse;
  /** NEX da ficha: marca o que já está liberado. */
  nex: number;
  /** Trilha atual: slug oficial, `"autoral"` ou `""`. */
  valor: string;
  onFechar: () => void;
  /** `""` = sem trilha; `"autoral"` = de minha autoria; outro = slug oficial. */
  onEscolher: (valor: string) => void;
}

/** Modal de escolha da trilha, em cartões. */
export function ModalTrilhas({
  aberto,
  classe,
  nex,
  valor,
  onFechar,
  onEscolher,
}: PropsModalTrilhas) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado } = usarModalFixo({ aberto, onFechar, caixaRef });

  if (!montado || !aberto) return null;

  const trilhas = trilhasDaClasse(classe);

  const escolher = (novo: string) => {
    onEscolher(novo);
    onFechar();
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar escolha de trilha"
        onClick={onFechar}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] print:hidden"
      />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        tabIndex={-1}
        className={cn(
          "modal-entrada relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-card text-foreground shadow-2xl shadow-black/80",
          "sm:rounded-xl print:hidden motion-reduce:animate-none"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 id={`${idBase}-titulo`} className="text-sm font-semibold text-foreground">
              Trilha de {classe === "combatente" ? "Combatente" : classe === "especialista" ? "Especialista" : "Ocultista"}
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Escolhida em NEX 10%: você recebe o primeiro poder da trilha e mais um em NEX 40%, 65%
              e 99%. Os poderes entram sozinhos em Habilidades.
            </p>
          </div>
          <Botao
            variante="fantasma"
            tamanho="sm"
            onClick={onFechar}
            aria-label="Fechar"
            {...{ [ATRIBUTO_FOCO_INICIAL]: true }}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
          {trilhas.map((trilha) => {
            const escolhida = valor === trilha.chave;
            return (
              <button
                key={trilha.chave}
                type="button"
                onClick={() => escolher(trilha.chave)}
                aria-pressed={escolhida}
                className={cn(
                  "w-full rounded-lg border p-3 text-left transicao-ui motion-reduce:transition-none",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                  escolhida
                    ? "border-accent/70 bg-accent/10"
                    : "border-border bg-background/60 hover:border-accent/40 hover:bg-muted/30"
                )}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">{trilha.nome}</span>
                  {escolhida ? (
                    <Badge variante="destaque">
                      <Check aria-hidden="true" className="mr-1 h-3 w-3" />
                      escolhida
                    </Badge>
                  ) : null}
                  <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground/70">
                    {trilha.referenciaPagina}
                  </span>
                </span>

                <span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">
                  {trilha.descricao}
                </span>

                {trilha.requisitos ? (
                  <span className="mt-1.5 block rounded-md border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-2 py-1 text-[10px] leading-relaxed text-estado-sobrecarga">
                    {trilha.requisitos}
                  </span>
                ) : null}

                <span className="mt-2 grid gap-1 sm:grid-cols-2">
                  {trilha.poderes.map((poder) => {
                    const liberado = poder.nex <= nex;
                    return (
                      <span
                        key={poder.nome}
                        className={cn(
                          "flex items-baseline gap-1.5 text-[11px] leading-snug",
                          liberado ? "text-foreground" : "text-muted-foreground/80"
                        )}
                      >
                        <span className="w-14 shrink-0 tabular-nums text-muted-foreground">
                          NEX {poder.nex}%
                        </span>
                        <span className="min-w-0">
                          {poder.nome}
                          {liberado ? <span className="ml-1 text-[10px] text-accent">· liberado</span> : null}
                          {poder.custoPe ? (
                            <span className="ml-1 text-[10px] text-muted-foreground">
                              · {poder.custoPe} PE
                            </span>
                          ) : null}
                        </span>
                      </span>
                    );
                  })}
                </span>
              </button>
            );
          })}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          <Botao
            variante={valor === "" ? "primario" : "contorno"}
            tamanho="sm"
            onClick={() => escolher("")}
            aria-pressed={valor === ""}
          >
            Sem trilha
          </Botao>
          <Botao
            variante={valor === "autoral" ? "primario" : "contorno"}
            tamanho="sm"
            onClick={() => escolher("autoral")}
            aria-pressed={valor === "autoral"}
          >
            De minha autoria
          </Botao>
          <p className="ml-auto text-[10px] text-muted-foreground">
            Trocar a trilha troca os poderes na ficha.
          </p>
        </footer>
      </div>
    </div>,
    document.body
  );
}
