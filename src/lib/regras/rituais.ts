/**
 * Regras puras dos Rituais (capítulo 5).
 *
 * Nada aqui toca DOM, React, Zustand, Dexie, Supabase ou rede. Todo cálculo que
 * depende de sorteio recebe o resultado já rolado (RNG injetável na camada que
 * chama). O motor **não** conhece rituais prontos: ele recebe o ritual criado
 * pelo usuário e aplica as tabelas de `src/lib/dados/rituais.ts`.
 *
 * Retrocompatibilidade: `circulo`, `forma`, `discente` e `verdadeira` são
 * opcionais no schema 1.0.0. Quando faltam, valem os fallbacks documentados:
 * 1º círculo, forma básica e nenhuma variante. Um ritual antigo nunca é
 * rejeitado só por não ter os campos novos.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ElementoAfinidade } from "@/schemas/ficha";
import type { Ritual, VarianteRitual } from "@/schemas/ficha";

import {
  BONUS_DT_AREA_NAO_PERCEBIDA,
  BONUS_DT_CUSTO_PARANORMAL,
  CIRCULO_MAXIMO_OCULTISTA_POR_NEX,
  CUSTO_MANUTENCAO_SUSTENTADO,
  CUSTO_PE_POR_CIRCULO,
  DTS_CONCENTRACAO,
  ELEMENTOS_RITUAL,
  PERDA_SAN_PERM_MEDO_POR_FORMA,
  ROTULOS_CONDICAO_CONCENTRACAO,
} from "@/lib/dados/rituais";
import type {
  CirculoRitual,
  CondicaoConcentracao,
  ElementoRitualFicha,
  FormaRitual,
  OrigemAprendizadoRitual,
} from "@/lib/dados/rituais";

// ---------------------------------------------------------------------------
// Círculo, custo e limite de rituais
// ---------------------------------------------------------------------------

/** `true` quando o número é um círculo válido (1 a 4). */
export function ehCirculoRitual(valor: number): valor is CirculoRitual {
  return valor === 1 || valor === 2 || valor === 3 || valor === 4;
}

/**
 * Círculo gravado no ritual, com fallback para fichas antigas.
 * Valores fora de 1–4 também caem no 1º círculo: preferimos degradar a ficha
 * antiga de forma previsível a lançar erro no meio de um cálculo de UI.
 */
export function circuloDoRitual(ritual: Pick<Ritual, "circulo">): CirculoRitual {
  return ritual.circulo !== undefined && ehCirculoRitual(ritual.circulo)
    ? ritual.circulo
    : 1;
}

/** Custo base em PE pelo círculo: 1 → 1, 2 → 3, 3 → 6, 4 → 10. */
export function obterCustoBaseRitual(circulo: number): number {
  if (!ehCirculoRitual(circulo)) {
    throw new Error(`Círculo de ritual inválido: "${circulo}". Use 1, 2, 3 ou 4.`);
  }
  return CUSTO_PE_POR_CIRCULO[circulo];
}

/**
 * Maior círculo que um Ocultista pode conjurar no NEX informado.
 * Faixas: 5–20 → 1, 25–50 → 2, 55–80 → 3, 85–99 → 4. Abaixo de NEX 5%
 * (ficha em criação) também devolve 1.
 */
export function obterCirculoMaximoOcultista(nex: number): CirculoRitual {
  const nexSeguro = Number.isFinite(nex) ? Math.max(0, nex) : 0;
  let maximo: CirculoRitual = 1;
  for (const faixa of CIRCULO_MAXIMO_OCULTISTA_POR_NEX) {
    if (nexSeguro >= faixa.nexMinimo) maximo = faixa.circuloMaximo;
  }
  return maximo;
}

/** Limite de rituais aprendidos com o poder Aprender Ritual: igual ao Intelecto. */
export function calcularLimiteRituaisAprendidos(intelecto: number): number {
  const valor = Number.isFinite(intelecto) ? Math.trunc(intelecto) : 0;
  return Math.max(0, valor);
}

/** Contagem de rituais por origem de aprendizado. */
export interface ContagemRituaisPorOrigem {
  total: number;
  classe: number;
  /** Rituais comprados com o poder Aprender Ritual. */
  aprenderRitual: number;
  /** Itens, patronos, recompensas e fichas antigas sem `origemAprendizado`. */
  outro: number;
  /** Limite de vagas de Aprender Ritual (Intelecto). */
  limiteAprenderRitual: number;
  /** `true` quando há mais rituais de Aprender Ritual do que vagas. */
  excedeuLimite: boolean;
  /** `true` quando a ficha tem ritual antigo sem origem declarada. */
  temOrigemDesconhecida: boolean;
}

/**
 * Conta rituais por origem. Fichas antigas (campo ausente) entram em `outro`:
 * assim uma ficha importada nunca é bloqueada retroativamente por um limite
 * que ela não conhecia. A UI avisa que a origem pode ser reclassificada.
 */
export function contarRituaisPorOrigem(
  rituais: readonly Pick<Ritual, "origemAprendizado">[],
  intelecto: number
): ContagemRituaisPorOrigem {
  const contagem = {
    total: rituais.length,
    classe: 0,
    aprenderRitual: 0,
    outro: 0,
    limiteAprenderRitual: calcularLimiteRituaisAprendidos(intelecto),
    excedeuLimite: false,
    temOrigemDesconhecida: false,
  };

  for (const ritual of rituais) {
    const origem: OrigemAprendizadoRitual = ritual.origemAprendizado ?? "outro";
    if (origem === "classe") contagem.classe += 1;
    else if (origem === "aprender_ritual") contagem.aprenderRitual += 1;
    else contagem.outro += 1;
    if (ritual.origemAprendizado === undefined) contagem.temOrigemDesconhecida = true;
  }

  contagem.excedeuLimite = contagem.aprenderRitual > contagem.limiteAprenderRitual;
  return contagem;
}

// ---------------------------------------------------------------------------
// Conjuração
// ---------------------------------------------------------------------------

/** Parâmetros do custo de conjuração de uma forma. */
export interface ParamsCustoConjuracao {
  circulo: number;
  forma?: FormaRitual;
  /** Variante Discente declarada no ritual (ausente = forma indisponível). */
  discente?: VarianteRitual;
  /** Variante Verdadeira declarada no ritual (ausente = forma indisponível). */
  verdadeira?: VarianteRitual;
  /** Redução de PE de habilidades/poderes; nunca deixa o custo abaixo de 0. */
  reducaoPe?: number;
}

/** Custo detalhado de uma conjuração. */
export interface CustoConjuracao {
  circulo: number;
  forma: FormaRitual;
  custoBase: number;
  custoExtra: number;
  reducaoAplicada: number;
  /** `max(0, base + extra − reducaoPe)`. */
  custoTotal: number;
}

/**
 * Custo de conjuração de uma forma:
 * `custoTotal = max(0, custoBaseDoCírculo + custoExtraDaForma − reducaoPe)`.
 * Forma Discente/Verdadeira sem a variante declarada é erro de uso — a UI
 * bloqueia antes; aqui lançamos mensagem em PT-BR.
 */
export function calcularCustoConjuracao({
  circulo,
  forma = "basica",
  discente,
  verdadeira,
  reducaoPe = 0,
}: ParamsCustoConjuracao): CustoConjuracao {
  const custoBase = obterCustoBaseRitual(circulo);
  let custoExtra = 0;

  if (forma === "discente") {
    if (!discente) {
      throw new Error("Este ritual não possui a forma Discente.");
    }
    custoExtra = discente.custoExtraPe;
  } else if (forma === "verdadeira") {
    if (!verdadeira) {
      throw new Error("Este ritual não possui a forma Verdadeira.");
    }
    custoExtra = verdadeira.custoExtraPe;
  }

  const reducaoSegura = Number.isFinite(reducaoPe) ? Math.max(0, Math.trunc(reducaoPe)) : 0;
  const reducaoAplicada = Math.min(reducaoSegura, custoBase + custoExtra);

  return {
    circulo,
    forma,
    custoBase,
    custoExtra,
    reducaoAplicada,
    custoTotal: Math.max(0, custoBase + custoExtra - reducaoAplicada),
  };
}

/** Custo de um ritual na forma básica, usando o círculo com fallback. */
export function calcularCustoBasicoRitual(ritual: Pick<Ritual, "circulo">): number {
  return obterCustoBaseRitual(circuloDoRitual(ritual));
}

/** Variante da forma escolhida, se existir. */
export function varianteDaForma(
  ritual: Pick<Ritual, "discente" | "verdadeira">,
  forma: FormaRitual
): VarianteRitual | undefined {
  if (forma === "discente") return ritual.discente;
  if (forma === "verdadeira") return ritual.verdadeira;
  return undefined;
}

/**
 * Pré-requisitos da conjuração. `custoTotalPe` já deve vir de
 * `calcularCustoConjuracao`; os bônus de limite (ex.: Presença Poderosa) entram
 * separados e **não** mudam a DT de Rituais.
 */
export interface ParamsValidarConjuracao {
  ritual: Ritual;
  forma: FormaRitual;
  custoTotalPe: number;
  /** Maior círculo que o conjurador alcança no NEX atual. */
  circuloMaximoDisponivel: number;
  /** Limite de PE por turno exibido na ficha. */
  limitePePorTurno: number;
  /** Bônus de limite válido apenas para conjurar rituais. */
  bonusLimitePeRitual?: number;
  /** Afinidade elemental da ficha (nunca Medo). */
  afinidadeElemento?: ElementoAfinidade | null;
  /** O conjurador tem os componentes ritualísticos em mãos? */
  temComponentes: boolean;
  /** O conjurador tem ao menos uma mão livre? */
  maoLivre: boolean;
  /** O conjurador é um agente Marcado pelo Outro Lado? */
  ehMarcado: boolean;
}

/** Resultado da checagem de pré-requisitos. */
export interface ValidacaoConjuracao {
  valido: boolean;
  erros: string[];
  avisos: string[];
  /** Custo máximo permitido neste turno (limite + bônus de ritual). */
  limiteEfetivoPe: number;
  /** `true` quando o elemento é Medo e as regras especiais se aplicam. */
  ritualDeMedo: boolean;
  /** `true` quando o custo consome a afinidade (dispensa componentes). */
  afinidadeDispensaComponentes: boolean;
}

/**
 * Valida os pré-requisitos antes de gastar qualquer PE/SAN.
 *
 * Regras de Medo: não exige componentes, não aceita afinidade e não tem teste
 * de resistência; só pode ser conjurado por um Marcado. Para os demais
 * elementos, a afinidade correspondente dispensa os componentes ritualísticos.
 */
export function validarPreRequisitosConjuracao({
  ritual,
  forma,
  custoTotalPe,
  circuloMaximoDisponivel,
  limitePePorTurno,
  bonusLimitePeRitual = 0,
  afinidadeElemento,
  temComponentes,
  maoLivre,
  ehMarcado,
}: ParamsValidarConjuracao): ValidacaoConjuracao {
  const erros: string[] = [];
  const avisos: string[] = [];
  const definicao = ELEMENTOS_RITUAL.find((item) => item.chave === ritual.elemento);
  const ritualDeMedo = ritual.elemento === "medo";
  const variante = varianteDaForma(ritual, forma);
  const circulo = circuloDoRitual(ritual);
  const limiteEfetivoPe =
    Math.max(0, limitePePorTurno) + Math.max(0, bonusLimitePeRitual);

  if (forma !== "basica" && !variante) {
    erros.push(`Este ritual não possui a forma ${forma === "discente" ? "Discente" : "Verdadeira"}.`);
  }

  if (!ehCirculoRitual(circuloMaximoDisponivel)) {
    erros.push("Círculo máximo disponível inválido.");
  } else if (circulo > circuloMaximoDisponivel) {
    erros.push(
      `O ${circulo}º círculo exige um NEX maior (máximo atual: ${circuloMaximoDisponivel}º círculo).`
    );
  }

  if (variante?.circuloMinimo !== undefined && variante.circuloMinimo > circuloMaximoDisponivel) {
    erros.push(
      `Esta forma exige o ${variante.circuloMinimo}º círculo ou superior (máximo atual: ${circuloMaximoDisponivel}º).`
    );
  }

  if (ritualDeMedo) {
    if (!ehMarcado) {
      erros.push("Rituais de Medo só podem ser conjurados por um Marcado pelo Outro Lado.");
    }
    avisos.push("Ritual de Medo: sem componentes, sem afinidade e sem teste de resistência.");
  } else {
    const afinidadeDispensa =
      Boolean(definicao?.permiteAfinidade) &&
      afinidadeElemento !== null &&
      afinidadeElemento !== undefined &&
      afinidadeElemento === ritual.elemento;

    // O campo do ritual manda; sem ele, vale o padrão do elemento. Um ritual
    // legado `generico` não tem definição e, portanto, não exige componentes.
    const exigeComponentes =
      ritual.exigeComponentes ?? definicao?.exigeComponentes ?? false;
    if (exigeComponentes && !afinidadeDispensa && !temComponentes) {
      erros.push("Faltam os componentes ritualísticos exigidos por este elemento.");
    }
    if (afinidadeDispensa) {
      avisos.push("Afinidade elemental: componentes dispensados.");
    }
    if (!maoLivre) {
      erros.push("É preciso ao menos uma mão livre para executar o ritual.");
    }
    const exigeAfinidade = variante?.exigeAfinidade === true;
    if (exigeAfinidade && !afinidadeDispensa) {
      erros.push("Esta forma exige Afinidade com o elemento do ritual.");
    }
  }

  if (custoTotalPe > limiteEfetivoPe) {
    erros.push(
      `Custo de ${custoTotalPe} PE excede o limite de ${limiteEfetivoPe} PE por turno.`
    );
  }

  if (ritual.execucao === "maior_que_completa") {
    avisos.push("Execução maior que completa: o conjurador fica desprevenido enquanto conjura.");
  }

  return {
    valido: erros.length === 0,
    erros,
    avisos,
    limiteEfetivoPe,
    ritualDeMedo,
    afinidadeDispensaComponentes:
      !ritualDeMedo &&
      Boolean(definicao?.permiteAfinidade) &&
      Boolean(afinidadeElemento) &&
      afinidadeElemento === ritual.elemento,
  };
}

// ---------------------------------------------------------------------------
// DTs
// ---------------------------------------------------------------------------

/** Resultado da DT de concentração. */
export interface DtConcentracao {
  condicao: CondicaoConcentracao;
  /** `null` quando não há teste (sem pressão). */
  dt: number | null;
  exigeTeste: boolean;
  /** Dano durante a conjuração perde a concentração automaticamente. */
  perdeAutomaticamente: boolean;
  rotulo: string;
  descricao: string;
}

/**
 * DT de concentração: condição ruim = 15 + PE, terrível = 20 + PE.
 * Sofrer dano durante a execução perde a concentração sem teste.
 */
export function calcularDtConcentracao(
  custoTotalPe: number,
  condicao: CondicaoConcentracao = "nenhuma"
): DtConcentracao {
  if (condicao === "nenhuma") {
    return {
      condicao,
      dt: null,
      exigeTeste: false,
      perdeAutomaticamente: false,
      rotulo: ROTULOS_CONDICAO_CONCENTRACAO.nenhuma,
      descricao: "Sem pressão: não há teste de concentração.",
    };
  }

  if (condicao === "dano") {
    return {
      condicao,
      dt: null,
      exigeTeste: false,
      perdeAutomaticamente: true,
      rotulo: ROTULOS_CONDICAO_CONCENTRACAO.dano,
      descricao: "Sofreu dano durante a conjuração: a concentração é perdida.",
    };
  }

  const pe = Math.max(0, Number.isFinite(custoTotalPe) ? Math.trunc(custoTotalPe) : 0);
  const base = DTS_CONCENTRACAO[condicao];
  return {
    condicao,
    dt: base + pe,
    exigeTeste: true,
    perdeAutomaticamente: false,
    rotulo: ROTULOS_CONDICAO_CONCENTRACAO[condicao],
    descricao: `${base} + ${pe} PE do ritual = DT ${base + pe}.`,
  };
}

/** DT para perceber uma área que o conjurador quer esconder: 20 + PE total. */
export function calcularDtAreaNaoPercebida(custoTotalPe: number): number {
  const pe = Math.max(0, Number.isFinite(custoTotalPe) ? Math.trunc(custoTotalPe) : 0);
  return BONUS_DT_AREA_NAO_PERCEBIDA + pe;
}

/** DT do Custo do Paranormal: 20 + PE total do ritual. */
export function calcularDtCustoParanormal(custoTotalPe: number): number {
  const pe = Math.max(0, Number.isFinite(custoTotalPe) ? Math.trunc(custoTotalPe) : 0);
  return BONUS_DT_CUSTO_PARANORMAL + pe;
}

// ---------------------------------------------------------------------------
// Custo do Paranormal
// ---------------------------------------------------------------------------

/** Parâmetros da avaliação do Custo do Paranormal. */
export interface ParamsAvaliarCustoParanormal {
  elemento: ElementoRitualFicha;
  forma: FormaRitual;
  custoTotalPe: number;
  /** Total do teste de Ocultismo; `null`/ausente = ainda não rolado. */
  resultadoTeste?: number | null;
}

/** Resultado do Custo do Paranormal. */
export interface ResultadoCustoParanormal {
  ritualDeMedo: boolean;
  exigeTeste: boolean;
  /** DT do teste de Ocultismo; `null` em ritual de Medo. */
  dt: number | null;
  /** `null` quando não há teste (Medo) ou ele ainda não foi rolado. */
  passou: boolean | null;
  /** Dano de Sanidade atual a aplicar. */
  perdaSanidadeAtual: number;
  /** Sanidade permanente perdida (Medo ou falha por 5+). */
  perdaSanidadePermanente: number;
  /** `true` quando a falha foi por 5 ou mais. */
  falhaPor5OuMais: boolean;
  explicacao: string;
}

/**
 * Avalia o Custo do Paranormal.
 *
 * - **Medo**: não há teste; perde PE em Sanidade atual e 1/2/3 de Sanidade
 *   permanente na forma básica/discente/verdadeira.
 * - **Demais elementos**: DT 20 + PE. Falhar perde PE em Sanidade atual;
 *   falhar por 5 ou mais também perde 1 de Sanidade permanente.
 */
export function avaliarCustoParanormal({
  elemento,
  forma,
  custoTotalPe,
  resultadoTeste = null,
}: ParamsAvaliarCustoParanormal): ResultadoCustoParanormal {
  const pe = Math.max(0, Number.isFinite(custoTotalPe) ? Math.trunc(custoTotalPe) : 0);

  if (elemento === "medo") {
    const permanente = PERDA_SAN_PERM_MEDO_POR_FORMA[forma];
    return {
      ritualDeMedo: true,
      exigeTeste: false,
      dt: null,
      passou: null,
      perdaSanidadeAtual: pe,
      perdaSanidadePermanente: permanente,
      falhaPor5OuMais: false,
      explicacao: `Ritual de Medo (${forma}): ${pe} de Sanidade atual e ${permanente} permanente.`,
    };
  }

  const dt = calcularDtCustoParanormal(pe);
  if (resultadoTeste === null || resultadoTeste === undefined || !Number.isFinite(resultadoTeste)) {
    return {
      ritualDeMedo: false,
      exigeTeste: true,
      dt,
      passou: null,
      perdaSanidadeAtual: 0,
      perdaSanidadePermanente: 0,
      falhaPor5OuMais: false,
      explicacao: `Teste de Ocultismo pendente contra DT ${dt}.`,
    };
  }

  const total = Math.trunc(resultadoTeste);
  const passou = total >= dt;
  const falhaPor5OuMais = !passou && dt - total >= 5;

  if (passou) {
    return {
      ritualDeMedo: false,
      exigeTeste: true,
      dt,
      passou,
      perdaSanidadeAtual: 0,
      perdaSanidadePermanente: 0,
      falhaPor5OuMais: false,
      explicacao: `Passou no Custo do Paranormal (${total} contra DT ${dt}).`,
    };
  }

  return {
    ritualDeMedo: false,
    exigeTeste: true,
    dt,
    passou,
    perdaSanidadeAtual: pe,
    perdaSanidadePermanente: falhaPor5OuMais ? 1 : 0,
    falhaPor5OuMais,
    explicacao: falhaPor5OuMais
      ? `Falhou por ${dt - total}: ${pe} de Sanidade atual e 1 permanente.`
      : `Falhou por ${dt - total}: ${pe} de Sanidade atual.`,
  };
}

// ---------------------------------------------------------------------------
// Sustentação
// ---------------------------------------------------------------------------

/** Estado de sustentação de um ritual na ficha. */
export interface RegrasSustentacao {
  /** Id do ritual atualmente sustentado, se houver. */
  ritualSustentadoId: string | null;
  /** Nome do ritual atualmente sustentado, se houver. */
  ritualSustentadoNome: string | null;
  custoManutencaoPe: number;
  /** Pode manter o ritual alvo neste turno? */
  podeManter: boolean;
  /** Pode ativar (sustentar) o ritual alvo agora? */
  podeSustentar: boolean;
  motivoBloqueio: string | null;
  /** Avisos exibidos na faixa de sustentação. */
  avisos: string[];
}

/**
 * Regras de sustentação: 1 PE por turno e **apenas um** ritual sustentado por
 * ficha. Ativar um segundo exige dissipar o primeiro antes.
 */
export function obterRegrasSustentacao(
  rituais: readonly Pick<Ritual, "id" | "nome" | "sustentadoAtivo" | "duracaoTipo">[],
  ritualIdAlvo: string | null
): RegrasSustentacao {
  const ativos = rituais.filter((ritual) => ritual.sustentadoAtivo === true);
  const ativo = ativos[0] ?? null;
  const avisos: string[] = [];

  if (ativos.length > 1) {
    avisos.push(
      "Mais de um ritual está marcado como sustentado. Mantenha apenas um e dissipe os demais."
    );
  }

  const alvo = ritualIdAlvo
    ? rituais.find((ritual) => ritual.id === ritualIdAlvo) ?? null
    : null;

  if (alvo && alvo.duracaoTipo !== undefined && alvo.duracaoTipo !== "sustentada") {
    avisos.push("Este ritual não tem duração sustentada; conferir a ficha.");
  }

  let motivoBloqueio: string | null = null;
  let podeManter = Boolean(alvo && alvo.sustentadoAtivo === true);
  let podeSustentar = Boolean(alvo && alvo.sustentadoAtivo !== true);

  if (alvo && ativo && ativo.id !== alvo.id) {
    podeSustentar = false;
    motivoBloqueio = `"${ativo.nome}" já está sustentado. Dissipe-o antes de manter outro ritual.`;
  }

  if (alvo && alvo.sustentadoAtivo === true) {
    podeSustentar = false;
    if (!motivoBloqueio) motivoBloqueio = "Este ritual já está sustentado.";
    podeManter = true;
  }

  if (ativos.length > 1) {
    podeManter = false;
    podeSustentar = false;
    motivoBloqueio =
      motivoBloqueio ??
      "Há mais de um ritual sustentado; dissipe os excedentes antes de continuar.";
  }

  return {
    ritualSustentadoId: ativo?.id ?? null,
    ritualSustentadoNome: ativo?.nome ?? null,
    custoManutencaoPe: CUSTO_MANUTENCAO_SUSTENTADO,
    podeManter,
    podeSustentar,
    motivoBloqueio,
    avisos,
  };
}

// ---------------------------------------------------------------------------
// Utilidades de apresentação (sem regra nova)
// ---------------------------------------------------------------------------

/** Rótulo curto da forma. */
export function rotuloFormaRitual(forma: FormaRitual): string {
  if (forma === "discente") return "Discente";
  if (forma === "verdadeira") return "Verdadeira";
  return "Básica";
}

/** `true` quando o ritual tem a variante da forma. */
export function formaDisponivel(
  ritual: Pick<Ritual, "discente" | "verdadeira">,
  forma: FormaRitual
): boolean {
  if (forma === "basica") return true;
  return Boolean(varianteDaForma(ritual, forma));
}

/**
 * Formas disponíveis para o ritual, na ordem Básica → Discente → Verdadeira.
 * A UI usa isso para montar os botões da etapa 1 da conjuração.
 */
export function formasDisponiveisDoRitual(
  ritual: Pick<Ritual, "discente" | "verdadeira">
): FormaRitual[] {
  const formas: FormaRitual[] = ["basica"];
  if (ritual.discente) formas.push("discente");
  if (ritual.verdadeira) formas.push("verdadeira");
  return formas;
}
