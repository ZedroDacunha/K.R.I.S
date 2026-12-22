"use client";

/**
 * Tela 4 de 7 — Classe e NEX.
 *
 * Foco único: escolher a classe e o NEX. A grade de perícias fica na tela
 * seguinte. Os números de PV/PE/SAN de cada card vêm de
 * `calcularBasesClasse` e o desconto de Sanidade de
 * `calcularPenalidadeTranscender` — nada é calculado na UI.
 *
 * Revelação progressiva: trilha e Transcender só aparecem a partir de NEX
 * 10%, para não amontoar campos em NEX 5%.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Check, Plus } from "lucide-react";
import { useState } from "react";

import { SelectCampo, cn } from "@/components/ui/controles";
import { CLASSES } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { PASSOS_NEX, PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { calcularBasesClasse } from "@/lib/regras/classes";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";

import type { PropsEtapaWizard } from "./tipos";

/** Frase curta e neutra de cada classe (sem conteúdo de livro). */
const DESCRICOES_CLASSE: Readonly<Record<ChaveClasse, string>> = {
  combatente: "Foco em combate e resistência.",
  especialista: "Versátil e focado em perícias.",
  ocultista: "Rituais e resistência mental.",
};

/** NEX mínimo que libera trilha e Transcender. */
const NEX_MINIMO_AVANCADO = 10;

/** Rótulo de campo em linha (`.input-linha`). */
const CLASSES_ROTULO = "text-[11px] font-medium uppercase tracking-wide text-muted-foreground";

/** Tela 4 — classe, NEX, trilha e Transcender opcionais. */
export function EtapaClasse({ rascunho, atualizar }: PropsEtapaWizard) {
  const [transcenderAberto, setTranscenderAberto] = useState(false);

  const classeAtual = CLASSES.find((classe) => classe.chave === rascunho.classe);
  const penalidadePorNivel = classeAtual?.penalidadeTranscender ?? 0;
  const transcender = calcularPenalidadeTranscender(
    rascunho.classe,
    rascunho.nex,
    rascunho.niveisTranscender
  );

  const revelarAvancado = rascunho.nex >= NEX_MINIMO_AVANCADO;
  const passosDisponiveis = PASSOS_TRANSCENDER.filter(
    (passo) => passo >= NEX_MINIMO_AVANCADO && passo <= rascunho.nex
  );

  const alternarTranscender = (passo: number) => {
    const selecionados = rascunho.niveisTranscender;
    atualizar({
      niveisTranscender: selecionados.includes(passo)
        ? selecionados.filter((item) => item !== passo)
        : [...selecionados, passo].sort((a, b) => a - b),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="space-y-2">
        <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">Classe</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Define seu papel na equipe, seus pontos iniciais e quantas perícias você recebe.
        </p>
      </header>

      <div role="radiogroup" aria-label="Classe do agente" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {CLASSES.map((classe) => {
          const ativa = rascunho.classe === classe.chave;
          const bases = calcularBasesClasse(classe.chave, rascunho.atributos, rascunho.nex);

          return (
            <button
              key={classe.chave}
              type="button"
              role="radio"
              aria-checked={ativa}
              onClick={() => atualizar({ classe: classe.chave })}
              className={cn(
                "flex flex-col gap-3 rounded-xl border p-4 text-left transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                ativa
                  ? "border-accent/70 bg-accent/[0.07] shadow-[0_0_0_1px_hsl(var(--accent)/0.35)]"
                  : "border-border bg-card/60 hover:border-border-forte hover:bg-muted/50"
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-sm font-semibold",
                    ativa ? "text-accent" : "text-foreground"
                  )}
                >
                  {classe.rotulo}
                </span>
                {ativa ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" /> : null}
              </span>

              <span className="text-xs leading-relaxed text-muted-foreground">
                {DESCRICOES_CLASSE[classe.chave]}
              </span>

              <span className="mt-auto flex flex-wrap items-baseline gap-x-3 gap-y-1 font-[var(--font-mono)] text-[11px] tabular-nums text-muted-foreground">
                <span>
                  PV <strong className="font-semibold text-foreground">{bases.pvBase}</strong>
                </span>
                <span>
                  PE <strong className="font-semibold text-foreground">{bases.peBase}</strong>
                </span>
                <span>
                  SAN <strong className="font-semibold text-foreground">{bases.sanidadeBase}</strong>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="max-w-xs">
        <SelectCampo
          id="classe-nex"
          rotulo="NEX"
          value={String(rascunho.nex)}
          onChange={(evento) => atualizar({ nex: Number(evento.target.value) })}
          opcoes={PASSOS_NEX.map((passo) => ({ valor: String(passo), rotulo: `${passo}%` }))}
          dica={`Passo, G e limite de PE por turno vêm do motor para o NEX escolhido.`}
        />
      </div>

      {revelarAvancado ? (
        <div className="space-y-6">
          <div className="max-w-md space-y-1.5">
            <label htmlFor="classe-trilha" className={CLASSES_ROTULO}>
              Trilha (opcional)
            </label>
            <input
              id="classe-trilha"
              type="text"
              autoComplete="off"
              placeholder="Um nome de sua autoria"
              value={rascunho.subclasse}
              onChange={(evento) => atualizar({ subclasse: evento.target.value })}
              className="input-linha w-full px-0 py-2 text-base text-foreground placeholder:text-muted-foreground/60"
            />
          </div>

          <div>
            <button
              type="button"
              aria-expanded={transcenderAberto}
              aria-controls="classe-transcender-conteudo"
              onClick={() => setTranscenderAberto((valor) => !valor)}
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Plus
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  transcenderAberto && "rotate-45"
                )}
              />
              Marcar níveis com Transcender (opcional)
            </button>

            <div className="acordeao" data-aberto={transcenderAberto}>
              <div className="acordeao-conteudo">
                <div id="classe-transcender-conteudo" className="space-y-3 pt-4">
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Níveis de Transcender">
                    {passosDisponiveis.map((passo) => {
                      const marcado = rascunho.niveisTranscender.includes(passo);

                      return (
                        <button
                          key={passo}
                          type="button"
                          aria-pressed={marcado}
                          onClick={() => alternarTranscender(passo)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            marcado
                              ? "border-accent/60 bg-accent/10 text-foreground"
                              : "border-border bg-card/60 text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {marcado ? <Check aria-hidden="true" className="h-3 w-3 text-accent" /> : null}
                          NEX {passo}%
                          <span className="text-[10px] tabular-nums opacity-80">
                            −{penalidadePorNivel} SAN
                          </span>
                        </button>
                      );
                    })}

                    {passosDisponiveis.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Nenhum nível disponível no NEX atual.
                      </p>
                    ) : null}
                  </div>

                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Cada nível marcado reduz a Sanidade máxima em {penalidadePorNivel} (desconto da
                    sua classe). Aplicado agora: −{transcender.penalidadeAplicada} SAN.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
