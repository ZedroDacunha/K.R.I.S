"use client";

/**
 * Etapa 1 do Wizard — distribuição dos 5 atributos.
 *
 * Regras vêm de `validarCriacaoAtributos` (`src/lib/regras/atributos.ts`) e de
 * `calcularCargaMaxima` (`src/lib/regras/inventario.ts`): este componente não
 * conhece nenhuma fórmula, apenas renderiza o resultado.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Minus, Plus } from "lucide-react";

import { AvisoEstado, Botao, Cartao } from "@/components/ui/controles";
import {
  ATRIBUTOS,
  MAX_INICIAL_ATRIBUTO,
  MIN_INICIAL_ATRIBUTO,
  SOMA_CRIACAO_ATRIBUTOS,
} from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { validarCriacaoAtributos } from "@/lib/regras/atributos";
import { calcularCargaMaxima } from "@/lib/regras/inventario";

import type { PropsEtapaWizard } from "./estadoWizard";

/** Etapa 1 — atributos com reserva de pontos e prévia de carga máxima. */
export function EtapaAtributos({ rascunho, atualizar }: PropsEtapaWizard) {
  const validacao = validarCriacaoAtributos(rascunho.atributos);
  const cargaMaxima = calcularCargaMaxima(rascunho.atributos.for);

  const alterarAtributo = (chave: ChaveAtributo, passo: number) => {
    const valorAtual = rascunho.atributos[chave];
    const proximo = Math.min(
      MAX_INICIAL_ATRIBUTO,
      Math.max(MIN_INICIAL_ATRIBUTO, valorAtual + passo)
    );

    if (proximo === valorAtual) return;
    // Não permite gastar ponto que não existe na reserva.
    if (passo > 0 && validacao.pontosRestantes <= 0) return;

    atualizar({ atributos: { ...rascunho.atributos, [chave]: proximo } });
  };

  return (
    <div className="space-y-5">
      <Cartao
        titulo="Etapa 1 — Atributos"
        descricao={`Cada atributo começa em 1. Distribua ${SOMA_CRIACAO_ATRIBUTOS - 5} pontos para chegar à soma ${SOMA_CRIACAO_ATRIBUTOS}; reduzir um atributo de 1 para 0 devolve +1 ponto à reserva.`}
      >
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ATRIBUTOS.map(({ chave, rotulo }) => {
            const valor = rascunho.atributos[chave];
            const podeAumentar = valor < MAX_INICIAL_ATRIBUTO && validacao.pontosRestantes > 0;
            const podeDiminuir = valor > MIN_INICIAL_ATRIBUTO;

            return (
              <li
                key={chave}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {rotulo}{" "}
                    <span className="text-xs font-normal uppercase tracking-wide text-muted-foreground">
                      ({chave})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                    {valor === 0
                      ? "Reduzido de 1 para 0: a reserva ganhou +1 ponto."
                      : `Limite de criação: ${MIN_INICIAL_ATRIBUTO} a ${MAX_INICIAL_ATRIBUTO}.`}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    aria-label={`Diminuir ${rotulo}`}
                    disabled={!podeDiminuir}
                    onClick={() => alterarAtributo(chave, -1)}
                  >
                    <Minus aria-hidden="true" className="h-3.5 w-3.5" />
                  </Botao>
                  <span
                    aria-live="polite"
                    className="w-8 text-center text-lg font-semibold tabular-nums text-foreground"
                  >
                    {valor}
                  </span>
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    aria-label={`Aumentar ${rotulo}`}
                    disabled={!podeAumentar}
                    onClick={() => alterarAtributo(chave, 1)}
                  >
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  </Botao>
                </div>
              </li>
            );
          })}
        </ul>
      </Cartao>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Cartao espacamento="compacto">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Pontos restantes</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {validacao.pontosRestantes}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Soma atual {validacao.soma} de {SOMA_CRIACAO_ATRIBUTOS}
          </p>
        </Cartao>

        <Cartao espacamento="compacto">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Reduções (1 → 0)
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {validacao.reducoes}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Cada redução devolve +1 ponto e não muda o total final.
          </p>
        </Cartao>

        <Cartao espacamento="compacto">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Carga máxima</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {cargaMaxima}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {rascunho.atributos.for === 0 ? "FOR 0 → 2 espaços" : "5 × FOR"} (calculado pelo motor)
          </p>
        </Cartao>
      </div>

      {validacao.valido ? (
        <AvisoEstado variante="sucesso" titulo="Distribuição válida">
          Soma {validacao.soma} com todos os atributos entre {MIN_INICIAL_ATRIBUTO} e{" "}
          {MAX_INICIAL_ATRIBUTO}. Você já pode avançar para a Origem.
        </AvisoEstado>
      ) : (
        <AvisoEstado variante="alerta" titulo="Distribuição incompleta">
          <ul className="list-disc space-y-1 pl-4">
            {validacao.erros.map((erro) => (
              <li key={erro}>{erro}</li>
            ))}
            {validacao.erros.length === 0 ? (
              <li>
                Distribua os pontos restantes para somar {SOMA_CRIACAO_ATRIBUTOS} antes de avançar.
              </li>
            ) : null}
          </ul>
        </AvisoEstado>
      )}
    </div>
  );
}
