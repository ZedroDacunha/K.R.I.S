/**
 * Catálogo de habilidades prontas — **separado por grupo**.
 *
 * | Grupo        | Arquivo           |
 * | ------------ | ----------------- |
 * | Combatente   | `combatente.ts`   |
 * | Especialista | `especialista.ts` |
 * | Ocultista    | `ocultista.ts`    |
 * | Gerais       | `gerais.ts`       |
 *
 * **Origem dos textos:** as descrições vêm do material de referência do autor
 * (mesma decisão registrada em `AGENTS.md` §4.2 para as `descricaoLonga` das
 * Origens): projeto de fã, gratuito, sem monetização e sem redistribuição do
 * livro. Nada de arte oficial é copiada — as artes do projeto são geradas ou
 * assistidas por IA e ficam em `public/habilidades/`, registradas no manifesto
 * `src/components/ficha/artesHabilidade.ts`.
 *
 * Cada entrada vira uma habilidade da ficha com id determinístico
 * `classe:<chave>` (ver `src/lib/regras/habilidadesClasse.ts`), então
 * adicionar duas vezes não duplica: a segunda é recusada pela própria UI.
 *
 * Habilidades cujo custo cresce com o NEX trazem `degraus` (ex.: Ataque
 * Especial: 2 PE/+5 no NEX 5%, 3 PE/+10 no 25%, 4 PE/+15 no 55% e 5 PE/+20 no
 * 85%). A ficha usa `custoPe` como base e `degrausAte` para oferecer os gastos
 * já liberados no NEX atual.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "../classes";
import { CLASSES } from "../classes";
import { PASSOS_NEX } from "../nex";
import { HABILIDADES_COMBATENTE, MARCOS_COMBATENTE } from "./combatente";
import { HABILIDADES_ESPECIALISTA, MARCOS_ESPECIALISTA } from "./especialista";
import { HABILIDADES_GERAIS } from "./gerais";
import { HABILIDADES_OCULTISTA, MARCOS_OCULTISTA } from "./ocultista";
import type { DegrauHabilidade, DefinicaoHabilidade, GrupoHabilidade, MarcoDeClasse } from "./tipos";

export type { DegrauHabilidade, DefinicaoHabilidade, GrupoHabilidade, MarcoDeClasse };

/** Rótulo de cada grupo, na ordem em que as seções aparecem. */
export const ROTULOS_GRUPO: Readonly<Record<GrupoHabilidade, string>> = {
  combatente: "Combatente",
  especialista: "Especialista",
  ocultista: "Ocultista",
  gerais: "Gerais",
};

/** Catálogo por grupo. */
export const CATALOGO_POR_GRUPO: Readonly<
  Record<GrupoHabilidade, readonly DefinicaoHabilidade[]>
> = {
  combatente: HABILIDADES_COMBATENTE,
  especialista: HABILIDADES_ESPECIALISTA,
  ocultista: HABILIDADES_OCULTISTA,
  gerais: HABILIDADES_GERAIS,
};

/** Marcos de progressão por classe. */
export const MARCOS_POR_CLASSE: Readonly<Record<ChaveClasse, readonly MarcoDeClasse[]>> = {
  combatente: MARCOS_COMBATENTE,
  especialista: MARCOS_ESPECIALISTA,
  ocultista: MARCOS_OCULTISTA,
};

/** Catálogo inteiro, na ordem das classes e depois as gerais. */
export const HABILIDADES_PRONTAS: readonly DefinicaoHabilidade[] = [
  ...HABILIDADES_COMBATENTE,
  ...HABILIDADES_ESPECIALISTA,
  ...HABILIDADES_OCULTISTA,
  ...HABILIDADES_GERAIS,
];

/** Definições de um grupo, na ordem do catálogo. */
export function definicoesDoGrupo(grupo: GrupoHabilidade): readonly DefinicaoHabilidade[] {
  return CATALOGO_POR_GRUPO[grupo];
}

/** Habilidades de uma classe, na ordem do catálogo. */
export function habilidadesDaClasse(classe: ChaveClasse): readonly DefinicaoHabilidade[] {
  return definicoesDoGrupo(classe);
}

/** Habilidades sem classe (grupo `gerais`). */
export function habilidadesGerais(): readonly DefinicaoHabilidade[] {
  return definicoesDoGrupo("gerais");
}

/** Habilidades de uma classe já liberadas no NEX atual. */
export function habilidadesDisponiveis(
  classe: ChaveClasse,
  nex: number
): readonly DefinicaoHabilidade[] {
  return habilidadesDaClasse(classe).filter((definicao) => definicao.nexMinimo <= nex);
}

/** Habilidades gerais já liberadas no NEX atual. */
export function habilidadesGeraisDisponiveis(nex: number): readonly DefinicaoHabilidade[] {
  return habilidadesGerais().filter((definicao) => definicao.nexMinimo <= nex);
}

/** Seção do painel de catálogo: um grupo com as habilidades já liberadas. */
export interface SecaoCatalogo {
  grupo: GrupoHabilidade;
  titulo: string;
  definicoes: readonly DefinicaoHabilidade[];
}

/**
 * Seções exibidas para uma ficha: a classe dela primeiro, depois as gerais.
 * Grupo vazio (ou sem nada liberado no NEX) não vira seção.
 */
export function gruposVisiveis(classe: ChaveClasse, nex: number): readonly SecaoCatalogo[] {
  const secoes: SecaoCatalogo[] = [];

  const daClasse = habilidadesDisponiveis(classe, nex);
  if (daClasse.length > 0) {
    secoes.push({ grupo: classe, titulo: ROTULOS_GRUPO[classe], definicoes: daClasse });
  }

  const gerais = habilidadesGeraisDisponiveis(nex);
  if (gerais.length > 0) {
    secoes.push({ grupo: "gerais", titulo: ROTULOS_GRUPO.gerais, definicoes: gerais });
  }

  return secoes;
}

/** Marcos de progressão da classe (vazio quando a classe ainda não tem tabela). */
export function marcosDaClasse(classe: ChaveClasse): readonly MarcoDeClasse[] {
  return MARCOS_POR_CLASSE[classe];
}

/** Definição pela `chave` (a mesma do `arteId` e do id `classe:<chave>`). */
export function definicaoPorChave(chave: string): DefinicaoHabilidade | null {
  return HABILIDADES_PRONTAS.find((definicao) => definicao.chave === chave) ?? null;
}

/** Degraus já liberados no NEX, do menor para o maior custo. */
export function degrausAte(
  definicao: DefinicaoHabilidade,
  nex: number
): readonly DegrauHabilidade[] {
  const degraus = definicao.degraus ?? [];
  return degraus.filter((degrau) => degrau.nex <= nex).sort((a, b) => a.custoPe - b.custoPe);
}

/** Degrau vigente no NEX (o de maior custo já liberado) ou `null`. */
export function degrauNoNex(
  definicao: DefinicaoHabilidade,
  nex: number
): DegrauHabilidade | null {
  const liberados = degrausAte(definicao, nex);
  return liberados.length > 0 ? (liberados[liberados.length - 1] ?? null) : null;
}

/** Custo máximo de PE no NEX (cai para `custoPe` quando não há degraus). */
export function custoPeNoNex(definicao: DefinicaoHabilidade, nex: number): number | null {
  return degrauNoNex(definicao, nex)?.custoPe ?? definicao.custoPe;
}

/** `true` quando todo passo de NEX do catálogo existe na tabela de passos. */
export function nexValidoNoCatalogo(nex: number): boolean {
  return (PASSOS_NEX as readonly number[]).includes(nex);
}

/** `true` quando a chave pertence a uma classe do catálogo `CLASSES`. */
export function classeValidaNoCatalogo(classe: string): boolean {
  return CLASSES.some((definicao) => definicao.chave === classe);
}

/** `true` quando o grupo é uma classe do catálogo ou `gerais`. */
export function grupoValido(grupo: string): grupo is GrupoHabilidade {
  return grupo === "gerais" || classeValidaNoCatalogo(grupo);
}
