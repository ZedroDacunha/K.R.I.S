"use client";

/**
 * Tela 1 de 7 — Atributos.
 *
 * Uma coisa só: distribuir os 5 atributos na mandala. O texto explica o
 * essencial em um parágrafo e a faixa de status mostra apenas os pontos que
 * faltam (ou a redução 1 → 0 quando ela está ativa).
 *
 * Nenhuma fórmula aqui: os limites vêm de `src/lib/dados/atributos.ts` e o
 * veredito de `validarCriacaoAtributos` (`src/lib/regras/atributos.ts`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { cn } from "@/components/ui/controles";
import {
  MAX_INICIAL_ATRIBUTO,
  MIN_INICIAL_ATRIBUTO,
  PONTOS_CRIACAO,
  SOMA_CRIACAO_ATRIBUTOS,
  VALOR_INICIAL_ATRIBUTO,
} from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { validarCriacaoAtributos } from "@/lib/regras/atributos";

import { MandalaAtributos } from "@/components/atributos/MandalaAtributos";
import type { PropsEtapaWizard } from "./tipos";

/** Tela 1 — mandala dos atributos com faixa mínima de status. */
export function EtapaAtributos({ rascunho, atualizar }: PropsEtapaWizard) {
  const validacao = validarCriacaoAtributos(rascunho.atributos);

  const alterarAtributo = (chave: ChaveAtributo, valor: number) => {
    const atual = rascunho.atributos[chave];
    const proximo = Math.min(
      MAX_INICIAL_ATRIBUTO,
      Math.max(MIN_INICIAL_ATRIBUTO, Math.trunc(valor))
    );

    if (proximo === atual) return;
    // Gastar ponto só vale enquanto existe reserva (o aumento de 0 → 1 também gasta).
    if (proximo > atual && validacao.pontosRestantes <= 0) return;

    atualizar({ atributos: { ...rascunho.atributos, [chave]: proximo } });
  };

  const nota =
    validacao.pontosRestantes < 0
      ? `Você gastou ${Math.abs(validacao.pontosRestantes)} ponto(s) além da reserva — reduza algum atributo para voltar à soma ${SOMA_CRIACAO_ATRIBUTOS}.`
      : validacao.reducoes > 0
        ? `Redução ${VALOR_INICIAL_ATRIBUTO} → ${MIN_INICIAL_ATRIBUTO} ativa: +1 ponto liberado (teste rola 2d20 e pega o menor).`
        : validacao.pontosRestantes > 0
          ? `Distribua os ${validacao.pontosRestantes} ponto(s) restantes (soma atual ${validacao.soma} de ${SOMA_CRIACAO_ATRIBUTOS}).`
          : null;

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="mx-auto w-full max-w-md space-y-6 lg:mx-0">
        <h2 className="sr-only">Atributos</h2>

        <p className="text-base leading-relaxed text-foreground/90 sm:text-lg">
          Quando você cria um personagem, todos os seus atributos começam em{" "}
          {VALOR_INICIAL_ATRIBUTO} e você recebe {PONTOS_CRIACAO} pontos para distribuir entre
          eles como quiser. Você também pode reduzir um atributo para {MIN_INICIAL_ATRIBUTO} para
          receber 1 ponto adicional. O valor máximo inicial que você pode ter em cada atributo é{" "}
          {MAX_INICIAL_ATRIBUTO}.
        </p>

        <div aria-live="polite" className="space-y-1.5">
          <p className="flex items-baseline gap-2">
            <span className="text-sm text-muted-foreground">Pontos restantes:</span>
            <span
              className={cn(
                "font-[var(--font-mono)] text-2xl font-semibold leading-none tabular-nums",
                validacao.pontosRestantes === 0
                  ? "text-pericia-treinada"
                  : validacao.pontosRestantes < 0
                    ? "text-vital-pv"
                    : "text-foreground"
              )}
            >
              {validacao.pontosRestantes}
            </span>
          </p>

          {nota ? (
            <p
              className={cn(
                "max-w-sm text-xs leading-relaxed",
                validacao.pontosRestantes < 0 ? "text-vital-pv" : "text-muted-foreground"
              )}
            >
              {nota}
            </p>
          ) : null}
        </div>
      </div>

      <MandalaAtributos
        modo="criacao"
        atributos={rascunho.atributos}
        onAlterar={alterarAtributo}
        bloqueadoAumentar={validacao.pontosRestantes <= 0}
        className="max-w-[420px]"
      />
    </div>
  );
}
