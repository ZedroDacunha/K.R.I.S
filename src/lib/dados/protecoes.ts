/**
 * Proteções e modificações oficiais (tabelas 3.6 e 3.7 do material do usuário).
 *
 * **Transcrição, não invenção.** Os textos abaixo são os do material de
 * referência; nada foi acrescentado além de corrigir a hifenização quebrada
 * pela coluna do PDF (`capa cete` → `capacete`, `resis tência` → `resistência`,
 * `mes mo` → `mesmo`) e o valor da penalidade por não proficiência, que saiu
 * como `–OO` e é `–2d20`.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Slot da proteção: o corpo (leve/pesada) é um só; o escudo acumula. */
export type TipoProtecao = "leve" | "pesada" | "escudo";

/** Modificações da tabela 3.7. */
export type ModificacaoProtecaoId = "antibombas" | "blindada" | "discreta" | "reforcada";

/** Rótulo de cada tipo de proteção. */
export const ROTULOS_TIPO_PROTECAO: Readonly<Record<TipoProtecao, string>> = {
  leve: "Proteção leve",
  pesada: "Proteção pesada",
  escudo: "Escudo",
};

/** Ordem de exibição/seleção dos tipos. */
export const TIPOS_PROTECAO: readonly TipoProtecao[] = ["leve", "pesada", "escudo"];

/**
 * Penalidade por usar uma proteção sem proficiência: vale em **testes
 * baseados em Força e Agilidade** (o material traz `–OO`, lido como `–2d20`).
 */
export const TEXTO_PENALIDADE_PROTECAO = "–2d20 em testes baseados em Força e Agilidade";

/** Regra de categoria das modificações (tabela 3.7). */
export const TEXTO_CATEGORIA_MODIFICACAO =
  "Cada modificação aumenta a categoria do item em I. Modificações iguais não se acumulam.";

/** Linha da tabela 3.6. */
export interface ProtecaoOficial {
  /** Tipo da proteção — também o slot de equipar. */
  tipo: TipoProtecao;
  nome: string;
  /** Defesa fornecida pela proteção, sem modificações. */
  defesa: number;
  categoria: string;
  espacos: number;
  /** Resistência a dano base (`0` quando a tabela não traz). */
  rd: number;
  /** Tipos de dano da resistência (vazio quando não há). */
  tiposResistencia: readonly string[];
  /** Penalidade em perícias que sofrem penalidade de carga (`0` quando não há). */
  penalidadeCarga: number;
  descricao: string;
  referenciaPagina: string;
}

/** As três proteções da tabela 3.6. */
export const PROTECOES_OFICIAIS: readonly ProtecaoOficial[] = [
  {
    tipo: "leve",
    nome: "Proteção leve",
    defesa: 5,
    categoria: "I",
    espacos: 2,
    rd: 0,
    tiposResistencia: [],
    penalidadeCarga: 0,
    descricao:
      "Jaqueta de couro pesada ou um colete de kevlar. Essa proteção é tipicamente usada por seguranças e policiais.",
    referenciaPagina: "Tabela 3.6 — Proteções",
  },
  {
    tipo: "pesada",
    nome: "Proteção pesada",
    defesa: 10,
    categoria: "II",
    espacos: 5,
    rd: 2,
    tiposResistencia: ["balístico", "corte", "impacto", "perfuração"],
    penalidadeCarga: -5,
    descricao:
      "Equipamento usado por forças especiais da polícia e pelo exército. Consiste de capacete, ombreiras, joelheiras e caneleiras, além de um colete com várias camadas de kevlar. Fornece resistência a balístico, corte, impacto e perfuração 2. No entanto, por ser desconfortável e volumosa, impõe –5 em testes de perícias que sofrem penalidade de carga.",
    referenciaPagina: "Tabela 3.6 — Proteções",
  },
  {
    tipo: "escudo",
    nome: "Escudo",
    defesa: 2,
    categoria: "I",
    espacos: 2,
    rd: 0,
    tiposResistencia: [],
    penalidadeCarga: 0,
    descricao:
      "Um escudo medieval ou moderno, como aqueles usados por tropas de choque. Precisa ser empunhado em uma mão e fornece Defesa +2. Bônus na Defesa fornecido por um escudo acumula com o de uma proteção. Para efeitos de proficiência e penalidade por não proficiência, escudos contam como proteção pesada.",
    referenciaPagina: "Tabela 3.6 — Proteções",
  },
];

/** Linha da tabela 3.7. */
export interface ModificacaoProtecaoOficial {
  id: ModificacaoProtecaoId;
  nome: string;
  /** Efeito em uma linha, como na tabela. */
  resumo: string;
  descricao: string;
  /** Tipos em que a modificação pode ser aplicada. */
  somenteEm: readonly TipoProtecao[];
  /** Defesa somada pela modificação. */
  defesaExtra: number;
  /** Espaços somados pela modificação (pode ser negativo). */
  espacosExtra: number;
  /** Resistência a dano que a modificação impõe (`null` = não mexe). */
  rd: number | null;
  /** Bônus em testes de resistência contra efeitos de área. */
  bonusArea: number;
  /** Bônus em testes de Crime para ocultar a proteção. */
  bonusOcultar: number;
  /** Deixa fazer o teste de ocultar mesmo sem treino em Crime. */
  dispensaTreinoOcultar: boolean;
  /** Modificações que não convivem com esta. */
  incompativelCom: readonly ModificacaoProtecaoId[];
}

/** As quatro modificações da tabela 3.7. */
export const MODIFICACOES_PROTECAO: readonly ModificacaoProtecaoOficial[] = [
  {
    id: "antibombas",
    nome: "Antibombas",
    resumo: "+5 em testes de resistência contra efeitos de área.",
    descricao:
      "Quimicamente tratada para resistir ao calor e revestida de preenchimentos para amortecer estilhaços. Acompanha um capacete com viseira para proteger da luz e barulho de explosões. Fornece +5 em testes de resistência contra efeitos de área. Só pode ser aplicada em proteções pesadas.",
    somenteEm: ["pesada"],
    defesaExtra: 0,
    espacosExtra: 0,
    rd: null,
    bonusArea: 5,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    incompativelCom: [],
  },
  {
    id: "blindada",
    nome: "Blindada",
    resumo: "Aumenta RD para 5 e o espaço em +1.",
    descricao:
      "Reforçada com placas de aço e cerâmica costuradas dentro das camadas de kevlar. Aumenta a resistência a dano para 5 e o espaço ocupado em +1. Só pode ser aplicada em proteções pesadas.",
    somenteEm: ["pesada"],
    defesaExtra: 0,
    espacosExtra: 1,
    rd: 5,
    bonusArea: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    incompativelCom: [],
  },
  {
    id: "discreta",
    nome: "Discreta",
    resumo: "+5 em testes de ocultar e reduz o espaço em –1.",
    descricao:
      "Colete compacto feito com kevlar denso para reduzir o volume. Reduz o número de espaços ocupados em 1, fornece +5 em testes de Crime para ser ocultada e permite que você faça esse teste mesmo que não seja treinado na perícia. Só pode ser aplicada em proteções leves.",
    somenteEm: ["leve"],
    defesaExtra: 0,
    espacosExtra: -1,
    rd: null,
    bonusArea: 0,
    bonusOcultar: 5,
    dispensaTreinoOcultar: true,
    incompativelCom: ["reforcada"],
  },
  {
    id: "reforcada",
    nome: "Reforçada",
    resumo: "Aumenta a Defesa em +2 e o espaço em +1.",
    descricao:
      "Aumenta a Defesa fornecida em +2 e o espaço ocupado em +1. Uma proteção não pode ser reforçada e discreta ao mesmo tempo.",
    somenteEm: ["leve", "pesada"],
    defesaExtra: 2,
    espacosExtra: 1,
    rd: null,
    bonusArea: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    incompativelCom: ["discreta"],
  },
];

/** Modificação pelo id, ou `undefined`. */
export function modificacaoProtecao(id: ModificacaoProtecaoId): ModificacaoProtecaoOficial | undefined {
  return MODIFICACOES_PROTECAO.find((modificacao) => modificacao.id === id);
}

/** Proteção oficial pelo tipo, ou `undefined`. */
export function protecaoPorTipo(tipo: TipoProtecao): ProtecaoOficial | undefined {
  return PROTECOES_OFICIAIS.find((protecao) => protecao.tipo === tipo);
}

/** `true` quando o texto é um dos tipos de proteção da tabela. */
export function ehTipoProtecao(valor: unknown): valor is TipoProtecao {
  return valor === "leve" || valor === "pesada" || valor === "escudo";
}

/** `true` quando o texto é uma das modificações da tabela. */
export function ehModificacaoProtecao(valor: unknown): valor is ModificacaoProtecaoId {
  return (
    valor === "antibombas" || valor === "blindada" || valor === "discreta" || valor === "reforcada"
  );
}
