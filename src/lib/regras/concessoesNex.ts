/**
 * Concessões de NEX comuns às três classes — o que a progressão entrega de
 * graça a cada personagem:
 *
 * - **Aumento de atributo**: NEX 20%, 50%, 80% e 95% → +1 num atributo à
 *   escolha, sem passar de 5 por esse meio (a criação já limita a 3).
 * - **Grau de treinamento**: NEX 35% e 70% → perícias treinadas sobem um grau
 *   (treinado → veterano → expert). O número de perícias por rodada muda de
 *   classe para classe, sempre a mesma base das perícias treinadas iniciais:
 *   **2 + Intelecto no Combatente** (Tabela 1.3), **5 + Intelecto no
 *   Especialista** (Tabela 1.4) e **3 + Intelecto no Ocultista** (Tabela 1.5).
 * - **Versatilidade**: NEX 50% → um poder de classe a mais (ou o primeiro poder
 *   de outra trilha, que este app não modela).
 *
 * Aqui só se **conta** o que o NEX concede e se compara com o que está na ficha:
 * nada é aplicado automaticamente — atributos e graus continuam sendo editados
 * pela pessoa, e as divergências aparecem como aviso em PT-BR.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { ATRIBUTOS, SOMA_CRIACAO_ATRIBUTOS } from "@/lib/dados/atributos";
import type { ChaveClasse } from "@/lib/dados/classes";
import type { Ficha } from "@/schemas/ficha";

/** NEX em que cada aumento de atributo é concedido. */
export const MARCOS_AUMENTO_ATRIBUTO = [20, 50, 80, 95] as const;

/** NEX em que cada rodada de grau de treinamento é concedida. */
export const MARCOS_GRAU_TREINAMENTO = [35, 70] as const;

/** NEX em que a Versatilidade é concedida. */
export const NEX_VERSATILIDADE = 50;

/** Teto de um atributo alcançado por aumento de atributo. */
export const LIMITE_AUMENTO_ATRIBUTO = 5;

/**
 * Base de perícias por rodada de grau de treinamento, por classe.
 *
 * Cada tabela de classe repete a mesma base das perícias treinadas iniciais:
 * Combatente 2 + Int (Tabela 1.3), Especialista 5 + Int (Tabela 1.4) e
 * Ocultista 3 + Int (Tabela 1.5).
 */
export const BASE_GRAU_POR_CLASSE: Readonly<Record<ChaveClasse, number>> = {
  combatente: 2,
  especialista: 5,
  ocultista: 3,
};

/** Base de perícias do grau de treinamento da classe. */
export function baseGrauDeTreinamento(classe: ChaveClasse): number {
  return BASE_GRAU_POR_CLASSE[classe];
}

/** Texto literal das concessões, por classe (usado como dica na interface). */
export interface DescricoesConcessoes {
  aumentoAtributo: string;
  grauTreinamento: string;
  versatilidade: string;
}

/** Descritivo literal do material para cada concessão, na classe da ficha. */
export function descricoesConcessoes(classe: ChaveClasse): DescricoesConcessoes {
  const base = baseGrauDeTreinamento(classe);
  // Cada classe tem a sua própria lista de poderes na Versatilidade.
  const poder = classe;

  return {
    aumentoAtributo:
      "Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha em +1. Você não pode aumentar um atributo além de 5 desta forma.",
    grauTreinamento: `Em NEX 35%, e novamente em NEX 70%, escolha um número de perícias treinadas igual a ${base} + Int. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).`,
    versatilidade: `Em NEX 50%, escolha entre receber um poder de ${poder} ou o primeiro poder de uma trilha de ${poder} que não a sua.`,
  };
}

/**
 * Texto literal do material para cada concessão, usado só como dica (`title`)
 * na interface — nada é reescrito nem parafraseado.
 *
 * @deprecated prefira `descricoesConcessoes(classe)`, que respeita a classe
 * (o Especialista tem 5 + Int e a Versatilidade de poder de especialista).
 */
export const DESCRICOES_CONCESSOES = descricoesConcessoes("combatente");

/** Quantos aumentos de atributo o NEX já concedeu (0 a 4). */
export function aumentosDeAtributoConcedidos(nex: number): number {
  return MARCOS_AUMENTO_ATRIBUTO.filter((marco) => nex >= marco).length;
}

/** Quantas rodadas de grau de treinamento o NEX já concedeu (0 a 2). */
export function grausDeTreinamentoConcedidos(nex: number): number {
  return MARCOS_GRAU_TREINAMENTO.filter((marco) => nex >= marco).length;
}

/** `true` a partir do NEX 50% (Versatilidade). */
export function concedeVersatilidade(nex: number): boolean {
  return nex >= NEX_VERSATILIDADE;
}

/** Próximo NEX que concede aumento de atributo (`null` quando já são todos). */
export function proximoAumentoDeAtributo(nex: number): number | null {
  return MARCOS_AUMENTO_ATRIBUTO.find((marco) => nex < marco) ?? null;
}

/** Próximo NEX que concede grau de treinamento (`null` quando já são todos). */
export function proximoGrauDeTreinamento(nex: number): number | null {
  return MARCOS_GRAU_TREINAMENTO.find((marco) => nex < marco) ?? null;
}

/**
 * Aumentos efetivamente aplicados: a soma dos atributos menos os 9 pontos da
 * criação (a criação nunca distribui mais que isso, ver `atributosCriacaoSchema`).
 */
export function aumentosDeAtributoAplicados(ficha: Ficha): number {
  const soma = ATRIBUTOS.reduce((total, atributo) => total + (ficha.atributos[atributo.chave] ?? 0), 0);
  return Math.max(0, soma - SOMA_CRIACAO_ATRIBUTOS);
}

/**
 * Graus de treinamento já gastos: veterano custa 1 rodada, expert custa 2
 * (treinado → veterano → expert). `destreinado` e `treinado` não custam nada,
 * porque "treinado" vem da criação/perícias, não do grau de treinamento.
 */
export function grausDeTreinamentoUsados(ficha: Ficha): number {
  let usados = 0;
  for (const dados of Object.values(ficha.pericias)) {
    const grau = dados?.grau ?? "destreinado";
    if (grau === "veterano") usados += 1;
    else if (grau === "expert") usados += 2;
  }
  return usados;
}

/**
 * Perícias que cada rodada de grau de treinamento alcança na classe.
 *
 * `intelecto` entra somado à base (2 no Combatente/Ocultista, 5 no Especialista);
 * Intelecto é sempre `>= 0`, então o total nunca fica abaixo da base.
 */
export function periciasPorGrauDeTreinamento(
  intelecto: number,
  classe: ChaveClasse = "combatente"
): number {
  return baseGrauDeTreinamento(classe) + Math.max(0, intelecto);
}

/** Resumo das concessões do NEX, com avisos quando a ficha passa do permitido. */
export interface ResumoConcessoesNex {
  nex: number;
  aumentos: { concedidos: number; aplicados: number; excedente: number };
  graus: {
    concedidos: number;
    /** Base da classe somada ao Intelecto (2 ou 5). */
    base: number;
    porMarco: number;
    vagas: number;
    usados: number;
    excedente: number;
  };
  versatilidade: boolean;
  avisos: string[];
}

export function resumoConcessoesNex(ficha: Ficha): ResumoConcessoesNex {
  const nex = ficha.progressao.nex;
  const avisos: string[] = [];

  const aumentosConcedidos = aumentosDeAtributoConcedidos(nex);
  const aumentosAplicados = aumentosDeAtributoAplicados(ficha);
  const aumentosExcedentes = Math.max(0, aumentosAplicados - aumentosConcedidos);

  if (aumentosExcedentes > 0) {
    const proximo = proximoAumentoDeAtributo(nex);
    avisos.push(
      `${aumentosAplicados} aumentos de atributo aplicados, mas o NEX ${nex}% concede ${aumentosConcedidos}.` +
        (proximo === null ? "" : ` O próximo chega no NEX ${proximo}%.`)
    );
  }

  for (const atributo of ATRIBUTOS) {
    const valor = ficha.atributos[atributo.chave] ?? 0;
    if (valor > LIMITE_AUMENTO_ATRIBUTO) {
      avisos.push(
        `${atributo.rotulo} está em ${valor}: o aumento de atributo não passa de ${LIMITE_AUMENTO_ATRIBUTO}.`
      );
    }
  }

  const grausConcedidos = grausDeTreinamentoConcedidos(nex);
  const base = baseGrauDeTreinamento(ficha.classe);
  const porMarco = periciasPorGrauDeTreinamento(ficha.atributos.int ?? 0, ficha.classe);
  const vagas = porMarco * grausConcedidos;
  const usados = grausDeTreinamentoUsados(ficha);
  const grausExcedentes = Math.max(0, usados - vagas);

  if (grausExcedentes > 0) {
    const proximo = proximoGrauDeTreinamento(nex);
    avisos.push(
      `${usados} graus de treinamento usados, mas o NEX ${nex}% libera ${vagas} ` +
        `(${porMarco} perícias × ${grausConcedidos} ${grausConcedidos === 1 ? "marco" : "marcos"}).` +
        (proximo === null ? "" : ` O próximo chega no NEX ${proximo}%.`)
    );
  }

  return {
    nex,
    aumentos: { concedidos: aumentosConcedidos, aplicados: aumentosAplicados, excedente: aumentosExcedentes },
    graus: {
      concedidos: grausConcedidos,
      base,
      porMarco,
      vagas,
      usados,
      excedente: grausExcedentes,
    },
    versatilidade: concedeVersatilidade(nex),
    avisos,
  };
}
