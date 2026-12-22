"use client";

/**
 * Barra de progresso minimalista do Wizard de criação (4 marcos / 7 telas).
 *
 * Só desenha navegação: nada de regra aqui. Os marcos concluídos ficam
 * clicáveis para voltar direto; marcos futuros só liberam quando todas as
 * telas anteriores foram validadas pelo orquestrador (`etapasConcluidas`).
 *
 * Responsivo: em 390 px reduz `gap` e fonte e mantém tudo em uma linha,
 * sem rolagem horizontal. Os sub-passos (ex.: Origem 1/2) aparecem como dois
 * pontinhos discretos abaixo, nunca no topo.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Fragment } from "react";

import { cn } from "@/components/ui/controles";

import {
  ETAPAS_WIZARD,
  MARCOS_WIZARD,
  MAPA_ETAPA_MARCO,
  etapasDoMarco,
  marcoConcluido,
  obterIndiceEtapa,
  primeiraEtapaDoMarco,
} from "./tipos";
import type { EtapaWizardId, MarcoWizardId } from "./tipos";

export interface PropsStepperWizard {
  /** Tela exibida no momento. */
  etapaAtual: EtapaWizardId;
  /** Telas já validadas — liberam o clique de retorno nos marcos. */
  etapasConcluidas?: readonly EtapaWizardId[];
  /** Chamado ao clicar num marco liberado (recebe a 1ª tela do marco). */
  aoSelecionarMarco?: (etapa: EtapaWizardId, marco: MarcoWizardId) => void;
  className?: string;
}

/** Barra superior com os 4 marcos e o indicador discreto de passo. */
export function StepperWizard({
  etapaAtual,
  etapasConcluidas = [],
  aoSelecionarMarco,
  className,
}: PropsStepperWizard) {
  const indiceAtual = obterIndiceEtapa(etapaAtual);
  const marcoAtual = MAPA_ETAPA_MARCO[etapaAtual];
  const etapasDoMarcoAtual = etapasDoMarco(marcoAtual);
  const indiceNoMarco = etapasDoMarcoAtual.findIndex((etapa) => etapa.id === etapaAtual);

  return (
    <nav aria-label="Progresso da criação" className={cn("w-full", className)}>
      <ol className="flex items-center gap-1 sm:gap-2.5">
        {MARCOS_WIZARD.map((marco, indice) => {
          const ativo = marco.id === marcoAtual;
          const concluido = marcoConcluido(marco.id, etapasConcluidas) && !ativo;
          const liberado = concluido && Boolean(aoSelecionarMarco);

          const rotuloClasses = cn(
            "whitespace-nowrap text-[10px] leading-none sm:text-xs",
            ativo && "font-semibold text-accent",
            concluido && "text-foreground",
            !ativo && !concluido && "text-muted-foreground"
          );

          return (
            <Fragment key={marco.id}>
              <li className="min-w-0 shrink-0">
                <button
                  type="button"
                  aria-current={ativo ? "step" : undefined}
                  aria-disabled={!ativo && !liberado ? true : undefined}
                  disabled={!ativo && !liberado}
                  title={marco.descricao}
                  onClick={() => {
                    if (!liberado || !aoSelecionarMarco) return;
                    aoSelecionarMarco(primeiraEtapaDoMarco(marco.id).id, marco.id);
                  }}
                  className={cn(
                    "flex items-center gap-1 rounded-md py-1 text-left transition-colors sm:gap-1.5",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    liberado ? "cursor-pointer hover:text-foreground" : "cursor-default"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                      ativo
                        ? "bg-accent"
                        : concluido
                          ? "bg-pericia-treinada"
                          : "bg-border-forte"
                    )}
                  />
                  <span className={rotuloClasses}>{marco.rotulo}</span>
                </button>
              </li>

              {indice < MARCOS_WIZARD.length - 1 ? (
                <li
                  aria-hidden="true"
                  className={cn(
                    "h-px min-w-2 flex-1 transition-colors",
                    concluido ? "bg-accent" : "bg-border"
                  )}
                />
              ) : null}
            </Fragment>
          );
        })}
      </ol>

      <p className="mt-2.5 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
        <span className="tabular-nums">
          Passo {indiceAtual + 1} de {ETAPAS_WIZARD.length}
        </span>

        {etapasDoMarcoAtual.length > 1 ? (
          <span className="flex items-center gap-1" aria-hidden="true">
            {etapasDoMarcoAtual.map((etapa, indice) => (
              <span
                key={etapa.id}
                className={cn(
                  "h-1 w-1 rounded-full transition-colors",
                  indice === indiceNoMarco ? "bg-accent" : "bg-border-forte"
                )}
              />
            ))}
          </span>
        ) : null}

        {etapasDoMarcoAtual.length > 1 ? (
          <span className="sr-only">
            Tela {indiceNoMarco + 1} de {etapasDoMarcoAtual.length} deste marco.
          </span>
        ) : null}
      </p>
    </nav>
  );
}
