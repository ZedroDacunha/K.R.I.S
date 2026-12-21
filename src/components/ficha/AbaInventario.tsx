"use client";

/**
 * Aba de Inventário — itens, carga, patente e prestígio.
 *
 * A carga (`usado / espaços máximos`) vem de `calcularEstadoCarga` pelo motor
 * (`resumoDerivados.carga`); estados "sobrecarga" e "excedido" apenas mudam a
 * cor de alerta — nada bloqueia adicionar ou editar itens.
 *
 * `espacos` aceita decimais (ex.: 0, 0.5, 1), conforme o schema 1.0.0.
 * Patente e prestígio são campos livres, sem limite por categoria.
 *
 * Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useState } from "react";
import { Backpack, Pencil, Plus, Trash2, X } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CLASSES_CAMPO,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import type { ResumoDerivados } from "@/lib/regras/motor";
import { normalizarTexto } from "@/lib/utils/texto";
import type { Ficha, ItemInventario } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

export interface PropsAbaInventario {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  /** Derivados do motor (carga atual). */
  resumoDerivados: ResumoDerivados;
  regrasOpcionais?: RegrasOpcionais;
}

interface RascunhoItem {
  id: string | null;
  nome: string;
  /** Texto para aceitar "0,5" e digitação parcial. */
  espacos: string;
  categoria: string;
  observacao: string;
}

const ROTULO_ESTADO: Record<
  ResumoDerivados["carga"]["estado"],
  { texto: string; variante: "neutro" | "alerta" | "erro"; barra: string }
> = {
  normal: { texto: "Normal", variante: "neutro", barra: "bg-accent" },
  sobrecarga: { texto: "Sobrecarga", variante: "alerta", barra: "bg-estado-sobrecarga" },
  excedido: { texto: "Excedido", variante: "erro", barra: "bg-vital-pv" },
};

function rascunhoVazio(): RascunhoItem {
  return { id: null, nome: "", espacos: "1", categoria: "", observacao: "" };
}

/** Converte o texto digitado em `espacos` (aceita vírgula e ponto). */
function converterEspacos(texto: string): number | null {
  const normalizado = texto.trim().replace(",", ".");
  if (normalizado.length === 0) return null;
  const numero = Number(normalizado);
  if (!Number.isFinite(numero) || numero < 0) return null;
  return Math.round(numero * 1000) / 1000;
}

/** Campo decimal de espaços (0, 0.5, 1, 1.5…). */
function CampoEspacos({
  id,
  valor,
  onValor,
  erro,
}: {
  id: string;
  valor: number;
  onValor: (valor: number) => void;
  erro?: string | null;
}) {
  const [texto, setTexto] = useState(String(valor));

  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
      >
        Espaços
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={0.5}
        min={0}
        value={texto}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : `${id}-dica`}
        onChange={(evento) => {
          setTexto(evento.target.value);
          const convertido = converterEspacos(evento.target.value);
          if (convertido !== null) onValor(convertido);
        }}
        onBlur={() => setTexto(String(valor))}
        className={cn(
          CLASSES_CAMPO,
          "tabular-nums",
          erro && "border-vital-pv/60 focus-visible:ring-vital-pv"
        )}
      />
      {erro ? (
        <p id={`${id}-erro`} className="text-[11px] text-vital-pv">
          {erro}
        </p>
      ) : (
        <p id={`${id}-dica`} className="text-[11px] leading-snug text-muted-foreground">
          Aceita 0, 0.5, 1… (até 3 casas).
        </p>
      )}
    </div>
  );
}

/** Inventário com carga, categorias dinâmicas e nota livre. */
export function AbaInventario({ ficha, onAtualizar, resumoDerivados, regrasOpcionais }: PropsAbaInventario) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("todas");
  const [rascunho, setRascunho] = useState<RascunhoItem | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<ItemInventario | null>(null);

  const { carga } = resumoDerivados;
  const estado = ROTULO_ESTADO[carga.estado];
  const percentual =
    carga.espacosMax > 0 ? Math.min(100, Math.max(0, (carga.usado / carga.espacosMax) * 100)) : 0;

  const categorias = Array.from(
    new Set(
      ficha.inventario.itens
        .map((item) => item.categoria.trim())
        .filter((categoria) => categoria.length > 0)
    )
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  const termo = normalizarTexto(busca);
  const itens = ficha.inventario.itens.filter((item) => {
    if (filtroCategoria !== "todas" && item.categoria.trim() !== filtroCategoria) return false;
    if (termo.length === 0) return true;
    return normalizarTexto(item.nome).includes(termo);
  });

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErro(null);
  };

  const abrirEdicao = (item: ItemInventario) => {
    setRascunho({
      id: item.id,
      nome: item.nome,
      espacos: String(item.espacos),
      categoria: item.categoria,
      observacao: item.observacao,
    });
    setErro(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome do item.");
      return;
    }

    const espacos = converterEspacos(rascunho.espacos);
    if (espacos === null) {
      setErro("Os espaços devem ser um número maior ou igual a 0 (ex.: 0, 0.5, 1).");
      return;
    }

    const item: ItemInventario = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      espacos,
      categoria: rascunho.categoria,
      observacao: rascunho.observacao,
    };

    onAtualizar((atual) => {
      const existe = atual.inventario.itens.some((registro) => registro.id === item.id);
      return {
        ...atual,
        inventario: {
          ...atual.inventario,
          itens: existe
            ? atual.inventario.itens.map((registro) =>
                registro.id === item.id ? item : registro
              )
            : [...atual.inventario.itens, item],
        },
      };
    });

    setRascunho(null);
    setErro(null);
  };

  const excluir = (item: ItemInventario) => {
    onAtualizar((atual) => ({
      ...atual,
      inventario: {
        ...atual.inventario,
        itens: atual.inventario.itens.filter((registro) => registro.id !== item.id),
      },
    }));
  };

  const adicionarExemplo = () => {
    const exemplo: ItemInventario = {
      id: gerarIdentificadorUnico(),
      nome: "Item Exemplo (fictício)",
      espacos: 0.5,
      categoria: "Exemplo",
      observacao: "Item genérico para testar a carga — edite ou exclua à vontade.",
    };
    onAtualizar((atual) => ({
      ...atual,
      inventario: { ...atual.inventario, itens: [...atual.inventario.itens, exemplo] },
    }));
  };

  return (
    <Cartao
      titulo={`Inventário (${ficha.inventario.itens.length})`}
      descricao="Carga apenas informativa: nada é bloqueado, mesmo em sobrecarga."
      espacamento="compacto"
      acoes={
        rascunho ? (
          <Botao variante="fantasma" tamanho="sm" onClick={() => setRascunho(null)}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Fechar formulário
          </Botao>
        ) : (
          <Botao tamanho="sm" onClick={abrirNovo}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Novo item
          </Botao>
        )
      }
    >
      <div className="space-y-3">
        {/* Resumo de carga */}
        <section
          aria-label="Carga do inventário"
          className="space-y-2 rounded-lg border border-border bg-background p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Backpack aria-hidden="true" className="h-3.5 w-3.5" />
              Carga
            </p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {carga.usado} / {carga.espacosMax} espaços
              <Badge variante={estado.variante} className="ml-2">
                {estado.texto}
              </Badge>
            </p>
          </div>

          <div
            role="progressbar"
            aria-label={`Carga: ${carga.usado} de ${carga.espacosMax} espaços (${estado.texto})`}
            aria-valuemin={0}
            aria-valuemax={carga.espacosMax}
            aria-valuenow={Math.min(carga.usado, carga.espacosMax)}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn("h-full rounded-full transition-all", estado.barra)}
              style={{ width: `${percentual}%` }}
            />
          </div>

          {regrasOpcionais?.ignorarAlertasSobrecarga ? (
            <p className="text-[11px] leading-snug text-muted-foreground">Alertas de sobrecarga desativados por regra opcional.</p>
          ) : null}

          {carga.estado !== "normal" ? (
            <p
              className={cn(
                "text-[11px] leading-snug",
                carga.estado === "excedido" ? "text-vital-pv" : "text-estado-sobrecarga"
              )}
            >
              {carga.estado === "excedido"
                ? "Carga excedida: acima do dobro dos espaços. Continuar registrando é permitido."
                : "Sobrecarga: passou dos espaços máximos, dentro do dobro. Continuar registrando é permitido."}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <CampoTexto
              id={`${idBase}-patente`}
              rotulo="Patente"
              value={ficha.patente}
              onChange={(evento) => onAtualizar({ patente: evento.target.value })}
              dica="Campo livre, sem bloqueio por categoria."
            />
            <CampoNumeroFicha
              id={`${idBase}-prestigio`}
              rotulo="Prestígio"
              valor={ficha.prestigio}
              minimo={0}
              maximo={9999}
              onValor={(valor) => onAtualizar({ prestigio: valor })}
              dica="Inteiro ≥ 0, exibição livre."
            />
          </div>
        </section>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <CampoTexto
            id={`${idBase}-busca`}
            rotulo="Buscar item"
            placeholder="Nome do item"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            autoComplete="off"
          />
          <SelectCampo
            id={`${idBase}-filtro-categoria`}
            rotulo="Categoria"
            value={filtroCategoria}
            onChange={(evento) => setFiltroCategoria(evento.target.value)}
            opcoes={[
              { valor: "todas", rotulo: "Todas" },
              ...categorias.map((categoria) => ({ valor: categoria, rotulo: categoria })),
            ]}
            dica="As categorias vêm dos itens que você cadastrou."
          />
        </div>

        {erro ? (
          <AvisoEstado variante="erro" titulo="Verifique os dados">
            {erro}
          </AvisoEstado>
        ) : null}

        {rascunho ? (
          <form
            onSubmit={(evento) => {
              evento.preventDefault();
              salvar();
            }}
            className="space-y-3 rounded-lg border border-border bg-background p-3"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {rascunho.id ? "Editar item" : "Novo item"}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoTexto
                id={`${idBase}-nome`}
                rotulo="Nome do item"
                obrigatorio
                placeholder="Texto livre"
                value={rascunho.nome}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, nome: evento.target.value } : atual
                  )
                }
              />
              <CampoEspacos
                id={`${idBase}-espacos`}
                valor={converterEspacos(rascunho.espacos) ?? 0}
                onValor={(valor) =>
                  setRascunho((atual) => (atual ? { ...atual, espacos: String(valor) } : atual))
                }
              />
              <CampoTexto
                id={`${idBase}-categoria`}
                rotulo="Categoria (opcional)"
                placeholder="Ex.: geral, ferramentas…"
                value={rascunho.categoria}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, categoria: evento.target.value } : atual
                  )
                }
              />
              <CampoTexto
                id={`${idBase}-observacao`}
                rotulo="Observação (opcional)"
                placeholder="Anotações suas"
                value={rascunho.observacao}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, observacao: evento.target.value } : atual
                  )
                }
              />
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Botao variante="contorno" tamanho="sm" onClick={() => setRascunho(null)}>
                Cancelar
              </Botao>
              <Botao type="submit" tamanho="sm">
                {rascunho.id ? "Salvar alterações" : "Adicionar item"}
              </Botao>
            </div>
          </form>
        ) : null}

        {ficha.inventario.itens.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Mochila vazia. Adicione os itens que você carrega — nada de equipamento pronto.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Botao tamanho="sm" onClick={abrirNovo}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Novo item
              </Botao>
              <Botao variante="contorno" tamanho="sm" onClick={adicionarExemplo}>
                Adicionar item de exemplo
              </Botao>
            </div>
          </div>
        ) : itens.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nenhum item corresponde aos filtros atuais.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {itens.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start gap-2 p-2.5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
                    <span className="truncate">{item.nome}</span>
                    <Badge variante="neutro">{item.espacos} esp.</Badge>
                    {item.categoria.trim().length > 0 ? (
                      <Badge variante="destaque">{item.categoria}</Badge>
                    ) : null}
                  </p>
                  {item.observacao.trim().length > 0 ? (
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                      {item.observacao}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Botao
                    variante="fantasma"
                    tamanho="sm"
                    onClick={() => abrirEdicao(item)}
                    aria-label={`Editar ${item.nome}`}
                  >
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                  </Botao>
                  <Botao
                    variante="fantasma"
                    tamanho="sm"
                    onClick={() => setExcluindo(item)}
                    aria-label={`Excluir ${item.nome}`}
                  >
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  </Botao>
                </div>
              </li>
            ))}
          </ul>
        )}

        <AreaTexto
          id={`${idBase}-nota`}
          rotulo="Nota da mochila (opcional)"
          linhas={3}
          placeholder="Onde cada coisa está, o que ficou na base…"
          value={ficha.inventario.nota}
          onChange={(evento) =>
            onAtualizar((atual) => ({
              ...atual,
              inventario: { ...atual.inventario, nota: evento.target.value },
            }))
          }
        />
      </div>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-item`}
        aberto={excluindo !== null}
        titulo="Excluir item"
        descricao={excluindo ? `O item "${excluindo.nome}" será removido do inventário.` : ""}
        rotuloConfirmar="Excluir"
        varianteConfirmar="perigo"
        onConfirmar={() => {
          if (excluindo) excluir(excluindo);
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />
    </Cartao>
  );
}
