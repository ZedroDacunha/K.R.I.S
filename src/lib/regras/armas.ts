/**
 * Regras puras de **armas** e dos tipos de item da ficha (Parte 1).
 *
 * Este módulo não conhece DOM, store, rede nem componente nenhum: só os tipos,
 * as tabelas de rótulo em PT-BR e as funções que decidem perícia de ataque,
 * soma de atributo no dano, proficiência e prévia de crítico. Quem desenha é
 * `AbaInventario`, `ModalCatalogoItens`, `ModalNovoItem` e `AbaCombate`.
 *
 * **Sem dados de arma aqui.** A tabela 3.3 vive em
 * `src/lib/regras/catalogoItens.ts`; este módulo só conhece as regras.
 *
 * Proficiência (resumo da regra usada nestas funções):
 * - `simples`: manejo fácil, **todas** as classes começam sabendo usar;
 * - `taticas`: manejo complexo, só o **Combatente** começa sabendo usar;
 * - `pesadas`: nenhuma classe começa sabendo; exige o poder "Armamento
 *   Pesado" (detecção informativa, nunca bloqueio).
 * Sem proficiência: **−2d20** nos testes de ataque (consultado pela interface,
 * que mostra o aviso em âmbar — a ficha não impede nada).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { TermoExpressao } from "@/lib/edicoes/registro";
import { aplicarMultiplicadorCritico, parseExpressao } from "@/lib/regras/expressoes";
import { normalizarTexto } from "@/lib/utils/texto";
import type { ModificacaoArmaId } from "@/lib/dados/armasModificacoes";

// ---------------------------------------------------------------------------
// Tipos de item
// ---------------------------------------------------------------------------

/** Tipos de item aceitos no inventário da ficha. */
export type TipoItemFicha =
  | "arma"
  | "municao"
  | "protecao"
  | "comum"
  | "paranormal"
  | "equipamento"
  | "geral";

/** Os sete tipos, na ordem das abas do catálogo (Armas, Munições… e o resto). */
export const TIPOS_ITEM: readonly TipoItemFicha[] = [
  "arma",
  "municao",
  "protecao",
  "comum",
  "paranormal",
  "equipamento",
  "geral",
];

/** Rótulo de cada tipo, em PT-BR. */
export const ROTULOS_TIPO_ITEM: Readonly<Record<TipoItemFicha, string>> = {
  arma: "Arma",
  municao: "Munição",
  protecao: "Proteção",
  comum: "Item comum",
  paranormal: "Item paranormal",
  equipamento: "Equipamento",
  geral: "Geral",
};

/** Rótulo do plural, usado nas abas do catálogo. */
export const ROTULOS_TIPO_ITEM_PLURAL: Readonly<Record<TipoItemFicha, string>> = {
  arma: "Armas",
  municao: "Munições",
  protecao: "Proteções",
  comum: "Itens comuns",
  paranormal: "Paranormais",
  equipamento: "Equipamentos",
  geral: "Geral",
};

// ---------------------------------------------------------------------------
// Classificações de arma
// ---------------------------------------------------------------------------

/** Proficiência exigida pela arma. */
export type ProficienciaArma = "simples" | "taticas" | "pesadas";

/** Proficiências, da mais comum para a mais restrita. */
export const PROFICIENCIAS_ARMA: readonly ProficienciaArma[] = ["simples", "taticas", "pesadas"];

/** Rótulo de cada proficiência. */
export const ROTULOS_PROFICIENCIA_ARMA: Readonly<Record<ProficienciaArma, string>> = {
  simples: "Simples",
  taticas: "Táticas",
  pesadas: "Pesadas",
};

/** Como o ataque é feito. */
export type TipoAtaqueArma = "corpo_a_corpo" | "distancia";

/** Rótulo de cada tipo de ataque. */
export const ROTULOS_TIPO_ATAQUE: Readonly<Record<TipoAtaqueArma, string>> = {
  corpo_a_corpo: "Corpo a corpo",
  distancia: "Ataque à distância",
};

/** Subtipo obrigatório das armas à distância. */
export type SubtipoDistanciaArma = "arremesso" | "disparo" | "fogo";

/** Subtipos à distância, na ordem do formulário. */
export const SUBTIPOS_DISTANCIA: readonly SubtipoDistanciaArma[] = [
  "arremesso",
  "disparo",
  "fogo",
];

/** Rótulo de cada subtipo. */
export const ROTULOS_SUBTIPO_DISTANCIA: Readonly<Record<SubtipoDistanciaArma, string>> = {
  arremesso: "Arremesso",
  disparo: "Disparo",
  fogo: "Fogo",
};

/** Como a arma é empunhada. */
export type EmpunhaduraArma = "leve" | "uma_mao" | "duas_maos";

/** Empunhaduras, na ordem do formulário. */
export const EMPUNHADURAS_ARMA: readonly EmpunhaduraArma[] = ["leve", "uma_mao", "duas_maos"];

/** Rótulo de cada empunhadura. */
export const ROTULOS_EMPUNHADURA: Readonly<Record<EmpunhaduraArma, string>> = {
  leve: "Leve",
  uma_mao: "Uma mão",
  duas_maos: "Duas mãos",
};

/** Penalidade em dados por atacar sem proficiência (texto curto para a UI). */
export const TEXTO_PENALIDADE_SEM_PROFICIENCIA = "−2d20 sem proficiência";

/** Quantos d20 saem do teste de ataque sem proficiência. */
export const PENALIDADE_SEM_PROFICIENCIA_DADOS = 2;

// ---------------------------------------------------------------------------
// Características da arma
// ---------------------------------------------------------------------------

/** Características mecânicas de uma arma (guardadas em `item.arma`). */
export interface DadosArma {
  proficiencia: ProficienciaArma;
  tipoAtaque: TipoAtaqueArma;
  /** Obrigatório quando `tipoAtaque === "distancia"`; ausente no corpo a corpo. */
  subtipoDistancia?: SubtipoDistanciaArma;
  empunhadura: EmpunhaduraArma;
  /** Expressão de dano validada com `parseExpressao` (ex.: `1d8+3`). */
  dano: string;
  /**
   * Dano quando a arma é empunhada com as **duas mãos** (ex.: espada 1d8/1d10).
   * Opcional: só a tabela traz esse segundo valor, e o card de Combate usa
   * sempre `dano`.
   */
  danoDuasMaos?: string;
  /** Margem de ameaça: 20 é o padrão; 19 ameaça em 19–20; 18 em 18–20. */
  margemCritico: number;
  /** Multiplicador do crítico (mínimo 2). */
  multiplicadorCritico: number;
  /** Alcance textual livre (`Corpo a corpo`, `Curto`…). Opcional. */
  alcance?: string;
  /** Tipo de dano textual (`Corte`, `Perfuração`, `Impacto`…). Opcional. */
  tipoDano?: string;
  /** Vínculo com o card de `ficha.ataques` gerado a partir desta arma. */
  ataqueId?: string;
  /** Modificações aplicadas (tabela 3.5), na ordem da tabela. */
  modificacoes?: ModificacaoArmaId[];
}

/** Arma com os valores padrão do sistema (usada pelo formulário). */
export function dadosArmaPadrao(parcial: Partial<DadosArma> = {}): DadosArma {
  return {
    proficiencia: "simples",
    tipoAtaque: "corpo_a_corpo",
    empunhadura: "uma_mao",
    dano: "1d6",
    margemCritico: 20,
    multiplicadorCritico: 2,
    ...parcial,
  };
}

// ---------------------------------------------------------------------------
// Proficiência
// ---------------------------------------------------------------------------

/** Resultado da checagem informativa de proficiência. */
export interface ProficienciasBase {
  /** Proficiências que o agente tem hoje. */
  proficiencias: Set<ProficienciaArma>;
  /** Atalho de leitura (`true` quando a arma está na lista). */
  temProficiencia: (proficiencia: ProficienciaArma) => boolean;
}

/** Nome normalizado (sem acentos, minúsculo) de uma habilidade. */
function normalizarHabilidade(habilidade: { nome?: string; id?: string }): string {
  return normalizarTexto(`${habilidade.nome ?? ""} ${habilidade.id ?? ""}`);
}

/**
 * Proficiências de arma que o agente tem **pela classe e pelas habilidades**.
 *
 * É informativo, nunca bloqueante: a ficha mostra o aviso âmbar de −2d20 e a
 * pessoa decide se quer mesmo usar a arma. `pesadas` só entra na lista quando
 * existe uma habilidade registrada como "Armamento Pesado" — o que libera o uso
 * de armas pesadas no material.
 */
export function obterProficienciasBase(
  classe?: string,
  habilidades: readonly { nome?: string; id?: string }[] = []
): ProficienciasBase {
  const proficiencias = new Set<ProficienciaArma>(["simples"]);

  if (classe !== undefined && normalizarTexto(classe) === "combatente") {
    proficiencias.add("taticas");
  }

  const temArmamentoPesado = habilidades.some((habilidade) =>
    normalizarHabilidade(habilidade).includes("armamento pesado")
  );
  if (temArmamentoPesado) proficiencias.add("pesadas");

  return {
    proficiencias,
    temProficiencia: (proficiencia) => proficiencias.has(proficiencia),
  };
}

// ---------------------------------------------------------------------------
// Perícia e atributo no dano
// ---------------------------------------------------------------------------

/** Perícia rolada no teste de ataque da arma. */
export type PericiaAtaqueArma = "luta" | "pontaria";

/** `luta` no corpo a corpo; `pontaria` em qualquer arma à distância. */
export function obterPericiaAtaqueArma(arma: Pick<DadosArma, "tipoAtaque">): PericiaAtaqueArma {
  return arma.tipoAtaque === "corpo_a_corpo" ? "luta" : "pontaria";
}

/** Rótulo em PT-BR da perícia de ataque (`Luta` / `Pontaria`). */
export function rotuloPericiaAtaqueArma(arma: Pick<DadosArma, "tipoAtaque">): string {
  return obterPericiaAtaqueArma(arma) === "luta" ? "Luta" : "Pontaria";
}

/**
 * `true` quando a arma soma **Força** nas rolagens de dano.
 *
 * Corpo a corpo e arremesso somam; disparo e fogo não somam atributo nenhum.
 */
export function armaSomaForcaNoDano(
  arma: Pick<DadosArma, "tipoAtaque" | "subtipoDistancia">
): boolean {
  if (arma.tipoAtaque === "corpo_a_corpo") return true;
  return arma.subtipoDistancia === "arremesso";
}

/** Texto curto do tipo de ataque, já com o subtipo quando existe. */
export function rotuloTipoAtaqueArma(
  arma: Pick<DadosArma, "tipoAtaque" | "subtipoDistancia">
): string {
  if (arma.tipoAtaque === "corpo_a_corpo") return ROTULOS_TIPO_ATAQUE.corpo_a_corpo;
  const subtipo = arma.subtipoDistancia ? ROTULOS_SUBTIPO_DISTANCIA[arma.subtipoDistancia] : null;
  return subtipo ? `À distância · ${subtipo}` : ROTULOS_TIPO_ATAQUE.distancia;
}

// ---------------------------------------------------------------------------
// Crítico
// ---------------------------------------------------------------------------

/** Margem de crítico no formato da tabela de combate (`20`, `19-20`, `18-20`). */
export function formatarMargemCritico(margemCritico: number): string {
  return margemCritico >= 20 ? "20" : `${margemCritico}-20`;
}

/** Dano da arma no formato de leitura (`1d8`, `1d8 (1d10 com duas mãos)`). */
export function formatarDanoArma(arma: {
  dano: string;
  danoDuasMaos?: string | null;
}): string {
  const duasMaos = arma.danoDuasMaos?.trim();
  if (!duasMaos || duasMaos === arma.dano) return arma.dano;
  return `${arma.dano} (${duasMaos} com duas mãos)`;
}

/** Crítico no formato curto da arma (`20/x2`, `19/x3`…). */
export function formatarCriticoArma(margemCritico: number, multiplicadorCritico: number): string {
  return `${margemCritico}/x${multiplicadorCritico}`;
}

/** Serializa termos já parseados de volta para a expressão (`2d8+3`). */
function formatarExpressao(termos: readonly TermoExpressao[], sinais: readonly number[]): string {
  return termos
    .map((termo, indice) => {
      const sinal = sinais[indice] === -1 ? "-" : indice === 0 ? "" : "+";
      const corpo =
        termo.tipo === "inteiro" ? String(termo.valor) : `${termo.quantidade}d${termo.faces}`;
      return `${sinal}${corpo}`;
    })
    .join("");
}

/**
 * Exemplo do dano no crítico, multiplicando **apenas** os dados `NdF`.
 *
 * `"1d8+3"` com `x2` → `"2d8+3"`; `"1d10+4"` com `x3` → `"3d10+4"`. Bônus fixos
 * nunca são multiplicados — é a mesma regra de `aplicarMultiplicadorCritico`.
 * Devolve `null` quando a expressão é inválida/incompleta ou o multiplicador
 * passa do limite de dados do parser.
 */
export function simularExemploCritico(
  expressaoDano: string,
  multiplicadorCritico: number
): string | null {
  if (!Number.isInteger(multiplicadorCritico) || multiplicadorCritico < 2) return null;

  try {
    const { termos, sinais } = parseExpressao(expressaoDano);
    const multiplicados = aplicarMultiplicadorCritico(termos, multiplicadorCritico);
    return formatarExpressao(multiplicados, sinais);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Pílulas de regra
// ---------------------------------------------------------------------------

/**
 * Resumos curtos de regra da arma, para as pílulas da interface.
 *
 * A ordem é sempre a mesma (teste → atributo → empunhadura → particularidade do
 * subtipo), para a pessoa reconhecer a arma de relance entre fichas.
 */
export function obterTagsRegrasArma(arma: DadosArma): string[] {
  const tags: string[] = [`Teste: ${rotuloPericiaAtaqueArma(arma)}`];

  tags.push(armaSomaForcaNoDano(arma) ? "Soma FOR no dano" : "Não soma atributo no dano");

  if (arma.empunhadura === "duas_maos") {
    tags.push("Apoiar: livre · Reempunhar: mov.");
  } else if (arma.empunhadura === "uma_mao") {
    tags.push("1 mão · outra livre");
  } else {
    tags.push("Leve (1 mão)");
  }

  if (arma.tipoAtaque === "distancia") {
    if (arma.subtipoDistancia === "arremesso") tags.push("Sacar: ação de movimento");
    if (arma.subtipoDistancia === "disparo") tags.push("Recarregar: 2 mãos");
    if (arma.subtipoDistancia === "fogo") tags.push("Efeitos de disparo e fogo");
  }

  if (arma.alcance && arma.alcance.trim().length > 0) tags.push(`Alcance: ${arma.alcance.trim()}`);
  if (arma.tipoDano && arma.tipoDano.trim().length > 0) tags.push(arma.tipoDano.trim());

  return tags;
}
