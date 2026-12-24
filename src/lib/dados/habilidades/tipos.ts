/**
 * Tipos do catálogo de habilidades prontas.
 *
 * O catálogo é separado por **grupo**: uma lista por classe (combatente,
 * especialista, ocultista) e uma lista de habilidades **gerais**, que não
 * dependem de classe. Cada grupo vive no seu próprio arquivo para que o texto
 * de uma classe nunca encoste no da outra.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "../classes";

/** Grupo do catálogo: uma classe ou as habilidades sem classe. */
export type GrupoHabilidade = ChaveClasse | "gerais";

/**
 * Degrau de uma habilidade cujo custo cresce com o NEX (ex.: Ataque Especial).
 *
 * `custoPe` é o **máximo** de PE que se pode gastar a partir daquele NEX e
 * `bonus` é o bônus total que esse gasto entrega — é assim que as tabelas
 * descrevem as habilidades escalonadas: Ataque Especial 2 PE/+5 no NEX 5%,
 * 3 PE/+10 no 25%, 4 PE/+15 no 55% e 5 PE/+20 no 85%; Perito 2 PE/+1d6,
 * 3 PE/+1d8, 4 PE/+1d10 e 5 PE/+1d12 nos mesmos NEX.
 */
export interface DegrauHabilidade {
  /** NEX a partir do qual o degrau está liberado. */
  nex: number;
  /** Máximo de PE que a habilidade pode custar nesse degrau. */
  custoPe: number;
  /**
   * Bônus entregue por esse gasto, como texto curto: `+5` (fixo, Ataque
   * Especial) ou `+1d6` (dado, Perito). Já vem com o sinal.
   */
  bonus: string;
}

/** Definição estática de uma habilidade pronta. */
export interface DefinicaoHabilidade {
  /** Slug em snake_case sem acentos: vira `classe:<chave>` e o `arteId`. */
  chave: string;
  /** Classe dona da habilidade, ou `gerais`. */
  grupo: GrupoHabilidade;
  nome: string;
  /** Descrição do material de referência (uso pessoal). */
  descricao: string;
  /** Custo base em PE (`null` = habilidade sem custo). */
  custoPe: number | null;
  /** NEX em que a habilidade é liberada. */
  nexMinimo: number;
  /** Referência do material do autor (opcional). */
  referenciaPagina?: string | null;
  /** Degraus de custo/bônus por NEX (opcional). */
  degraus?: readonly DegrauHabilidade[];
}

/** Marco da tabela de progressão da classe (nome + NEX, sem regra própria). */
export interface MarcoDeClasse {
  /** NEX em que o marco é recebido. */
  nex: number;
  /** Nome do marco, como na tabela do material de referência. */
  nome: string;
  /** Detalhe curto do próprio material (ex.: `2 PE, +5`). */
  detalhe?: string;
  /** Chave da habilidade pronta correspondente, quando existir no catálogo. */
  chave?: string;
}
