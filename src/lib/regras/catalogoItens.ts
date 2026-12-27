/**
 * Catálogo de itens e armas da ficha.
 *
 * **Armas e munições da tabela 3.3** já estão aqui, transcritas coluna a coluna
 * (`categoria`, `dano`, `crítico`, `alcance`, `tipo`, `espaços`). Itens comuns,
 * paranormais, equipamentos e itens gerais continuam vazios de propósito: suas
 * tabelas entram nas próximas partes.
 *
 * `descricao` é montada por `descreverArma` a partir das colunas da tabela
 * (nenhum texto de sabor inventado) e `descricaoOficial` traz a descrição de
 * leitura transcrita do material do usuário (`src/lib/dados/descricoesItens.ts`).
 * `referenciaPagina` aponta a tabela de origem.
 *
 * Módulo puro: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Ataque, ItemInventario } from "@/schemas/ficha";
import type {
  DadosArma,
  EmpunhaduraArma,
  ProficienciaArma,
  SubtipoDistanciaArma,
  TipoAtaqueArma,
  TipoItemFicha,
} from "@/lib/regras/armas";
import {
  alcanceComModificacoes,
  categoriaComModificacoes,
  danoComModificacoes,
  derivarArma,
  espacosComModificacoes,
  margemComModificacoes,
  multiplicadorComModificacoes,
} from "./armasModificacoes";
import {
  formatarCriticoArma,
  formatarMargemCritico,
  obterPericiaAtaqueArma,
  ROTULOS_EMPUNHADURA,
  TIPOS_ITEM,
} from "@/lib/regras/armas";
import { normalizarTexto } from "@/lib/utils/texto";
import {
  descricaoDaArma,
  descricaoDaMunicao,
  descricaoDoEquipamento,
  descricaoDoParanormal,
  GRANADA_INTRO,
} from "@/lib/dados/descricoesItens";
import { ITENS_PARANORMAIS } from "@/lib/dados/equipamentosParanormais";
import {
  PROTECOES_OFICIAIS,
  type ProtecaoOficial,
  type TipoProtecao,
} from "@/lib/dados/protecoes";
import { derivarProtecao, resumoProtecao } from "@/lib/regras/protecoes";
import {
  EQUIPAMENTOS_GERAIS,
  ROTULOS_ACESSORIO,
  ROTULOS_GRUPO_EQUIPAMENTO,
  type TipoAcessorio,
} from "@/lib/dados/equipamentosGerais";

/** Item genérico do catálogo (comum, paranormal, equipamento ou geral). */
export interface ItemCatalogoBase {
  /** Id estável do catálogo (`item:<slug>`). */
  id: string;
  tipoItem: TipoItemFicha;
  nome: string;
  /** Categoria do material (`0`, `I`, `II`, `III`, `IV`…). */
  categoria: string;
  /** Espaços ocupados na mochila (aceita decimais, como o inventário). */
  espacos: number;
  /** Resumo mecânico curto, escrito para este projeto. */
  descricao: string;
  /** Descrição oficial da arma/munição, transcrita do material de referência. */
  descricaoOficial?: string;
  referenciaPagina?: string | null;
  /** Acessório da tabela 3.8 (kit, utensílio ou vestimenta). */
  acessorio?: TipoAcessorio;
  /** `true` quando a tabela marca os espaços com `*`. */
  espacosVariavel?: boolean;
  /** Espaços extras de carga oferecidos pelo item (mochila militar: 2). */
  capacidadeExtra?: number;
}

/** Características de proteção do catálogo (tabela 3.6). */
export interface DadosProtecaoCatalogo {
  tipo: TipoProtecao;
  /** Defesa fornecida, sem modificações. */
  defesa: number;
  rd: number;
  tiposResistencia: readonly string[];
  /** Penalidade em perícias que sofrem penalidade de carga (`0` quando não há). */
  penalidadeCarga: number;
}

/**
 * Proteção do catálogo: o item + as características da tabela 3.6.
 *
 * As modificações (tabela 3.7) não ficam no catálogo: são escolhidas no item
 * da ficha, porque mudam Defesa, espaços e categoria.
 */
export interface ProtecaoCatalogo extends ItemCatalogoBase {
  tipoItem: "protecao";
  protecao: DadosProtecaoCatalogo;
}

/** Arma do catálogo: o item + as características de combate. */
export interface ArmaCatalogo extends ItemCatalogoBase {
  tipoItem: "arma";
  /** Sem `ataqueId`: o vínculo é criado na hora de adicionar à ficha. */
  arma: Omit<DadosArma, "ataqueId">;
}

// ---------------------------------------------------------------------------
// Tabela 3.3 — Armas
// ---------------------------------------------------------------------------

/**
 * Linha da tabela 3.3, já traduzida para os campos da ficha.
 *
 * A tabela do livro traz tudo em colunas curtas (`x2`, `19`, `19/x3`, `—`);
 * aqui cada valor vira número ou `undefined`, e a descrição é montada por
 * `construirArma` a partir das mesmas colunas — nada de texto inventado.
 */
interface LinhaTabelaArma {
  nome: string;
  /** Categoria (coluna "Categoria"); `""` quando a tabela traz `—`. */
  categoria: string;
  /** Espaços (coluna "Espaços"); `0` quando a tabela traz `—`. */
  espacos: number;
  proficiencia: ProficienciaArma;
  empunhadura: EmpunhaduraArma;
  /** `corpo` = corpo a corpo; `disparo` = arco/besta; `fogo` = arma de fogo. */
  modo: "corpo" | "disparo" | "fogo";
  dano: string;
  danoDuasMaos?: string;
  /** Margem de ameaça (padrão 20). */
  margem?: number;
  /** Multiplicador do crítico (padrão 2). */
  multiplicador?: number;
  /** Alcance (coluna "Alcance"); `undefined` quando a tabela traz `—`. */
  alcance?: string;
  /** Tipo de dano por extenso (C = corte, P = perfuração, I = impacto, B = balístico). */
  tipoDano?: string;
  /** Observação de leitura, quando a linha pede uma (ex.: munição). */
  nota?: string;
}

/** Id estável do catálogo a partir do nome (`arma:fuzil-de-caca`). */
function idDoCatalogo(prefixo: string, nome: string): string {
  return `${prefixo}:${normalizarTexto(nome).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

/**
 * `true` quando o id é do item do catálogo ou de uma **cópia numerada** dele
 * (`arma:adaga-2`, `equipamento:kit-de-pericia-3`).
 *
 * Item de elemento pode se repetir; cada cópia recebe um sufixo numérico. O
 * teste por prefixo sozinho confundiria `...-adaga` com `...-adaga-grande`,
 * por isso o sufixo precisa ser só dígitos.
 */
export function idPertenceAoCatalogo(id: string, base: string): boolean {
  if (id === base) return true;
  if (!id.startsWith(`${base}-`)) return false;
  return /^\d+$/.test(id.slice(base.length + 1));
}

/**
 * Próximo id livre para um item do catálogo: usa o id de base quando ninguém
 * está com ele e, senão, o menor sufixo numérico livre. Evita a colisão que
 * acontecia ao excluir a primeira cópia de um item de elemento e adicionar
 * outra (a conta antiga de "quantas cópias existem" repetia um id).
 */
export function proximoIdDoCatalogo(base: string, ids: Iterable<string>): string {
  const ocupados = new Set(ids);
  if (!ocupados.has(base)) return base;
  let numero = 2;
  while (ocupados.has(`${base}-${numero}`)) numero += 1;
  return `${base}-${numero}`;
}

/** Monta a descrição mecânica de uma arma a partir das colunas da tabela. */
function descreverArma(linha: LinhaTabelaArma): string {
  const cabecalho =
    linha.modo === "corpo" ? "Corpo a corpo" : linha.modo === "disparo" ? "Disparo" : "Arma de fogo";

  return [
    cabecalho,
    ROTULOS_EMPUNHADURA[linha.empunhadura].toLowerCase(),
    `dano ${linha.dano}${
      linha.danoDuasMaos && linha.danoDuasMaos !== linha.dano
        ? ` (${linha.danoDuasMaos} com duas mãos)`
        : ""
    }`,
    `crítico ${formatarCriticoArma(linha.margem ?? 20, linha.multiplicador ?? 2)}`,
    linha.alcance ? `alcance ${linha.alcance.toLowerCase()}` : null,
    linha.tipoDano ? linha.tipoDano.toLowerCase() : null,
    linha.nota ?? null,
  ]
    .filter((parte): parte is string => Boolean(parte))
    .join(" · ");
}

/** Converte uma linha da tabela 3.3 no item de catálogo da ficha. */
function construirArma(linha: LinhaTabelaArma): ArmaCatalogo {
  const margemCritico = linha.margem ?? 20;
  const oficial = descricaoDaArma(linha.nome);

  return {
    id: idDoCatalogo("arma", linha.nome),
    tipoItem: "arma",
    nome: linha.nome,
    categoria: linha.categoria,
    espacos: linha.espacos,
    descricao: descreverArma(linha),
    ...(oficial ? { descricaoOficial: oficial } : {}),
    referenciaPagina: "Tabela 3.3 — Armas",
    arma: {
      proficiencia: linha.proficiencia,
      tipoAtaque: linha.modo === "corpo" ? "corpo_a_corpo" : "distancia",
      ...(linha.modo === "corpo" ? {} : { subtipoDistancia: linha.modo }),
      empunhadura: linha.empunhadura,
      dano: linha.dano,
      ...(linha.danoDuasMaos ? { danoDuasMaos: linha.danoDuasMaos } : {}),
      margemCritico,
      multiplicadorCritico: linha.multiplicador ?? 2,
      ...(linha.alcance ? { alcance: linha.alcance } : {}),
      ...(linha.tipoDano ? { tipoDano: linha.tipoDano } : {}),
    },
  };
}

/** Munição da tabela 3.3 (não é arma: não gera card de ataque). */
function construirMunicao(
  nome: string,
  categoria: string,
  descricao: string,
  espacos = 1
): ItemCatalogoBase {
  const oficial = descricaoDaMunicao(nome);

  return {
    id: idDoCatalogo("municao", nome),
    tipoItem: "municao",
    nome,
    categoria,
    espacos,
    descricao,
    ...(oficial ? { descricaoOficial: oficial } : {}),
    referenciaPagina: "Tabela 3.3 — Armas",
  };
}

/**
 * **Armas Simples** — todas as classes começam proficientes.
 *
 * A tabela usa `x2`/`x3` para "só no 20 natural" e `19`/`18` para margens
 * maiores; `19/x3` combina as duas coisas.
 */
export const CATALOGO_ARMAS_SIMPLES: readonly ArmaCatalogo[] = [
  // Corpo a corpo — leves
  construirArma({
    nome: "Coronhada",
    categoria: "",
    espacos: 0,
    proficiencia: "simples",
    empunhadura: "leve",
    modo: "corpo",
    dano: "1d4",
    danoDuasMaos: "1d6",
    tipoDano: "Impacto",
    nota: "golpe com a coronha de uma arma",
  }),
  construirArma({
    nome: "Faca",
    categoria: "0",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "leve",
    modo: "corpo",
    dano: "1d4",
    margem: 19,
    alcance: "Curto",
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Martelo",
    categoria: "0",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "leve",
    modo: "corpo",
    dano: "1d6",
    tipoDano: "Impacto",
  }),
  construirArma({
    nome: "Punhal",
    categoria: "0",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "leve",
    modo: "corpo",
    dano: "1d4",
    multiplicador: 3,
    tipoDano: "Perfuração",
  }),
  // Corpo a corpo — uma mão
  construirArma({
    nome: "Bastão",
    categoria: "0",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d6",
    danoDuasMaos: "1d8",
    tipoDano: "Impacto",
  }),
  construirArma({
    nome: "Machete",
    categoria: "0",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d6",
    margem: 19,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Lança",
    categoria: "0",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d6",
    alcance: "Curto",
    tipoDano: "Perfuração",
  }),
  // Corpo a corpo — duas mãos
  construirArma({
    nome: "Cajado",
    categoria: "0",
    espacos: 2,
    proficiencia: "simples",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "1d6",
    danoDuasMaos: "1d6",
    tipoDano: "Impacto",
  }),
  // Armas de disparo — duas mãos
  construirArma({
    nome: "Arco",
    categoria: "0",
    espacos: 2,
    proficiencia: "simples",
    empunhadura: "duas_maos",
    modo: "disparo",
    dano: "1d6",
    multiplicador: 3,
    alcance: "Médio",
    tipoDano: "Perfuração",
    nota: "usa flechas",
  }),
  construirArma({
    nome: "Besta",
    categoria: "0",
    espacos: 2,
    proficiencia: "simples",
    empunhadura: "duas_maos",
    modo: "disparo",
    dano: "1d8",
    margem: 19,
    alcance: "Médio",
    tipoDano: "Perfuração",
    nota: "usa flechas",
  }),
  // Armas de fogo — leves
  construirArma({
    nome: "Pistola",
    categoria: "I",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "leve",
    modo: "fogo",
    dano: "1d12",
    margem: 18,
    alcance: "Curto",
    tipoDano: "Balístico",
    nota: "usa balas curtas",
  }),
  construirArma({
    nome: "Revólver",
    categoria: "I",
    espacos: 1,
    proficiencia: "simples",
    empunhadura: "leve",
    modo: "fogo",
    dano: "2d6",
    margem: 19,
    multiplicador: 3,
    alcance: "Curto",
    tipoDano: "Balístico",
    nota: "usa balas curtas",
  }),
  // Armas de fogo — duas mãos
  construirArma({
    nome: "Fuzil de caça",
    categoria: "I",
    espacos: 2,
    proficiencia: "simples",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "2d8",
    margem: 19,
    multiplicador: 3,
    alcance: "Médio",
    tipoDano: "Balístico",
    nota: "usa balas longas",
  }),
];

/** **Armas Táticas** — só o Combatente começa proficiente. */
export const CATALOGO_ARMAS_TATICAS: readonly ArmaCatalogo[] = [
  // Corpo a corpo — leves
  construirArma({
    nome: "Machadinha",
    categoria: "0",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "leve",
    modo: "corpo",
    dano: "1d6",
    multiplicador: 3,
    alcance: "Curto",
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Nunchaku",
    categoria: "0",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "leve",
    modo: "corpo",
    dano: "1d8",
    tipoDano: "Impacto",
  }),
  // Corpo a corpo — uma mão
  construirArma({
    nome: "Corrente",
    categoria: "0",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d8",
    tipoDano: "Impacto",
  }),
  construirArma({
    nome: "Espada",
    categoria: "I",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d8",
    danoDuasMaos: "1d10",
    margem: 19,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Florete",
    categoria: "I",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d6",
    margem: 18,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Machado",
    categoria: "I",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "1d8",
    multiplicador: 3,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Maça",
    categoria: "I",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "uma_mao",
    modo: "corpo",
    dano: "2d4",
    tipoDano: "Impacto",
  }),
  // Corpo a corpo — duas mãos
  construirArma({
    nome: "Acha",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "1d12",
    multiplicador: 3,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Gadanho",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "2d4",
    multiplicador: 4,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Katana",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "1d10",
    margem: 19,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Marreta",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "3d4",
    tipoDano: "Impacto",
  }),
  construirArma({
    nome: "Montante",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "2d6",
    margem: 19,
    tipoDano: "Corte",
  }),
  construirArma({
    nome: "Motosserra",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "corpo",
    dano: "3d6",
    tipoDano: "Corte",
  }),
  // Armas de disparo — duas mãos
  construirArma({
    nome: "Arco composto",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "disparo",
    dano: "1d10",
    multiplicador: 3,
    alcance: "Médio",
    tipoDano: "Perfuração",
    nota: "usa flechas",
  }),
  construirArma({
    nome: "Balestra",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "disparo",
    dano: "1d12",
    margem: 19,
    alcance: "Médio",
    tipoDano: "Perfuração",
    nota: "usa flechas",
  }),
  // Armas de fogo — uma mão
  construirArma({
    nome: "Submetralhadora",
    categoria: "I",
    espacos: 1,
    proficiencia: "taticas",
    empunhadura: "uma_mao",
    modo: "fogo",
    dano: "2d6",
    margem: 19,
    multiplicador: 3,
    alcance: "Curto",
    tipoDano: "Balístico",
    nota: "usa balas curtas",
  }),
  // Armas de fogo — duas mãos
  construirArma({
    nome: "Espingarda",
    categoria: "I",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "4d6",
    multiplicador: 3,
    alcance: "Curto",
    tipoDano: "Balístico",
    nota: "usa cartuchos",
  }),
  construirArma({
    nome: "Fuzil de assalto",
    categoria: "II",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "2d10",
    margem: 19,
    multiplicador: 3,
    alcance: "Médio",
    tipoDano: "Balístico",
    nota: "usa balas longas",
  }),
  construirArma({
    nome: "Fuzil de precisão",
    categoria: "III",
    espacos: 2,
    proficiencia: "taticas",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "2d10",
    margem: 19,
    multiplicador: 3,
    alcance: "Longo",
    tipoDano: "Balístico",
    nota: "usa balas longas",
  }),
];

/** **Armas Pesadas** — ninguém começa proficiente (exige *Armamento Pesado*). */
export const CATALOGO_ARMAS_PESADAS: readonly ArmaCatalogo[] = [
  construirArma({
    nome: "Bazuca",
    categoria: "III",
    espacos: 2,
    proficiencia: "pesadas",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "10d8",
    alcance: "Médio",
    tipoDano: "Impacto",
    nota: "usa foguetes",
  }),
  construirArma({
    nome: "Lança-chamas",
    categoria: "III",
    espacos: 2,
    proficiencia: "pesadas",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "6d6",
    alcance: "Curto",
    tipoDano: "Fogo",
    nota: "usa combustível",
  }),
  construirArma({
    nome: "Metralhadora",
    categoria: "II",
    espacos: 2,
    proficiencia: "pesadas",
    empunhadura: "duas_maos",
    modo: "fogo",
    dano: "2d12",
    margem: 19,
    multiplicador: 3,
    alcance: "Médio",
    tipoDano: "Balístico",
    nota: "usa balas longas",
  }),
];

/** Armamento inteiro da tabela 3.3, na ordem do livro. */
export const CATALOGO_ARMAS: readonly ArmaCatalogo[] = [
  ...CATALOGO_ARMAS_SIMPLES,
  ...CATALOGO_ARMAS_TATICAS,
  ...CATALOGO_ARMAS_PESADAS,
];

/**
 * **Munições** — a tabela 3.3 lista junto de cada arma que a consome. Não são
 * armas: entram na mochila como item, sem gerar card de ataque.
 */
export const CATALOGO_MUNICOES: readonly ItemCatalogoBase[] = [
  construirMunicao("Flechas", "0", "Munição de arco, arco composto, besta e balestra."),
  construirMunicao("Balas curtas", "0", "Munição de pistola, revólver e submetralhadora."),
  construirMunicao("Balas longas", "I", "Munição de fuzil de caça, de assalto e de precisão."),
  construirMunicao("Cartuchos", "I", "Munição de espingarda."),
  construirMunicao("Foguete", "I", "Munição de bazuca."),
  construirMunicao("Combustível", "I", "Carga do lança-chamas."),
];

/**
 * **Proteções** — tabela 3.6.
 *
 * `descricao` é o resumo mecânico montado pelas colunas (Defesa, categoria,
 * espaços, RD); `descricaoOficial` traz o texto transcrito do material.
 */
function construirProtecao(oficial: ProtecaoOficial): ProtecaoCatalogo {
  const derivada = derivarProtecao(oficial.tipo);

  return {
    id: idDoCatalogo("protecao", oficial.nome),
    tipoItem: "protecao",
    nome: oficial.nome,
    categoria: oficial.categoria,
    espacos: oficial.espacos,
    descricao: resumoProtecao(derivada),
    descricaoOficial: oficial.descricao,
    referenciaPagina: oficial.referenciaPagina,
    protecao: {
      tipo: oficial.tipo,
      defesa: oficial.defesa,
      rd: oficial.rd,
      tiposResistencia: oficial.tiposResistencia,
      penalidadeCarga: oficial.penalidadeCarga,
    },
  };
}

export const CATALOGO_PROTECOES: readonly ProtecaoCatalogo[] = PROTECOES_OFICIAIS.map(construirProtecao);

/**
 * **Itens comuns** — ainda vazios. As tabelas de equipamento, itens
 * paranormais e itens gerais entram nas próximas partes; até lá o estado vazio
 * do catálogo manda criar o item à mão.
 */
export const CATALOGO_ITENS_COMUNS: readonly ItemCatalogoBase[] = [];

/**
 * **Itens paranormais** — tabela 3.10.
 *
 * A tabela traz nome, categoria e espaços; os itens que dependem de elemento
 * ficam com `(elemento)` no nome, como no material, e o texto de leitura vem
 * transcrito.
 */
export const CATALOGO_ITENS_PARANORMAIS: readonly ItemCatalogoBase[] = ITENS_PARANORMAIS.map(
  (item) => ({
    id: idDoCatalogo("paranormal", item.nome),
    tipoItem: "paranormal",
    nome: item.nome,
    categoria: item.categoria,
    espacos: item.espacos,
    descricao: `Item paranormal da tabela 3.10 — categoria ${item.categoria}, ${item.espacos} espaço${item.espacos === 1 ? "" : "s"}.`,
    ...(descricaoDoParanormal(item.nome)
      ? { descricaoOficial: descricaoDoParanormal(item.nome) as string }
      : {}),
  })
);

/**
 * **Equipamentos gerais** — tabela 3.8.
 *
 * A tabela só traz nome, categoria e espaços; as descrições de leitura ainda
 * não foram transcritas, então a `descricao` é mecânica. Os três acessórios
 * (kit de perícia, utensílio e vestimenta) levam `acessorio` e o texto da regra
 * correspondente.
 */
export const CATALOGO_EQUIPAMENTOS: readonly ItemCatalogoBase[] = EQUIPAMENTOS_GERAIS.map(
  (item) => ({
    id: idDoCatalogo("equipamento", item.nome),
    tipoItem: "equipamento",
    nome: item.nome,
    categoria: item.categoria,
    espacos: item.espacos ?? 0,
    descricao: item.acessorio
      ? `Acessório que melhora uma perícia — categoria ${item.categoria}, ${item.espacos ?? "*"} espaço${item.espacos === 1 ? "" : "s"}.`
      : `${ROTULOS_GRUPO_EQUIPAMENTO[item.grupo]} da tabela 3.8 — categoria ${item.categoria}, ${item.espacos ?? "*"} espaço${item.espacos === 1 ? "" : "s"}.`,
    ...(item.acessorio ? { acessorio: item.acessorio } : {}),
    ...(item.capacidadeExtra ? { capacidadeExtra: item.capacidadeExtra } : {}),
    ...(descricaoDoEquipamento(item.nome)
      ? {
          descricaoOficial:
            item.grupo === "explosivos" && item.nome.startsWith("Granada")
              ? `${GRANADA_INTRO} ${descricaoDoEquipamento(item.nome) as string}`
              : (descricaoDoEquipamento(item.nome) as string),
        }
      : {}),
  })
);

/** Nome legível do acessório (`Kit de perícia`), ou `null`. */
export function rotuloDoAcessorio(item: ItemCatalogoBase): string | null {
  return item.acessorio ? ROTULOS_ACESSORIO[item.acessorio] : null;
}

/** Itens gerais — TODO(Parte 6): preencher. */
export const CATALOGO_GERAL: readonly ItemCatalogoBase[] = [];

/** Item do catálogo completo (arma, proteção ou não). */
export type ItemCatalogo = ArmaCatalogo | ProtecaoCatalogo | ItemCatalogoBase;

/** Catálogo inteiro, na ordem das abas. */
export const CATALOGO_ITENS: readonly ItemCatalogo[] = [
  ...CATALOGO_ARMAS,
  ...CATALOGO_MUNICOES,
  ...CATALOGO_PROTECOES,
  ...CATALOGO_ITENS_COMUNS,
  ...CATALOGO_ITENS_PARANORMAIS,
  ...CATALOGO_EQUIPAMENTOS,
  ...CATALOGO_GERAL,
];

/**
 * Descrição de leitura de um item do catálogo, por id (`null` quando o item
 * não é uma arma ou munição da tabela 3.3).
 *
 * A ficha guarda só o resumo mecânico (`observacao`); o texto transcrito vive
 * no catálogo e é buscado na hora de exibir, sem entrar no `versaoSchema`.
 */
export function descricaoOficialDoItem(id: string): string | null {
  const item = CATALOGO_ITENS.find((registro) => registro.id === id);
  return item?.descricaoOficial ?? null;
}

/**
 * Mesma descrição, buscada pelo nome — usada quando o item ganhou id próprio
 * (cópias de itens de elemento, por exemplo).
 */
export function descricaoOficialDoItemPorNome(nome: string): string | null {
  const alvo = normalizarTexto(nome);
  const item = CATALOGO_ITENS.find((registro) => normalizarTexto(registro.nome) === alvo);
  return item?.descricaoOficial ?? null;
}

/** `true` quando o item do catálogo traz características de proteção. */
export function ehProtecaoCatalogo(item: ItemCatalogo): item is ProtecaoCatalogo {
  return item.tipoItem === "protecao" && "protecao" in item;
}

/** `true` quando o item do catálogo traz características de arma. */
export function ehArmaCatalogo(item: ItemCatalogo): item is ArmaCatalogo {
  return item.tipoItem === "arma" && "arma" in item;
}

/** Itens de um tipo, na ordem do catálogo. */
export function itensDoTipo(tipoItem: TipoItemFicha): readonly ItemCatalogo[] {
  return CATALOGO_ITENS.filter((item) => item.tipoItem === tipoItem);
}

/** Quantos itens cada tipo tem (contador discreto das abas). */
export function contarItensPorTipo(): Record<TipoItemFicha, number> {
  const contagem = TIPOS_ITEM.reduce(
    (acumulado, tipo) => ({ ...acumulado, [tipo]: 0 }),
    {} as Record<TipoItemFicha, number>
  );

  for (const item of CATALOGO_ITENS) contagem[item.tipoItem] += 1;
  return contagem;
}

/**
 * Texto pronto para a busca: sem acento, minúsculo e com hífen/underscore
 * virando espaço — assim "lanca chamas" acha "Lança-chamas".
 */
function normalizarBusca(texto: string): string {
  return normalizarTexto(texto).replace(/[-_]+/g, " ");
}

/** Filtros aceitos pela busca do catálogo de itens. */
export interface FiltrosCatalogoItens {
  /** Tipo/aba (`null`/ausente = todos). */
  tipoItem?: TipoItemFicha | null;
  /** Texto livre, sem acento e sem caixa. */
  busca?: string;
  /** Proficiência da arma. */
  proficiencia?: ProficienciaArma | null;
  /** Tipo de ataque **ou** subtipo à distância (`arremesso`/`disparo`/`fogo`). */
  tipoAtaque?: TipoAtaqueArma | SubtipoDistanciaArma | null;
  /** Empunhadura da arma. */
  empunhadura?: EmpunhaduraArma | null;
  /** Categoria exata (`0`, `I`, `II`…). */
  categoria?: string | null;
}

/**
 * Filtra o catálogo por tipo, busca e — nas armas — por proficiência, tipo de
 * ataque (ou subtipo à distância), empunhadura e categoria.
 *
 * `itens` existe para os testes (e para quem quiser filtrar uma prévia) sem
 * depender do array global; o padrão é o catálogo inteiro.
 */
export function filtrarCatalogoItens(
  {
    tipoItem = null,
    busca = "",
    proficiencia = null,
    tipoAtaque = null,
    empunhadura = null,
    categoria = null,
  }: FiltrosCatalogoItens = {},
  itens: readonly ItemCatalogo[] = CATALOGO_ITENS
): readonly ItemCatalogo[] {
  const termo = normalizarBusca(busca);
  const categoriaAlvo = categoria?.trim() ?? "";

  return itens.filter((item) => {
    if (tipoItem !== null && item.tipoItem !== tipoItem) return false;
    if (categoriaAlvo.length > 0 && item.categoria.trim() !== categoriaAlvo) return false;

    if (termo.length > 0) {
      // A busca fica no nome + resumo mecânico: a descrição de leitura é
      // texto de sabor e não entra no filtro (contrato do teste do catálogo).
      const alvo = normalizarBusca(`${item.nome} ${item.descricao}`);
      if (!alvo.includes(termo)) return false;
    }

    const arma = ehArmaCatalogo(item) ? item.arma : null;

    if (proficiencia !== null) {
      if (!arma || arma.proficiencia !== proficiencia) return false;
    }

    if (tipoAtaque !== null) {
      if (!arma) return false;
      if (tipoAtaque === "corpo_a_corpo" || tipoAtaque === "distancia") {
        if (arma.tipoAtaque !== tipoAtaque) return false;
      } else if (arma.subtipoDistancia !== tipoAtaque) {
        return false;
      }
    }

    if (empunhadura !== null) {
      if (!arma || arma.empunhadura !== empunhadura) return false;
    }

    return true;
  });
}

// ---------------------------------------------------------------------------
// Conversão para a ficha
// ---------------------------------------------------------------------------

/** Arma que será convertida em item (e, opcionalmente, em ataque). */
export interface EntradaArmaParaFicha {
  /** Id do item (gerado quando ausente). */
  id?: string;
  /** Id do ataque vinculado (gerado quando ausente e `incluirEmCombate`). */
  idAtaque?: string;
  nome: string;
  categoria: string;
  espacos: number;
  /** Vira `observacao` do item. */
  observacao?: string;
  referenciaPagina?: string | null;
  /**
   * Marca de uso que já existia no item (empunhado/vestido). Editar uma arma
   * recria o item a partir daqui; sem isso a marca sumia no formulário.
   */
  uso?: "empunhado" | "vestido";
  arma: Omit<DadosArma, "ataqueId">;
}

/** Resultado da conversão: o item da mochila e o ataque (quando pedido). */
export interface ItemEAtaqueConvertidos {
  item: ItemInventario;
  ataque: Ataque | null;
}

let sequencia = 0;

/** Id local determinístico o bastante para a ficha (sem depender de rede). */
function novoId(prefixo: string): string {
  sequencia += 1;
  return `${prefixo}-${Date.now().toString(36)}-${sequencia.toString(36)}`;
}

/**
 * Monta o item de `ficha.inventario.itens` e, quando `incluirEmCombate` é
 * `true`, também o card de `ficha.ataques`, já vinculados por `itemId` e
 * `ataqueId`.
 *
 * O campo `critico` do ataque segue o formato que `AbaCombate` já usa
 * (`19-20`; `20` quando a margem é a natural) e o multiplicador acompanha a
 * arma. A perícia de ataque não é gravada no ataque: ela sai de
 * `obterPericiaAtaqueArma` na hora de exibir.
 */
export function converterArmaParaItemEAtaque(
  entrada: EntradaArmaParaFicha,
  opcoes: { incluirEmCombate?: boolean } = {}
): ItemEAtaqueConvertidos {
  const id = entrada.id ?? novoId("item");
  const ataqueId = entrada.idAtaque ?? novoId("ataque");
  const incluirEmCombate = opcoes.incluirEmCombate === true;
  // Tabela 3.5: cada modificação sobe I na categoria e pode mudar os espaços.
  const derivada = derivarArma(entrada.arma);

  const item: ItemInventario = {
    id,
    nome: entrada.nome,
    espacos: espacosComModificacoes(entrada.espacos, derivada),
    categoria: categoriaComModificacoes(entrada.categoria, derivada),
    observacao: entrada.observacao ?? "",
    tipoItem: "arma",
    ...(entrada.uso ? { uso: entrada.uso } : {}),
    arma: {
      ...entrada.arma,
      ...(incluirEmCombate ? { ataqueId } : {}),
    },
  };

  if (!incluirEmCombate) return { item, ataque: null };

  const margemEfetiva = margemComModificacoes(entrada.arma.margemCritico, derivada);
  const ataque: Ataque = {
    id: ataqueId,
    nome: entrada.nome,
    dano: danoComModificacoes(entrada.arma.dano, derivada),
    critico: formatarMargemCritico(margemEfetiva),
    multiplicadorCritico: multiplicadorComModificacoes(entrada.arma.multiplicadorCritico, derivada),
    alcance: alcanceComModificacoes(entrada.arma.alcance, derivada),
    observacao: `Arma da mochila · teste de ${obterPericiaAtaqueArma(entrada.arma) === "luta" ? "Luta" : "Pontaria"}.`,
    itemId: id,
    proficiencia: entrada.arma.proficiencia,
    tipoAtaque: entrada.arma.tipoAtaque,
    ...(entrada.arma.subtipoDistancia ? { subtipoDistancia: entrada.arma.subtipoDistancia } : {}),
    empunhadura: entrada.arma.empunhadura,
    margemCritico: margemEfetiva,
    ...(entrada.arma.tipoDano ? { tipoDano: entrada.arma.tipoDano } : {}),
  };

  return { item, ataque };
}

/** Ataque de `ficha.ataques` vinculado a um item (`null` quando não há). */
export function ataqueVinculadoAoItem(
  item: ItemInventario,
  ataques: readonly Ataque[]
): Ataque | null {
  const ataqueId = item.arma?.ataqueId;
  if (!ataqueId) return null;
  return ataques.find((ataque) => ataque.id === ataqueId) ?? null;
}
