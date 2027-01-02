/**
 * Condições contínuas de dano por turno — motor puro de regras.
 *
 * Este arquivo **não conhece React, Zustand, DOM, IndexedDB, Supabase nem
 * rede**. Recebe dados simples (arrays de condições) e devolve o próximo
 * estado, para que a ficha inteira use a mesma matemática.
 *
 * Regras implementadas para a condição de desgaste contínuo **Hemorragia**
 * (usada pelo ritual Descarnar):
 *
 *  - dano contínuo rolado no início de cada turno do alvo afetado;
 *  - o alvo faz um teste de Fortitude (DT de rituais do conjurador) no início
 *    do turno: falhar causa o dano contínuo e **zera** os sucessos seguidos;
 *  - passar soma +1 no contador de sucessos consecutivos;
 *  - ao atingir **2 sucessos seguidos (2/2)**, a condição é encerrada;
 *  - as condições do sistema usam ids determinísticos
 *    `sistema-hemorragia-*` dentro de `ficha.condicoes`, preservando as
 *    condições livres do usuário e as condições automáticas de outros
 *    motores (Ferimentos & Morte, Sanidade & Insanidade).
 *
 * Retrocompatibilidade: o estado da condição é persistido dentro da própria
 * condição (nome/duracao/descricao) em `ficha.condicoes`, sem alterar o
 * schema `1.0.0`. IDs malformados são ignorados sem erro.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Condicao } from "@/schemas/ficha";
import { ehCondicaoSistemaContinua, PREFIXO_CONDICAO_CONTINUA } from "./condicoesSistema";

export { ehCondicaoSistemaContinua, PREFIXO_CONDICAO_CONTINUA } from "./condicoesSistema";

/** Expressões de dano contínuo por forma do ritual Descarnar. */
export const EXPRESSAO_DANO_CONTINGENTE_BASICA = "2d8";
export const EXPRESSAO_DANO_CONTINGENTE_DISCENTE = "4d8";
/** Bônus de dano corpo a corpo da forma Verdadeira (modo sustentado). */
export const BONUS_ATAQUE_CORPO_A_CORPO_VERDADEIRA = "4d8";
/** Sucessos consecutivos necessários para encerrar a condição. */
export const SUCESSOS_PARA_ENCERRAR_HEMORRAGIA = 2;

/** Forma do ritual Descarnar usada nas funções de impacto. */
export type FormaDescarnar = "basica" | "discente" | "verdadeira";

/** Resultado da divisão de dano entre corte e Sangue. */
export interface DivisaoDanoMetadeMetade {
  corte: number;
  sangue: number;
}

/**
 * Divide o dano total igualmente entre dano físico de corte e dano
 * paranormal de Sangue.
 *
 * Regra para números ímpares: `corte = Math.floor(total / 2)` e
 * `sangue = total - corte`. Valores negativos ou não numéricos caem em 0.
 */
export function dividirDanoMetadeMetade(total: number): DivisaoDanoMetadeMetade {
  if (!Number.isFinite(total) || total <= 0) {
    return { corte: 0, sangue: 0 };
  }
  const inteiro = Math.trunc(total);
  const corte = Math.floor(inteiro / 2);
  return { corte, sangue: inteiro - corte };
}

// ---------------------------------------------------------------------------
// Impacto do ritual Descarnar
// ---------------------------------------------------------------------------

/** Parâmetros para resolver o impacto do ritual Descarnar. */
export interface ParamsResolverImpactoDescarnar {
  forma: FormaDescarnar;
  /** Total já rolado para o dano direto da forma (ex.: resultado de `6d8`). */
  totalDano: number;
  /** `true` quando o alvo passou no teste de resistência inicial (Fortitude parcial). */
  passouResistenciaInicial: boolean;
}

/** Resultado do impacto do ritual Descarnar. */
export interface ResultadoImpactoDescarnar {
  forma: FormaDescarnar;
  /** Expressão de dano direto da forma (ex.: `"6d8"`). */
  expressaoDanoBase: string;
  /** Expressão de dano da condição contínua (ex.: `"2d8"`). */
  expressaoDanoContingente: string;
  /** Dano aplicado (total ou metade, conforme a resistência). */
  danoAplicado: number;
  /** Divisão do dano aplicado em corte e Sangue. */
  divisao: DivisaoDanoMetadeMetade;
  /** `true` quando a condição contínua foi imposta. */
  aplicouCondicaoContinua: boolean;
  /** Bônus de dano corpo a corpo da forma Verdadeira, se houver. */
  bonusAtaqueCorpoACorpo: string | null;
  /** `true` quando a forma é sustentada (Verdadeira). */
  modoSustentado: boolean;
  explicacao: string;
}

/**
 * Resolve o impacto do ritual Descarnar.
 *
 * - **Básica**: dano direto `6d8`, condição contínua `2d8`;
 * - **Discente**: dano direto `10d8`, condição contínua `4d8`;
 * - **Verdadeira**: modo sustentado pessoal com bônus corpo a corpo `+4d8`
 *   e condição contínua aplicada nos acertos `2d8`.
 *
 * Se `passouResistenciaInicial === true`, aplica metade do dano
 * (`Math.floor(totalDano / 2)`) e **não** impõe a condição contínua.
 * Se `passouResistenciaInicial === false`, aplica o dano total dividido em
 * `{ corte, sangue }` e impõe a condição contínua.
 */
export function resolverImpactoDescarnar({
  forma,
  totalDano,
  passouResistenciaInicial,
}: ParamsResolverImpactoDescarnar): ResultadoImpactoDescarnar {
  const expressaoBase =
    forma === "discente" ? "10d8" : forma === "verdadeira" ? BONUS_ATAQUE_CORPO_A_CORPO_VERDADEIRA : "6d8";
  const expressaoContingente =
    forma === "discente" ? EXPRESSAO_DANO_CONTINGENTE_DISCENTE : EXPRESSAO_DANO_CONTINGENTE_BASICA;

  const danoSeguro = Number.isFinite(totalDano) ? Math.max(0, Math.trunc(totalDano)) : 0;
  const danoAplicado = passouResistenciaInicial
    ? Math.floor(danoSeguro / 2)
    : danoSeguro;
  const divisao = dividirDanoMetadeMetade(danoAplicado);

  if (forma === "verdadeira") {
    return {
      forma,
      expressaoDanoBase: expressaoBase,
      expressaoDanoContingente: expressaoContingente,
      danoAplicado,
      divisao,
      aplicouCondicaoContinua: !passouResistenciaInicial,
      bonusAtaqueCorpoACorpo: BONUS_ATAQUE_CORPO_A_CORPO_VERDADEIRA,
      modoSustentado: true,
      explicacao:
        "Forma Verdadeira ativa o modo sustentado pessoal: ataques corpo a corpo do conjurador recebem +4d8 de dano de Sangue e aplicam a condição contínua Hemorragia (2d8) nos acertos.",
    };
  }

  return {
    forma,
    expressaoDanoBase: expressaoBase,
    expressaoDanoContingente: expressaoContingente,
    danoAplicado,
    divisao,
    aplicouCondicaoContinua: !passouResistenciaInicial,
    bonusAtaqueCorpoACorpo: null,
    modoSustentado: false,
    explicacao: passouResistenciaInicial
      ? `Resistência inicial passou: dano reduzido à metade (${danoAplicado}) e condição contínua não imposta.`
      : `Resistência inicial falhou: dano total ${danoAplicado} (${divisao.corte} corte / ${divisao.sangue} Sangue) e condição contínua imposta.`,
  };
}

// ---------------------------------------------------------------------------
// Persistência da condição contínua em `ficha.condicoes`
// ---------------------------------------------------------------------------

/** Estado lido de uma condição contínua Hemorragia. */
export interface LeituraCondicaoHemorragia {
  id: string;
  nome: string;
  /** Expressão do dano contínuo (`"2d8"` ou `"4d8"`). */
  expressaoDano: string;
  /** Contador de sucessos consecutivos (0 a 2). */
  sucessosConsecutivos: number;
  /** DT do teste de Fortitude, quando declarado. */
  dt: number | null;
}

/** Lê o contador de sucessos no formato `0/2`, `1/2` ou `sucessos 1`. */
function lerSucessosDoTexto(texto: string | null): number | null {
  const fontes = [texto ?? ""];
  for (const fonte of fontes) {
    const fracao = fonte.match(/(\d+)\s*\/\s*(\d+)/);
    if (fracao) {
      const valor = Number(fracao[1]);
      if (Number.isFinite(valor)) return Math.max(0, Math.trunc(valor));
    }
    const sucessos = fonte.match(/(\d+)\s+sucessos?/i);
    if (sucessos) {
      const valor = Number(sucessos[1]);
      if (Number.isFinite(valor)) return Math.max(0, Math.trunc(valor));
    }
  }
  return null;
}

/** Lê a expressão de dano (`2d8`/`4d8`) do nome ou da descrição. */
function lerExpressaoDano(texto: string | null): string | null {
  const fontes = [texto ?? ""];
  for (const fonte of fontes) {
    const correspondencia = fonte.match(/(\d+d\d+)/i);
    if (correspondencia) return correspondencia[1];
  }
  return null;
}

/** Lê o DT (número) da descrição, no formato `DT 15`. */
function lerDtDoTexto(texto: string | null): number | null {
  const correspondencia = (texto ?? "").match(/\bDT\s*(\d+)\b/i);
  if (!correspondencia) return null;
  const valor = Number(correspondencia[1]);
  return Number.isFinite(valor) ? valor : null;
}

/**
 * Lê todas as condições contínuas Hemorragia de `ficha.condicoes`.
 *
 * Faz parse seguro: condições com id malformado ou sem expressão de dano
 * são ignoradas. O contador de sucessos fica limitado a 0–2.
 */
export function lerCondicoesHemorragia(
  condicoes: readonly Condicao[] = []
): LeituraCondicaoHemorragia[] {
  const leituras: LeituraCondicaoHemorragia[] = [];

  for (const condicao of condicoes) {
    if (!ehCondicaoSistemaContinua(condicao.id)) continue;
    const expressao = lerExpressaoDano(condicao.nome) ?? lerExpressaoDano(condicao.descricao);
    if (!expressao) continue;
    const sucessos = lerSucessosDoTexto(condicao.duracao) ?? lerSucessosDoTexto(condicao.nome);
    const sucessosLimitado = sucessos !== null
      ? Math.max(0, Math.min(SUCESSOS_PARA_ENCERRAR_HEMORRAGIA, sucessos))
      : 0;
    leituras.push({
      id: condicao.id,
      nome: condicao.nome,
      expressaoDano: expressao,
      sucessosConsecutivos: sucessosLimitado,
      dt: lerDtDoTexto(condicao.descricao),
    });
  }

  return leituras;
}

/** Constrói a condição contínua Hemorragia no formato persistido. */
function construirCondicaoHemorragia(
  id: string,
  expressaoDano: string,
  dt: number | null
): Condicao {
  const descricao =
    `Condição de dano contínuo: ${expressaoDano} de Sangue por turno no início ` +
    `do turno do alvo. Teste de Fortitude` +
    (dt !== null ? ` contra DT ${dt}` : " contra o DT de rituais do conjurador") +
    ". Falhar causa o dano contínuo e zera os sucessos seguidos; dois sucessos seguidos encerram a condição."
  return {
    id,
    nome: `Hemorragia (${expressaoDano})`,
    descricao,
    duracao: "sucessos 0/2",
  };
}

/** Encontrar o próximo sufixo sequencial para o id da condição. */
function proximoIdHemorragia(condicoes: readonly Condicao[]): string {
  const existentes = condicoes
    .map((condicao) => condicao.id)
    .filter((id) => ehCondicaoSistemaContinua(id));
  let sequencia = 1;
  while (existentes.includes(`${PREFIXO_CONDICAO_CONTINUA}${String(sequencia).padStart(2, "0")}`)) {
    sequencia += 1;
  }
  return `${PREFIXO_CONDICAO_CONTINUA}${String(sequencia).padStart(2, "0")}`;
}

/**
 * Adiciona uma condição contínua Hemorragia a `ficha.condicoes`.
 *
 * Preserva a ordem e o conteúdo das condições livres e de outros motores.
 * Se um id for informado e já existir, a condição anterior é substituída.
 */
export function aplicarCondicaoHemorragia(
  condicoes: readonly Condicao[],
  expressaoDano: "2d8" | "4d8",
  dt?: number | null
): { condicoes: Condicao[]; id: string; adicionada: boolean } {
  const expressao =
    expressaoDano === EXPRESSAO_DANO_CONTINGENTE_DISCENTE
      ? EXPRESSAO_DANO_CONTINGENTE_DISCENTE
      : EXPRESSAO_DANO_CONTINGENTE_BASICA;
  const dtSeguro = dt === undefined || dt === null || !Number.isFinite(dt)
    ? null
    : Math.max(0, Math.trunc(dt));

  const semHemorragia = condicoes.filter((condicao) => !ehCondicaoSistemaContinua(condicao.id));
  const id = proximoIdHemorragia(condicoes);
  const condicao = construirCondicaoHemorragia(id, expressao, dtSeguro);

  return {
    condicoes: [...semHemorragia, condicao],
    id,
    adicionada: true,
  };
}

/**
 * Remove uma condição contínua Hemorragia pelo id.
 *
 * Preserva as demais condições (livres e de outros motores) na ordem original.
 */
export function removerCondicaoHemorragia(
  condicoes: readonly Condicao[],
  id: string
): Condicao[] {
  return condicoes.filter((condicao) => condicao.id !== id);
}

// ---------------------------------------------------------------------------
// Ciclo de turno da condição contínua
// ---------------------------------------------------------------------------

/** Resultado do processamento de um turno da condição contínua. */
export interface ResultadoProcessarTurnoHemorragia {
  condicoes: readonly Condicao[];
  /** `true` quando o alvo falhou no Fortitude e deve rolar o dano contínuo. */
  deveRolarDano: boolean;
  /** Expressão do dano contínuo da condição afetada. */
  expressaoDano: string;
  /** `true` quando a condição foi encerrada (2 sucessos seguidos). */
  encerrada: boolean;
}

/**
 * Processa o início de um turno para uma condição contínua Hemorragia.
 *
 * - `passouFortitude === false`: zera os sucessos consecutivos para 0, sinaliza
 *   que deve rolar o dano contínuo e mantém a condição;
 * - `passouFortitude === true`: incrementa o contador; ao atingir
 *   `2/2`, remove a condição e sinaliza encerramento.
 *
 * Se o id não existir, devolve as condições inalteradas sem sinalizar nada.
 */
export function processarTurnoHemorragia(
  condicoes: readonly Condicao[],
  id: string,
  { passouFortitude }: { passouFortitude: boolean }
): ResultadoProcessarTurnoHemorragia {
  const semTarget = condicoes.filter((condicao) => condicao.id !== id);
  const target = condicoes.find((condicao) => condicao.id === id);
  if (!target || !ehCondicaoSistemaContinua(id)) {
    return {
      condicoes,
      deveRolarDano: false,
      expressaoDano: "",
      encerrada: false,
    };
  }

  const expressao =
    lerExpressaoDano(target.nome) ?? lerExpressaoDano(target.descricao) ?? "";
  if (!expressao) {
    return {
      condicoes,
      deveRolarDano: false,
      expressaoDano: "",
      encerrada: false,
    };
  }

  if (!passouFortitude) {
    const atualizada: Condicao = {
      ...target,
      duracao: `sucessos 0/${SUCESSOS_PARA_ENCERRAR_HEMORRAGIA}`,
    };
    return {
      condicoes: [...semTarget, atualizada],
      deveRolarDano: true,
      expressaoDano: expressao,
      encerrada: false,
    };
  }

  const sucessosAtuais =
    lerSucessosDoTexto(target.duracao) ?? lerSucessosDoTexto(target.nome) ?? 0;
  const proximoSucesso = Math.min(SUCESSOS_PARA_ENCERRAR_HEMORRAGIA, sucessosAtuais + 1);

  if (proximoSucesso >= SUCESSOS_PARA_ENCERRAR_HEMORRAGIA) {
    return {
      condicoes: semTarget,
      deveRolarDano: false,
      expressaoDano: expressao,
      encerrada: true,
    };
  }

  const atualizada: Condicao = {
    ...target,
    duracao: `sucessos ${proximoSucesso}/${SUCESSOS_PARA_ENCERRAR_HEMORRAGIA}`,
  };
  return {
    condicoes: [...semTarget, atualizada],
    deveRolarDano: false,
    expressaoDano: expressao,
    encerrada: false,
  };
}
