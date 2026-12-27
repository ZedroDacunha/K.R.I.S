/**
 * Modificações de arma (Tabela 3.5): quais cabem em cada arma, o que muda na
 * categoria/espaços e os números que a tabela promete.
 *
 * A arma guarda as modificações; categoria e espaços do item são **derivados**
 * (como na proteção), então a carga, o limite de patente e o card já leem o
 * valor certo. `baseDaArma` desfaz a derivação para reabrir o formulário.
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  modificacaoArma,
  modificacoesDoGrupo,
  type GrupoModificacaoArma,
  type ModificacaoArma,
  type ModificacaoArmaId,
} from "@/lib/dados/armasModificacoes";
import { somarCategoria } from "./protecoes";

/** O mínimo da arma que as regras de modificação precisam. */
export interface ArmaComModificacoes {
  tipoAtaque: "corpo_a_corpo" | "distancia";
  subtipoDistancia?: "arremesso" | "disparo" | "fogo";
  modificacoes?: readonly ModificacaoArmaId[];
}

/**
 * Grupo da Tabela 3.5 que a arma aceita.
 *
 * Corpo a corpo e armas de **disparo** (arcos, bestas) usam o grupo
 * `cac_disparo`; armas de **fogo** usam `fogo`. Armas de **arremesso** são
 * armas corpo a corpo usadas à distância (faca, machadinha, lança), então
 * entram no mesmo grupo `cac_disparo`. `Discreta` e `Tática` estão nos dois
 * grupos.
 */
export function grupoDaArma(arma: ArmaComModificacoes | undefined): GrupoModificacaoArma | null {
  if (!arma) return null;
  if (arma.tipoAtaque === "corpo_a_corpo") return "cac_disparo";
  if (arma.subtipoDistancia === "disparo" || arma.subtipoDistancia === "arremesso") {
    return "cac_disparo";
  }
  if (arma.subtipoDistancia === "fogo") return "fogo";
  return null;
}

/** Modificações que cabem na arma (sem olhar as já escolhidas). */
export function modificacoesDaArma(arma: ArmaComModificacoes | undefined): readonly ModificacaoArma[] {
  const grupo = grupoDaArma(arma);
  return grupo ? modificacoesDoGrupo(grupo) : [];
}

/** `true` quando a modificação pode entrar junto das já escolhidas. */
export function podeAplicarModificacaoArma(
  arma: ArmaComModificacoes | undefined,
  selecionadas: readonly ModificacaoArmaId[],
  id: ModificacaoArmaId
): boolean {
  const grupo = grupoDaArma(arma);
  const modificacao = modificacaoArma(id);
  if (!grupo || !modificacao) return false;
  if (!modificacao.grupos.includes(grupo)) return false;
  // Modificação igual não se acumula.
  return !selecionadas.includes(id);
}

/** Liga/desliga uma modificação respeitando o grupo da arma. */
export function alternarModificacaoArma(
  arma: ArmaComModificacoes | undefined,
  selecionadas: readonly ModificacaoArmaId[],
  id: ModificacaoArmaId
): ModificacaoArmaId[] {
  if (selecionadas.includes(id)) return selecionadas.filter((outra) => outra !== id);
  return podeAplicarModificacaoArma(arma, selecionadas, id) ? [...selecionadas, id] : [...selecionadas];
}

/** Descarta o que a arma não aceita (ficha antiga/editada à mão). */
export function normalizarModificacoesArma(
  arma: ArmaComModificacoes | undefined,
  selecionadas: readonly ModificacaoArmaId[]
): ModificacaoArmaId[] {
  return selecionadas.reduce<ModificacaoArmaId[]>((validas, id) => {
    if (!podeAplicarModificacaoArma(arma, validas, id)) return validas;
    return [...validas, id];
  }, []);
}

/** Números finais depois das modificações. */
export interface ArmaDerivada {
  modificacoes: readonly ModificacaoArmaId[];
  /** Quantas modificações entraram: a categoria sobe **I por modificação**. */
  quantidade: number;
  bonusAtaque: number;
  bonusDano: number;
  /** Margem de ameaça a **subtrair** da margem base (2 = `20` vira `18`). */
  bonusMargemAmeaca: number;
  bonusMultiplicadorCritico: number;
  /** Espaços a somar (negativo quando `Discreta` compacta). */
  espacosExtra: number;
  bonusOcultar: number;
  dispensaTreinoOcultar: boolean;
  automatica: boolean;
  anulaRajada: boolean;
  saqueLivre: boolean;
  ignoraCamuflagem: boolean;
  alcancePassos: number;
  dadoExtraDano: boolean;
  /** Texto extra de dano (`+2d6`, das munições). */
  danoExtra: string | null;
}

/** Deriva os números da arma a partir das modificações válidas. */
export function derivarArma(arma: ArmaComModificacoes | undefined): ArmaDerivada {
  const ids = normalizarModificacoesArma(arma, arma?.modificacoes ?? []);
  const derivada: ArmaDerivada = {
    modificacoes: ids,
    quantidade: ids.length,
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
    danoExtra: null,
  };

  for (const id of ids) {
    const modificacao = modificacaoArma(id);
    if (!modificacao) continue;
    derivada.bonusAtaque += modificacao.bonusAtaque;
    derivada.bonusDano += modificacao.bonusDano;
    derivada.bonusMargemAmeaca += modificacao.bonusMargemAmeaca;
    derivada.bonusMultiplicadorCritico += modificacao.bonusMultiplicadorCritico;
    derivada.espacosExtra += modificacao.espacosExtra;
    derivada.bonusOcultar += modificacao.bonusOcultar;
    derivada.dispensaTreinoOcultar =
      derivada.dispensaTreinoOcultar || modificacao.dispensaTreinoOcultar;
    derivada.automatica = derivada.automatica || modificacao.automatica;
    derivada.anulaRajada = derivada.anulaRajada || modificacao.anulaRajada;
    derivada.saqueLivre = derivada.saqueLivre || modificacao.saqueLivre;
    derivada.ignoraCamuflagem = derivada.ignoraCamuflagem || modificacao.ignoraCamuflagem;
    derivada.alcancePassos += modificacao.alcancePassos;
    derivada.dadoExtraDano = derivada.dadoExtraDano || modificacao.dadoExtraDano;
    if (modificacao.danoExtra) derivada.danoExtra = modificacao.danoExtra;
  }

  return derivada;
}

/** Categoria final do item: base + I por modificação. */
export function categoriaComModificacoes(categoriaBase: string, derivada: ArmaDerivada): string {
  return somarCategoria(categoriaBase, derivada.quantidade);
}

/** Espaços finais do item (nunca abaixo de 0). */
export function espacosComModificacoes(espacosBase: number, derivada: ArmaDerivada): number {
  return Math.max(0, espacosBase + derivada.espacosExtra);
}

/**
 * Desfaz a derivação para reabrir o formulário com a categoria e os espaços
 * **de base** (senão editar uma arma modificada somaria tudo de novo).
 */
export function baseDaArma(item: {
  categoria: string;
  espacos: number;
  arma?: ArmaComModificacoes;
}): { categoria: string; espacos: number } {
  const derivada = derivarArma(item.arma);
  return {
    categoria: somarCategoria(item.categoria, -derivada.quantidade),
    espacos: Math.max(0, item.espacos - derivada.espacosExtra),
  };
}

const ORDEM_ALCANCE = ["Curto", "Médio", "Longo", "Extremo"] as const;
export type AlcanceArma = (typeof ORDEM_ALCANCE)[number];

/** Alcance uma categoria acima (`Curto` → `Médio`), quando é da tabela. */
export function alcanceComModificacoes(alcance: string | undefined, derivada: ArmaDerivada): string {
  const texto = (alcance ?? "").trim();
  if (!texto || derivada.alcancePassos === 0) return texto;
  const indice = ORDEM_ALCANCE.findIndex(
    (valor) => valor.toLocaleLowerCase("pt-BR") === texto.toLocaleLowerCase("pt-BR")
  );
  if (indice < 0) return texto;
  const alvo = Math.min(
    ORDEM_ALCANCE.length - 1,
    Math.max(0, indice + derivada.alcancePassos)
  );
  return ORDEM_ALCANCE[alvo];
}

/** Margem de crítico final (`20` com `Perigosa` vira `18`). */
export function margemComModificacoes(margem: number, derivada: ArmaDerivada): number {
  return Math.max(1, margem - derivada.bonusMargemAmeaca);
}

/** Multiplicador de crítico final (`x2` com `Dum Dum` vira `x3`). */
export function multiplicadorComModificacoes(multiplicador: number, derivada: ArmaDerivada): number {
  return multiplicador + derivada.bonusMultiplicadorCritico;
}

/** Expressão de dano no formato `NdM`, opcionalmente com bônus fixo. */
const EXPRESSAO_DE_DANO = /^(\d*)d(\d+)([+-]\d+)?$/;

/**
 * Soma bônus fixo no dano (`1d8+3` + 2 = `1d8+5`; `2d6` + 2 = `2d6+2`).
 * Expressão fora do padrão volta como veio — melhor não mexer do que inventar.
 */
export function somarDanoFixo(dano: string, bonus: number): string {
  if (bonus === 0) return dano;
  const combinacao = EXPRESSAO_DE_DANO.exec(dano.trim());
  if (!combinacao) return dano;
  const [, dados, faces, fixo] = combinacao;
  const atual = fixo ? Number(fixo) : 0;
  const total = atual + bonus;
  const sinal = total >= 0 ? "+" : "-";
  return `${dados}d${faces}${total === 0 ? "" : `${sinal}${Math.abs(total)}`}`;
}

/** Um dado a mais do mesmo tipo (`2d6` → `3d6`, `1d8+3` → `2d8+3`). */
export function aumentarDadoDeDano(dano: string): string {
  const combinacao = EXPRESSAO_DE_DANO.exec(dano.trim());
  if (!combinacao) return dano;
  const [, dados, faces, fixo] = combinacao;
  const quantidade = (dados ? Number(dados) : 1) + 1;
  return `${quantidade}d${faces}${fixo ?? ""}`;
}

/** Dano final: dado extra do Calibre Grosso, dano fixo das munições e `Cruel`. */
export function danoComModificacoes(dano: string, derivada: ArmaDerivada): string {
  let resultado = dano.trim();
  if (derivada.dadoExtraDano) resultado = aumentarDadoDeDano(resultado);
  if (derivada.danoExtra) {
    const combinacao = EXPRESSAO_DE_DANO.exec(resultado);
    resultado = combinacao
      ? `${combinacao[1] || "1"}d${combinacao[2]}${combinacao[3] ?? ""}+${derivada.danoExtra}`
      : `${resultado}+${derivada.danoExtra}`;
  }
  return somarDanoFixo(resultado, derivada.bonusDano);
}

/** Linha curta das modificações (`Certeira, Perigosa · Cat. III`). */
export function resumoModificacoes(arma: ArmaComModificacoes | undefined): string {
  const derivada = derivarArma(arma);
  const nomes = derivada.modificacoes
    .map((id) => modificacaoArma(id)?.nome)
    .filter((nome): nome is string => Boolean(nome));
  if (nomes.length === 0) return "";
  return `${nomes.join(", ")} · +${derivada.quantidade} categoria`;
}

/** Efeitos em texto, para a ficha técnica do item. */
export function efeitosDasModificacoes(arma: ArmaComModificacoes | undefined): string[] {
  const derivada = derivarArma(arma);
  const efeitos: string[] = [];
  if (derivada.bonusAtaque > 0) efeitos.push(`+${derivada.bonusAtaque} em testes de ataque`);
  if (derivada.bonusDano > 0) efeitos.push(`+${derivada.bonusDano} em rolagens de dano`);
  if (derivada.bonusMargemAmeaca > 0)
    efeitos.push(`+${derivada.bonusMargemAmeaca} em margem de ameaça`);
  if (derivada.bonusMultiplicadorCritico > 0)
    efeitos.push(`+${derivada.bonusMultiplicadorCritico} em multiplicador de crítico`);
  if (derivada.dadoExtraDano) efeitos.push("um dado de dano a mais");
  if (derivada.danoExtra) efeitos.push(`+${derivada.danoExtra} de dano`);
  if (derivada.espacosExtra < 0) efeitos.push(`${derivada.espacosExtra} espaço`);
  if (derivada.bonusOcultar > 0) efeitos.push(`+${derivada.bonusOcultar} para ocultar`);
  if (derivada.automatica) efeitos.push("automática");
  if (derivada.anulaRajada) efeitos.push("sem penalidade de rajada");
  if (derivada.saqueLivre) efeitos.push("saque como ação livre");
  if (derivada.alcancePassos > 0) efeitos.push("alcance uma categoria acima");
  if (derivada.ignoraCamuflagem) efeitos.push("ignora camuflagem");
  return efeitos;
}
