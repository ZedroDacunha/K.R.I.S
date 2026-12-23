/**
 * Habilidades de classe prontas → formato de `ficha.habilidades`.
 *
 * Espelha o que `origens.ts` faz com os poderes de Origem, com uma diferença de
 * fluxo: a habilidade de Origem é regerada pelo Wizard quando a Origem muda,
 * enquanto as de classe são **adicionadas sob demanda** pela aba Habilidades.
 * Por isso o id é determinístico (`classe:<chave>`) e a UI recusa duplicata.
 *
 * Funções puras — nada de DOM, store ou `ficha` inteira aqui.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { DefinicaoHabilidade } from "@/lib/dados/habilidades";
import type { Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids gerados pelo catálogo de habilidades de classe. */
export const PREFIXO_HABILIDADE_CLASSE = "classe:";

/** Id determinístico da habilidade gerada pelo catálogo. */
export function idHabilidadeClasse(chave: string): string {
  return `${PREFIXO_HABILIDADE_CLASSE}${chave}`;
}

/** `true` quando o id veio do catálogo de habilidades de classe. */
export function ehHabilidadeDeClasse(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_HABILIDADE_CLASSE);
}

/**
 * Monta a habilidade no formato de `ficha.habilidades`.
 *
 * `arteId` recebe a própria chave: é a mesma usada no manifesto
 * `ARTES_HABILIDADES`, então a arte aparece sem nenhum passo extra.
 *
 * `custo` é o custo base (`custoPe`). Habilidades que escalam com o NEX
 * (Ataque Especial) guardam `degraus` no catálogo; a aba oferece os gastos já
 * liberados lendo a definição pela chave do id, então o valor base nunca
 * esconde a progressão.
 */
export function criarHabilidadeDaClasse(definicao: DefinicaoHabilidade): Habilidade {
  return {
    id: idHabilidadeClasse(definicao.chave),
    nome: definicao.nome,
    descricao: definicao.descricao,
    custo: definicao.custoPe,
    referenciaPagina: definicao.referenciaPagina ?? null,
    arteId: definicao.chave,
  };
}

/**
 * Acrescenta a habilidade do catálogo sem duplicar (id já presente = no-op).
 * Devolve a lista nova e se algo mudou, para a UI decidir o que anunciar.
 */
export function adicionarHabilidadeDaClasse(
  habilidades: readonly Habilidade[],
  definicao: DefinicaoHabilidade
): { habilidades: Habilidade[]; adicionada: boolean } {
  const habilidade = criarHabilidadeDaClasse(definicao);
  if (habilidades.some((item) => item.id === habilidade.id)) {
    return { habilidades: [...habilidades], adicionada: false };
  }
  return { habilidades: [...habilidades, habilidade], adicionada: true };
}
