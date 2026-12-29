"use client";

/**
 * Catálogo de Rituais prontos em modal.
 *
 * Mesmo padrão de `ModalCatalogoHabilidades` e `ModalNovoRitual`: portal para o
 * `body`, fundo opaco (`bg-popover`), `z-[120]`, `print:hidden`, Escape/clique
 * no fundo, foco inicial na busca e `prefers-reduced-motion` respeitado.
 *
 * Adicionar é sempre permitido — inclusive readicionar o mesmo `catalogoId` e
 * adicionar entradas ainda incompletas. O vínculo fica gravado em
 * `ritual.catalogoId` para atualizações futuras.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Plus, Search, X } from "lucide-react";

import { SimboloRitual } from "@/components/ficha/SimboloRitual";
import { usarModalFixo } from "@/components/ficha/modalFixo";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  cn,
} from "@/components/ui/controles";
import {
  CATALOGO_RITUAIS,
  filtrarCatalogoRituais,
  obterRitualCatalogoPorId,
  ritualCatalogoEstaCompleto,
} from "@/lib/dados/catalogoRituais";
import type { RitualCatalogo } from "@/lib/dados/catalogoRituais";
import {
  ALCANCES_RITUAL,
  CIRCULOS_RITUAL,
  CUSTO_PE_POR_CIRCULO,
  DURACOES_RITUAL,
  EFEITOS_RESISTENCIA,
  ELEMENTOS_RITUAL,
  EXECUCOES_RITUAL,
  FORMATOS_AREA,
  PERICIAS_RESISTENCIA,
  TIPOS_EFEITO_RITUAL,
  rotuloElementoRitual,
  tokenElementoRitual,
} from "@/lib/dados/rituais";
import type {
  CirculoRitual,
  ElementoRitual,
  OrigemAprendizadoRitual,
} from "@/lib/dados/rituais";
import { contarRituaisPorOrigem } from "@/lib/regras/rituais";
import type { Ficha } from "@/schemas/ficha";

export interface PropsModalCatalogoRituais {
  aberto: boolean;
  ficha: Ficha;
  onFechar: () => void;
  onAdicionar: (item: RitualCatalogo, origem: OrigemAprendizadoRitual) => void;
}

type FiltroCirculo = "todos" | CirculoRitual;
type FiltroElemento = "todos" | ElementoRitual;

const ORIGENS: ReadonlyArray<{ chave: OrigemAprendizadoRitual; rotulo: string }> = [
  { chave: "classe", rotulo: "Classe" },
  { chave: "aprender_ritual", rotulo: "Aprender Ritual" },
  { chave: "outro", rotulo: "Outro" },
];

/** Contagem por círculo para as pills do topo. */
function contarPorCirculo(): Record<CirculoRitual, number> {
  const contagem: Record<CirculoRitual, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const ritual of CATALOGO_RITUAIS) contagem[ritual.circulo] += 1;
  return contagem;
}

function rotuloOuChave(
  lista: readonly { chave: string; rotulo: string }[],
  chave: string | undefined
): string {
  if (!chave) return "Não preenchido";
  return lista.find((item) => item.chave === chave)?.rotulo ?? chave;
}

/** Modal do catálogo de rituais prontos. */
export function ModalCatalogoRituais({
  aberto,
  ficha,
  onFechar,
  onAdicionar,
}: PropsModalCatalogoRituais) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado, fechar } = usarModalFixo({ aberto, onFechar, caixaRef });

  const [busca, setBusca] = useState("");
  const [filtroCirculo, setFiltroCirculo] = useState<FiltroCirculo>("todos");
  const [filtroElemento, setFiltroElemento] = useState<FiltroElemento>("todos");
  const [expandidos, setExpandidos] = useState<ReadonlySet<string>>(new Set());
  const [ultimoAdicionado, setUltimoAdicionado] = useState<{
    id: string;
    origem: OrigemAprendizadoRitual;
  } | null>(null);
  const [origem, setOrigem] = useState<OrigemAprendizadoRitual>(
    ficha.classe === "ocultista" ? "classe" : "aprender_ritual"
  );

  const contagensCirculo = useMemo(contarPorCirculo, []);
  const contagemOrigem = contarRituaisPorOrigem(ficha.rituais, ficha.atributos.int);
  const limiteAprenderAtingido =
    contagemOrigem.aprenderRitual >= contagemOrigem.limiteAprenderRitual;

  const catalogoIdsNaFicha = useMemo(
    () =>
      new Set(
        ficha.rituais
          .map((ritual) => ritual.catalogoId)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      ),
    [ficha.rituais]
  );

  // Reabrir sempre limpa filtros, seleção e feedback local.
  useEffect(() => {
    if (!aberto) return;
    setBusca("");
    setFiltroCirculo("todos");
    setFiltroElemento("todos");
    setExpandidos(new Set());
    setUltimoAdicionado(null);
    setOrigem(ficha.classe === "ocultista" ? "classe" : "aprender_ritual");
  }, [aberto, ficha.classe]);

  const filtrados = useMemo(
    () =>
      filtrarCatalogoRituais({
        elemento: filtroElemento,
        circulo: filtroCirculo,
        busca,
      }),
    [filtroElemento, filtroCirculo, busca]
  );

  const alternarExpandido = (id: string) => {
    setExpandidos((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      return proximo;
    });
  };

  const adicionar = (item: RitualCatalogo) => {
    onAdicionar(item, origem);
    setUltimoAdicionado({ id: item.id, origem });
  };

  const rotuloOrigem = (chave: OrigemAprendizadoRitual) =>
    chave === "classe"
      ? "ritual de classe"
      : chave === "aprender_ritual"
        ? "Aprender Ritual"
        : "outro";

  if (!montado || !aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center print:hidden sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar catálogo de rituais"
        onClick={fechar}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        tabIndex={-1}
        className={cn(
          "modal-entrada relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-popover text-foreground shadow-2xl shadow-black/80 sm:rounded-2xl",
          "motion-reduce:animate-none"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 id={`${idBase}-titulo`} className="flex items-center gap-2 text-sm font-semibold">
              <Search aria-hidden="true" className="h-4 w-4 text-accent" />
              Catálogo de rituais
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              {CATALOGO_RITUAIS.length} entradas do 1º ao 4º círculo. Entradas marcadas como
              Resumo podem ser adicionadas e completadas depois.
            </p>
          </div>
          <Botao variante="fantasma" tamanho="sm" onClick={fechar} aria-label="Fechar">
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <div className="space-y-2 border-b border-border px-4 py-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <CampoTexto
              id={`${idBase}-busca`}
              rotulo="Buscar"
              placeholder="Nome, efeito ou trilha"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              autoComplete="off"
              data-foco-inicial="true"
              className="min-h-11"
            />
            <div className="space-y-1">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Origem do aprendizado
              </p>
              <div className="flex flex-wrap gap-1">
                {ORIGENS.map((opcao) => (
                  <button
                    key={opcao.chave}
                    type="button"
                    onClick={() => setOrigem(opcao.chave)}
                    aria-pressed={origem === opcao.chave}
                    className={cn(
                      "min-h-11 rounded-md border px-2.5 text-[11px] font-medium transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      origem === opcao.chave
                        ? "border-accent/60 bg-accent/10 text-accent"
                        : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opcao.rotulo}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div
              role="group"
              aria-labelledby={`${idBase}-filtro-circulo`}
              className="min-w-0 space-y-1"
            >
              <p
                id={`${idBase}-filtro-circulo`}
                className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
              >
                Círculo
              </p>
              <div className="flex flex-wrap gap-1">
                {(["todos", ...CIRCULOS_RITUAL] as const).map((circulo) => {
                  const chave = circulo === "todos" ? "todos" : (circulo as CirculoRitual);
                  const quantidade =
                    chave === "todos" ? CATALOGO_RITUAIS.length : contagensCirculo[chave];
                  return (
                    <button
                      key={String(chave)}
                      type="button"
                      onClick={() => setFiltroCirculo(chave)}
                      aria-pressed={filtroCirculo === chave}
                      className={cn(
                        "min-h-11 rounded-full border px-2.5 text-[11px] font-medium transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        filtroCirculo === chave
                          ? "border-accent/60 bg-accent/10 text-accent"
                          : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {chave === "todos" ? "Todos" : `${chave}º`}{" "}
                      <span className="tabular-nums opacity-70">({quantidade})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="group"
              aria-labelledby={`${idBase}-filtro-elemento`}
              className="min-w-0 space-y-1"
            >
              <p
                id={`${idBase}-filtro-elemento`}
                className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
              >
                Elemento
              </p>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setFiltroElemento("todos")}
                  aria-pressed={filtroElemento === "todos"}
                  className={cn(
                    "min-h-11 rounded-full border px-2.5 text-[11px] font-medium transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    filtroElemento === "todos"
                      ? "border-accent/60 bg-accent/10 text-accent"
                      : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                  )}
                >
                  Todos
                </button>
                {ELEMENTOS_RITUAL.map((elemento) => (
                  <button
                    key={elemento.chave}
                    type="button"
                    onClick={() => setFiltroElemento(elemento.chave)}
                    aria-pressed={filtroElemento === elemento.chave}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      filtroElemento === elemento.chave
                        ? "bg-background/70"
                        : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                    )}
                    style={
                      filtroElemento === elemento.chave
                        ? {
                            borderColor: `hsl(var(${elemento.token}) / .6)`,
                            color: `hsl(var(${elemento.token}))`,
                          }
                        : undefined
                    }
                  >
                    <SimboloRitual elemento={elemento.chave} className="h-4 w-4" />
                    {elemento.rotulo}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {origem === "aprender_ritual" && limiteAprenderAtingido ? (
            <AvisoEstado variante="alerta" titulo="Vagas de Aprender Ritual no limite">
              A ficha está com {contagemOrigem.aprenderRitual} /{" "}
              {contagemOrigem.limiteAprenderRitual} (Intelecto). Você ainda pode adicionar; o
              contador ficará acima do limite até reorganizar os rituais.
            </AvisoEstado>
          ) : null}

          {ultimoAdicionado ? (
            <AvisoEstado variante="sucesso" titulo="Ritual adicionado">
              &quot;{obterRitualCatalogoPorId(ultimoAdicionado.id)?.nome ?? "Ritual"}&quot; entrou
              na ficha como {rotuloOrigem(ultimoAdicionado.origem)}. Você pode adicionar mais.
            </AvisoEstado>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {filtrados.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
              Nenhum ritual corresponde aos filtros atuais.
            </p>
          ) : (
            <ul className="space-y-2">
              {filtrados.map((item) => {
                const completo = ritualCatalogoEstaCompleto(item);
                const naFicha = catalogoIdsNaFicha.has(item.id);
                const expandido = expandidos.has(item.id);
                const temDetalhes = Boolean(
                  item.requisitoTrilha ||
                    item.referencia ||
                    item.descricao ||
                    item.execucao ||
                    item.alcance ||
                    item.tipoEfeito ||
                    item.formatoArea ||
                    item.alvoAreaEfeito ||
                    item.duracaoTipo ||
                    item.duracaoDetalhe ||
                    item.resistencia ||
                    item.discente ||
                    item.verdadeira ||
                    item.expressaoDano
                );

                return (
                  <li
                    key={item.id}
                    className={cn(
                      "rounded-lg border border-border bg-background/45 p-2.5",
                      temDetalhes && "cursor-pointer"
                    )}
                    onClick={(evento) => {
                      if (!temDetalhes) return;
                      if ((evento.target as HTMLElement).closest("button")) return;
                      alternarExpandido(item.id);
                    }}
                    style={{ borderLeftColor: `hsl(var(${tokenElementoRitual(item.elemento)}))`, borderLeftWidth: 3 }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SimboloRitual
                        simbolo={item.simbolo}
                        elemento={item.elemento}
                        className="h-5 w-5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {item.nome}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span
                            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                            style={{
                              borderColor: `hsl(var(${tokenElementoRitual(item.elemento)}) / .45)`,
                              color: `hsl(var(${tokenElementoRitual(item.elemento)}))`,
                            }}
                          >
                            {rotuloElementoRitual(item.elemento)}
                          </span>
                          <Badge variante="neutro">
                            {item.circulo}º círc. · {CUSTO_PE_POR_CIRCULO[item.circulo]} PE
                          </Badge>
                          {!completo ? <Badge variante="neutro">Resumo</Badge> : null}
                          {item.requisitoTrilha ? (
                            <Badge variante="alerta">Trilha</Badge>
                          ) : null}
                          {ultimoAdicionado?.id === item.id ? (
                            <Badge variante="sucesso">Adicionado</Badge>
                          ) : naFicha ? (
                            <Badge variante="sucesso">Na ficha</Badge>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Botao
                          tamanho="sm"
                          className="min-h-11"
                          onClick={() => adicionar(item)}
                          aria-label={`Adicionar ${item.nome}`}
                        >
                          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                          Adicionar
                        </Botao>
                        {temDetalhes ? (
                          <button
                            type="button"
                            onClick={() => alternarExpandido(item.id)}
                            aria-expanded={expandido}
                            aria-label={`Detalhes de ${item.nome}`}
                            className="btn-tatil inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ChevronDown
                              aria-hidden="true"
                              className={cn("h-4 w-4", expandido && "rotate-180")}
                            />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {item.resumo}
                    </p>

                    {temDetalhes ? (
                      <div className="acordeao" data-aberto={expandido}>
                        <div className="acordeao-conteudo">
                          <div className="mt-2 space-y-1.5 rounded-md border border-border bg-card/50 p-2 text-[11px] text-muted-foreground">
                            {item.descricao ? (
                              <p className="whitespace-pre-line leading-relaxed">
                                {item.descricao}
                              </p>
                            ) : null}
                            {item.requisitoTrilha ? (
                              <p>
                                <strong className="text-foreground">Trilha exigida:</strong>{" "}
                                {item.requisitoTrilha}
                              </p>
                            ) : null}
                            <p>
                              <strong className="text-foreground">Execução:</strong>{" "}
                              {rotuloOuChave(EXECUCOES_RITUAL, item.execucao)} ·{" "}
                              <strong className="text-foreground">Alcance:</strong>{" "}
                              {rotuloOuChave(ALCANCES_RITUAL, item.alcance)} ·{" "}
                              <strong className="text-foreground">Duração:</strong>{" "}
                              {rotuloOuChave(DURACOES_RITUAL, item.duracaoTipo)}
                              {item.duracaoDetalhe ? ` (${item.duracaoDetalhe})` : ""}
                            </p>
                            <p>
                              <strong className="text-foreground">Tipo de efeito:</strong>{" "}
                              {rotuloOuChave(TIPOS_EFEITO_RITUAL, item.tipoEfeito)}
                              {item.formatoArea
                                ? ` · ${rotuloOuChave(FORMATOS_AREA, item.formatoArea)}`
                                : ""}
                              {item.alvoAreaEfeito ? ` · ${item.alvoAreaEfeito}` : ""}
                            </p>
                            <p>
                              <strong className="text-foreground">Resistência:</strong>{" "}
                              {item.resistencia
                                ? `${rotuloOuChave(PERICIAS_RESISTENCIA, item.resistencia)}${item.efeitoResistencia ? ` (${rotuloOuChave(EFEITOS_RESISTENCIA, item.efeitoResistencia)})` : ""}`
                                : "Sem teste"}
                              {item.referencia ? ` · ${item.referencia}` : ""}
                            </p>
                            {item.discente ? (
                              <p>
                                <strong className="text-foreground">
                                  Discente (+{item.discente.custoExtraPe} PE):
                                </strong>{" "}
                                {item.discente.descricao}
                              </p>
                            ) : null}
                            {item.verdadeira ? (
                              <p>
                                <strong className="text-foreground">
                                  Verdadeira (+{item.verdadeira.custoExtraPe} PE):
                                </strong>{" "}
                                {item.verdadeira.descricao}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
          <span>
            {filtrados.length} de {CATALOGO_RITUAIS.length} rituais · origem{" "}
            {origem === "aprender_ritual" ? "Aprender Ritual" : origem === "classe" ? "Classe" : "Outro"}
          </span>
          <Botao variante="contorno" tamanho="sm" onClick={fechar}>
            Fechar
          </Botao>
        </footer>
      </div>
    </div>,
    document.body
  );
}
