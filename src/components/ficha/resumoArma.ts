/**
 * Resumo de leitura de uma arma, usado no card recolhido do Inventário e da
 * Combate — assim as duas abas descrevem o mesmo item com as mesmas palavras
 * (`Corpo a corpo · leve · dano 1d4 (1d6 com duas mãos) · crítico 20/x3 ·
 * perfuração`).
 *
 * Só formatação: não valida, não calcula rolagem e não depende da ficha.
 */
import {
  formatarDanoArma,
  formatarMargemCritico,
  ROTULOS_EMPUNHADURA,
  rotuloTipoAtaqueArma,
  type EmpunhaduraArma,
  type SubtipoDistanciaArma,
  type TipoAtaqueArma,
} from "@/lib/regras/armas";

export interface EntradaResumoArma {
  /** Expressão de dano em uso (`1d4`, `1d8+2`). */
  dano: string;
  multiplicadorCritico: number;
  tipoAtaque?: TipoAtaqueArma;
  subtipoDistancia?: SubtipoDistanciaArma;
  empunhadura?: EmpunhaduraArma;
  /** Dano alternativo com as duas mãos (`1d10` na espada). */
  danoDuasMaos?: string | null;
  margemCritico?: number;
  alcance?: string | null;
  tipoDano?: string | null;
  /** Margem em texto do ataque antigo (`19-20`), quando não há `margemCritico`. */
  criticoTexto?: string;
}

/**
 * Crítico no formato de leitura: `20/x3`, `19-20/x3` (faixa inteira, nunca
 * `19/x3`) ou `x2` quando o ataque não registra margem nenhuma.
 */
export function formatarCritico(entrada: EntradaResumoArma): string {
  if (entrada.margemCritico !== undefined) {
    return `${formatarMargemCritico(entrada.margemCritico)}/x${entrada.multiplicadorCritico}`;
  }

  const texto = entrada.criticoTexto?.trim();
  if (texto && texto.length > 0) return `${texto}/x${entrada.multiplicadorCritico}`;

  return `x${entrada.multiplicadorCritico}`;
}

/** Uma linha com as características da arma, na ordem em que se lê a tabela. */
export function resumoDaArma(entrada: EntradaResumoArma): string {
  const partes: string[] = [];

  const tipo = entrada.tipoAtaque
    ? rotuloTipoAtaqueArma({
        tipoAtaque: entrada.tipoAtaque,
        subtipoDistancia: entrada.subtipoDistancia,
      })
    : null;
  if (tipo) partes.push(tipo);

  if (entrada.empunhadura) {
    partes.push(ROTULOS_EMPUNHADURA[entrada.empunhadura].toLowerCase());
  }

  partes.push(
    `dano ${formatarDanoArma({
      dano: entrada.dano,
      danoDuasMaos: entrada.danoDuasMaos ?? null,
    })}`
  );

  partes.push(`crítico ${formatarCritico(entrada)}`);

  // Corpo a corpo já abriu a linha: repetir o alcance seria dizer duas vezes.
  const alcance = entrada.alcance?.trim();
  if (
    alcance &&
    alcance.length > 0 &&
    (!tipo || tipo.toLowerCase().indexOf(alcance.toLowerCase()) === -1)
  ) {
    partes.push(alcance.toLowerCase());
  }

  const tipoDano = entrada.tipoDano?.trim();
  if (tipoDano && tipoDano.length > 0) partes.push(tipoDano.toLowerCase());

  return partes.join(" · ");
}
