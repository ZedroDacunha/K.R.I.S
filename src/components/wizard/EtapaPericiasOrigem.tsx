"use client";

/**
 * Tela 3 de 7 — Perícias da origem.
 *
 * Foco único: garantir as 2 perícias treinadas da Origem. A lista vem da
 * tabela da edição (`resolverEdicao(EDICAO_PADRAO_ID).pericias`), não de uma
 * lista escrita na UI. A quantidade vem de `PERICIAS_DA_ORIGEM`
 * (`./estadoWizard`), a mesma usada na validação da etapa.
 *
 * Quando a Origem vem do catálogo (`src/lib/regras/origens.ts`) as 2 perícias
 * são fixas: a tela só mostra o que já está aplicado. O Amnésico — e qualquer
 * origem personalizada — continua com escolha livre de 2.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";

import { cn } from "@/components/ui/controles";
import "@/lib/edicoes/op-1e"; // registra a edição antes de resolver
import { resolverEdicao } from "@/lib/edicoes/registro";
import { EDICAO_PADRAO_ID } from "@/schemas/ficha";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import type { ChavePericia } from "@/lib/dados/pericias";
import { normalizarTexto } from "@/lib/utils/texto";

import { PERICIAS_DA_ORIGEM, origemProntaDoRascunho } from "./estadoWizard";
import type { PropsEtapaWizard } from "./tipos";

/** Tela 3 — as 2 perícias treinadas da Origem. */
export function EtapaPericiasOrigem({ rascunho, atualizar }: PropsEtapaWizard) {
  const [busca, setBusca] = useState("");

  const edicao = resolverEdicao(EDICAO_PADRAO_ID);
  const definicao = origemProntaDoRascunho(rascunho);
  const periciasFixas = definicao && definicao.pericias.length > 0 ? definicao.pericias : null;
  const selecionadas = periciasFixas ? [...periciasFixas] : rascunho.periciasOrigem;
  const limiteAtingido = selecionadas.length >= PERICIAS_DA_ORIGEM;

  const periciasFiltradas = useMemo(() => {
    const termo = normalizarTexto(busca);
    const todas = edicao.pericias.listar();
    if (termo.length === 0) return todas;

    return todas.filter(
      (pericia) =>
        normalizarTexto(pericia.nome).includes(termo) ||
        normalizarTexto(pericia.chave).includes(termo) ||
        normalizarTexto(pericia.atributoPadrao).includes(termo)
    );
  }, [busca, edicao]);

  const alternarPericia = (chave: ChavePericia) => {
    if (selecionadas.includes(chave)) {
      atualizar({ periciasOrigem: selecionadas.filter((item) => item !== chave) });
      return;
    }
    // Bloqueia a 3ª escolha; desmarcar continua sendo 1 clique.
    if (limiteAtingido) return;
    atualizar({ periciasOrigem: [...selecionadas, chave] });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">
            Perícias da origem
          </h2>
          <p
            aria-live="polite"
            className={cn(
              "shrink-0 font-[var(--font-mono)] text-sm tabular-nums",
              selecionadas.length === PERICIAS_DA_ORIGEM
                ? "text-pericia-treinada"
                : "text-muted-foreground"
            )}
          >
            {selecionadas.length} / {PERICIAS_DA_ORIGEM} selecionadas
          </p>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {periciasFixas
            ? `As ${PERICIAS_DA_ORIGEM} perícias da origem ${definicao?.nome ?? ""} já vêm treinadas (+5). Para trocar, volte ao passo Origem.`
            : `Escolha ${PERICIAS_DA_ORIGEM} perícias. Elas já começam como treinadas (+5).`}
        </p>
      </header>

      {periciasFixas ? (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {periciasFixas.map((chave) => {
            const pericia = PERICIAS_POR_CHAVE[chave];
            const detalhe = definicao?.detalhePericias?.[chave];
            return (
              <li
                key={chave}
                className="flex min-h-10 items-center gap-2 rounded-lg border border-pericia-treinada/60 bg-pericia-treinada/15 px-3 py-2 text-[13px] text-pericia-treinada"
              >
                <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">
                  {pericia?.nome ?? chave}
                  {detalhe ? ` (${detalhe})` : ""}
                </span>
                <span className="shrink-0 font-[var(--font-mono)] text-[10px] uppercase tracking-wide opacity-80">
                  {pericia?.atributoPadrao.toUpperCase() ?? ""}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <>
        <div className="relative">
          <label htmlFor="pericias-origem-busca" className="sr-only">
            Buscar perícia
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            id="pericias-origem-busca"
            type="search"
            autoComplete="off"
            placeholder="Buscar perícia (nome ou atributo)"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            className="input-linha w-full py-2 pl-6 text-sm text-foreground placeholder:text-muted-foreground/60"
          />
        </div>

        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {periciasFiltradas.map((pericia) => {
            const selecionada = selecionadas.includes(pericia.chave);
            const bloqueada = !selecionada && limiteAtingido;

            return (
              <li key={pericia.chave}>
                <button
                  type="button"
                  aria-pressed={selecionada}
                  aria-label={`${pericia.nome} (${pericia.atributoPadrao.toUpperCase()})${
                    pericia.somenteTreinada ? ", exige treinamento" : ""
                  }`}
                  disabled={bloqueada}
                  onClick={() => alternarPericia(pericia.chave)}
                  className={cn(
                    "flex min-h-10 w-full items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-[13px] transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    "disabled:cursor-not-allowed disabled:opacity-40",
                    selecionada
                      ? "border-pericia-treinada/60 bg-pericia-treinada/15 text-pericia-treinada"
                      : "border-border bg-card/60 text-foreground hover:border-border-forte hover:bg-muted"
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{pericia.nome}</span>
                  <span
                    className={cn(
                      "shrink-0 font-[var(--font-mono)] text-[10px] uppercase tracking-wide",
                      selecionada ? "text-pericia-treinada/80" : "text-muted-foreground"
                    )}
                  >
                    {pericia.atributoPadrao.toUpperCase()}
                  </span>
                  {pericia.somenteTreinada ? (
                    <span
                      aria-hidden="true"
                      title="Exige treinamento"
                      className="shrink-0 text-[11px] leading-none text-muted-foreground"
                    >
                      *
                    </span>
                  ) : null}
                  {selecionada ? (
                    <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>

        {periciasFiltradas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma perícia encontrada.</p>
        ) : null}

        <p className="text-[11px] text-muted-foreground">
          * Perícia que exige treinamento para ser usada.
        </p>
        </>
      )}
    </div>
  );
}
