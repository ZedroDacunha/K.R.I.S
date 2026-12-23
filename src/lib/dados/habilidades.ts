/**
 * Catálogo de habilidades de classe prontas (base da 1ª edição, `op-1e`).
 *
 * **Origem dos textos:** as descrições vêm do material de referência do autor
 * (mesma decisão registrada em `AGENTS.md` §2 para as `descricaoLonga` das
 * Origens): projeto de fã, gratuito, sem monetização e sem redistribuição do
 * livro. Nada de arte oficial é copiado — as artes do projeto são geradas ou
 * assistidas por IA e ficam em `public/habilidades/`, registradas no manifesto
 * `src/components/ficha/artesHabilidade.ts`.
 *
 * Cada entrada vira uma habilidade da ficha com id determinístico
 * `classe:<chave>` (ver `src/lib/regras/habilidadesClasse.ts`), então
 * adicionar duas vezes não duplica: a segunda é recusada pela própria UI.
 *
 * Campo `custoPe` é o **custo base** que a ficha usa no botão de gastar PE.
 * Habilidades cujo custo cresce com o NEX (ex.: Ataque Especial) explicam a
 * progressão no texto e começam no custo do primeiro degrau.
 *
 * Como acrescentar uma habilidade (1 entrada por vez):
 * 1. crie a `chave` em snake_case sem acentos — ela é o `arteId` do manifesto;
 * 2. preencha nome, descrição, custo base, NEX mínimo e (se souber) a página;
 * 3. rode `npm test` — os testes checam id único, classe válida, NEX da tabela
 *    de passos e descrição não vazia.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "./classes";
import { CLASSES } from "./classes";
import { PASSOS_NEX } from "./nex";

/** Definição estática de uma habilidade de classe pronta. */
export interface DefinicaoHabilidadeClasse {
  /** Slug em snake_case sem acentos: vira `classe:<chave>` e o `arteId`. */
  chave: string;
  classe: ChaveClasse;
  nome: string;
  /** Descrição do material de referência (uso pessoal). */
  descricao: string;
  /** Custo base em PE (`null` = habilidade sem custo). */
  custoPe: number | null;
  /** NEX em que a habilidade é liberada. */
  nexMinimo: number;
  /** Referência do material do autor (opcional). */
  referenciaPagina?: string | null;
}

/** Catálogo completo, em ordem de classe e de NEX. */
export const HABILIDADES_DE_CLASSE: readonly DefinicaoHabilidadeClasse[] = [
  {
    chave: "ataque_especial",
    classe: "combatente",
    nome: "Ataque Especial",
    descricao:
      "Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou na rolagem de dano. Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5 (veja a Tabela 1.3). Você pode aplicar cada bônus de +5 em ataque ou dano. Por exemplo, em NEX 55%, você pode gastar 4 PE para receber +5 no teste de ataque e +10 na rolagem de dano.",
    custoPe: 2,
    nexMinimo: 5,
  },
];

/** Habilidades de uma classe, na ordem do catálogo. */
export function habilidadesDaClasse(
  classe: ChaveClasse
): readonly DefinicaoHabilidadeClasse[] {
  return HABILIDADES_DE_CLASSE.filter((definicao) => definicao.classe === classe);
}

/** Habilidades já liberadas para a classe no NEX atual. */
export function habilidadesDisponiveis(
  classe: ChaveClasse,
  nex: number
): readonly DefinicaoHabilidadeClasse[] {
  return habilidadesDaClasse(classe).filter((definicao) => definicao.nexMinimo <= nex);
}

/** `true` quando todo passo de NEX do catálogo existe na tabela de passos. */
export function nexValidoNoCatalogo(nex: number): boolean {
  return (PASSOS_NEX as readonly number[]).includes(nex);
}

/** `true` quando a chave pertence a uma classe do catálogo `CLASSES`. */
export function classeValidaNoCatalogo(classe: string): boolean {
  return CLASSES.some((definicao) => definicao.chave === classe);
}
