/**
 * Estatísticas de combate (teste de ataque, dano e crítico).
 *
 * O teste de ataque é um teste de **Luta** (corpo a corpo) ou **Pontaria**
 * (à distância) contra a **Defesa** do alvo. O dano de armas corpo a corpo e
 * de arremesso soma a **Força**; armas de disparo e de fogo não somam
 * atributo. A margem de ameaça e o multiplicador vêm da arma, e apenas os
 * dados de dano entram na multiplicação do crítico.
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { resolverEdicao } from "@/lib/edicoes/registro";
import type { ChavePericia } from "@/lib/dados/pericias";
import type { Ataque, Ficha } from "@/schemas/ficha";
import { obterPericiaAtaqueArma, armaSomaForcaNoDano } from "./armas";
import type { PericiaAtaqueArma } from "./armas";
import { penalidadeDeCargaNaPericia, periciaSofreCarga } from "./cargaPericias";
import { somarDanoFixo } from "./armasModificacoes";
import { bonusDeItensNaPericia, penalidadeDeKit, temKitDaPericia } from "./itensGerais";
import { calcularResumoDerivados } from "./motor";
import type { RegrasOpcionais } from "./opcionais";

/** Tipos de dano do sistema; o campo `tipoDano` continua livre no JSON. */
export const TIPOS_DE_DANO = [
  "Balístico",
  "Corte",
  "Eletricidade",
  "Fogo",
  "Frio",
  "Impacto",
  "Mental",
  "Paranormal",
  "Perfuração",
  "Químico",
] as const;

export type TipoDano = (typeof TIPOS_DE_DANO)[number];

/**
 * Perícia do teste de ataque: usa o tipo da arma quando existe; em ataques
 * antigos, lê o alcance textual (corpo a corpo → Luta; o resto → Pontaria).
 */
export function periciaDoAtaque(
  ataque: Pick<Ataque, "tipoAtaque" | "alcance">
): PericiaAtaqueArma {
  if (ataque.tipoAtaque) {
    return obterPericiaAtaqueArma({ tipoAtaque: ataque.tipoAtaque });
  }
  if (ataque.alcance.trim().length === 0) return "luta";
  return /corpo\s*a\s*corpo/i.test(ataque.alcance) ? "luta" : "pontaria";
}

/** Margem de ameaça lida do texto livre do crítico (`19-20` → 19; `20` → 20). */
export function margemDoTextoCritico(texto: string): number | null {
  const encontrada = /(\d{1,2})/.exec(texto);
  if (!encontrada) return null;
  const valor = Number(encontrada[1]);
  return Number.isInteger(valor) && valor >= 1 && valor <= 20 ? valor : null;
}

/** Margem efetiva do ataque: campo numérico; fallback para o texto do crítico. */
export function margemDeCriticoDoAtaque(
  ataque: Pick<Ataque, "critico" | "margemCritico">
): number {
  if (ataque.margemCritico !== undefined) return ataque.margemCritico;
  return margemDoTextoCritico(ataque.critico) ?? 20;
}

/** Soma um bônus fixo sem quebrar a expressão (funciona com `NdF+N` e termos mistos). */
function somarBonusNaExpressao(expressao: string, bonus: number): string {
  if (bonus === 0) return expressao;
  const ajustada = somarDanoFixo(expressao, bonus);
  if (ajustada !== expressao) return ajustada;
  return `${expressao}${bonus > 0 ? "+" : "-"}${Math.abs(bonus)}`;
}

export interface DanoEfetivoAtaque {
  /** Expressão já com a Força somada, quando a arma soma atributo. */
  expressao: string;
  /** Força efetivamente somada (`0` em disparo/fogo ou Força 0). */
  somaForca: number;
}

/**
 * Dano do ataque com a regra de atributo: corpo a corpo e arremesso somam
 * Força; disparo e fogo não. O ataque guarda o dano **da arma**, então a
 * soma acontece aqui, na hora de rolar e de exibir.
 */
export function danoEfetivoDoAtaque(
  ataque: Pick<Ataque, "dano" | "tipoAtaque" | "subtipoDistancia">,
  forca: number
): DanoEfetivoAtaque {
  const somaForca =
    ataque.tipoAtaque && armaSomaForcaNoDano({
      tipoAtaque: ataque.tipoAtaque,
      ...(ataque.subtipoDistancia ? { subtipoDistancia: ataque.subtipoDistancia } : {}),
    })
      ? forca
      : 0;
  return {
    expressao: somarBonusNaExpressao(ataque.dano, somaForca),
    somaForca,
  };
}

/**
 * Bônus fixo do teste de ataque além do grau de treinamento: bônus digitado,
 * acessório da tabela 3.8, carga/proteção, kit e modificações da arma
 * (`Certeira`). O grau é somado por `calcularResultadoTeste`.
 */
export function bonusDeAtaqueNaPericia(
  ficha: Ficha,
  chave: ChavePericia,
  opcionais?: Partial<RegrasOpcionais>,
  bonusArma = 0
): number {
  const definicao = resolverEdicao(ficha.edicaoId)
    .pericias.listar()
    .find((pericia) => pericia.chave === chave);
  const dados = ficha.pericias[chave];
  const derivados = calcularResumoDerivados(ficha, opcionais);

  const carga = opcionais?.ignorarPenalidadeDeCarga
    ? 0
    : penalidadeDeCargaNaPericia(chave, derivados.carga.penalidades.sobrecarregado) +
      (periciaSofreCarga(chave) ? derivados.protecao.penalidadeCarga : 0);
  const kit = opcionais?.ignorarPenalidadeDeKit || !definicao
    ? 0
    : penalidadeDeKit(definicao.usaKit, temKitDaPericia(ficha.inventario.itens, chave));

  return (
    (dados?.bonus ?? 0) +
    bonusDeItensNaPericia(ficha.inventario.itens, chave) +
    carga +
    kit +
    bonusArma
  );
}

/** `true` quando o total do teste alcança a Defesa do alvo. */
export function acertaODefesa(total: number, defesa: number): boolean {
  return total >= defesa;
}

/** `true` quando o d20 mantido no teste de ataque ameaça crítico. */
export function ameacaDeCritico(dadoMantido: number, margem: number): boolean {
  return dadoMantido >= margem;
}
