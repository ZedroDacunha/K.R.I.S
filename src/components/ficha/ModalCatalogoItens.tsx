"use client";

/**
 * Catálogo de itens em modal — o "Adicionar item" da aba Inventário.
 *
 * Seis abas (`Armas`, `Munições`, `Itens comuns`, `Paranormais`, `Equipamentos`,
 * `Geral`), busca sem acento (hífen vira espaço) e, na aba de armas, filtros por
 * proficiência, tipo de ataque (incluindo os subtipos à distância), empunhadura
 * e categoria. No celular esses filtros ficam recolhidos atrás de "Filtros" para
 * sobrar altura para a lista.
 *
 * Armas e munições já vêm da tabela 3.3; as outras abas continuam vazias até as
 * próximas partes, então o estado vazio leva direto ao `ModalNovoItem` já com o
 * tipo da aba atual pré-selecionado.
 *
 * Regras de camada: `createPortal(document.body)`, fundo **opaco** (`--popover`),
 * `z-[120]`, `print:hidden`, `role="dialog"`/`aria-modal`, `Escape` e clique no
 * fundo fecham, e `prefers-reduced-motion` respeitado pelas classes
 * `motion-reduce:*`.
 *
 * Aqui não se decide regra nenhuma: quem grava na ficha é a aba Inventário.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, PackageOpen, Plus, Search, SlidersHorizontal, TriangleAlert, X } from "lucide-react";

import { AvisoEstado, Badge, Botao, cn } from "@/components/ui/controles";
import { usarModalFixo } from "@/components/ficha/modalFixo";
import {
  contarItensPorTipo,
  ehArmaCatalogo,
  ehProtecaoCatalogo,
  filtrarCatalogoItens,
  idPertenceAoCatalogo,
  type ItemCatalogo,
} from "@/lib/regras/catalogoItens";
import { ROTULOS_TIPO_PROTECAO } from "@/lib/dados/protecoes";
import { itemPedeElemento } from "@/lib/dados/elementos";
import {
  EMPUNHADURAS_ARMA,
  formatarCriticoArma,
  formatarDanoArma,
  obterProficienciasBase,
  PROFICIENCIAS_ARMA,
  ROTULOS_EMPUNHADURA,
  ROTULOS_PROFICIENCIA_ARMA,
  ROTULOS_SUBTIPO_DISTANCIA,
  ROTULOS_TIPO_ITEM_PLURAL,
  SUBTIPOS_DISTANCIA,
  TEXTO_PENALIDADE_SEM_PROFICIENCIA,
  TIPOS_ITEM,
  type EmpunhaduraArma,
  type ProficienciaArma,
  type SubtipoDistanciaArma,
  type TipoAtaqueArma,
  type TipoItemFicha,
} from "@/lib/regras/armas";
import type { Ficha } from "@/schemas/ficha";

/** Filtro de "Tipo" das armas: o tipo de ataque ou um dos subtipos. */
type FiltroTipoArma = TipoAtaqueArma | SubtipoDistanciaArma | null;

export interface PropsModalCatalogoItens {
  aberto: boolean;
  ficha: Ficha;
  /** Ids de itens do catálogo que já estão na mochila. */
  idsNaFicha: ReadonlySet<string>;
  onFechar: () => void;
  /**
   * Grava o item na ficha e devolve a mensagem de erro (ou `null` quando deu
   * certo) — assim o modal mantém o feedback e continua aberto.
   */
  onAdicionar: (
    item: ItemCatalogo,
    opcoes: { incluirEmCombate: boolean }
  ) => string | null;
  /** Fecha o catálogo e abre o formulário já com o tipo da aba atual. */
  onCriarNovo: (tipoItem: TipoItemFicha) => void;
  somenteLeitura?: boolean;
}

/** Chip de filtro (usado nos selects compactos das armas). */
function ChipFiltro({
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
        "min-h-9 shrink-0 rounded-full border px-2.5 text-[11px] font-medium",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        ativo
          ? "border-accent/60 bg-accent/15 text-foreground"
          : "border-border text-muted-foreground hover:text-foreground"
      )}
    >
      {rotulo}
    </button>
  );
}

/** Grupo de chips com rótulo curto (uma linha por filtro). */
function GrupoFiltro({
  rotulo,
  children,
}: {
  rotulo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
        {rotulo}
      </span>
      <div className="flex min-w-0 gap-1 overflow-x-auto pb-0.5">{children}</div>
    </div>
  );
}

/** Catálogo de itens e armas da ficha. */
export function ModalCatalogoItens({
  aberto,
  ficha,
  idsNaFicha,
  onFechar,
  onAdicionar,
  onCriarNovo,
  somenteLeitura = false,
}: PropsModalCatalogoItens) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado, fechar } = usarModalFixo({ aberto, onFechar, caixaRef });

  const [tipoItem, setTipoItem] = useState<TipoItemFicha>("arma");
  const [busca, setBusca] = useState("");
  const [proficiencia, setProficiencia] = useState<ProficienciaArma | null>(null);
  const [tipoAtaque, setTipoAtaque] = useState<FiltroTipoArma>(null);
  const [empunhadura, setEmpunhadura] = useState<EmpunhaduraArma | null>(null);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [emCombate, setEmCombate] = useState<Record<string, boolean>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  // No celular os filtros começam recolhidos para sobrar altura para a lista.
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  // Reabrir sempre na primeira aba, com a busca e os filtros limpos.
  useEffect(() => {
    if (!aberto) return;
    setTipoItem("arma");
    setBusca("");
    setProficiencia(null);
    setTipoAtaque(null);
    setEmpunhadura(null);
    setCategoria(null);
    setAviso(null);
  }, [aberto]);

  const contagem = useMemo(() => contarItensPorTipo(), []);
  const proficiencias = useMemo(
    () => obterProficienciasBase(ficha.classe, ficha.habilidades),
    [ficha.classe, ficha.habilidades]
  );

  const itens = useMemo(
    () =>
      filtrarCatalogoItens({
        tipoItem,
        busca,
        proficiencia,
        tipoAtaque,
        empunhadura,
        categoria,
      }),
    [tipoItem, busca, proficiencia, tipoAtaque, empunhadura, categoria]
  );

  const categorias = useMemo(() => {
    const vistas = filtrarCatalogoItens({ tipoItem }).map((item) => item.categoria.trim());
    return Array.from(new Set(vistas.filter((valor) => valor.length > 0))).sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [tipoItem]);

  if (!montado || !aberto) return null;

  const ehAbaArmas = tipoItem === "arma";
  const filtrosAtivos = [proficiencia, tipoAtaque, empunhadura, categoria].filter(
    (valor) => valor !== null
  ).length;

  const adicionar = (item: ItemCatalogo) => {
    if (somenteLeitura) return;
    const incluirEmCombate = ehArmaCatalogo(item) ? (emCombate[item.id] ?? true) : false;
    const erro = onAdicionar(item, { incluirEmCombate });
    setAviso(
      erro
        ? { tipo: "erro", texto: erro }
        : {
            tipo: "ok",
            texto: `"${item.nome}" entrou na mochila${incluirEmCombate ? " e em Combate" : ""}.`,
          }
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-3 print:hidden">
      <div aria-hidden="true" onClick={fechar} className="absolute inset-0 bg-black/80 print:hidden" />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        tabIndex={-1}
        className={cn(
          "modal-entrada relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-popover text-foreground shadow-2xl shadow-black/80",
          "sm:rounded-xl motion-reduce:animate-none",
          "focus-visible:outline-none"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 id={`${idBase}-titulo`} className="text-sm font-semibold text-foreground">
              Adicionar item
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Catálogo da mochila. Armas podem entrar também como ataque em Combate.
            </p>
          </div>
          <Botao
            variante="fantasma"
            tamanho="sm"
            onClick={fechar}
            aria-label="Fechar catálogo de itens"
            className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <div className="border-b border-border px-4 sm:px-5">
          <div role="tablist" aria-label="Tipo de item" className="flex gap-1 overflow-x-auto">
            {TIPOS_ITEM.map((tipo) => {
              const ativo = tipo === tipoItem;
              return (
                <button
                  key={tipo}
                  role="tab"
                  type="button"
                  aria-selected={ativo}
                  aria-controls={`${idBase}-painel`}
                  onClick={() => {
                    setTipoItem(tipo);
                    setProficiencia(null);
                    setTipoAtaque(null);
                    setEmpunhadura(null);
                    setCategoria(null);
                    setAviso(null);
                  }}
                  className={cn(
                    "-mb-px min-h-11 shrink-0 border-b-2 px-2.5 text-xs font-medium sm:min-h-9",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    ativo
                      ? "border-accent text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {ROTULOS_TIPO_ITEM_PLURAL[tipo]}
                  <span className="ml-1 tabular-nums text-[10px] text-muted-foreground">
                    {contagem[tipo]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Buscar item ou arma..."
              aria-label="Buscar no catálogo de itens"
              autoComplete="off"
              data-foco-inicial=""
              className={cn(
                "w-full rounded-lg border border-border bg-input/70 py-2 pl-8 pr-3 text-sm text-foreground",
                "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2",
                "focus-visible:ring-ring focus-visible:border-accent"
              )}
            />
          </div>

          {ehAbaArmas ? (
            <button
              type="button"
              onClick={() => setFiltrosAbertos((atual) => !atual)}
              aria-expanded={filtrosAbertos}
              aria-controls={`${idBase}-filtros`}
              className={cn(
                "flex min-h-11 w-full items-center justify-between rounded-lg border border-border px-2.5",
                "text-[11px] font-medium text-muted-foreground sm:hidden",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
                Filtros
                {filtrosAtivos > 0 ? (
                  <Badge variante="destaque" className="ml-1">
                    {filtrosAtivos}
                  </Badge>
                ) : null}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn("h-3.5 w-3.5 transition-transform", filtrosAbertos && "rotate-180")}
              />
            </button>
          ) : null}

          {ehAbaArmas ? (
            <div
              id={`${idBase}-filtros`}
              className={cn("space-y-1.5", filtrosAbertos ? "block" : "hidden sm:block")}
            >
              <GrupoFiltro rotulo="Proficiência">
                <ChipFiltro
                  ativo={proficiencia === null}
                  rotulo="Todas"
                  onClick={() => setProficiencia(null)}
                />
                {PROFICIENCIAS_ARMA.map((valor) => (
                  <ChipFiltro
                    key={valor}
                    ativo={proficiencia === valor}
                    rotulo={ROTULOS_PROFICIENCIA_ARMA[valor]}
                    onClick={() => setProficiencia(proficiencia === valor ? null : valor)}
                  />
                ))}
              </GrupoFiltro>

              <GrupoFiltro rotulo="Tipo">
                <ChipFiltro ativo={tipoAtaque === null} rotulo="Todos" onClick={() => setTipoAtaque(null)} />
                <ChipFiltro
                  ativo={tipoAtaque === "corpo_a_corpo"}
                  rotulo="Corpo a corpo"
                  onClick={() => setTipoAtaque(tipoAtaque === "corpo_a_corpo" ? null : "corpo_a_corpo")}
                />
                {SUBTIPOS_DISTANCIA.map((valor) => (
                  <ChipFiltro
                    key={valor}
                    ativo={tipoAtaque === valor}
                    rotulo={ROTULOS_SUBTIPO_DISTANCIA[valor]}
                    onClick={() => setTipoAtaque(tipoAtaque === valor ? null : valor)}
                  />
                ))}
              </GrupoFiltro>

              <GrupoFiltro rotulo="Empunhadura">
                <ChipFiltro
                  ativo={empunhadura === null}
                  rotulo="Todas"
                  onClick={() => setEmpunhadura(null)}
                />
                {EMPUNHADURAS_ARMA.map((valor) => (
                  <ChipFiltro
                    key={valor}
                    ativo={empunhadura === valor}
                    rotulo={ROTULOS_EMPUNHADURA[valor]}
                    onClick={() => setEmpunhadura(empunhadura === valor ? null : valor)}
                  />
                ))}
              </GrupoFiltro>

              {categorias.length > 0 ? (
                <GrupoFiltro rotulo="Categoria">
                  <ChipFiltro
                    ativo={categoria === null}
                    rotulo="Todas"
                    onClick={() => setCategoria(null)}
                  />
                  {categorias.map((valor) => (
                    <ChipFiltro
                      key={valor}
                      ativo={categoria === valor}
                      rotulo={valor}
                      onClick={() => setCategoria(categoria === valor ? null : valor)}
                    />
                  ))}
                </GrupoFiltro>
              ) : null}
            </div>
          ) : null}

          {aviso ? (
            <AvisoEstado
              variante={aviso.tipo === "erro" ? "erro" : "sucesso"}
              titulo={aviso.tipo === "erro" ? "Não foi possível adicionar" : "Item adicionado"}
            >
              {aviso.texto}
            </AvisoEstado>
          ) : null}
        </div>

        <div
          id={`${idBase}-painel`}
          role="tabpanel"
          aria-label={`Itens de ${ROTULOS_TIPO_ITEM_PLURAL[tipoItem]}`}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-2 sm:px-5"
        >
          {itens.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <PackageOpen aria-hidden="true" className="h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Nenhum item cadastrado neste catálogo ainda.
              </p>
              <p className="max-w-xs text-[11px] leading-snug text-muted-foreground">
                Esta categoria ganha dados nas próximas atualizações. Enquanto isso, crie o seu — o
                tipo da aba atual já vem escolhido.
              </p>
              {somenteLeitura ? null : (
                <Botao tamanho="sm" onClick={() => onCriarNovo(tipoItem)} className="mt-1 min-h-11 sm:min-h-9">
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Criar novo item
                </Botao>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {itens.map((item) => {
                // Itens de elemento podem se repetir (amarras de Sangue e de
                // Morte, por exemplo), então continuam disponíveis para adicionar.
                const naFicha =
                  !itemPedeElemento(item.nome) &&
                  Array.from(idsNaFicha).some((id) => idPertenceAoCatalogo(id, item.id));
                const arma = ehArmaCatalogo(item) ? item.arma : null;
                const protecao = ehProtecaoCatalogo(item) ? item.protecao : null;
                const semProficiencia =
                  arma !== null && !proficiencias.temProficiencia(arma.proficiencia);

                return (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium leading-snug text-foreground">
                        <span className="min-w-0 break-words">{item.nome}</span>
                        {item.categoria.trim().length > 0 ? (
                          <Badge variante="destaque">{item.categoria}</Badge>
                        ) : null}
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {item.espacosVariavel ? "*" : item.espacos} esp.
                        </Badge>
                        {naFicha ? <Badge variante="sucesso">na ficha</Badge> : null}
                      </p>

                      {item.descricaoOficial ? (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.descricaoOficial}
                        </p>
                      ) : null}

                      <p className="text-[11px] leading-snug text-muted-foreground/80">
                        {item.descricao}
                      </p>

                      {arma ? (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {ROTULOS_PROFICIENCIA_ARMA[arma.proficiencia]}
                          </Badge>
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {`${
                              arma.tipoAtaque === "corpo_a_corpo"
                                ? "Corpo a corpo"
                                : arma.subtipoDistancia
                                  ? ROTULOS_SUBTIPO_DISTANCIA[arma.subtipoDistancia]
                                  : "À distância"
                            } · ${ROTULOS_EMPUNHADURA[arma.empunhadura]}`}
                          </Badge>
                          <Badge variante="destaque" className="whitespace-nowrap">
                            {formatarDanoArma(arma)}
                          </Badge>
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {formatarCriticoArma(arma.margemCritico, arma.multiplicadorCritico)}
                          </Badge>
                          {semProficiencia ? (
                            <Badge variante="alerta" className="whitespace-nowrap">
                              <TriangleAlert aria-hidden="true" className="mr-1 h-3 w-3" />
                              {TEXTO_PENALIDADE_SEM_PROFICIENCIA}
                            </Badge>
                          ) : null}
                        </div>
                      ) : null}

                      {protecao ? (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {ROTULOS_TIPO_PROTECAO[protecao.tipo]}
                          </Badge>
                          <Badge variante="destaque" className="whitespace-nowrap">
                            {`Defesa +${protecao.defesa}`}
                          </Badge>
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {`Cat. ${item.categoria}`}
                          </Badge>
                          {protecao.rd > 0 ? (
                            <Badge variante="neutro" className="whitespace-nowrap">
                              {`RD ${protecao.rd}`}
                            </Badge>
                          ) : null}
                          {protecao.penalidadeCarga !== 0 ? (
                            <Badge variante="alerta" className="whitespace-nowrap">
                              {`${protecao.penalidadeCarga} em perícias com carga`}
                            </Badge>
                          ) : null}
                        </div>
                      ) : null}

                      {arma && !somenteLeitura ? (
                        <label className="mt-1 flex min-h-9 items-center gap-2 text-[11px] text-foreground">
                          <input
                            type="checkbox"
                            checked={emCombate[item.id] ?? true}
                            onChange={(evento) =>
                              setEmCombate((atual) => ({
                                ...atual,
                                [item.id]: evento.target.checked,
                              }))
                            }
                            className="h-3.5 w-3.5 shrink-0 accent-accent"
                          />
                          Também adicionar em Combate
                        </label>
                      ) : null}
                    </div>

                    <Botao
                      variante={naFicha ? "fantasma" : "contorno"}
                      tamanho="sm"
                      disabled={naFicha || somenteLeitura}
                      onClick={() => adicionar(item)}
                      aria-label={naFicha ? `${item.nome} já está na mochila` : `Adicionar ${item.nome}`}
                      className="min-h-11 shrink-0 sm:min-h-9"
                    >
                      <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                      {naFicha ? "Na mochila" : "Adicionar"}
                    </Botao>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={() => onCriarNovo(tipoItem)}
            disabled={somenteLeitura}
            className={cn(
              "min-h-11 text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline sm:min-h-9",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            Não encontrou? Novo item
          </button>
          <Botao variante="contorno" tamanho="sm" onClick={fechar} className="min-h-11 sm:min-h-9">
            Fechar
          </Botao>
        </footer>
      </div>
    </div>,
    document.body
  );
}
