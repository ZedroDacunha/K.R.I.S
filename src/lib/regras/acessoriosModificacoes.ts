/**
 * Derivação das modificações de acessório (tabela 3.9).
 *
 * Cada modificação sobe **I** na categoria. **Discreto** reduz 1 espaço;
 * **Aprimorado** eleva para +5 o bônus de uma perícia do item; **Função
 * Adicional** cria outro bônus de +2; **Instrumental** faz o item valer como
 * kit de uma perícia.
 *
 * A mesma modificação não se repete no mesmo acessório, exceto **Aprimorado**
 * quando existe **Função Adicional** (uma para o bônus base, outra para a
 * função adicional).
 *
 * Módulo puro: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChavePericia } from "@/lib/dados/pericias";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import {
  MODIFICACOES_ACESSORIO,
  PERICIAS_SEM_BONUS_ACESSORIO,
  modificacaoAcessorio,
  type ModificacaoAcessorioId,
} from "@/lib/dados/acessoriosModificacoes";
import type { TipoAcessorio } from "@/lib/dados/equipamentosGerais";
import { somarCategoria } from "@/lib/regras/protecoes";

/** Bônus base de um utensílio/vestimenta antes de Aprimorado. */
export const BONUS_BASE_ACESSORIO = 2;
/** Bônus com Aprimorado. */
export const BONUS_APRIMORADO_ACESSORIO = 5;

/** Uma modificação aplicada, com a perícia quando a modificação pede uma. */
export interface ModificacaoAplicada {
  tipo: ModificacaoAcessorioId;
  pericia?: ChavePericia;
}

/** Bloco do acessório guardado no item. */
export interface DadosAcessorio {
  tipo: TipoAcessorio;
  pericia?: ChavePericia;
  modificacoes?: readonly ModificacaoAplicada[];
}

/** Acessório derivado, pronto para exibir e somar. */
export interface AcessorioDerivado {
  tipo: TipoAcessorio;
  basePericia: ChavePericia | null;
  modificacoes: readonly ModificacaoAplicada[];
  /** Quantas modificações (cada uma vale I na categoria). */
  quantidade: number;
  categoria: string;
  espacos: number;
  /** Bônus por perícia, já considerando Aprimorado e Função Adicional. */
  bonus: ReadonlyArray<{ pericia: ChavePericia; valor: number }>;
  /** Kit concedido por Instrumental. */
  kit: ChavePericia | null;
  /** Discreto: +5 para ocultar e dispensa treino em Crime para isso. */
  ocultavel: boolean;
  /** Texto curto com os efeitos. */
  resumo: string;
}

/** Modificações possíveis para o tipo (kit não tem bônus para aprimorar). */
export function modificacoesDoAcessorio(
  tipo: TipoAcessorio
): readonly (typeof MODIFICACOES_ACESSORIO)[number][] {
  if (tipo === "kit") {
    return MODIFICACOES_ACESSORIO.filter((modificacao) => modificacao.id === "discreto");
  }
  return MODIFICACOES_ACESSORIO;
}

/** `true` quando a modificação ainda pode entrar (regra de repetição). */
export function podeAplicarModificacaoAcessorio(
  dados: { tipo: TipoAcessorio; modificacoes?: readonly ModificacaoAplicada[] },
  id: ModificacaoAcessorioId,
  pericia?: ChavePericia
): boolean {
  const disponiveis = modificacoesDoAcessorio(dados.tipo);
  if (!disponiveis.some((modificacao) => modificacao.id === id)) return false;
  const aplicadas = dados.modificacoes ?? [];
  const iguais = aplicadas.filter((modificacao) => modificacao.tipo === id);

  if (id === "aprimorado") {
    const temFuncaoAdicional = aplicadas.some(
      (modificacao) => modificacao.tipo === "funcao-adicional"
    );
    const limite = temFuncaoAdicional ? 2 : 1;
    if (iguais.length >= limite) return false;
    // Cada Aprimorado mira uma perícia diferente (base ou adicional).
    if (pericia && iguais.some((modificacao) => modificacao.pericia === pericia)) return false;
    return true;
  }

  return iguais.length === 0;
}

/** Descarta modificações repetidas ou incompatíveis com o tipo. */
export function normalizarModificacoesAcessorio(
  dados: DadosAcessorio
): ModificacaoAplicada[] {
  const disponiveis = new Set(modificacoesDoAcessorio(dados.tipo).map((modificacao) => modificacao.id));
  const resultado: ModificacaoAplicada[] = [];
  for (const modificacao of dados.modificacoes ?? []) {
    if (!disponiveis.has(modificacao.tipo)) continue;
    if (!podeAplicarModificacaoAcessorio({ tipo: dados.tipo, modificacoes: resultado }, modificacao.tipo, modificacao.pericia)) {
      continue;
    }
    resultado.push({
      tipo: modificacao.tipo,
      ...(modificacao.pericia ? { pericia: modificacao.pericia } : {}),
    });
  }
  return resultado;
}

/** Nome legível da perícia. */
function nomePericia(pericia: ChavePericia): string {
  return PERICIAS_POR_CHAVE[pericia]?.nome ?? pericia;
}

/** Deriva o acessório a partir da categoria/espaços de base. */
export function derivarAcessorio(
  dados: DadosAcessorio | undefined,
  base: { categoria: string; espacos: number }
): AcessorioDerivado | null {
  if (!dados) return null;
  const modificacoes = normalizarModificacoesAcessorio(dados);
  const basePericia = dados.pericia ?? null;

  const aprimorados = modificacoes.filter((modificacao) => modificacao.tipo === "aprimorado");
  const adicionais = modificacoes.filter((modificacao) => modificacao.tipo === "funcao-adicional");
  const instrumental = modificacoes.find((modificacao) => modificacao.tipo === "instrumental");
  const discreto = modificacoes.some((modificacao) => modificacao.tipo === "discreto");

  const bonus: Array<{ pericia: ChavePericia; valor: number }> = [];
  /** Perícia do bônus base e das funções adicionais, sem repetir. */
  const alvos: ChavePericia[] = [];
  // Utensílio e vestimenta não melhoram Luta nem Pontaria (tabela 3.8).
  const recebeBonus = (pericia: ChavePericia): boolean =>
    !(PERICIAS_SEM_BONUS_ACESSORIO as readonly string[]).includes(pericia);
  // Kit não concede bônus: o papel dele é justamente evitar a penalidade de −5.
  if (dados.tipo !== "kit") {
    if (basePericia && recebeBonus(basePericia)) alvos.push(basePericia);
    for (const adicional of adicionais) {
      if (adicional.pericia && recebeBonus(adicional.pericia) && !alvos.includes(adicional.pericia)) {
        alvos.push(adicional.pericia);
      }
    }
  }

  for (const pericia of alvos) {
    // Aprimorado sem perícia mira o bônus base; com perícia, mira aquele alvo.
    const aprimorado = aprimorados.some(
      (modificacao) => modificacao.pericia === pericia || (!modificacao.pericia && pericia === basePericia)
    );
    bonus.push({
      pericia,
      valor: aprimorado ? BONUS_APRIMORADO_ACESSORIO : BONUS_BASE_ACESSORIO,
    });
  }

  const resumo = [
    ...(dados.tipo === "kit" && basePericia ? [`kit de ${nomePericia(basePericia)}`] : []),
    ...bonus.map((entrada) => `+${entrada.valor} em ${nomePericia(entrada.pericia)}`),
    ...(instrumental?.pericia ? [`kit de ${nomePericia(instrumental.pericia)}`] : []),
    ...(discreto ? ["ocultável (+5 em Crime, sem treino)"] : []),
  ].join(" · ");

  return {
    tipo: dados.tipo,
    basePericia,
    modificacoes,
    quantidade: modificacoes.length,
    categoria: somarCategoria(base.categoria, modificacoes.length),
    espacos: Math.max(0, base.espacos - (discreto ? 1 : 0)),
    bonus,
    kit: instrumental?.pericia ?? null,
    ocultavel: discreto,
    resumo,
  };
}

/** Bônus derivado do acessório em uma perícia (0 quando não mira aquela perícia). */
export function bonusDoAcessorioNaPericia(
  derivado: AcessorioDerivado | null,
  pericia: ChavePericia
): number {
  if (!derivado) return 0;
  return derivado.bonus.find((entrada) => entrada.pericia === pericia)?.valor ?? 0;
}

/**
 * Desfaz a derivação para reabrir o formulário com categoria e espaços de base
 * (senão editar um acessório modificado somaria tudo de novo).
 */
export function baseDoAcessorio(item: {
  categoria: string;
  espacos: number;
  acessorio?: DadosAcessorio;
}): { categoria: string; espacos: number } {
  const quantidade = normalizarModificacoesAcessorio(item.acessorio ?? { tipo: "utensilio" }).length;
  const discreto = normalizarModificacoesAcessorio(item.acessorio ?? { tipo: "utensilio" }).some(
    (modificacao) => modificacao.tipo === "discreto"
  );
  return {
    categoria: somarCategoria(item.categoria, -quantidade),
    espacos: item.espacos + (discreto ? 1 : 0),
  };
}

/** Categoria/espaços finais para gravar no item. */
export function categoriaComModificacoesAcessorio(
  base: string,
  modificacoes: readonly ModificacaoAplicada[]
): string {
  return somarCategoria(base, modificacoes.length);
}

/** Espaços finais (nunca abaixo de 0). */
export function espacosComModificacoesAcessorio(
  base: number,
  modificacoes: readonly ModificacaoAplicada[]
): number {
  return Math.max(
    0,
    base - (modificacoes.some((modificacao) => modificacao.tipo === "discreto") ? 1 : 0)
  );
}

/** Texto de uma modificação aplicada (`Aprimorado · Furtividade`). */
export function rotuloModificacaoAplicada(modificacao: ModificacaoAplicada): string {
  const nome = modificacaoAcessorio(modificacao.tipo)?.nome ?? modificacao.tipo;
  return modificacao.pericia ? `${nome} · ${nomePericia(modificacao.pericia)}` : nome;
}

/** Nenhuma modificação aplicada. */
export function semModificacoes(): ModificacaoAplicada[] {
  return [];
}
