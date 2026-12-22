"use client";

/**
 * Tela 5 de 7 — Perícias da classe.
 *
 * Foco único: distribuir as perícias concedidas pela classe. As quantidades e
 * os grupos de escolha única vêm de `calcularPericiasIniciais`, e a tabela de
 * perícias da edição de `resolverEdicao(EDICAO_PADRAO_ID)` — nada é
 * reimplementado aqui.
 *
 * Perícias já escolhidas na Origem aparecem neutras com a micro-tag "Origem",
 * para ninguém gastar uma vaga duas vezes.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Check } from "lucide-react";

import { cn } from "@/components/ui/controles";
import "@/lib/edicoes/op-1e"; // registra a edição antes de resolver
import { resolverEdicao } from "@/lib/edicoes/registro";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChavePericia } from "@/lib/dados/pericias";
import { calcularPericiasIniciais } from "@/lib/regras/classes";
import { nexMinimoGrau } from "@/lib/regras/teste";
import { EDICAO_PADRAO_ID } from "@/schemas/ficha";

import type { PropsEtapaWizard } from "./tipos";

/** NEX a partir do qual as promoções de grau ficam disponíveis na ficha. */
const NEX_PROMOCAO_GRAU = 35;

export interface PropsEtapaPericiasClasse extends PropsEtapaWizard {
  /** Atalho "Ajustar perícias da origem" do aviso de sobreposição. */
  onAjustarOrigem?: () => void;
}

type MotivoIndisponivel = "Origem" | "Classe" | "Grupo" | null;

/** Tela 5 — grupos de escolha única + escolhas livres da classe. */
export function EtapaPericiasClasse({
  rascunho,
  atualizar,
  onAjustarOrigem,
}: PropsEtapaPericiasClasse) {
  const edicao = resolverEdicao(EDICAO_PADRAO_ID);
  const pericias = edicao.pericias.listar();

  const iniciais = calcularPericiasIniciais(rascunho.classe, rascunho.atributos.int);
  const obrigatorias = iniciais.obrigatorias;
  const grupos = iniciais.gruposEscolhaUnica;
  const escolhasLivres = iniciais.escolhasLivres;

  const livres = rascunho.periciasClasse;
  const vagasRestantes = escolhasLivres - livres.length;

  const nomeDaPericia = (chave: ChavePericia) =>
    edicao.pericias.porChave(chave)?.nome ?? chave;

  const rotuloDoGrupo = (grupo: readonly ChavePericia[]): string => {
    if (grupo.includes("luta") && grupo.includes("pontaria")) return "Escolha 1 de combate";
    if (grupo.includes("fortitude") && grupo.includes("reflexos")) {
      return "Escolha 1 de resistência";
    }
    return `Escolha 1: ${grupo.map(nomeDaPericia).join(" ou ")}`;
  };

  const escolhidaNoGrupo = (indice: number): ChavePericia | null =>
    rascunho.escolhasGrupo[indice] ?? null;

  const conflitosOrigem = rascunho.periciasOrigem.filter((chave) =>
    obrigatorias.includes(chave)
  );

  const motivoIndisponivel = (chave: ChavePericia): MotivoIndisponivel => {
    if (rascunho.periciasOrigem.includes(chave)) return "Origem";
    if (obrigatorias.includes(chave)) return "Classe";
    if (rascunho.escolhasGrupo.some((escolha) => escolha === chave)) return "Grupo";
    if (grupos.some((grupo) => grupo.includes(chave))) return "Grupo";
    return null;
  };

  const escolherNoGrupo = (indice: number, chave: ChavePericia) => {
    const escolhas = [...rascunho.escolhasGrupo];
    escolhas[indice] = escolhas[indice] === chave ? null : chave;
    atualizar({ escolhasGrupo: escolhas });
  };

  const alternarLivre = (chave: ChavePericia) => {
    if (livres.includes(chave)) {
      atualizar({ periciasClasse: livres.filter((item) => item !== chave) });
      return;
    }
    if (vagasRestantes <= 0) return;
    atualizar({ periciasClasse: [...livres, chave] });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">
            Perícias da classe
          </h2>
          <p className="shrink-0 font-[var(--font-mono)] text-sm tabular-nums text-muted-foreground">
            {livres.length} / {escolhasLivres} livres
          </p>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Selecione as perícias da sua classe. As da origem já vêm bloqueadas para evitar
          repetição.
        </p>
      </header>

      {conflitosOrigem.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-estado-sobrecarga/40 bg-estado-sobrecarga/[0.06] px-3 py-2">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {conflitosOrigem.map(nomeDaPericia).join(" e ")}{" "}
            {conflitosOrigem.length > 1 ? "já vêm" : "já vem"} automaticamente pela classe — essa
            escolha da Origem ficou sem efeito.
          </p>
          {onAjustarOrigem ? (
            <button
              type="button"
              onClick={onAjustarOrigem}
              className="text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ajustar perícias da origem
            </button>
          ) : null}
        </div>
      ) : null}

      {grupos.length > 0
        ? grupos.map((grupo, indice) => {
            const escolhida = escolhidaNoGrupo(indice);

            return (
              <section key={rotuloDoGrupo(grupo)} className="space-y-2">
                <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {rotuloDoGrupo(grupo)}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {grupo.map((chave) => {
                    const ativa = escolhida === chave;
                    const daOrigem = rascunho.periciasOrigem.includes(chave);
                    const bloqueada = !ativa && daOrigem;

                    return (
                      <button
                        key={chave}
                        type="button"
                        aria-pressed={ativa}
                        disabled={bloqueada}
                        title={bloqueada ? "Esta perícia já foi escolhida na Origem." : undefined}
                        onClick={() => escolherNoGrupo(indice, chave)}
                        className={cn(
                          "flex min-h-11 min-w-32 items-center justify-center gap-2 rounded-lg border px-4 text-sm transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          "disabled:cursor-not-allowed disabled:opacity-40",
                          ativa
                            ? "border-pericia-treinada/60 bg-pericia-treinada/15 text-pericia-treinada"
                            : "border-border bg-card/60 text-foreground hover:border-border-forte hover:bg-muted"
                        )}
                      >
                        {ativa ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : null}
                        {nomeDaPericia(chave)}
                        {daOrigem ? (
                          <span className="rounded-full border border-border px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                            Origem
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })
        : null}

      {obrigatorias.length > 0 ? (
        <section className="space-y-2">
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Automáticas da classe
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {obrigatorias.map((chave) => (
              <span
                key={chave}
                className="inline-flex items-center gap-1.5 rounded-full border border-pericia-treinada/40 bg-pericia-treinada/10 px-2.5 py-1 text-xs text-pericia-treinada"
              >
                <Check aria-hidden="true" className="h-3 w-3" />
                {nomeDaPericia(chave)}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Escolha livre
          </h3>
          <p className="text-[11px] tabular-nums text-muted-foreground">
            {vagasRestantes} restante(s)
          </p>
        </div>

        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {pericias.map((pericia) => {
            const selecionada = livres.includes(pericia.chave);
            const motivo = selecionada ? null : motivoIndisponivel(pericia.chave);
            const semVaga = !selecionada && vagasRestantes <= 0;
            const desabilitada = Boolean(motivo) || semVaga;

            return (
              <li key={pericia.chave}>
                <button
                  type="button"
                  aria-pressed={selecionada}
                  disabled={desabilitada}
                  onClick={() => alternarLivre(pericia.chave)}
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

                  {motivo ? (
                    <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                      {motivo}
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
      </section>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {CLASSES_POR_CHAVE[rascunho.classe].rotulo}: {iniciais.escolhasClasseTotal} perícias da
        classe (inclui automáticas e grupos) + {iniciais.escolhasOrigem} da Origem.
      </p>

      {rascunho.nex >= NEX_PROMOCAO_GRAU ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          No NEX atual você poderá promover perícias para Veterano/Expert dentro da ficha
          (Veterano a partir de NEX {nexMinimoGrau("veterano")}%).
        </p>
      ) : null}
    </div>
  );
}
