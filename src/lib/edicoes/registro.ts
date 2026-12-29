/**
 * Registro multi-edição do K.R.I.S — contrato `Edicao` e funções de registro/resolução.
 * A implementação concreta da edição `op-1e` vive em `src/lib/edicoes/op-1e/`
 * (Parte 1B, depois que o motor puro existir).
 * Regras: docs/RULES_SPEC.md §12 e docs/ARCHITECTURE.md §5.
 */
import type { ChaveAtributo } from "@/lib/dados/atributos";
import type { ChaveClasse } from "@/lib/dados/classes";
import type { GrauTreinamento, PassoNex } from "@/lib/dados/nex";
import type { ChavePericia, PericiaDef } from "@/lib/dados/pericias";

// ---------------------------------------------------------------------------
// Tipos do contrato
// ---------------------------------------------------------------------------

/**
 * PRNG injetável: sorteia um inteiro entre `minimo` e `maximo` (inclusivos).
 * A implementação padrão usa `crypto.getRandomValues` (RULES_SPEC §4.3).
 */
export type Rng = (minimo: number, maximo: number) => number;

/** Resultado do cálculo de progressão (RULES_SPEC §5). */
export interface ProgressaoCalculada {
  passo: number;
  g: number;
  limitePePorTurno: number;
}

/** Modificadores explícitos das fórmulas (espelha `Modificadores` de src/schemas/ficha.ts). */
export interface ModificadoresEdicao {
  defesa: number;
  dtRitual: number;
  cargaBonus: number;
  deslocamento: number;
}

/** Parâmetros de cálculo dos vitais (RULES_SPEC §8, §9 e §10). */
export interface ParamsVitais {
  classe: ChaveClasse;
  atributos: Record<ChaveAtributo, number>;
  nex: number;
  niveisTranscender: readonly number[];
  /** Variante opcional; ausente preserva o cálculo padrão da edição. */
  desabilitarDescontoTranscender?: boolean;
  /** Sanidade permanente já perdida; ausente = 0 (fichas antigas). */
  perdaSanidadePermanente?: number;
  /** Overrides manuais de máximo (homebrew/poderes); ausente = sem override. */
  sobrescrever?: {
    pv?: number | null;
    pe?: number | null;
    sanidade?: number | null;
  };
  /**
   * Origem da ficha (`progressao.origemId`). Vazio, `"personalizada"` ou slug
   * desconhecido não altera nada — o catálogo aplica bônus só quando conhece o id.
   */
  origemId?: string | null;
  /** Trilha oficial da ficha (`ficha.trilhaId`); bônus de vital só quando existe. */
  trilhaId?: string | null;
}

/** Vitais calculados (valores máximos). */
export interface VitaisCalculados {
  pv: number;
  pe: number;
  sanidade: number;
}

/** Parâmetros de cálculo do teste de atributo (RULES_SPEC §4). */
export interface ParamsTeste {
  atributo: number;
  grau: GrauTreinamento;
  bonusExtras?: number;
  rng?: Rng;
}

/** Resultado de um teste de atributo. */
export interface ResultadoTeste {
  rolagem: number;
  bonusGrau: number;
  bonusExtras: number;
  total: number;
}

/** Parâmetros de cálculo de Defesa e DT de Rituais (RULES_SPEC §6). */
export interface ParamsDefesa {
  agi: number;
  pre: number;
  /**
   * Limite de PE por turno **base** (sem bônus de Origem). É ele que entra na
   * DT de Rituais: o +1 do Universitário vale só para o limite exibido.
   */
  limitePePorTurno: number;
  modificadores: ModificadoresEdicao;
  /** Origem da ficha; bônus de Defesa aplicado quando o catálogo conhece o id. */
  origemId?: string | null;
}

/** Parâmetros de cálculo de carga (RULES_SPEC §7). */
export interface ParamsCarga {
  forca: number;
  cargaBonus: number;
}

/** Estados de carga do inventário. */
export type EstadoCarga = "normal" | "sobrecarga" | "excedido";

/** Termo de uma expressão de dano/crítico (RULES_SPEC §4.4). */
export type TermoExpressao =
  | { tipo: "inteiro"; valor: number }
  | { tipo: "lancamento"; quantidade: number; faces: number };

/** Resultado do parse de uma expressão. */
export interface ExpressaoParseada {
  termos: readonly TermoExpressao[];
}

/** Resultado da validação de criação de atributos (RULES_SPEC §3). */
export interface ValidacaoCriacaoAtributos {
  valido: boolean;
  erros: string[];
}

// ---------------------------------------------------------------------------
// Contrato da edição
// ---------------------------------------------------------------------------

/**
 * Contrato que toda edição de regras deve implementar.
 * A UI resolve a edição uma única vez via `resolverEdicao` e usa só este adaptador —
 * nunca `if (edicaoId === ...)` espalhado pelos componentes.
 */
export interface Edicao {
  /** Identificador estável (ex.: "op-1e"). */
  id: string;
  /** Nome exibido da edição (ex.: "Base da 1ª edição"). */
  nome: string;

  /** Progressão de NEX: passo, G e limite de PE por turno (borda 99% explícita). */
  progressao: {
    calcular(nex: number): ProgressaoCalculada;
  };

  /** Validação de criação de atributos ([0, 3] e soma 9). */
  atributos: {
    validarCriacao(atributos: Record<ChaveAtributo, number>): ValidacaoCriacaoAtributos;
  };

  /** Rolagem e cálculo de teste de atributo. */
  teste: {
    /** Sorteia a rolagem base (Nd20kh1 ou 2d20kl1 conforme o atributo). */
    rolar(atributo: number, rng?: Rng): number;
    /** Bônus do grau de treinamento (+0/+5/+10/+15). */
    bonusGrau(grau: GrauTreinamento): number;
    /** NEX mínimo liberado para o grau (35% para veterano, 70% para expert). */
    nexMinimoGrau(grau: GrauTreinamento): PassoNex;
    /** Teste completo: rolagem + grau + extras, rejeitando grau acima do NEX. */
    calcular(params: ParamsTeste): ResultadoTeste;
  };

  /** PV, PE e Sanidade (fórmulas por classe + Transcender + overrides). */
  vitais: {
    calcular(params: ParamsVitais): VitaisCalculados;
  };

  /** Defesa, DT de Rituais e deslocamento. */
  defesa: {
    calcular(params: ParamsDefesa): { defesa: number; dtRitual: number };
    deslocamentoPadrao(): { metros: number; quadrados: number };
  };

  /** Carga máxima e estados de sobrecarga do inventário. */
  inventario: {
    espacosMaximos(params: ParamsCarga): number;
    estadoCarga(usado: number, espacosMax: number): EstadoCarga;
  };

  /** Parser e avaliador de expressões de dano/crítico (ex.: "2d6+4"). */
  expressoes: {
    parsear(expressao: string): ExpressaoParseada;
    avaliar(expressao: string, rng?: Rng): number;
  };

  /** Tabela de perícias da edição (28 perícias em `op-1e`). */
  pericias: {
    listar(): readonly PericiaDef[];
    porChave(chave: ChavePericia): PericiaDef | undefined;
  };
}

// ---------------------------------------------------------------------------
// Registro
// ---------------------------------------------------------------------------

const registro = new Map<string, Edicao>();

/**
 * Registra (ou substitui) uma edição pelo seu `id`.
 * Substituição é permitida — útil em testes e hot-reload; edições diferentes
 * nunca devem alterar o comportamento de outra (ver AGENTS.md §7).
 */
export function registrarEdicao(edicao: Edicao): void {
  registro.set(edicao.id, edicao);
}

/**
 * Resolve a edição pelo `edicaoId`.
 * Lança erro claro em PT-BR quando a edição não existe.
 */
export function resolverEdicao(edicaoId: string): Edicao {
  const edicao = registro.get(edicaoId);
  if (!edicao) {
    const registradas = listarEdicoesRegistradas();
    const lista =
      registradas.length > 0 ? registradas.join(", ") : "(nenhuma edição registrada)";
    throw new Error(
      `Edição de regras não encontrada: "${edicaoId}". Edições registradas: ${lista}.`
    );
  }
  return edicao;
}

/** Lista os `id`s das edições registradas, em ordem de registro. */
export function listarEdicoesRegistradas(): readonly string[] {
  return Array.from(registro.keys());
}
