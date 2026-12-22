"use client";

/**
 * Tela 2 de 7 — Origem (só o nome).
 *
 * Foco único: dar nome à Origem do agente. Nada de grade de perícias aqui —
 * elas ficam na tela seguinte (`EtapaPericiasOrigem`). O poder da Origem é
 * opcional e vive num acordeão fechado por padrão.
 *
 * Os campos são livres (clean-room): nenhuma origem ou poder oficial vem
 * pré-cadastrado; a página de referência é opcional.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";

import { CLASSES_CAMPO, cn } from "@/components/ui/controles";

import type { PropsEtapaWizard } from "./tipos";

/** Classe do campo de linha única, alinhada ao token `.input-linha`. */
const CLASSES_LINHA =
  "input-linha w-full px-0 py-2 text-base text-foreground placeholder:text-muted-foreground/60";

/** Rótulo discreto dos campos do Wizard. */
const CLASSES_ROTULO = "text-[11px] font-medium uppercase tracking-wide text-muted-foreground";

/** Tela 2 — nome da Origem e poder opcional. */
export function EtapaOrigem({ rascunho, atualizar }: PropsEtapaWizard) {
  const [poderAberto, setPoderAberto] = useState(false);

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <header className="space-y-2">
        <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">
          Origem
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          De onde seu agente veio antes de entrar para a missão. No próximo passo você escolhe as
          2 perícias treinadas dela.
        </p>
      </header>

      <div className="space-y-6">
        <div className="space-y-1.5">
          <label htmlFor="origem-nome" className={CLASSES_ROTULO}>
            Nome da origem <span className="text-vital-pv">*</span>
          </label>
          <input
            id="origem-nome"
            type="text"
            autoComplete="off"
            aria-required
            placeholder="Ex.: Jornalista, Médico, Estudante..."
            value={rascunho.origem}
            onChange={(evento) => atualizar({ origem: evento.target.value })}
            className={CLASSES_LINHA}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="origem-referencia" className={CLASSES_ROTULO}>
            Página de referência (opcional)
          </label>
          <input
            id="origem-referencia"
            type="text"
            autoComplete="off"
            inputMode="numeric"
            placeholder="Ex.: 42"
            value={rascunho.referenciaPaginaOrigem}
            onChange={(evento) => atualizar({ referenciaPaginaOrigem: evento.target.value })}
            className={cn(CLASSES_LINHA, "max-w-32")}
          />
        </div>
      </div>

      <div>
        <button
          type="button"
          aria-expanded={poderAberto}
          aria-controls="origem-poder-conteudo"
          onClick={() => setPoderAberto((valor) => !valor)}
          className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Plus
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200",
              poderAberto && "rotate-45"
            )}
          />
          Registrar poder da origem (opcional)
          <ChevronDown
            aria-hidden="true"
            className={cn("seta-acordeao h-3.5 w-3.5", poderAberto && "rotate-180")}
          />
        </button>

        <div className="acordeao" data-aberto={poderAberto}>
          <div className="acordeao-conteudo">
            <div id="origem-poder-conteudo" className="space-y-5 pt-5">
              <div className="space-y-1.5">
                <label htmlFor="origem-poder-nome" className={CLASSES_ROTULO}>
                  Nome do poder
                </label>
                <input
                  id="origem-poder-nome"
                  type="text"
                  autoComplete="off"
                  placeholder="Ex.: Fonte alternativa"
                  value={rascunho.habilidadeOrigem.nome}
                  onChange={(evento) =>
                    atualizar({
                      habilidadeOrigem: {
                        ...rascunho.habilidadeOrigem,
                        nome: evento.target.value,
                      },
                    })
                  }
                  className={CLASSES_LINHA}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="origem-poder-custo" className={CLASSES_ROTULO}>
                  Custo em PE (opcional)
                </label>
                <input
                  id="origem-poder-custo"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  placeholder="0"
                  value={rascunho.habilidadeOrigem.custo}
                  onChange={(evento) =>
                    atualizar({
                      habilidadeOrigem: {
                        ...rascunho.habilidadeOrigem,
                        custo: evento.target.value,
                      },
                    })
                  }
                  className={cn(CLASSES_LINHA, "max-w-24 tabular-nums")}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="origem-poder-descricao" className={CLASSES_ROTULO}>
                  Descrição (opcional)
                </label>
                <textarea
                  id="origem-poder-descricao"
                  rows={3}
                  placeholder="Descreva com suas palavras."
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
          </div>
        </div>
      </div>
    </div>
  );
}
