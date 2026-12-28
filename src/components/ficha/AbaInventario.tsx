"use client";

/**
 * Aba de Inventário — itens, carga, patente e prestígio.
 *
 * A carga (`usado / espaços máximos`) vem de `calcularEstadoCarga` pelo motor
 * (`resumoDerivados.carga`); estados "sobrecarga" e "excedido" apenas mudam a
 * cor de alerta — nada bloqueia adicionar ou editar itens.
 *
 * Dois fluxos, como na aba de Habilidades:
 * 1. **Adicionar item** → `ModalCatalogoItens` (catálogo pronto, arquivo das
 *    armas da tabela 3.3 e munições);
 * 2. **Novo item** → `ModalNovoItem` (criação/edição manual, com o tipo de item
 *    escolhido primeiro e a seção completa quando é arma).
 *
 * **Cards recolhidos por padrão.** Cada item é uma linha com nome, espaços,
 * categoria e — quando é arma — o dano e o aviso de `−2d20` sem proficiência.
 * O resto (classificação, crítico, alcance, tipo de dano, vínculo com Combate,
 * regras e a observação) vive no painel que a setinha abre, animado com
 * `grid-template-rows: 0fr → 1fr` em CSS puro e desligado por completo quando o
 * card está fechado (`inert` + `aria-hidden`, para não cair no Tab oculto).
 * No `prefers-reduced-motion` a transição é desligada.
 *
 * Armas guardam as características em `item.arma` e podem gerar/atualizar o
 * card de `ficha.ataques` vinculado por `itemId`/`ataqueId`. Excluir o item
 * leva o ataque vinculado junto — o contrário (excluir o ataque em Combate)
 * não apaga a arma: o vínculo morto é ignorado.
 *
 * `espacos` aceita decimais (ex.: 0, 0.5, 1), conforme o schema 1.0.0.
 * Patente e prestígio são campos livres, sem limite por categoria.
 *
 * `somenteLeitura` esconde os dois botões e as ações de editar/excluir e trava
 * a nota da mochila — **a setinha continua funcionando** (fichas
 * compartilhadas / de terceiros).
 *
 * Apenas tokens CSS; sem radix/shadcn e sem dependência nova.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import {
  Backpack,
  ChevronDown,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Sword,
  Trash2,
  TriangleAlert,
} from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { ModalCatalogoItens } from "@/components/ficha/ModalCatalogoItens";
import { ModalNovoItem } from "@/components/ficha/ModalNovoItem";
import { ModalPatentes } from "@/components/ficha/ModalPatentes";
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
  CATALOGO_ITENS,
  converterArmaParaItemEAtaque,
  descricaoOficialDoItem,
  descricaoOficialDoItemPorNome,
  ehArmaCatalogo,
  ehProtecaoCatalogo,
  idPertenceAoCatalogo,
  proximoIdDoCatalogo,
  type ItemCatalogo,
  type ItemEAtaqueConvertidos,
} from "@/lib/regras/catalogoItens";
import {
  creditoDaPatente,
  patentePorNome,
  resumoLimitesPorCategoria,
  textoProximaPatente,
} from "@/lib/regras/patentes";
import {
  alcanceComModificacoes,
  danoComModificacoes,
  derivarArma,
  efeitosDasModificacoes,
  margemComModificacoes,
  multiplicadorComModificacoes,
} from "@/lib/regras/armasModificacoes";
import { modificacaoArma } from "@/lib/dados/armasModificacoes";
import {
  ROTULOS_MUNICAO,
  derivarMunicao,
  tipoMunicaoDoItem,
} from "@/lib/regras/municoes";
import { alternarUso, resumoDeUso, rotuloUso, type UsoItem } from "@/lib/regras/usoItens";
import {
  avisoUsoAcessorio,
  periciasDoAcessorio,
  resumoAcessorios,
} from "@/lib/regras/itensGerais";
import { ROTULOS_ACESSORIO } from "@/lib/dados/equipamentosGerais";
import { derivarAcessorio } from "@/lib/regras/acessoriosModificacoes";
import { ROTULOS_ELEMENTO, itemPedeElemento, nomeComElemento } from "@/lib/dados/elementos";
import {
  armasQueUsamMunicao,
  avisosDeMunicao,
  municaoDaArma,
  temMunicaoDaArma,
} from "@/lib/regras/municaoArma";
import { PERICIAS_POR_CHAVE, type ChavePericia } from "@/lib/dados/pericias";
import { bonusForcaCargaDaTrilha } from "@/lib/regras/trilhas";
import {
  alternarArmaFavorita,
  categoriaComFavorita,
  ehArmaFavorita,
  reducaoDaArmaFavorita,
  rotuloReducao,
} from "@/lib/regras/armaFavorita";
import {
  alternarEquipada,
  derivarItemProtecao,
  resumoProtecao,
} from "@/lib/regras/protecoes";
import { TEXTO_PENALIDADE_PROTECAO, type ModificacaoProtecaoId } from "@/lib/dados/protecoes";
import {
  formatarDanoArma,
  obterProficienciasBase,
  obterTagsRegrasArma,
  ROTULOS_EMPUNHADURA,
  ROTULOS_TIPO_ITEM,
  type DadosArma,
  type TipoItemFicha,
} from "@/lib/regras/armas";
import { formatarCritico, resumoDaArma } from "@/components/ficha/resumoArma";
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
  /** Ficha somente leitura: sem adicionar, editar ou excluir (a setinha fica). */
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

/**
 * Descrição automática de cada item do catálogo, normalizada.
 *
 * Serve só para não repetir no card o que já está nas pílulas: arma vinda do
 * catálogo chega com `observacao` igual ao resumo mecânico das colunas da
 * tabela ("Corpo a corpo · leve · dano 1d4 · crítico 20/x3…"), que é exatamente
 * o que as tags do painel mostram.
 */
const DESCRICOES_DO_CATALOGO = new Map(
  CATALOGO_ITENS.map((item) => [item.id, normalizarTexto(item.descricao)])
);


/** Rótulo curto de cada modificação de proteção (tabela 3.7). */
const ROTULOS_MODIFICACAO: Readonly<Record<ModificacaoProtecaoId, string>> = {
  antibombas: "Antibombas",
  blindada: "Blindada",
  discreta: "Discreta",
  reforcada: "Reforçada",
};

/** Síntese mecânica gerada para armas (mesmo formato de `descreverArma`). */
const SINTESE_DE_ARMA =
  /^(corpo a corpo|disparo|arma de fogo) · .* · dano .* · crítico \d+\/x\d+/;

/** `true` quando a observação é só o resumo automático dos campos da arma. */
function observacaoRepeteAsTags(item: ItemInventario): boolean {
  const texto = normalizarTexto(item.observacao);
  if (texto.length === 0) return false;

  const doCatalogo = DESCRICOES_DO_CATALOGO.get(item.id);
  if (doCatalogo !== undefined && doCatalogo === texto) return true;

  return Boolean(item.arma) && SINTESE_DE_ARMA.test(texto);
}

/** Espaços no padrão brasileiro (`1`, `0,5`). */
function formatarEspacos(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : String(valor).replace(".", ",");
}

/** Insere ou substitui o item pelo id (a mesma regra do antigo formulário). */
function comItem(itens: readonly ItemInventario[], item: ItemInventario): ItemInventario[] {
  return itens.some((registro) => registro.id === item.id)
    ? itens.map((registro) => (registro.id === item.id ? item : registro))
    : [...itens, item];
}

/** Inventário com carga, categorias dinâmicas, cards recolhíveis e nota livre. */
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
  /** Modal de patentes (Tabela 3.1 e 3.2) aberto. */
  const [patentesAberto, setPatentesAberto] = useState(false);
  /** Cards abertos, por chave do item. Começa vazio: tudo recolhido. */
  const [itensExpandidos, setItensExpandidos] = useState<Record<string, boolean>>({});

  const { carga } = resumoDerivados;
  const uso = resumoDeUso(ficha.inventario.itens);
  const acessorios = resumoAcessorios(ficha.inventario.itens);
  const capacidadeExtra = ficha.inventario.itens.reduce(
    (total, item) => total + (item.capacidadeExtra ?? 0),
    0
  );
  /**
   * A patente é escolha do jogador: a tabela só reconhece o nome escrito para
   * mostrar crédito e limites. Nada é aplicado sozinho e nenhum limite bloqueia.
   */
  // Arma favorita (trilha Aniquilador): a redução vem da trilha e do NEX.
  const reducaoFavorita = reducaoDaArmaFavorita(
    ficha.classe,
    ficha.trilhaId,
    ficha.progressao.nex
  );
  const patenteDaFicha = patentePorNome(ficha.patente);
  const limitesPorCategoria = patenteDaFicha
    ? resumoLimitesPorCategoria(ficha.inventario.itens, patenteDaFicha, {
        reducaoFavorita,
      })
    : [];
  const proximaPatenteTexto = textoProximaPatente(ficha.prestigio);
  // Técnico: Inventário Otimizado soma o Intelecto à Força na carga.
  const bonusCargaTrilha = bonusForcaCargaDaTrilha(
    ficha.classe,
    ficha.trilhaId,
    ficha.progressao.nex,
    ficha.atributos.int
  );
  const estado = ROTULO_ESTADO[carga.estado];
  const percentual =
    carga.espacosMax > 0 ? Math.min(100, Math.max(0, (carga.usado / carga.espacosMax) * 100)) : 0;

  const proficiencias = useMemo(
    () => obterProficienciasBase(ficha.classe, ficha.habilidades),
    [ficha.classe, ficha.habilidades]
  );

  /** Marca/desmarca a arma favorita (só uma por ficha). */
  const alternarFavorita = (item: ItemInventario) => {
    if (somenteLeitura || reducaoFavorita <= 0) return;
    onAtualizar((atual) => ({
      ...atual,
      inventario: {
        ...atual.inventario,
        itens: alternarArmaFavorita(atual.inventario.itens, item.id),
      },
    }));
  };

  /** Categoria como o card a mostra (arma favorita já reduzida). */
  const categoriaEfetiva = (item: ItemInventario): string =>
    categoriaComFavorita(
      item.categoria,
      reducaoFavorita,
      ehArmaFavorita(item)
    ).efetiva.trim();

  const categorias = Array.from(
    new Set(
      ficha.inventario.itens
        .map((item) => categoriaEfetiva(item))
        .filter((categoria) => categoria.length > 0)
    )
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  const termo = normalizarTexto(busca);
  const itens = ficha.inventario.itens.filter((item) => {
    if (filtroCategoria !== "todas" && categoriaEfetiva(item) !== filtroCategoria) return false;
    if (termo.length === 0) return true;
    return normalizarTexto(item.nome).includes(termo);
  });

  const idsNaFicha = useMemo(
    () => new Set(ficha.inventario.itens.map((item) => item.id)),
    [ficha.inventario.itens]
  );

  /** Chave estável do card (id do item; índice como rede de segurança). */
  const chaveDoItem = (item: ItemInventario, indice: number): string =>
    item.id && item.id.length > 0 ? item.id : `indice-${indice}`;

  const alternarItem = (chave: string) =>
    setItensExpandidos((atual) => ({ ...atual, [chave]: !atual[chave] }));

  const todosExpandidos =
    itens.length > 0 && itens.every((item, indice) => itensExpandidos[chaveDoItem(item, indice)]);

  const alternarTodos = () => {
    if (todosExpandidos) {
      setItensExpandidos({});
      return;
    }

    const todos: Record<string, boolean> = {};
    itens.forEach((item, indice) => {
      todos[chaveDoItem(item, indice)] = true;
    });
    setItensExpandidos(todos);
  };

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
    // Itens de elemento podem se repetir (uma amarra de Sangue e outra de
    // Morte): cada cópia ganha id próprio.
    const aceitaRepeticao = itemPedeElemento(item.nome);
    const jaNaMochila = ficha.inventario.itens.some((registro) =>
      idPertenceAoCatalogo(registro.id, item.id)
    );
    if (!aceitaRepeticao && jaNaMochila) {
      return `"${item.nome}" já está na mochila.`;
    }
    const idDoItem = proximoIdDoCatalogo(
      item.id,
      ficha.inventario.itens.map((registro) => registro.id)
    );

    if (ehProtecaoCatalogo(item)) {
      aplicarItem({
        item: {
          id: idDoItem,
          nome: item.nome,
          espacos: item.espacos,
          categoria: item.categoria,
          observacao: item.descricao,
          tipoItem: "protecao",
          protecao: {
            tipo: item.protecao.tipo,
            defesa: item.protecao.defesa,
          },
        },
        ataque: null,
      });
      return null;
    }

    if (ehArmaCatalogo(item)) {
      aplicarItem(
        converterArmaParaItemEAtaque(
          {
            id: idDoItem,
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
        id: idDoItem,
        nome: item.nome,
        espacos: item.espacos,
        categoria: item.categoria,
        // A descrição de leitura fica no catálogo e aparece no card; a
        // observação guarda só o resumo mecânico para não duplicar o texto.
        observacao: item.descricao,
        tipoItem: item.tipoItem,
        // Acessórios da tabela 3.8 entram marcados; a perícia é escolhida na ficha.
        ...(item.acessorio ? { acessorio: { tipo: item.acessorio } } : {}),
        ...(item.capacidadeExtra ? { capacidadeExtra: item.capacidadeExtra } : {}),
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

  /**
   * Equipa/desequipa a proteção. O corpo é um slot só (vestir a pesada tira a
   * leve) e o escudo é outro, que acumula Defesa com a proteção do corpo.
   */
  const alternarProtecao = (id: string) => {
    onAtualizar((atual) => ({
      ...atual,
      inventario: {
        ...atual.inventario,
        itens: alternarEquipada(atual.inventario.itens, id),
      },
    }));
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

  /** Escolhe (ou limpa) a perícia de um kit/utensílio/vestimenta direto no card. */
  const definirPericiaDoAcessorio = (item: ItemInventario, pericia: ChavePericia | "") => {
    onAtualizar((atual) => ({
      ...atual,
      inventario: {
        ...atual.inventario,
        itens: atual.inventario.itens.map((registro) => {
          if (registro.id !== item.id || !registro.acessorio) return registro;
          const { pericia: _anterior, ...resto } = registro.acessorio;
          return {
            ...registro,
            acessorio: pericia ? { ...resto, pericia } : resto,
          };
        }),
      },
    }));
  };

  /** Marca/desmarca empunhado ou vestido (o item guardado não guarda marca). */
  const definirUso = (item: ItemInventario, alvo: UsoItem) => {
    onAtualizar((atual) => ({
      ...atual,
      inventario: {
        ...atual.inventario,
        itens: atual.inventario.itens.map((registro) => {
          if (registro.id !== item.id) return registro;
          const novo = alternarUso(registro.uso, alvo);
          if (novo) return { ...registro, uso: novo };
          const { uso: _descartado, ...resto } = registro;
          return resto;
        }),
      },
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
            <p
              className="text-xs tabular-nums text-muted-foreground"
              title={
                bonusCargaTrilha > 0
                  ? `Inventário Otimizado: Força ${ficha.atributos.for} + Intelecto ${bonusCargaTrilha} na capacidade de carga.`
                  : undefined
              }
            >
              {carga.usado} / {carga.espacosMax} espaços
              <Badge variante={estado.variante} className="ml-2">
                {estado.texto}
              </Badge>
            </p>
          </div>

          {capacidadeExtra > 0 ? (
            <p className="text-[10px] leading-snug text-muted-foreground">
              Capacidade extra de {capacidadeExtra} espaço{capacidadeExtra === 1 ? "" : "s"} (mochila
              militar e itens parecidos).
            </p>
          ) : null}

          <div
            role="progressbar"
            aria-label={`Carga: ${carga.usado} de ${carga.espacosMax} espaços (${estado.texto})`}
            aria-valuemin={0}
            aria-valuemax={carga.espacosMax}
            aria-valuenow={Math.min(carga.usado, carga.espacosMax)}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn("vital-barra-fill h-full rounded-full", estado.barra)}
              style={{ width: `${percentual}%` }}
            />
          </div>

          <p
            className={cn(
              "text-[10px] leading-snug",
              uso.excedeEmpunhados ? "text-estado-sobrecarga" : "text-muted-foreground"
            )}
          >
            Empunhados {uso.empunhados} de {uso.limiteEmpunhados} (duas mãos) · Vestidos{" "}
            {uso.vestidos} (sem limite)
            {uso.excedeEmpunhados ? " — acima das mãos disponíveis; aviso, não trava." : "."}
          </p>

          {acessorios.kits + acessorios.utensilios + acessorios.vestimentas > 0 ? (
            <p
              className={cn(
                "text-[10px] leading-snug",
                acessorios.vestimentasAcimaDoLimite
                  ? "text-estado-sobrecarga"
                  : "text-muted-foreground"
              )}
            >
              Acessórios: {acessorios.kits} kit{acessorios.kits === 1 ? "" : "s"} ·{" "}
              {acessorios.utensilios} utensílio{acessorios.utensilios === 1 ? "" : "s"} ·{" "}
              {acessorios.vestimentasEmUso} vestimenta{acessorios.vestimentasEmUso === 1 ? "" : "s"}{" "}
              em uso (máx. 2)
              {acessorios.vestimentas > acessorios.vestimentasEmUso
                ? ` · ${acessorios.vestimentas} na mochila`
                : ""}
              {acessorios.vestimentasAcimaDoLimite ? " — acima do limite; aviso, não trava." : "."}
            </p>
          ) : null}

          {carga.penalidades.sobrecarregado ? (
            <p className="rounded-md border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-2 py-1.5 text-[11px] leading-snug text-estado-sobrecarga">
              Sobrecarregado: -5 Defesa, -3 m de deslocamento e -5 nos testes de perícia afetadas
              por carga.{" "}
              {carga.penalidades.acimaDoDobro
                ? `Acima do dobro do limite (${carga.espacosMax * 2} espaços): as regras não permitem carregar tanto.`
                : `Teto sobrecarregado: ${carga.espacosMax * 2} espaços (o dobro).`}
            </p>
          ) : (
            <p className="text-[10px] leading-snug text-muted-foreground">
              Sem penalidade até {carga.espacosMax} espaços; sobrecarregado até {carga.espacosMax * 2}{" "}
              espaços (o dobro).
            </p>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <CampoTexto
                id={`${idBase}-patente`}
                rotulo="Patente"
                value={ficha.patente}
                disabled={somenteLeitura}
                onChange={(evento) => onAtualizar({ patente: evento.target.value })}
              />
              <p className="text-[11px] leading-snug text-muted-foreground">
                Texto livre, do jogador.{" "}
                <button
                  type="button"
                  onClick={() => setPatentesAberto(true)}
                  aria-haspopup="dialog"
                  className="underline decoration-dotted underline-offset-2 text-accent hover:text-accent/80"
                >
                  Ver patentes
                </button>
                {proximaPatenteTexto ? ` · ${ficha.prestigio} PP: ${proximaPatenteTexto}` : null}
              </p>
            </div>
            <CampoNumeroFicha
              id={`${idBase}-prestigio`}
              rotulo="Prestígio (PP)"
              valor={ficha.prestigio}
              minimo={0}
              maximo={9999}
              onValor={(valor) => onAtualizar({ prestigio: valor })}
            />
          </div>

          {patenteDaFicha ? (
            <div className="space-y-2 rounded-lg border border-border/70 bg-card/30 p-2.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {patenteDaFicha.nome}
                </span>
                <span
                  className="text-[11px] text-muted-foreground"
                  title={creditoDaPatente(patenteDaFicha).descricao}
                >
                  · crédito {creditoDaPatente(patenteDaFicha).rotulo}
                </span>
                <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  {patenteDaFicha.ppMinimo} PP
                </span>
              </div>

              <p className="text-[11px] leading-snug text-muted-foreground">
                {creditoDaPatente(patenteDaFicha).descricao}
              </p>

              <div
                role="group"
                aria-label={`Limite de itens por categoria na patente ${patenteDaFicha.nome}`}
                className="grid grid-cols-4 gap-1.5"
              >
                {limitesPorCategoria.map((situacao) => (
                  <div
                    key={situacao.categoria}
                    title={
                      situacao.indisponivel
                        ? `${patenteDaFicha.nome} não libera itens de categoria ${situacao.categoria}.`
                        : `${situacao.usados} de ${situacao.limite} itens de categoria ${situacao.categoria}.`
                    }
                    className={cn(
                      "rounded-md border px-2 py-1 text-center",
                      situacao.excedido
                        ? "border-estado-sobrecarga/50 bg-estado-sobrecarga/10 text-estado-sobrecarga"
                        : "border-border bg-background/60"
                    )}
                  >
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      Cat. {situacao.categoria}
                    </p>
                    <p className="text-xs font-semibold tabular-nums">
                      {situacao.indisponivel && situacao.usados === 0
                        ? "—"
                        : `${situacao.usados}/${situacao.limite}`}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-[10px] leading-snug text-muted-foreground/80">
                Categoria 0: sem limite (só a carga) · item acima de IV desce para IV · nada bloqueia
                a ficha.
              </p>
            </div>
          ) : (
            <p className="rounded-lg border border-border/70 bg-card/30 p-2.5 text-[11px] leading-snug text-muted-foreground">
              Patente fora da Tabela 3.1 — sem limite de crédito nem de itens definidos aqui.{" "}
              <button
                type="button"
                onClick={() => setPatentesAberto(true)}
                aria-haspopup="dialog"
                className="underline decoration-dotted underline-offset-2 text-accent hover:text-accent/80"
              >
                Ver as patentes
              </button>{" "}
              para usar um nome da tabela (ou deixe o seu).
            </p>
          )}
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
          <div className="space-y-1.5">
            {/* Ação discreta da lista: só aparece com dois itens ou mais. */}
            {itens.length >= 2 ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={alternarTodos}
                  className={cn(
                    "min-h-9 rounded-md px-1.5 text-[11px] text-muted-foreground",
                    "underline-offset-2 hover:text-foreground hover:underline",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  )}
                >
                  {todosExpandidos ? "Recolher todos" : "Expandir todos"}
                </button>
              </div>
            ) : null}

            <ul className="divide-y divide-border rounded-lg border border-border">
              {itens.map((item, indice) => {
                const chave = chaveDoItem(item, indice);
                const nomeExibido = nomeComElemento(item.nome, item.elemento);
                const painelId = `${idBase}-detalhes-${indice}`;
                const aberto = Boolean(itensExpandidos[chave]);
                const arma = item.arma;
                const armaDerivada = derivarArma(arma);
                const protecaoDerivada = derivarItemProtecao(item.protecao);
                const equipada = item.protecao?.equipada === true;
                const empunhada = arma !== undefined && item.uso === "empunhado";
                // Arma se empunha; vestir é das vestimentas/proteções.
                const opcoesDeUso: readonly UsoItem[] = arma
                  ? ["empunhado"]
                  : ["empunhado", "vestido"];
                const semProficiencia =
                  arma !== undefined && !proficiencias.temProficiencia(arma.proficiencia);
                const categoria = item.categoria.trim();
                const tipoRotulo = item.tipoItem ? ROTULOS_TIPO_ITEM[item.tipoItem] : "Item";
                const mostrarObservacao =
                  item.observacao.trim().length > 0 && !observacaoRepeteAsTags(item);
                // O alcance já diz o tipo de ataque ("Corpo a corpo", "Médio").
                const alcanceDaArma =
                  arma?.alcance && arma.alcance.trim().length > 0
                    ? arma.alcance.trim()
                    : arma?.tipoAtaque === "corpo_a_corpo"
                      ? "Corpo a corpo"
                      : null;

                // Tags que repetiriam uma linha da ficha técnica saem daqui.
                const palavrasRegra = arma
                  ? obterTagsRegrasArma(arma as DadosArma).filter((tag) => {
                      if (tag.startsWith("Teste:")) return false;
                      if (tag === "Leve (1 mão)") return false;
                      if (tag.startsWith("Alcance:") && alcanceDaArma) return false;
                      if (arma.tipoDano && tag === arma.tipoDano.trim()) return false;
                      return true;
                    })
                  : [];

                /** Linha de leitura abaixo do nome: a arma, ou o resumo do item. */
                const descricaoDoItem = protecaoDerivada
                  ? resumoProtecao(protecaoDerivada)
                  : arma
                  ? resumoDaArma({
                      dano: danoComModificacoes(arma.dano, armaDerivada),
                      multiplicadorCritico: multiplicadorComModificacoes(
                        arma.multiplicadorCritico,
                        armaDerivada
                      ),
                      tipoAtaque: arma.tipoAtaque,
                      subtipoDistancia: arma.subtipoDistancia,
                      empunhadura: arma.empunhadura,
                      danoDuasMaos: arma.danoDuasMaos
                        ? danoComModificacoes(arma.danoDuasMaos, armaDerivada)
                        : null,
                      margemCritico: margemComModificacoes(arma.margemCritico, armaDerivada),
                      alcance: alcanceComModificacoes(arma.alcance, armaDerivada) || null,
                      tipoDano: arma.tipoDano ?? null,
                    })
                  : [
                      tipoRotulo,
                      `${formatarEspacos(item.espacos)} esp.`,
                      categoria.length > 0 ? `Cat. ${categoria}` : "Sem cat.",
                    ].join(" · ");

                const descricaoOficial =
                  descricaoOficialDoItem(item.id) ?? descricaoOficialDoItemPorNome(item.nome);

                /** Ficha técnica do painel: uma linha `rótulo → valor` por dado real. */
                // Na proteção, categoria e espaços vêm da derivação (as
                // modificações mudam os dois); nos outros itens, do próprio item.
                const favorita = arma ? ehArmaFavorita(item) : false;
                const categoriaFavorita = arma
                  ? categoriaComFavorita(categoria, reducaoFavorita, favorita)
                  : null;
                const categoriaDoItem = protecaoDerivada
                  ? protecaoDerivada.categoria
                  : categoriaFavorita?.efetiva ?? categoria;
                const espacosDoItem = protecaoDerivada ? protecaoDerivada.espacos : item.espacos;

                const linhas: Array<{ rotulo: string; valor: ReactNode }> = [
                  { rotulo: "Tipo", valor: tipoRotulo },
                  {
                    rotulo: "Categoria",
                    valor:
                      categoriaDoItem.length === 0 ? (
                        "—"
                      ) : categoriaFavorita?.mudou ? (
                        <span className="flex flex-wrap items-baseline gap-1">
                          <span className="font-mono text-[13px]">{categoriaDoItem}</span>
                          <span className="text-[11px] text-muted-foreground">
                            ({categoriaFavorita.original} {rotuloReducao(categoriaFavorita.reducao)}{" "}
                            por A Favorita)
                          </span>
                        </span>
                      ) : (
                        categoriaDoItem
                      ),
                  },
                  { rotulo: "Espaços", valor: `${formatarEspacos(espacosDoItem)} esp.` },
                ];

                if (arma) {
                  // Tabela 3.5: dano/crítico mostrados já com as modificações.
                  const danoEfetivo = danoComModificacoes(arma.dano, armaDerivada);
                  const danoDuasMaosEfetivo = arma.danoDuasMaos
                    ? danoComModificacoes(arma.danoDuasMaos, armaDerivada)
                    : null;
                  linhas.push({
                    rotulo: "Dano",
                    valor: (
                      <span className="font-mono text-[13px]">
                        {formatarDanoArma({
                          dano: danoEfetivo,
                          danoDuasMaos: danoDuasMaosEfetivo,
                        })}
                      </span>
                    ),
                  });
                  linhas.push({
                    rotulo: "Crítico",
                    valor: (
                      <span className="font-mono text-[13px]">
                        {formatarCritico({
                          dano: danoEfetivo,
                          multiplicadorCritico: multiplicadorComModificacoes(
                            arma.multiplicadorCritico,
                            armaDerivada
                          ),
                          margemCritico: margemComModificacoes(
                            arma.margemCritico,
                            armaDerivada
                          ),
                        })}
                      </span>
                    ),
                  });
                  if (arma.tipoDano && arma.tipoDano.trim().length > 0) {
                    linhas.push({ rotulo: "Tipo de dano", valor: arma.tipoDano });
                  }
                  if (alcanceDaArma) {
                    linhas.push({ rotulo: "Alcance", valor: alcanceDaArma });
                  }
                  linhas.push({
                    rotulo: "Empunhadura",
                    valor: ROTULOS_EMPUNHADURA[arma.empunhadura],
                  });
                  if (armaDerivada.modificacoes.length > 0) {
                    const nomes = armaDerivada.modificacoes
                      .map((id) => modificacaoArma(id)?.nome)
                      .filter((nome): nome is string => Boolean(nome));
                    const efeitos = efeitosDasModificacoes(arma);
                    linhas.push({
                      rotulo: "Modificações",
                      valor: (
                        <span className="space-y-0.5">
                          <span className="block">{nomes.join(", ")}</span>
                          {efeitos.length > 0 ? (
                            <span className="block text-[11px] leading-snug text-muted-foreground">
                              {efeitos.join(" · ")}
                            </span>
                          ) : null}
                        </span>
                      ),
                    });
                  }
                  if (palavrasRegra.length > 0) {
                    linhas.push({
                      rotulo: "Regras",
                      valor: (
                        <span className="flex flex-wrap gap-1">
                          {palavrasRegra.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-border/70 bg-muted/30 px-1.5 py-0.5 text-[10px] leading-tight text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </span>
                      ),
                    });
                  }
                }
                if (item.acessorio?.tipo) {
                  const nomePericia = item.acessorio.pericia
                    ? PERICIAS_POR_CHAVE[item.acessorio.pericia]?.nome
                    : null;
                  const aviso = avisoUsoAcessorio(item);
                  const derivado = derivarAcessorio(item.acessorio, {
                    categoria: item.categoria,
                    espacos: item.espacos,
                  });
                  linhas.push({
                    rotulo: "Acessório",
                    valor: (
                      <span className="space-y-0.5">
                        <span className="block">
                          {ROTULOS_ACESSORIO[item.acessorio.tipo]}
                          {nomePericia ? ` · ${nomePericia}` : " · escolha a perícia"}
                        </span>
                        {derivado?.resumo ? (
                          <span className="block text-[11px] leading-snug text-muted-foreground">
                            {derivado.resumo}
                          </span>
                        ) : null}
                        {aviso ? (
                          <span className="block text-[11px] leading-snug text-estado-alerta">
                            {aviso}
                          </span>
                        ) : null}
                        <label className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-muted-foreground">Perícia</span>
                          <select
                            value={item.acessorio.pericia ?? ""}
                            disabled={somenteLeitura}
                            onChange={(evento) =>
                              definirPericiaDoAcessorio(
                                item,
                                evento.target.value as ChavePericia | ""
                              )
                            }
                            aria-label={`Perícia de ${item.nome}`}
                            className="min-h-8 max-w-full rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                          >
                            <option value="">Escolha a perícia</option>
                            {periciasDoAcessorio(item.acessorio.tipo).map((chave) => (
                              <option key={chave} value={chave}>
                                {PERICIAS_POR_CHAVE[chave]?.nome ?? chave}
                              </option>
                            ))}
                          </select>
                        </label>
                      </span>
                    ),
                  });
                }

                if (arma && municaoDaArma(item.nome)) {
                  const tipoMunicao = municaoDaArma(item.nome) as NonNullable<
                    ReturnType<typeof municaoDaArma>
                  >;
                  const temMunicao = temMunicaoDaArma(item.nome, ficha.inventario.itens);
                  const avisos = avisosDeMunicao(
                    { nome: item.nome, modificacoes: arma.modificacoes },
                    ficha.inventario.itens
                  );
                  linhas.push({
                    rotulo: "Munição",
                    valor: (
                      <span className="space-y-0.5">
                        <span className="block">
                          {ROTULOS_MUNICAO[tipoMunicao]}{" "}
                          <span
                            className={cn(
                              "text-[11px]",
                              temMunicao ? "text-muted-foreground" : "text-estado-alerta"
                            )}
                          >
                            {temMunicao ? "(na mochila)" : "(sem munição na mochila)"}
                          </span>
                        </span>
                        {avisos
                          .filter((aviso) => aviso.tipo === "calibre-grosso")
                          .map((aviso) => (
                            <span
                              key={aviso.tipo}
                              className="block text-[11px] leading-snug text-estado-alerta"
                            >
                              {aviso.texto}
                            </span>
                          ))}
                      </span>
                    ),
                  });
                }

                if (item.tipoItem === "municao") {
                  const municao = derivarMunicao(item);
                  if (municao.tipo) {
                    linhas.push({ rotulo: "Munição", valor: ROTULOS_MUNICAO[municao.tipo] });
                  }
                  const armasCompativeis = municao.tipo
                    ? armasQueUsamMunicao(ficha.inventario.itens, municao.tipo)
                    : [];
                  linhas.push({
                    rotulo: "Compatível com",
                    valor:
                      armasCompativeis.length > 0 ? (
                        armasCompativeis.join(", ")
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Nenhuma arma da mochila usa este tipo.
                        </span>
                      ),
                  });

                  if (municao.modificacoes.length > 0) {
                    const nomes = municao.modificacoes
                      .map((id) => modificacaoArma(id)?.nome)
                      .filter((nome): nome is string => Boolean(nome));
                    const efeitos = [
                      ...(municao.multiplicadorExtra > 0
                        ? [`+${municao.multiplicadorExtra} multiplicador de crítico`]
                        : []),
                      ...(municao.danoExtra ? [`+${municao.danoExtra} de dano`] : []),
                    ];
                    linhas.push({
                      rotulo: "Modificações",
                      valor: (
                        <span className="space-y-0.5">
                          <span className="block">{nomes.join(", ")}</span>
                          {efeitos.length > 0 ? (
                            <span className="block text-[11px] leading-snug text-muted-foreground">
                              {efeitos.join(" · ")}
                            </span>
                          ) : null}
                        </span>
                      ),
                    });
                  }
                }

                if (item.elemento) {
                  linhas.push({
                    rotulo: "Elemento",
                    valor: ROTULOS_ELEMENTO[item.elemento],
                  });
                }

                if (!protecaoDerivada) {
                  linhas.push({
                    rotulo: "Uso",
                    valor: (
                      <span className="flex flex-wrap gap-1">
                        {opcoesDeUso.map((alvo) => {
                          const ativo = item.uso === alvo;
                          return (
                            <button
                              key={alvo}
                              type="button"
                              aria-pressed={ativo}
                              disabled={somenteLeitura}
                              onClick={() => definirUso(item, alvo)}
                              className={cn(
                                "min-h-7 rounded-md border px-2 py-0.5 text-[10px] font-medium",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                "disabled:cursor-not-allowed disabled:opacity-60",
                                ativo
                                  ? "border-accent/70 bg-accent/15 text-foreground"
                                  : "border-border text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {rotuloUso(alvo)}
                            </button>
                          );
                        })}
                        {item.uso && !somenteLeitura ? (
                          <button
                            type="button"
                            onClick={() => definirUso(item, item.uso as UsoItem)}
                            className="min-h-7 rounded-md border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            Guardar
                          </button>
                        ) : null}
                      </span>
                    ),
                  });
                }

                if (protecaoDerivada) {
                  linhas.push({
                    rotulo: "Defesa",
                    valor: (
                      <span className="font-mono text-[13px]">+{protecaoDerivada.defesa}</span>
                    ),
                  });
                  if (protecaoDerivada.rd > 0) {
                    linhas.push({
                      rotulo: "RD",
                      valor: `${protecaoDerivada.rd} (${
                        protecaoDerivada.tiposResistencia.join(", ") || "geral"
                      })`,
                    });
                  }
                  linhas.push({
                    rotulo: "Modificações",
                    valor:
                      protecaoDerivada.modificacoes.length > 0 ? (
                        <span className="flex flex-wrap gap-1">
                          {protecaoDerivada.modificacoes.map((id) => (
                            <span
                              key={id}
                              className="rounded-md border border-border/70 bg-muted/30 px-1.5 py-0.5 text-[10px] leading-tight text-muted-foreground"
                            >
                              {ROTULOS_MODIFICACAO[id]}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="italic text-muted-foreground">Nenhuma</span>
                      ),
                  });
                  if (protecaoDerivada.bonusArea > 0) {
                    linhas.push({
                      rotulo: "Área",
                      valor: `+${protecaoDerivada.bonusArea} em testes de resistência contra efeitos de área`,
                    });
                  }
                  if (protecaoDerivada.bonusOcultar > 0) {
                    linhas.push({
                      rotulo: "Ocultar",
                      valor: `+${protecaoDerivada.bonusOcultar} em Crime${
                        protecaoDerivada.dispensaTreinoOcultar ? " · testa mesmo sem treino" : ""
                      }`,
                    });
                  }
                  if (protecaoDerivada.penalidadeCarga !== 0) {
                    linhas.push({
                      rotulo: "Carga",
                      valor: `${protecaoDerivada.penalidadeCarga} em perícias que sofrem penalidade de carga`,
                    });
                  }
                  linhas.push({
                    rotulo: "Sem prof.",
                    valor: TEXTO_PENALIDADE_PROTECAO,
                  });
                }

                linhas.push({
                  rotulo: "Observação",
                  valor: mostrarObservacao ? (
                    <span className="whitespace-pre-wrap text-muted-foreground">
                      {item.observacao}
                    </span>
                  ) : (
                    <span className="italic text-muted-foreground">
                      Nenhuma observação adicional registrada.
                    </span>
                  ),
                });

                return (
                  <li key={chave} className="px-2 py-1.5 sm:px-2.5">
                    <div className="flex items-start gap-1 sm:items-center">
                      {/* Área clicável: nome + metadados essenciais */}
                      <button
                        type="button"
                        onClick={() => alternarItem(chave)}
                        aria-expanded={aberto}
                        aria-controls={painelId}
                        className={cn(
                          "flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-md py-1 text-left",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        )}
                      >
                        <span className="min-w-0 truncate text-sm font-medium text-foreground">
                          {nomeExibido}
                        </span>
                        {arma?.ataqueId ? (
                          <span
                            title="Também em Combate"
                            aria-label="Também em Combate"
                            role="img"
                            className="inline-flex shrink-0"
                          >
                            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-accent/70" />
                          </span>
                        ) : null}
                        {empunhada ? (
                          <span
                            title="Arma empunhada"
                            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-accent/50 bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent"
                          >
                            <Sword aria-hidden="true" className="h-3 w-3" />
                            empunhada
                          </span>
                        ) : null}
                        {favorita && reducaoFavorita > 0 ? (
                          <span
                            title={`Arma favorita: categoria ${rotuloReducao(
                              reducaoFavorita
                            )} (A Favorita, trilha Aniquilador)`}
                            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-accent/50 bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent"
                          >
                            <Star aria-hidden="true" className="h-3 w-3" />
                            favorita
                          </span>
                        ) : null}
                        {protecaoDerivada ? (
                          <span
                            title={equipada ? "Proteção equipada" : "Proteção na mochila"}
                            className={cn(
                              "flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-medium",
                              equipada
                                ? "border-accent/50 bg-accent/15 text-accent"
                                : "border-border bg-muted/30 text-muted-foreground"
                            )}
                          >
                            <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                            {equipada ? "equipada" : "guardada"}
                          </span>
                        ) : null}
                        {semProficiencia ? (
                          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-1.5 py-0.5 text-[10px] font-medium text-estado-sobrecarga">
                            <TriangleAlert aria-hidden="true" className="h-3 w-3" />
                            −2d20
                          </span>
                        ) : null}
                      </button>

                      {/* Ações */}
                      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        <button
                          type="button"
                          onClick={() => alternarItem(chave)}
                          aria-expanded={aberto}
                          aria-controls={painelId}
                          aria-label={
                            aberto
                              ? `Ocultar detalhes de ${nomeExibido}`
                              : `Mostrar detalhes de ${nomeExibido}`
                          }
                          title={aberto ? "Ocultar detalhes" : "Mostrar detalhes"}
                          className={cn(
                            "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md",
                            "text-muted-foreground hover:text-foreground",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            "sm:min-h-9 sm:min-w-9"
                          )}
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "h-4 w-4 transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-clean)] motion-reduce:transition-none",
                              aberto && "rotate-180"
                            )}
                          />
                        </button>

                        {arma && !somenteLeitura ? (
                          <Botao
                            variante="fantasma"
                            tamanho="sm"
                            onClick={() => definirUso(item, "empunhado")}
                            aria-pressed={empunhada}
                            aria-label={
                              empunhada ? `Guardar ${nomeExibido}` : `Empunhar ${nomeExibido}`
                            }
                            title={empunhada ? "Guardar arma" : "Empunhar arma"}
                            className={cn(
                              "opacity-70 hover:opacity-100",
                              empunhada && "text-accent"
                            )}
                          >
                            <Sword aria-hidden="true" className="h-3.5 w-3.5" />
                          </Botao>
                        ) : null}

                        {arma && reducaoFavorita > 0 && !somenteLeitura ? (
                          <Botao
                            variante="fantasma"
                            tamanho="sm"
                            onClick={() => alternarFavorita(item)}
                            aria-label={
                              favorita
                                ? `Desmarcar ${item.nome} como arma favorita`
                                : `Marcar ${item.nome} como arma favorita`
                            }
                            title={
                              favorita
                                ? "Desmarcar como arma favorita"
                                : `Marcar como arma favorita (categoria ${rotuloReducao(reducaoFavorita)})`
                            }
                            className={cn("opacity-70 hover:opacity-100", favorita && "text-accent")}
                          >
                            <Star
                              aria-hidden="true"
                              className={cn("h-3.5 w-3.5", favorita && "fill-current")}
                            />
                          </Botao>
                        ) : null}

                        {protecaoDerivada && !somenteLeitura ? (
                          <Botao
                            variante="fantasma"
                            tamanho="sm"
                            onClick={() => alternarProtecao(item.id)}
                            aria-label={
                              equipada ? `Desequipar ${item.nome}` : `Equipar ${item.nome}`
                            }
                            title={equipada ? "Desequipar" : "Equipar"}
                            className={cn("opacity-70 hover:opacity-100", equipada && "text-accent")}
                          >
                            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                          </Botao>
                        ) : null}

                        {somenteLeitura ? null : (
                          <>
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              onClick={() => abrirEdicao(item)}
                              aria-label={`Editar ${nomeExibido}`}
                              className="opacity-70 hover:opacity-100"
                            >
                              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                            </Botao>
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              onClick={() => setExcluindo(item)}
                              aria-label={`Excluir ${nomeExibido}`}
                              className="opacity-70 hover:opacity-100"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </Botao>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Descrição do item — mesma leitura da aba de Combate */}
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {descricaoDoItem}
                    </p>

                    {/* Painel expansível (tudo o que ficou escondido) */}
                    <div
                      id={painelId}
                      role="region"
                      aria-label={`Detalhes de ${nomeExibido}`}
                      aria-hidden={!aberto}
                      inert={!aberto}
                      className={cn(
                        "grid overflow-hidden transition-[grid-template-rows,opacity] duration-[var(--dur-modal)] ease-[var(--ease-out-clean)]",
                        "motion-reduce:transition-none",
                        aberto ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="mt-2.5 border-t border-border/60 pt-3">
                          <dl className="grid grid-cols-[5.25rem_1fr] items-baseline gap-x-2.5 gap-y-1.5 sm:grid-cols-[6.5rem_1fr] sm:gap-x-3 sm:gap-y-2">
                            {linhas.map((linha) => (
                              <Fragment key={linha.rotulo}>
                                <dt className="text-[11px] leading-snug text-muted-foreground sm:text-xs">
                                  {linha.rotulo}
                                </dt>
                                <dd className="min-w-0 text-xs leading-snug text-foreground">
                                  {linha.valor}
                                </dd>
                              </Fragment>
                            ))}
                          </dl>

                          {descricaoOficial ? (
                            <div className="mt-3 border-l-2 border-accent/40 pl-2.5">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/70">
                                Descrição
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                {descricaoOficial}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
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

      <ModalPatentes
        aberto={patentesAberto}
        patente={ficha.patente}
        prestigio={ficha.prestigio}
        onFechar={() => setPatentesAberto(false)}
        onEscolher={(nome) => {
          if (somenteLeitura) return;
          onAtualizar({ patente: nome });
        }}
      />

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
