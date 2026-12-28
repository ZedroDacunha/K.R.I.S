"use client";

/**
 * Modal **Patentes da Ordem**: a Tabela 3.1 em cartões.
 *
 * Cada patente mostra os PP, o limite de crédito, os limites de itens por
 * categoria (I–IV) e a descrição do material; a que está escrita na ficha fica
 * marcada. Escolher aqui só troca o texto da patente — nada é imposto.
 *
 * O rodapé traz a Tabela 3.2 (PP por missão) e as notas de limite de itens
 * (categoria 0 sem limite, item acima de IV reduzido a IV), como referência.
 *
 * Sem regra mora aqui: os dados vêm de `dados/patentes` e a escolha sobe por
 * `onEscolher`. Acessibilidade igual ao modal de trilhas (`usarModalFixo`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";

import { Badge, Botao, cn } from "@/components/ui/controles";
import {
  CREDITOS,
  EVENTOS_PRESTIGIO,
  NOTAS_LIMITE_ITENS,
  PATENTES,
  type Patente,
} from "@/lib/dados/patentes";
import { patentePorNome, patentePorPrestigio } from "@/lib/regras/patentes";

import { ATRIBUTO_FOCO_INICIAL, usarModalFixo } from "./modalFixo";

export interface PropsModalPatentes {
  aberto: boolean;
  /** Patente escrita na ficha (texto livre). */
  patente: string;
  /** Pontos de prestígio atuais, só para a referência da tabela. */
  prestigio: number;
  onFechar: () => void;
  /** Recebe o nome da patente escolhida (texto que vai para a ficha). */
  onEscolher: (nome: string) => void;
}

/** Limites da patente em uma linha (`I 2 · II 1 · III – · IV –`). */
function limitesEmLinha(patente: Patente): string {
  const rotulos = (["I", "II", "III", "IV"] as const).map((categoria) =>
    patente.limites[categoria] > 0 ? `${categoria} ${patente.limites[categoria]}` : `${categoria} –`
  );
  return rotulos.join(" · ");
}

/** Modal com as cinco patentes da Tabela 3.1 e a Tabela 3.2 de referência. */
export function ModalPatentes({
  aberto,
  patente,
  prestigio,
  onFechar,
  onEscolher,
}: PropsModalPatentes) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado } = usarModalFixo({ aberto, onFechar, caixaRef });

  if (!montado || !aberto) return null;

  const atual = patentePorNome(patente);
  const pelaTabela = patentePorPrestigio(prestigio);

  const escolher = (nome: string) => {
    onEscolher(nome);
    onFechar();
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar patentes"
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
              Patentes da Ordem
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              A patente é escolha do jogador — trocar aqui só muda o texto da ficha. Hoje,{" "}
              {prestigio} PP dariam <strong className="font-semibold text-foreground">{pelaTabela.nome}</strong>.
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
          {PATENTES.map((item) => {
            const escolhida = atual?.chave === item.chave;
            const credito = CREDITOS[item.credito];
            return (
              <button
                key={item.chave}
                type="button"
                onClick={() => escolher(item.nome)}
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
                  <span className="text-sm font-semibold text-foreground">{item.nome}</span>
                  {escolhida ? (
                    <Badge variante="destaque">
                      <Check aria-hidden="true" className="mr-1 h-3 w-3" />
                      na ficha
                    </Badge>
                  ) : null}
                  <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground/70">
                    {item.ppMinimo} PP · {item.referenciaPagina}
                  </span>
                </span>

                <span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">
                  {item.descricao}
                </span>

                <span className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] leading-snug">
                  <span className="text-foreground">
                    Crédito <strong className="font-semibold">{credito.rotulo}</strong>
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    Itens: {limitesEmLinha(item)}
                  </span>
                </span>
                <span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground/80">
                  {credito.descricao}
                </span>
              </button>
            );
          })}

          <section
            aria-label="Pontos de prestígio por missão"
            className="rounded-lg border border-border bg-background/60 p-3"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tabela 3.2: pontos de prestígio por missão
            </h3>
            <ul className="mt-2 divide-y divide-border/60">
              {EVENTOS_PRESTIGIO.map((evento) => (
                <li
                  key={evento.evento}
                  className="flex items-baseline justify-between gap-3 py-1 text-[11px] leading-snug"
                >
                  <span className="text-foreground">{evento.evento}</span>
                  <span
                    className={cn(
                      "shrink-0 tabular-nums font-semibold",
                      evento.pontos < 0 ? "text-estado-sobrecarga" : "text-accent"
                    )}
                  >
                    {evento.pontos > 0 ? `+${evento.pontos}` : evento.pontos}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Ajuste os PP à mão depois da missão: promoção e rebaixamento valem a partir da missão
              seguinte.
            </p>
          </section>

          <section
            aria-label="Limite de itens"
            className="rounded-lg border border-border bg-background/60 p-3 text-[10px] leading-relaxed text-muted-foreground"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Limite de itens
            </h3>
            <p className="mt-1">{NOTAS_LIMITE_ITENS.porMissao}</p>
            <p>{NOTAS_LIMITE_ITENS.categoriaZero}</p>
            <p>{NOTAS_LIMITE_ITENS.acimaDeIV}</p>
            <p className="mt-1 text-muted-foreground/80">
              Nenhum limite bloqueia a ficha: os números aqui são referência, e o mestre pode liberar
              o que a história pedir.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          <Botao variante="contorno" tamanho="sm" onClick={onFechar}>
            Fechar
          </Botao>
          <p className="ml-auto text-[10px] text-muted-foreground">
            Tocar em uma patente escreve o nome no campo Patente.
          </p>
        </footer>
      </div>
    </div>,
    document.body
  );
}
