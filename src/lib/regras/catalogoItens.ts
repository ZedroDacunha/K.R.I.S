/**
 * Catálogo de itens e armas da ficha — **estrutura pronta, dados nas próximas
 * partes**.
 *
 * Nada de arma oficial aqui: os cinco arrays começam vazios (`[]`) de
 * propósito. Quando os dados chegarem, basta preencher o array do tipo certo —
 * nenhuma tela muda, porque a interface só conhece este módulo.
 *
 * Clean-room: `descricao` é um resumo mecânico escrito para este projeto;
 * `referenciaPagina` aponta a página/tabela do material do próprio usuário.
 *
 * Módulo puro: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Ataque, ItemInventario } from "@/schemas/ficha";
import type {
  DadosArma,
  EmpunhaduraArma,
  ProficienciaArma,
  SubtipoDistanciaArma,
  TipoAtaqueArma,
  TipoItemFicha,
} from "@/lib/regras/armas";
import {
  formatarMargemCritico,
  obterPericiaAtaqueArma,
  TIPOS_ITEM,
} from "@/lib/regras/armas";
import { normalizarTexto } from "@/lib/utils/texto";

/** Item genérico do catálogo (comum, paranormal, equipamento ou geral). */
export interface ItemCatalogoBase {
  /** Id estável do catálogo (`item:<slug>`). */
  id: string;
  tipoItem: TipoItemFicha;
  nome: string;
  /** Categoria do material (`0`, `I`, `II`, `III`, `IV`…). */
  categoria: string;
  /** Espaços ocupados na mochila (aceita decimais, como o inventário). */
  espacos: number;
  /** Resumo mecânico curto, escrito para este projeto. */
  descricao: string;
  referenciaPagina?: string | null;
}

/** Arma do catálogo: o item + as características de combate. */
export interface ArmaCatalogo extends ItemCatalogoBase {
  tipoItem: "arma";
  /** Sem `ataqueId`: o vínculo é criado na hora de adicionar à ficha. */
  arma: Omit<DadosArma, "ataqueId">;
}

/** Armamento — **vazio na Parte 1**; os dados entram na próxima parte. */
export const CATALOGO_ARMAS: readonly ArmaCatalogo[] = [];

/** Itens comuns — **vazio na Parte 1**. */
export const CATALOGO_ITENS_COMUNS: readonly ItemCatalogoBase[] = [];

/** Itens paranormais — **vazio na Parte 1**. */
export const CATALOGO_ITENS_PARANORMAIS: readonly ItemCatalogoBase[] = [];

/** Equipamentos — **vazio na Parte 1**. */
export const CATALOGO_EQUIPAMENTOS: readonly ItemCatalogoBase[] = [];

/** Itens gerais — **vazio na Parte 1**. */
export const CATALOGO_GERAL: readonly ItemCatalogoBase[] = [];

/** Item do catálogo completo (arma ou não). */
export type ItemCatalogo = ArmaCatalogo | ItemCatalogoBase;

/** Catálogo inteiro, na ordem das abas. */
export const CATALOGO_ITENS: readonly ItemCatalogo[] = [
  ...CATALOGO_ARMAS,
  ...CATALOGO_ITENS_COMUNS,
  ...CATALOGO_ITENS_PARANORMAIS,
  ...CATALOGO_EQUIPAMENTOS,
  ...CATALOGO_GERAL,
];

/** `true` quando o item do catálogo traz características de arma. */
export function ehArmaCatalogo(item: ItemCatalogo): item is ArmaCatalogo {
  return item.tipoItem === "arma" && "arma" in item;
}

/** Itens de um tipo, na ordem do catálogo. */
export function itensDoTipo(tipoItem: TipoItemFicha): readonly ItemCatalogo[] {
  return CATALOGO_ITENS.filter((item) => item.tipoItem === tipoItem);
}

/** Quantos itens cada tipo tem (contador discreto das abas). */
export function contarItensPorTipo(): Record<TipoItemFicha, number> {
  const contagem = TIPOS_ITEM.reduce(
    (acumulado, tipo) => ({ ...acumulado, [tipo]: 0 }),
    {} as Record<TipoItemFicha, number>
  );

  for (const item of CATALOGO_ITENS) contagem[item.tipoItem] += 1;
  return contagem;
}

/** Filtros aceitos pela busca do catálogo de itens. */
export interface FiltrosCatalogoItens {
  /** Tipo/aba (`null`/ausente = todos). */
  tipoItem?: TipoItemFicha | null;
  /** Texto livre, sem acento e sem caixa. */
  busca?: string;
  /** Proficiência da arma. */
  proficiencia?: ProficienciaArma | null;
  /** Tipo de ataque **ou** subtipo à distância (`arremesso`/`disparo`/`fogo`). */
  tipoAtaque?: TipoAtaqueArma | SubtipoDistanciaArma | null;
  /** Empunhadura da arma. */
  empunhadura?: EmpunhaduraArma | null;
  /** Categoria exata (`0`, `I`, `II`…). */
  categoria?: string | null;
}

/**
 * Filtra o catálogo por tipo, busca e — nas armas — por proficiência, tipo de
 * ataque (ou subtipo à distância), empunhadura e categoria.
 *
 * `itens` existe para os testes (e para quem quiser filtrar uma prévia) sem
 * depender do array global; o padrão é o catálogo inteiro.
 */
export function filtrarCatalogoItens(
  {
    tipoItem = null,
    busca = "",
    proficiencia = null,
    tipoAtaque = null,
    empunhadura = null,
    categoria = null,
  }: FiltrosCatalogoItens = {},
  itens: readonly ItemCatalogo[] = CATALOGO_ITENS
): readonly ItemCatalogo[] {
  const termo = normalizarTexto(busca);
  const categoriaAlvo = categoria?.trim() ?? "";

  return itens.filter((item) => {
    if (tipoItem !== null && item.tipoItem !== tipoItem) return false;
    if (categoriaAlvo.length > 0 && item.categoria.trim() !== categoriaAlvo) return false;

    if (termo.length > 0) {
      const alvo = normalizarTexto(`${item.nome} ${item.descricao}`);
      if (!alvo.includes(termo)) return false;
    }

    const arma = ehArmaCatalogo(item) ? item.arma : null;

    if (proficiencia !== null) {
      if (!arma || arma.proficiencia !== proficiencia) return false;
    }

    if (tipoAtaque !== null) {
      if (!arma) return false;
      if (tipoAtaque === "corpo_a_corpo" || tipoAtaque === "distancia") {
        if (arma.tipoAtaque !== tipoAtaque) return false;
      } else if (arma.subtipoDistancia !== tipoAtaque) {
        return false;
      }
    }

    if (empunhadura !== null) {
      if (!arma || arma.empunhadura !== empunhadura) return false;
    }

    return true;
  });
}

// ---------------------------------------------------------------------------
// Conversão para a ficha
// ---------------------------------------------------------------------------

/** Arma que será convertida em item (e, opcionalmente, em ataque). */
export interface EntradaArmaParaFicha {
  /** Id do item (gerado quando ausente). */
  id?: string;
  /** Id do ataque vinculado (gerado quando ausente e `incluirEmCombate`). */
  idAtaque?: string;
  nome: string;
  categoria: string;
  espacos: number;
  /** Vira `observacao` do item. */
  observacao?: string;
  referenciaPagina?: string | null;
  arma: Omit<DadosArma, "ataqueId">;
}

/** Resultado da conversão: o item da mochila e o ataque (quando pedido). */
export interface ItemEAtaqueConvertidos {
  item: ItemInventario;
  ataque: Ataque | null;
}

let sequencia = 0;

/** Id local determinístico o bastante para a ficha (sem depender de rede). */
function novoId(prefixo: string): string {
  sequencia += 1;
  return `${prefixo}-${Date.now().toString(36)}-${sequencia.toString(36)}`;
}

/**
 * Monta o item de `ficha.inventario.itens` e, quando `incluirEmCombate` é
 * `true`, também o card de `ficha.ataques`, já vinculados por `itemId` e
 * `ataqueId`.
 *
 * O campo `critico` do ataque segue o formato que `AbaCombate` já usa
 * (`19-20`; `20` quando a margem é a natural) e o multiplicador acompanha a
 * arma. A perícia de ataque não é gravada no ataque: ela sai de
 * `obterPericiaAtaqueArma` na hora de exibir.
 */
export function converterArmaParaItemEAtaque(
  entrada: EntradaArmaParaFicha,
  opcoes: { incluirEmCombate?: boolean } = {}
): ItemEAtaqueConvertidos {
  const id = entrada.id ?? novoId("item");
  const ataqueId = entrada.idAtaque ?? novoId("ataque");
  const incluirEmCombate = opcoes.incluirEmCombate === true;

  const item: ItemInventario = {
    id,
    nome: entrada.nome,
    espacos: entrada.espacos,
    categoria: entrada.categoria,
    observacao: entrada.observacao ?? "",
    tipoItem: "arma",
    arma: {
      ...entrada.arma,
      ...(incluirEmCombate ? { ataqueId } : {}),
    },
  };

  if (!incluirEmCombate) return { item, ataque: null };

  const ataque: Ataque = {
    id: ataqueId,
    nome: entrada.nome,
    dano: entrada.arma.dano,
    critico: formatarMargemCritico(entrada.arma.margemCritico),
    multiplicadorCritico: entrada.arma.multiplicadorCritico,
    alcance: entrada.arma.alcance ?? "",
    observacao: `Arma da mochila · teste de ${obterPericiaAtaqueArma(entrada.arma) === "luta" ? "Luta" : "Pontaria"}.`,
    itemId: id,
    proficiencia: entrada.arma.proficiencia,
    tipoAtaque: entrada.arma.tipoAtaque,
    ...(entrada.arma.subtipoDistancia ? { subtipoDistancia: entrada.arma.subtipoDistancia } : {}),
    empunhadura: entrada.arma.empunhadura,
    margemCritico: entrada.arma.margemCritico,
    ...(entrada.arma.tipoDano ? { tipoDano: entrada.arma.tipoDano } : {}),
  };

  return { item, ataque };
}

/** Ataque de `ficha.ataques` vinculado a um item (`null` quando não há). */
export function ataqueVinculadoAoItem(
  item: ItemInventario,
  ataques: readonly Ataque[]
): Ataque | null {
  const ataqueId = item.arma?.ataqueId;
  if (!ataqueId) return null;
  return ataques.find((ataque) => ataque.id === ataqueId) ?? null;
}
