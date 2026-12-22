"use client";

/**
 * Tela 2 de 7 — Origem.
 *
 * Foco único: escolher a Origem do catálogo (`op-1e`) ou criar uma
 * personalizada (homebrew). Escolher uma origem pronta preenche nome, página,
 * poder e as 2 perícias treinadas; nada disso é fórmula escrita aqui — os dados
 * vêm de `src/lib/regras/origens.ts` e a aplicação no rascunho vem de
 * `./estadoWizard`.
 *
 * O botão "Sortear 2d20" usa o mesmo motor de dados do resto do app
 * (`sortearOrigem2d20` → `rngCriptografico`), nunca `Math.random()`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useState } from "react";
import { ChevronDown, Dices, Plus } from "lucide-react";

import { CLASSES_CAMPO, cn } from "@/components/ui/controles";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import {
  descreverBonusOrigem,
  ID_ORIGEM_PERSONALIZADA,
  ORIGENS_OP_1E,
  ORIGENS_POR_ID,
  resistenciaMentalOrigem,
  sortearOrigem2d20,
} from "@/lib/regras/origens";
import type { DefinicaoOrigem } from "@/lib/regras/origens";
import { calcularBasesClasse } from "@/lib/regras/classes";
import { calcularProgressao } from "@/lib/regras/progressao";

import {
  aplicarOrigemPersonalizada,
  aplicarOrigemPronta,
  origemProntaDoRascunho,
} from "./estadoWizard";
import type { PropsEtapaWizard } from "./tipos";

/** Classe do campo de linha única, alinhada ao token `.input-linha`. */
const CLASSES_LINHA =
  "input-linha w-full px-0 py-2 text-base text-foreground placeholder:text-muted-foreground/60";

/** Rótulo discreto dos campos do Wizard. */
const CLASSES_ROTULO = "text-[11px] font-medium uppercase tracking-wide text-muted-foreground";

/** `"2–8"` a partir da faixa de 2d20. */
function rotuloFaixa(origem: DefinicaoOrigem): string {
  const [minimo, maximo] = origem.faixa2d20;
  return minimo === maximo ? String(minimo) : `${minimo}–${maximo}`;
}

/** Linhas de impacto automático da origem no estado atual do rascunho. */
function impactoAutomatico(rascunho: PropsEtapaWizard["rascunho"]): string[] {
  const { passo } = calcularProgressao(rascunho.nex);
  const sanidadeInicialClasse = calcularBasesClasse(
    rascunho.classe,
    rascunho.atributos,
    5
  ).sanidadeBase;

  return descreverBonusOrigem(rascunho.origemId, {
    passo,
    sanidadeInicialClasse,
    resistenciaMental: resistenciaMentalOrigem(rascunho.origemId, rascunho.atributos.int),
  });
}

/** Tela 2 — escolha da Origem (catálogo, sorteio ou homebrew) e poder. */
export function EtapaOrigem({ rascunho, atualizar }: PropsEtapaWizard) {
  const [poderAberto, setPoderAberto] = useState(false);
  const [avisoSorteio, setAvisoSorteio] = useState<string | null>(null);
  const [erroSorteio, setErroSorteio] = useState<string | null>(null);

  const definicao = origemProntaDoRascunho(rascunho);
  const impacto = impactoAutomatico(rascunho);
  const periciasDaDefinicao = definicao
    ? definicao.pericias.map((chave) => PERICIAS_POR_CHAVE[chave]?.nome ?? chave)
    : [];

  const escolherOrigem = (id: string) => {
    setAvisoSorteio(null);
    setErroSorteio(null);

    if (id.length === 0) {
      atualizar({ origemId: "" });
      return;
    }
    if (id === ID_ORIGEM_PERSONALIZADA) {
      atualizar(aplicarOrigemPersonalizada(rascunho));
      return;
    }
    const pronta = ORIGENS_POR_ID[id];
    if (!pronta) return;
    atualizar(aplicarOrigemPronta(rascunho, pronta));
  };

  const sortear = () => {
    try {
      const sorteada = sortearOrigem2d20();
      if (!sorteada) {
        setErroSorteio("Não foi possível resolver a origem sorteada.");
        return;
      }
      atualizar(aplicarOrigemPronta(rascunho, sorteada));
      setErroSorteio(null);
      setAvisoSorteio(`2d20 → ${sorteada.nome} (${sorteada.referenciaPagina})`);
    } catch (causa) {
      setAvisoSorteio(null);
      setErroSorteio(causa instanceof Error ? causa.message : String(causa));
    }
  };

  /** Editar o nome à mão transforma a escolha em Origem personalizada. */
  const editarNome = (valor: string) => {
    const virouPersonalizada = definicao !== null && valor.trim() !== definicao.nome;
    atualizar({
      origem: valor,
      ...(virouPersonalizada ? { origemId: ID_ORIGEM_PERSONALIZADA } : {}),
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="space-y-2">
        <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">
          Origem
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          De onde seu agente veio antes da missão. A origem pronta já traz as 2 perícias treinadas
          e o poder; no próximo passo você confere as perícias dela.
        </p>
      </header>

      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="origem-catalogo" className={cn(CLASSES_ROTULO, "flex-1")}>
            Origem do livro <span className="text-vital-pv">*</span>
          </label>
          <button
            type="button"
            onClick={sortear}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:border-border-forte hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Dices aria-hidden="true" className="h-3.5 w-3.5" />
            Sortear 2d20
          </button>
        </div>

        <select
          id="origem-catalogo"
          value={rascunho.origemId}
          onChange={(evento) => escolherOrigem(evento.target.value)}
          className="w-full rounded-lg border border-border bg-card/60 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <option value="">— Nenhuma origem selecionada —</option>
          {ORIGENS_OP_1E.map((origem) => (
            <option key={origem.id} value={origem.id}>
              {rotuloFaixa(origem)} · {origem.nome}
            </option>
          ))}
          <option value={ID_ORIGEM_PERSONALIZADA}>Origem personalizada (homebrew)</option>
        </select>

        <p aria-live="polite" className="min-h-4 text-[11px] text-muted-foreground">
          {avisoSorteio}
        </p>
        {erroSorteio ? (
          <p role="alert" className="text-[11px] text-vital-pv">
            {erroSorteio}
          </p>
        ) : null}
      </div>

      {definicao ? (
        <section
          aria-label={`Resumo da origem ${definicao.nome}`}
          className="space-y-3 rounded-xl border border-border bg-card/60 p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-[var(--font-titulo)] text-base font-semibold text-foreground">
              {definicao.nome}
            </h3>
            <p className="font-[var(--font-mono)] text-[11px] uppercase tracking-wide text-muted-foreground">
              2d20 {rotuloFaixa(definicao)} · {definicao.referenciaPagina}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {definicao.descricaoCurta}
          </p>

          <div className="space-y-1">
            <p className={CLASSES_ROTULO}>Perícias treinadas</p>
            <p className="text-sm text-foreground">
              {definicao.escolhaLivrePericias
                ? "Escolha livre de 2 perícias no próximo passo."
                : periciasDaDefinicao.join(" · ")}
            </p>
          </div>

          <div className="space-y-1">
            <p className={CLASSES_ROTULO}>Poder</p>
            <p className="text-sm text-foreground">
              <span className="font-medium">{definicao.poder.nome}</span>
              {typeof definicao.poder.custoPe === "number" && definicao.poder.custoPe > 0
                ? ` (${definicao.poder.custoPe} PE)`
                : ""}
            </p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {definicao.poder.descricaoCurta}
            </p>
          </div>

          {impacto.length > 0 ? (
            <div className="space-y-1">
              <p className={CLASSES_ROTULO}>Impacto automático</p>
              <ul className="space-y-0.5 text-[13px] text-foreground">
                {impacto.map((linha) => (
                  <li key={linha}>{linha}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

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
            onChange={(evento) => editarNome(evento.target.value)}
            className={CLASSES_LINHA}
          />
          {definicao ? (
            <p className="text-[11px] text-muted-foreground">
              Alterar o nome transforma a escolha em origem personalizada (sem bônus automáticos).
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="origem-referencia" className={CLASSES_ROTULO}>
            Página de referência (opcional)
          </label>
          <input
            id="origem-referencia"
            type="text"
            autoComplete="off"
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
          {definicao ? "Poder da origem" : "Registrar poder da origem (opcional)"}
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
