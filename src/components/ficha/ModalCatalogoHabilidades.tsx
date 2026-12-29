"use client";

/**
 * Catálogo de habilidades e poderes em modal, com abas por classe.
 *
 * Abre já na classe da ficha, mostra o resumo mecânico curto de cada item e
 * quem já está na ficha aparece marcado. Não decide regra nenhuma: quem
 * valida vagas de poder, pré-requisitos e duplicidade é a aba Habilidades
 * (`adicionarDoCatalogo` / `adicionarPoder`). Aqui só se escolhe e se dispara
 * `onAdicionar`.
 *
 * A11y: `role="dialog"` + `aria-modal`, foco inicial na busca, Esc e clique no
 * fundo fecham, rolagem do documento travada enquanto está aberto.
 *
 * O modal é desenhado em **portal** para o `body`: a aba que o abre vive dentro
 * de um `.card-interativo` e qualquer ancestral com `transform`/`filter` vira o
 * bloco de contenção dos filhos `position: fixed` — o `inset-0` do modal passava
 * a medir o cartão, não a janela.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Search, X } from "lucide-react";

import {
  CLASSES_HABILIDADE,
  ROTULOS_CLASSE_HABILIDADE,
  ROTULOS_TIPO_HABILIDADE,
  contarPorClasse,
  filtrarCatalogo,
  tiposDaClasse,
} from "@/lib/regras/catalogoHabilidades";
import type {
  ClasseIdHabilidade,
  HabilidadeCatalogo,
  TipoCatalogoHabilidade,
} from "@/lib/regras/catalogoHabilidades";
import { AvisoEstado, Badge, Botao, cn } from "@/components/ui/controles";
import type { Ficha } from "@/schemas/ficha";

export interface PropsModalCatalogoHabilidades {
  aberto: boolean;
  ficha: Ficha;
  /** Ids dos itens que já estão na ficha (id do catálogo = id da habilidade). */
  idsNaFicha: ReadonlySet<string>;
  /** Erro devolvido pela regra ao tentar adicionar (ex.: sem vaga de poder). */
  erro: string | null;
  onFechar: () => void;
  onAdicionar: (item: HabilidadeCatalogo) => void;
}

export function ModalCatalogoHabilidades({
  aberto,
  ficha,
  idsNaFicha,
  erro,
  onFechar,
  onAdicionar,
}: PropsModalCatalogoHabilidades) {
  const idBase = useId();
  const [classe, setClasse] = useState<ClasseIdHabilidade>(ficha.classe);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<TipoCatalogoHabilidade | null>(null);
  const campoBusca = useRef<HTMLInputElement | null>(null);

  // `createPortal` só existe no cliente: no SSR o primeiro render é vazio.
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    setMontado(true);
  }, []);

  // O callback muda a cada render do pai; guardar em ref evita reexecutar o
  // efeito (e destravar/destravar o scroll) a cada digitação na ficha.
  const fecharRef = useRef(onFechar);
  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  const contagem = contarPorClasse();
  const tipos = tiposDaClasse(classe);
  const itens = filtrarCatalogo({ classe, tipo, busca, apenasLiberados: false });

  // Reabrir sempre na classe atual da ficha, com a busca limpa.
  useEffect(() => {
    if (!aberto) return;
    setClasse(ficha.classe);
    setBusca("");
    setTipo(null);
  }, [aberto, ficha.classe]);

  // Esc fecha; enquanto aberto o documento não rola por baixo do modal.
  useEffect(() => {
    if (!aberto) return;

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") fecharRef.current();
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", aoTeclar);
    const foco = window.setTimeout(() => campoBusca.current?.focus(), 20);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", aoTeclar);
      window.clearTimeout(foco);
    };
  }, [aberto]);

  if (!montado || !aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar catálogo de habilidades"
        onClick={onFechar}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        className={cn(
          "relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-card shadow-xl sm:rounded-2xl",
          "motion-reduce:transition-none"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 id={`${idBase}-titulo`} className="text-sm font-semibold text-foreground">
              Adicionar habilidade
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Habilidades de classe, poderes de NEX e poderes paranormais. O que já está na ficha aparece marcado.
            </p>
          </div>
          <Botao variante="fantasma" tamanho="sm" onClick={onFechar} aria-label="Fechar">
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <div className="border-b border-border px-4">
          <div role="tablist" aria-label="Classe" className="flex gap-1 overflow-x-auto">
            {CLASSES_HABILIDADE.map((item) => {
              const ativa = item === classe;
              return (
                <button
                  key={item}
                  role="tab"
                  type="button"
                  aria-selected={ativa}
                  aria-controls={`${idBase}-painel`}
                  onClick={() => {
                    setClasse(item);
                    setTipo(null);
                  }}
                  className={cn(
                    "-mb-px shrink-0 border-b-2 px-3 py-2 text-xs font-medium transicao-ui motion-reduce:transition-none",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                    ativa
                      ? "border-accent text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {ROTULOS_CLASSE_HABILIDADE[item]}
                  <span className="ml-1 tabular-nums text-[10px] text-muted-foreground">
                    {contagem[item]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-b border-border px-4 py-3">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              ref={campoBusca}
              id={`${idBase}-busca`}
              type="search"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Buscar por nome, resumo ou pré-requisito"
              aria-label="Buscar no catálogo"
              autoComplete="off"
              className={cn(
                "w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm text-foreground",
                "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2",
                "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              )}
            />
          </div>

          {tipos.length > 1 ? (
            <div className="flex flex-wrap gap-1.5">
              <FiltroTipo ativo={tipo === null} onClick={() => setTipo(null)} rotulo="Tudo" />
              {tipos.map((item) => (
                <FiltroTipo
                  key={item}
                  ativo={tipo === item}
                  onClick={() => setTipo(item)}
                  rotulo={ROTULOS_TIPO_HABILIDADE[item]}
                />
              ))}
            </div>
          ) : null}

          {ficha.classe === "combatente" ? (
            <p className="text-[11px] text-muted-foreground">
              Poderes ocupam vagas de NEX — a aba mostra quantas você ainda tem livres.
            </p>
          ) : null}
          {ficha.classe === "especialista" ? (
            <p className="text-[11px] text-muted-foreground">
              Poderes de especialista ocupam as vagas de NEX 15% a 90% — a aba mostra quantas você
              ainda tem livres.
            </p>
          ) : null}
          {ficha.classe === "ocultista" ? (
            <p className="text-[11px] text-muted-foreground">
              Poderes de ocultista ocupam as vagas de NEX 15% a 90% — a aba mostra quantas você
              ainda tem livres.
            </p>
          ) : null}
          {classe === "paranormais" ? (
            <p className="text-[11px] text-muted-foreground">
              Cada Transcender escolhido libera um poder paranormal. Pré-requisitos como “Morte 2”
              contam os outros poderes de Morte já na ficha.
            </p>
          ) : null}

          {erro ? (
            <AvisoEstado variante="alerta" titulo="Não foi possível adicionar">
              {erro}
            </AvisoEstado>
          ) : null}
        </div>

        <div
          id={`${idBase}-painel`}
          role="tabpanel"
          aria-label={`Itens de ${ROTULOS_CLASSE_HABILIDADE[classe]}`}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-2"
        >
          {itens.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum item corresponde a esse filtro.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {itens.map((item) => {
                const naFicha = idsNaFicha.has(item.id);
                const bloqueado = naFicha && item.permiteRepetir !== true;

                return (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium leading-snug text-foreground">
                        <span className="min-w-0 break-words">{item.nome}</span>
                        {item.custoPe !== undefined ? (
                          <Badge variante="destaque">{item.custoPe} PE</Badge>
                        ) : null}
                        {item.nexMinimo !== undefined ? (
                          <Badge variante="neutro">NEX {item.nexMinimo}%+</Badge>
                        ) : null}
                        {item.elemento ? (
                          <Badge variante="neutro">{item.elemento}</Badge>
                        ) : null}
                        {item.permiteRepetir ? (
                          <Badge variante="neutro">
                            {item.afinidade ? "2ª com Afinidade" : "repetível"}
                          </Badge>
                        ) : null}
                        {naFicha ? <Badge variante="sucesso">na ficha</Badge> : null}
                      </p>
                      <p className="text-[11px] leading-snug text-muted-foreground">{item.resumo}</p>
                      {item.preRequisito || item.referencia ? (
                        <p className="text-[11px] leading-snug text-muted-foreground">
                          {item.preRequisito ? `Pré-requisito: ${item.preRequisito}` : null}
                          {item.preRequisito && item.referencia ? " · " : null}
                          {item.referencia ?? null}
                        </p>
                      ) : null}
                      {item.afinidade ? (
                        <p className="text-[11px] leading-snug text-muted-foreground">
                          <span className="font-medium text-foreground">Afinidade:</span>{" "}
                          {item.afinidade}
                        </p>
                      ) : null}
                    </div>
                    <Botao
                      variante={bloqueado ? "fantasma" : "contorno"}
                      tamanho="sm"
                      className="shrink-0"
                      disabled={bloqueado}
                      onClick={() => onAdicionar(item)}
                      aria-label={
                        bloqueado ? `${item.nome} já está na ficha` : `Adicionar ${item.nome}`
                      }
                    >
                      <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                      {bloqueado ? "Na ficha" : "Adicionar"}
                    </Botao>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="border-t border-border px-4 py-2">
          <p className="text-[11px] text-muted-foreground">
            Pré-requisitos são conferidos pela ficha; o resumo aqui é só um atalho de leitura.
          </p>
        </footer>
      </div>
    </div>,
    document.body
  );
}

/** Chip de filtro por tipo de item. */
function FiltroTipo({
  ativo,
  rotulo,
  onClick,
}: {
  ativo: boolean;
  rotulo: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-medium transicao-ui motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        ativo
          ? "border-accent/60 bg-accent/15 text-foreground"
          : "border-border text-muted-foreground hover:text-foreground"
      )}
    >
      {rotulo}
    </button>
  );
}
