"use client";

/**
 * Aba de Inventário — itens, carga, patente e prestígio.
 *
 * A carga (`usado / espaços máximos`) vem de `calcularEstadoCarga` pelo motor
 * (`resumoDerivados.carga`); estados "sobrecarga" e "excedido" apenas mudam a
 * cor de alerta — nada bloqueia adicionar ou editar itens.
 *
 * Dois fluxos, como na aba de Habilidades:
 * 1. **Adicionar item** → `ModalCatalogoItens` (catálogo pronto, cinco abas);
 * 2. **Novo item** → `ModalNovoItem` (criação/edição manual, com o tipo de item
 *    escolhido primeiro e a seção completa quando é arma).
 *
 * Armas guardam as características em `item.arma` e podem gerar/atualizar o
 * card de `ficha.ataques` vinculado por `itemId`/`ataqueId`. Excluir o item
 * leva o ataque vinculado junto — o contrário (excluir o ataque em Combate)
 * não apaga a arma: o vínculo morto é ignorado.
 *
 * `espacos` aceita decimais (ex.: 0, 0.5, 1), conforme o schema 1.0.0.
 * Patente e prestígio são campos livres, sem limite por categoria.
 *
 * `somenteLeitura` esconde os dois botões, as ações de editar/excluir e travam
 * a nota da mochila (usado por fichas compartilhadas / de terceiros).
 *
 * Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useMemo, useState } from "react";
import { Backpack, Pencil, Plus, Sparkles, Trash2, TriangleAlert } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { ModalCatalogoItens } from "@/components/ficha/ModalCatalogoItens";
import { ModalNovoItem } from "@/components/ficha/ModalNovoItem";
import {
  AreaTexto,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  converterArmaParaItemEAtaque,
  ehArmaCatalogo,
  type ItemCatalogo,
  type ItemEAtaqueConvertidos,
} from "@/lib/regras/catalogoItens";
import {
  formatarCriticoArma,
  formatarDanoArma,
  obterProficienciasBase,
  ROTULOS_EMPUNHADURA,
  ROTULOS_PROFICIENCIA_ARMA,
  ROTULOS_TIPO_ITEM,
  rotuloTipoAtaqueArma,
  TEXTO_PENALIDADE_SEM_PROFICIENCIA,
  type TipoItemFicha,
} from "@/lib/regras/armas";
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
  /** Ficha somente leitura: sem adicionar, editar, excluir nem mexer na nota. */
  somenteLeitura?: boolean;
}

const ROTULO_ESTADO: Record<
  ResumoDerivados["carga"]["estado"],
  { texto: string; variante: "neutro" | "alerta" | "erro"; barra: string }
> = {
  normal: { texto: "Normal", variante: "neutro", barra: "bg-accent" },
  sobrecarga: { texto: "Sobrecarga", variante: "alerta", barra: "bg-estado-sobrecarga" },
  excedido: { texto: "Excedido", variante: "erro", barra: "bg-vital-pv" },
};

/** Insere ou substitui o item pelo id (a mesma regra do antigo formulário). */
function comItem(itens: readonly ItemInventario[], item: ItemInventario): ItemInventario[] {
  return itens.some((registro) => registro.id === item.id)
    ? itens.map((registro) => (registro.id === item.id ? item : registro))
    : [...itens, item];
}

/** Inventário com carga, categorias dinâmicas e nota livre. */
export function AbaInventario({
  ficha,
  onAtualizar,
  resumoDerivados,
  somenteLeitura = false,
}: PropsAbaInventario) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("todas");
  const [catalogoAberto, setCatalogoAberto] = useState(false);
  const [itemEmEdicao, setItemEmEdicao] = useState<ItemInventario | null>(null);
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [tipoInicial, setTipoInicial] = useState<TipoItemFicha>("geral");
  const [excluindo, setExcluindo] = useState<ItemInventario | null>(null);

  const { carga } = resumoDerivados;
  const estado = ROTULO_ESTADO[carga.estado];
  const percentual =
    carga.espacosMax > 0 ? Math.min(100, Math.max(0, (carga.usado / carga.espacosMax) * 100)) : 0;

  const proficiencias = useMemo(
    () => obterProficienciasBase(ficha.classe, ficha.habilidades),
    [ficha.classe, ficha.habilidades]
  );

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

  const idsNaFicha = useMemo(
    () => new Set(ficha.inventario.itens.map((item) => item.id)),
    [ficha.inventario.itens]
  );

  /** Grava (ou atualiza) o item e mantém o ataque vinculado em dia. */
  const aplicarItem = (resultado: ItemEAtaqueConvertidos) => {
    onAtualizar((atual) => {
      const anterior = atual.inventario.itens.find((item) => item.id === resultado.item.id);
      const vinculoAnterior = anterior?.arma?.ataqueId;
      const vinculoNovo = resultado.item.arma?.ataqueId;

      let ataques = atual.ataques;
      if (vinculoAnterior && vinculoAnterior !== vinculoNovo) {
        ataques = ataques.filter((ataque) => ataque.id !== vinculoAnterior);
      }

      if (resultado.ataque) {
        const novo = resultado.ataque;
        ataques = ataques.some((ataque) => ataque.id === novo.id)
          ? ataques.map((ataque) => (ataque.id === novo.id ? novo : ataque))
          : [...ataques, novo];
      }

      return {
        ...atual,
        ataques,
        inventario: {
          ...atual.inventario,
          itens: comItem(atual.inventario.itens, resultado.item),
        },
      };
    });
  };

  /**
   * Adiciona um item do catálogo. Devolve a mensagem de erro (ou `null`) para o
   * modal mostrar o feedback sem fechar.
   */
  const adicionarDoCatalogo = (
    item: ItemCatalogo,
    { incluirEmCombate }: { incluirEmCombate: boolean }
  ): string | null => {
    if (idsNaFicha.has(item.id)) return `"${item.nome}" já está na mochila.`;

    if (ehArmaCatalogo(item)) {
      aplicarItem(
        converterArmaParaItemEAtaque(
          {
            id: item.id,
            nome: item.nome,
            categoria: item.categoria,
            espacos: item.espacos,
            observacao: item.descricao,
            arma: item.arma,
          },
          { incluirEmCombate }
        )
      );
      return null;
    }

    aplicarItem({
      item: {
        id: item.id,
        nome: item.nome,
        espacos: item.espacos,
        categoria: item.categoria,
        observacao: item.descricao,
        tipoItem: item.tipoItem,
      },
      ataque: null,
    });
    return null;
  };

  const abrirNovo = (tipo: TipoItemFicha = "geral") => {
    setItemEmEdicao(null);
    setTipoInicial(tipo);
    setFormularioAberto(true);
  };

  const abrirEdicao = (item: ItemInventario) => {
    setItemEmEdicao(item);
    setTipoInicial(item.tipoItem ?? "geral");
    setFormularioAberto(true);
  };

  const excluir = (item: ItemInventario) => {
    onAtualizar((atual) => ({
      ...atual,
      inventario: {
        ...atual.inventario,
        itens: atual.inventario.itens.filter((registro) => registro.id !== item.id),
      },
      // O ataque vinculado não fica órfão na aba Combate.
      ataques: item.arma?.ataqueId
        ? atual.ataques.filter((ataque) => ataque.id !== item.arma?.ataqueId)
        : atual.ataques,
    }));
  };

  const adicionarExemplo = () => {
    const exemplo: ItemInventario = {
      id: gerarIdentificadorUnico(),
      nome: "Item Exemplo (fictício)",
      espacos: 0.5,
      categoria: "Exemplo",
      observacao: "Item genérico para testar a carga — edite ou exclua à vontade.",
      tipoItem: "geral",
    };
    onAtualizar((atual) => ({
      ...atual,
      inventario: { ...atual.inventario, itens: [...atual.inventario.itens, exemplo] },
    }));
  };

  return (
    <Cartao
      titulo={`Inventário (${ficha.inventario.itens.length})`}
      espacamento="compacto"
      acoes={
        somenteLeitura ? (
          <Badge variante="neutro">Somente leitura</Badge>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <Botao
              variante="contorno"
              tamanho="sm"
              onClick={() => abrirNovo("geral")}
              className="min-h-11 sm:min-h-9"
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
              Novo item
            </Botao>
            <Botao
              tamanho="sm"
              onClick={() => setCatalogoAberto(true)}
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              Adicionar item
            </Botao>
          </div>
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

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <CampoTexto
              id={`${idBase}-patente`}
              rotulo="Patente"
              value={ficha.patente}
              disabled={somenteLeitura}
              onChange={(evento) => onAtualizar({ patente: evento.target.value })}
            />
            <CampoNumeroFicha
              id={`${idBase}-prestigio`}
              rotulo="Prestígio"
              valor={ficha.prestigio}
              minimo={0}
              maximo={9999}
              onValor={(valor) => onAtualizar({ prestigio: valor })}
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
          />
        </div>

        {ficha.inventario.itens.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-sm text-muted-foreground">Mochila vazia.</p>
            {somenteLeitura ? null : (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Botao tamanho="sm" onClick={() => setCatalogoAberto(true)}>
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Adicionar item
                </Botao>
                <Botao variante="contorno" tamanho="sm" onClick={() => abrirNovo("geral")}>
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                  Novo item
                </Botao>
                <Botao variante="fantasma" tamanho="sm" onClick={adicionarExemplo}>
                  Adicionar item de exemplo
                </Botao>
              </div>
            )}
          </div>
        ) : itens.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nenhum item corresponde aos filtros atuais.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {itens.map((item) => {
              const arma = item.arma;
              const semProficiencia =
                arma !== undefined && !proficiencias.temProficiencia(arma.proficiencia);

              return (
                <li key={item.id} className="flex flex-wrap items-start gap-2 p-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
                      <span className="truncate">{item.nome}</span>
                      <Badge variante="neutro" className="whitespace-nowrap">
                        {item.espacos} esp.
                      </Badge>
                      {item.categoria.trim().length > 0 ? (
                        <Badge variante="destaque">{item.categoria}</Badge>
                      ) : null}
                      {item.tipoItem && item.tipoItem !== "geral" ? (
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {ROTULOS_TIPO_ITEM[item.tipoItem]}
                        </Badge>
                      ) : null}
                    </p>

                    {arma ? (
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {ROTULOS_PROFICIENCIA_ARMA[arma.proficiencia]}
                        </Badge>
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {rotuloTipoAtaqueArma(arma)}
                        </Badge>
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {ROTULOS_EMPUNHADURA[arma.empunhadura]}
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
                        {arma.ataqueId ? (
                          <Badge variante="sucesso" className="whitespace-nowrap">
                            <Sparkles aria-hidden="true" className="mr-1 h-3 w-3" />
                            em Combate
                          </Badge>
                        ) : null}
                      </div>
                    ) : null}

                    {item.observacao.trim().length > 0 ? (
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        {item.observacao}
                      </p>
                    ) : null}
                  </div>

                  {somenteLeitura ? null : (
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
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <AreaTexto
          id={`${idBase}-nota`}
          rotulo="Nota da mochila (opcional)"
          linhas={3}
          placeholder="Onde cada coisa está, o que ficou na base…"
          value={ficha.inventario.nota}
          disabled={somenteLeitura}
          onChange={(evento) =>
            onAtualizar((atual) => ({
              ...atual,
              inventario: { ...atual.inventario, nota: evento.target.value },
            }))
          }
        />
      </div>

      {somenteLeitura ? null : (
        <>
          <ModalCatalogoItens
            aberto={catalogoAberto}
            ficha={ficha}
            idsNaFicha={idsNaFicha}
            onFechar={() => setCatalogoAberto(false)}
            onAdicionar={adicionarDoCatalogo}
            onCriarNovo={(tipo) => {
              setCatalogoAberto(false);
              abrirNovo(tipo);
            }}
          />

          <ModalNovoItem
            aberto={formularioAberto}
            ficha={ficha}
            item={itemEmEdicao}
            tipoInicial={tipoInicial}
            onFechar={() => setFormularioAberto(false)}
            onSalvar={(resultado) => {
              aplicarItem(resultado);
              setFormularioAberto(false);
              setItemEmEdicao(null);
            }}
          />
        </>
      )}

      <ModalConfirmacao
        idBase={`${idBase}-excluir-item`}
        aberto={excluindo !== null}
        titulo="Excluir item"
        descricao={
          excluindo
            ? `O item "${excluindo.nome}" será removido do inventário.${
                excluindo.arma?.ataqueId
                  ? " O ataque vinculado a ele também sai da aba Combate."
                  : ""
              }`
            : ""
        }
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
