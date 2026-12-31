/**
 * Catálogo estruturado de Rituais prontos.
 *
 * Reúne os quatro círculos e expõe helpers puros de consulta, filtro e
 * conversão para `ficha.rituais[]`. O catálogo não decide conjuração: custos e
 * DTs continuam em `src/lib/regras/rituais.ts`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { CUSTO_PE_POR_CIRCULO } from "@/lib/dados/rituais";
import type {
  CirculoRitual,
  ElementoRitual,
  OrigemAprendizadoRitual,
} from "@/lib/dados/rituais";
import { normalizarTexto } from "@/lib/utils/texto";
import type { Ritual } from "@/schemas/ficha";

import { RITUAIS_CIRCULO_1 } from "./circulo1";
import { RITUAIS_CIRCULO_2 } from "./circulo2";
import { RITUAIS_CIRCULO_3 } from "./circulo3";
import { RITUAIS_CIRCULO_4 } from "./circulo4";
import type { RitualCatalogo } from "./tipos";

export type { RitualCatalogo, VarianteRitualCatalogo, FormatoAreaRitual } from "./tipos";

/** Todos os rituais prontos, na ordem 1º → 4º círculo. */
export const CATALOGO_RITUAIS: readonly RitualCatalogo[] = [
  ...RITUAIS_CIRCULO_1,
  ...RITUAIS_CIRCULO_2,
  ...RITUAIS_CIRCULO_3,
  ...RITUAIS_CIRCULO_4,
];

/** Índice por id (construído uma única vez, somente leitura). */
const INDICE_POR_ID = new Map(
  CATALOGO_RITUAIS.map((ritual) => [ritual.id, ritual] as const)
);

/** Busca uma entrada do catálogo pelo id do catálogo. */
export function obterRitualCatalogoPorId(id: string): RitualCatalogo | undefined {
  return INDICE_POR_ID.get(id);
}

/**
 * `true` quando a descrição completa já foi preenchida.
 * Enquanto for `false`, a UI mostra a tag "Resumo" e a conversão usa o resumo.
 */
export function ritualCatalogoEstaCompleto(item: RitualCatalogo): boolean {
  return (item.descricao ?? "").trim().length > 0;
}

/** Filtros aceitos pela busca do catálogo. */
export interface FiltrosCatalogoRituais {
  elemento?: ElementoRitual | "todos";
  circulo?: CirculoRitual | "todos";
  busca?: string;
  apenasCompletos?: boolean;
}

/**
 * Filtra o catálogo por elemento, círculo, busca sem acentos e completude.
 * A busca cobre nome, resumo, descrição e requisito de trilha.
 */
export function filtrarCatalogoRituais({
  elemento = "todos",
  circulo = "todos",
  busca = "",
  apenasCompletos = false,
}: FiltrosCatalogoRituais = {}): RitualCatalogo[] {
  const termo = normalizarTexto(busca);

  return CATALOGO_RITUAIS.filter((item) => {
    if (elemento !== "todos" && item.elemento !== elemento) return false;
    if (circulo !== "todos" && item.circulo !== circulo) return false;
    if (apenasCompletos && !ritualCatalogoEstaCompleto(item)) return false;
    if (termo.length === 0) return true;

    const texto = normalizarTexto(
      [item.nome, item.resumo, item.descricao ?? "", item.requisitoTrilha ?? ""].join(" ")
    );
    return texto.includes(termo);
  });
}

/** Identificador único local, sem dependência de Dexie/Supabase. */
function gerarIdentificadorRitual(): string {
  const cripto = globalThis.crypto;
  if (cripto && typeof cripto.randomUUID === "function") {
    return cripto.randomUUID();
  }
  const aleatorio = () => Math.random().toString(36).slice(2, 10);
  return `ritual-${Date.now().toString(36)}-${aleatorio()}-${aleatorio()}`;
}

/**
 * Converte uma entrada do catálogo em um ritual válido para `ficha.rituais[]`.
 *
 * Regras de conversão:
 * - gera um `id` único e preserva o vínculo pelo `catalogoId`;
 * - usa `descricao` quando preenchida e cai para `resumo` enquanto incompleto;
 * - Medo nunca exige componentes; os demais usam `exigeComponentes` ou `true`;
 * - campos mecânicos ainda não preenchidos **não são inventados** — o schema
 *   os aceita como opcionais;
 * - `referencia` vira o campo existente `referenciaPagina`.
 */
export function converterCatalogoParaRitualFicha(
  item: RitualCatalogo,
  origemAprendizado: OrigemAprendizadoRitual = "aprender_ritual"
): Ritual {
  const descricao = (item.descricao ?? "").trim().length > 0 ? item.descricao! : item.resumo;
  const alvoAreaEfeito = item.alvoAreaEfeito?.trim();
  const alcanceDetalhe = item.alcanceDetalhe?.trim();
  const simbolo = item.simbolo?.trim();

  const ritual: Ritual = {
    id: gerarIdentificadorRitual(),
    nome: item.nome,
    elemento: item.elemento,
    circulo: item.circulo,
    custoPe: CUSTO_PE_POR_CIRCULO[item.circulo],
    descricao,
    referenciaPagina: item.referencia ?? null,
    catalogoId: item.id,
    origemAprendizado,
    exigeComponentes: item.elemento === "medo" ? false : (item.exigeComponentes ?? true),
    ...(simbolo ? { simbolo } : {}),
    ...(item.execucao ? { execucao: item.execucao } : {}),
    ...(item.alcance ? { alcance: item.alcance } : {}),
    ...(alcanceDetalhe ? { alcanceDetalhe } : {}),
    ...(item.tipoEfeito ? { tipoEfeito: item.tipoEfeito } : {}),
    ...(item.formatoArea ? { formatoArea: item.formatoArea } : {}),
    ...(alvoAreaEfeito
      ? item.tipoEfeito === "area"
        ? { areaDetalhe: alvoAreaEfeito }
        : { alvo: alvoAreaEfeito }
      : {}),
    ...(item.duracaoTipo ? { duracaoTipo: item.duracaoTipo } : {}),
    ...(item.duracaoDetalhe ? { duracaoDetalhe: item.duracaoDetalhe } : {}),
    ...(item.resistencia ? { periciaResistencia: item.resistencia } : {}),
    ...(item.efeitoResistencia ? { efeitoResistencia: item.efeitoResistencia } : {}),
    ...(item.permiteRedirecionar !== undefined
      ? { permiteRedirecionar: item.permiteRedirecionar }
      : {}),
    ...(item.expressaoDano ? { expressaoDano: item.expressaoDano } : {}),
    ...(item.discente
      ? {
          discente: {
            custoExtraPe: item.discente.custoExtraPe,
            descricao: item.discente.descricao,
            ...(item.discente.circuloMinimo !== undefined
              ? { circuloMinimo: item.discente.circuloMinimo }
              : {}),
            ...(item.discente.exigeAfinidade !== undefined
              ? { exigeAfinidade: item.discente.exigeAfinidade }
              : {}),
          },
        }
      : {}),
    ...(item.verdadeira
      ? {
          verdadeira: {
            custoExtraPe: item.verdadeira.custoExtraPe,
            descricao: item.verdadeira.descricao,
            ...(item.verdadeira.circuloMinimo !== undefined
              ? { circuloMinimo: item.verdadeira.circuloMinimo }
              : {}),
            ...(item.verdadeira.exigeAfinidade !== undefined
              ? { exigeAfinidade: item.verdadeira.exigeAfinidade }
              : {}),
          },
        }
      : {}),
  };

  return ritual;
}
