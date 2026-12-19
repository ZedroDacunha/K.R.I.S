/**
 * Histórico de rolagens da sessão (Roll Drawer).
 *
 * Separado de `sessaoStore` (reservada para Escudo do Mestre/Realtime na
 * Fase 3) e sem nenhuma fórmula de regra: as rolagens são produzidas por
 * `src/lib/regras/` e apenas **registradas** aqui.
 *
 * Cada entrada guarda metadados simples em `parametrosRepeticao` (título,
 * atributo, grau, NEX, bônus, expressão, multiplicador) — nada de funções
 * dentro do estado — para que "Rolar novamente" reexecute o motor real com
 * RNG criptográfico a qualquer momento.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { create } from "zustand";

import type { GrauTreinamento } from "@/lib/dados/nex";
import type { ChavePericia } from "@/lib/dados/pericias";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import { calcularResultadoTeste } from "@/lib/regras/teste";

/** Teto de entradas mantidas no histórico (mais recente primeiro). */
export const LIMITE_HISTORICO_ROLAGENS = 50;

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

/** Termo de uma expressão já sorteado (detalhe exibido no histórico). */
export interface TermoRoladoExpressao {
  /** Notação do termo com o crítico aplicado (ex.: "4d6") ou o inteiro ("4"). */
  rotulo: string;
  /** Sinal na expressão: 1 (`+`) ou -1 (`-`). */
  sinal: 1 | -1;
  /** Dados individuais sorteados no termo (vazio em termos inteiros). */
  rolados: number[];
  /** Soma dos dados do termo, sem sinal. */
  subtotal: number;
}

/** Metadados para repetir um teste de atributo/perícia. */
export interface ParametrosRepeticaoTeste {
  titulo: string;
  atributo: number;
  grau: GrauTreinamento;
  nex: number;
  bonusExtras: number;
  somenteTreinada: boolean;
  chavePericia?: ChavePericia;
}

/** Metadados para repetir uma rolagem de expressão livre. */
export interface ParametrosRepeticaoExpressao {
  titulo: string;
  expressao: string;
  multiplicadorCritico: number;
}

/** Rolagem de teste de atributo/perícia. */
export interface RegistroRolagemTeste {
  tipo: "teste";
  id: string;
  criadoEm: string;
  titulo: string;
  /** Notação usada: `Nd20kh1` (atributo >= 1) ou `2d20kl1` (atributo 0). */
  notacao: string;
  atributoValor: number;
  rolados: number[];
  mantido: number;
  descartados: number[];
  grau: GrauTreinamento;
  bonusGrau: number;
  bonusExtras: number;
  total: number;
  parametrosRepeticao: ParametrosRepeticaoTeste;
}

/** Rolagem de expressão livre com multiplicador crítico opcional. */
export interface RegistroRolagemExpressao {
  tipo: "expressao";
  id: string;
  criadoEm: string;
  titulo: string;
  expressaoOriginal: string;
  /** Expressão reescrita com o crítico aplicado (ex.: "4d6+4"). */
  expressaoAvaliada: string;
  multiplicadorCritico: number;
  termos: TermoRoladoExpressao[];
  total: number;
  parametrosRepeticao: ParametrosRepeticaoExpressao;
}

/** Entrada do histórico (união discriminada por `tipo`). */
export type RegistroRolagem = RegistroRolagemTeste | RegistroRolagemExpressao;

/** Distribui o `Omit` pela união — mantém o discriminante `tipo`. */
type SemMetadados<T> = T extends unknown ? Omit<T, "id" | "criadoEm"> : never;

/** Entrada aceita em `registrarRolagem` (o store gera `id` e `criadoEm`). */
export type NovaRolagem = SemMetadados<RegistroRolagem>;

/** Resultado de uma tentativa de repetição. */
export interface ResultadoRepeticao {
  ok: boolean;
  /** Mensagem em PT-BR quando `ok === false`. */
  erro?: string;
}

/** Estado da gaveta de rolagens. */
export interface EstadoRolagem {
  /** Entradas da sessão, mais recente primeiro (teto de 50). */
  historico: RegistroRolagem[];
  /** `true` quando a gaveta está aberta. */
  aberto: boolean;

  /** Registra uma rolagem (gera `id`/`criadoEm`) e abre a gaveta. */
  registrarRolagem: (entrada: NovaRolagem) => RegistroRolagem;
  /** Repete uma entrada do histórico com o motor real e registra o resultado. */
  repetirRolagem: (id: string) => ResultadoRepeticao;
  /** Abre a gaveta. */
  abrirGaveta: () => void;
  /** Fecha a gaveta. */
  fecharGaveta: () => void;
  /** Alterna aberto/fechado. */
  alternarGaveta: () => void;
  /** Esvazia o histórico da sessão. */
  limparHistorico: () => void;
}

// ---------------------------------------------------------------------------
// Utilitários internos
// ---------------------------------------------------------------------------

function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

/**
 * Identificador único da entrada. Usa `crypto.randomUUID()` quando disponível
 * e cai para um identificador local quando o contexto não expõe a API
 * (ex.: navegador antigo ou ambiente de teste sem Web Crypto).
 */
function gerarIdentificadorRolagem(): string {
  const cripto = globalThis.crypto;
  if (cripto && typeof cripto.randomUUID === "function") {
    return cripto.randomUUID();
  }
  const aleatorio = () => Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${aleatorio()}-${aleatorio()}`;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useRolagemStore = create<EstadoRolagem>()((set, get) => ({
  historico: [],
  aberto: false,

  registrarRolagem(entrada) {
    const registro = {
      ...entrada,
      id: gerarIdentificadorRolagem(),
      criadoEm: new Date().toISOString(),
    } as RegistroRolagem;

    set((estado) => ({
      historico: [registro, ...estado.historico].slice(0, LIMITE_HISTORICO_ROLAGENS),
      aberto: true,
    }));

    return registro;
  },

  repetirRolagem(id) {
    const registro = get().historico.find((item) => item.id === id);
    if (!registro) {
      return { ok: false, erro: "Rolagem não encontrada no histórico desta sessão." };
    }

    try {
      if (registro.tipo === "teste") {
        const parametros = registro.parametrosRepeticao;
        const resultado = calcularResultadoTeste({
          chavePericia: parametros.chavePericia,
          somenteTreinada: parametros.somenteTreinada,
          atributo: parametros.atributo,
          grau: parametros.grau,
          nex: parametros.nex,
          bonusExtras: parametros.bonusExtras,
        });

        get().registrarRolagem({
          tipo: "teste",
          titulo: parametros.titulo,
          notacao: resultado.notacao,
          atributoValor: resultado.atributo,
          rolados: resultado.rolados,
          mantido: resultado.mantido,
          descartados: resultado.descartados,
          grau: resultado.grau,
          bonusGrau: resultado.bonusGrau,
          bonusExtras: resultado.bonusExtras,
          total: resultado.total,
          parametrosRepeticao: parametros,
        });
        return { ok: true };
      }

      const parametros = registro.parametrosRepeticao;
      const avaliacao = avaliarExpressao(parametros.expressao, {
        multiplicadorCritico: parametros.multiplicadorCritico,
      });

      get().registrarRolagem({
        tipo: "expressao",
        titulo: parametros.titulo,
        expressaoOriginal: avaliacao.expressaoOriginal,
        expressaoAvaliada: avaliacao.expressaoAvaliada,
        multiplicadorCritico: parametros.multiplicadorCritico,
        termos: avaliacao.detalhes.map((detalhe) => ({
          rotulo: detalhe.rotulo,
          sinal: detalhe.sinal,
          rolados: [...detalhe.rolados],
          subtotal: detalhe.subtotal,
        })),
        total: avaliacao.total,
        parametrosRepeticao: parametros,
      });
      return { ok: true };
    } catch (causa) {
      return { ok: false, erro: mensagemDeErro(causa) };
    }
  },

  abrirGaveta() {
    set({ aberto: true });
  },

  fecharGaveta() {
    set({ aberto: false });
  },

  alternarGaveta() {
    set((estado) => ({ aberto: !estado.aberto }));
  },

  limparHistorico() {
    set({ historico: [] });
  },
}));
