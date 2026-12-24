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
import { definicaoPorChave, habilidadesDisponiveis } from "@/lib/dados/habilidades";
import type { DefinicaoHabilidade } from "@/lib/dados/habilidades";
import type { ChaveClasse } from "@/lib/dados/classes";
import type { Ficha, Habilidade } from "@/schemas/ficha";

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

/** Habilidades do catálogo já liberadas para a classe no NEX, prontas para a ficha. */
export function habilidadesDeClasseParaFicha(
  classe: ChaveClasse,
  nex: number
): Habilidade[] {
  return habilidadesDisponiveis(classe, nex).map(criarHabilidadeDaClasse);
}

/**
 * Sincroniza as habilidades de classe da ficha com a classe escolhida.
 *
 * - habilidades de Origem e as criadas pelo usuário passam intactas;
 * - as que vieram do catálogo de **outra** classe saem (id determinístico
 *   `classe:<chave>` + `grupo` da definição dizem de quem são);
 * - as da classe atual que faltam entram no fim, na ordem do catálogo.
 *
 * Idempotente: chamar de novo com a mesma classe/NEX devolve o mesmo conteúdo.
 */
export function sincronizarHabilidadesDeClasse(
  habilidades: readonly Habilidade[],
  classe: ChaveClasse,
  nex: number
): Habilidade[] {
  const resultado: Habilidade[] = [];

  for (const habilidade of habilidades) {
    if (!ehHabilidadeDeClasse(habilidade.id)) {
      resultado.push(habilidade);
      continue;
    }

    const definicao = definicaoPorChave(habilidade.id.slice(PREFIXO_HABILIDADE_CLASSE.length));
    // Definição desconhecida não é descartada: pode ser de um catálogo antigo.
    if (definicao === null || definicao.grupo === classe) {
      resultado.push(habilidade);
    }
  }

  for (const habilidade of habilidadesDeClasseParaFicha(classe, nex)) {
    if (!resultado.some((item) => item.id === habilidade.id)) {
      resultado.push(habilidade);
    }
  }

  return resultado;
}

/**
 * Migração para fichas criadas antes do catálogo de habilidades prontas.
 *
 * Aplica as habilidades da classe **uma vez** e marca a ficha com
 * `habilidadesDeClasseSincronizadas`. A marca é o que impede que uma
 * habilidade removida pela pessoa volte na próxima abertura da ficha.
 *
 * Devolve `null` quando não há nada a fazer (ficha já migrada), para o
 * chamador saber se precisa gravar.
 */
export function migrarHabilidadesDeClasse(ficha: Ficha): Ficha | null {
  if (ficha.habilidadesDeClasseSincronizadas === true) return null;

  return {
    ...ficha,
    habilidades: sincronizarHabilidadesDeClasse(
      ficha.habilidades,
      ficha.classe,
      ficha.progressao.nex
    ),
    habilidadesDeClasseSincronizadas: true,
  };
}
