/**
 * Rolagem e cálculo de teste de atributo.
 * Regras: docs/RULES_SPEC.md §4 (Nd20kh1 / 2d20kl1, graus de treinamento).
 */
import { GRAUS_TREINAMENTO } from "@/lib/dados/nex";
import type { GrauTreinamento, PassoNex } from "@/lib/dados/nex";
import type { ChavePericia } from "@/lib/dados/pericias";

import { rngCriptografico, type GeradorAleatorio } from "./rng";

/** Detalhes de uma rolagem de dados de atributo (para o Roll Drawer). */
export interface ResultadoRolagem {
  /** Notação da rolagem (ex.: "3d20kh1", "2d20kl1"). */
  notacao: string;
  /** Todos os dados sorteados, na ordem. */
  rolados: number[];
  /** O dado que fica: o maior (atributo >= 1) ou o menor (atributo 0). */
  mantido: number;
  /** Dados descartados pela regra. */
  descartados: number[];
}

function obterGrau(grau: GrauTreinamento): (typeof GRAUS_TREINAMENTO)[number] {
  const def = GRAUS_TREINAMENTO.find((g) => g.chave === grau);
  if (!def) {
    throw new Error(
      `Grau de treinamento inválido: "${grau}". Use destreinado, treinado, veterano ou expert.`
    );
  }
  return def;
}

/** `true` se o grau está liberado para o NEX (Veterano ≥ 35%, Expert ≥ 70%). */
export function grauLiberadoParaNex(
  grau: GrauTreinamento,
  nex: number,
  opcoes?: { liberarGrausSemNex?: boolean }
): boolean {
  return opcoes?.liberarGrausSemNex === true || nex >= obterGrau(grau).nexMinimo;
}

/** Bônus numérico do grau: +0, +5, +10 ou +15. */
export function bonusGrauTreinamento(grau: GrauTreinamento): number {
  return obterGrau(grau).bonus;
}

/** NEX mínimo do grau: 5, 5, 35 ou 70. */
export function nexMinimoGrau(grau: GrauTreinamento): PassoNex {
  return obterGrau(grau).nexMinimo;
}

/**
 * Maior grau **liberado** para um NEX, lido da tabela `GRAUS_TREINAMENTO`
 * (nenhuma fórmula nova): 5→treinado, 35→veterano, 70→expert.
 * Usado para reajustar perícias quando o NEX da ficha é reduzido.
 */
export function grauPermitidoParaNex(nex: number): GrauTreinamento {
  let permitido: GrauTreinamento = GRAUS_TREINAMENTO[0].chave;
  for (const grau of GRAUS_TREINAMENTO) {
    if (nex >= grau.nexMinimo) permitido = grau.chave;
  }
  return permitido;
}

/**
 * Rola os dados de um atributo:
 * - `atributo >= 1`: rola `atributo` d20 e mantém o **maior** (`Nd20kh1`);
 * - `atributo === 0`: rola `2d20` e mantém o **menor** (`2d20kl1`).
 * RNG injetável para testes determinísticos (padrão: `rngCriptografico`).
 */
export function rolarDadosAtributo(
  atributo: number,
  rng: GeradorAleatorio = rngCriptografico
): ResultadoRolagem {
  if (!Number.isInteger(atributo) || atributo < 0) {
    throw new Error(`Atributo inválido: "${atributo}". Use um inteiro maior ou igual a 0.`);
  }

  if (atributo === 0) {
    const rolados = [rng(20), rng(20)];
    const indiceMantido = rolados[0] <= rolados[1] ? 0 : 1;
    return {
      notacao: "2d20kl1",
      rolados,
      mantido: rolados[indiceMantido],
      descartados: [rolados[1 - indiceMantido]],
    };
  }

  const rolados: number[] = [];
  for (let i = 0; i < atributo; i += 1) {
    rolados.push(rng(20));
  }
  let indiceMaior = 0;
  for (let i = 1; i < rolados.length; i += 1) {
    if (rolados[i] > rolados[indiceMaior]) {
      indiceMaior = i;
    }
  }
  return {
    notacao: `${atributo}d20kh1`,
    rolados,
    mantido: rolados[indiceMaior],
    descartados: rolados.filter((_, i) => i !== indiceMaior),
  };
}

/** Parâmetros do cálculo completo do teste. */
export interface ParamsCalculoTeste {
  chavePericia?: ChavePericia;
  somenteTreinada?: boolean;
  /** Valor do atributo (0, 1, 2, …). */
  atributo: number;
  grau: GrauTreinamento;
  /** NEX da ficha, para validar a liberação do grau. */
  nex: number;
  bonusExtras?: number;
  rng?: GeradorAleatorio;
  liberarGrausSemNex?: boolean;
  permitirSomenteTreinadaSemTreino?: boolean;
}

/** Resultado completo do teste, com todos os detalhes para o Roll Drawer. */
export interface ResultadoTesteCompleto {
  notacao: string;
  rolados: number[];
  mantido: number;
  descartados: number[];
  atributo: number;
  grau: GrauTreinamento;
  bonusGrau: number;
  bonusExtras: number;
  /** total = mantido + bonusGrau + bonusExtras */
  total: number;
  chavePericia?: ChavePericia;
  somenteTreinada: boolean;
  nex: number;
  aviso?: string;
}

/**
 * Calcula um teste completo, rejeitando (erro em PT-BR):
 * 1. perícia `somenteTreinada` com grau Destreinado;
 * 2. grau acima do liberado para o NEX (Veterano < 35%, Expert < 70%).
 */
export function calcularResultadoTeste(params: ParamsCalculoTeste): ResultadoTesteCompleto {
  const {
    chavePericia,
    somenteTreinada = false,
    atributo,
    grau,
    nex,
    bonusExtras = 0,
    rng,
    liberarGrausSemNex = false,
    permitirSomenteTreinadaSemTreino = false,
  } = params;

  const excecaoSomenteTreinada = somenteTreinada && grau === "destreinado" && permitirSomenteTreinadaSemTreino;
  if (somenteTreinada && grau === "destreinado" && !permitirSomenteTreinadaSemTreino) {
    const nome = chavePericia ? `A perícia "${chavePericia}"` : "Esta perícia";
    throw new Error(`${nome} é somente treinada e não pode ser usada com o grau Destreinado.`);
  }

  if (!grauLiberadoParaNex(grau, nex, { liberarGrausSemNex })) {
    throw new Error(
      `Grau "${grau}" não está liberado para NEX ${nex}%. Mínimo: NEX ${nexMinimoGrau(grau)}%.`
    );
  }

  const rolagem = rolarDadosAtributo(atributo, rng);
  const bonusGrau = bonusGrauTreinamento(grau);
  const total = rolagem.mantido + bonusGrau + bonusExtras;

  return {
    notacao: rolagem.notacao,
    rolados: rolagem.rolados,
    mantido: rolagem.mantido,
    descartados: rolagem.descartados,
    atributo,
    grau,
    bonusGrau,
    bonusExtras,
    total,
    chavePericia,
    somenteTreinada,
    nex,
    ...(excecaoSomenteTreinada ? { aviso: "Rolagem liberada por regra opcional: perícia somente treinada usada no grau Destreinado." } : {}),
  };
}
