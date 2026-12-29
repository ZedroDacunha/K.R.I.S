/**
 * Schema Zod da ficha — formato `1.0.0` (edição padrão `op-1e`).
 * Fonte de verdade executável do contrato documentado em docs/ARCHITECTURE.md §4.
 * Projeto de fã não oficial, gratuito e sem monetização; material gerado/assistido por IA.
 */
import { z } from "zod";

import {
  ATRIBUTOS,
  MAX_INICIAL_ATRIBUTO,
  MIN_INICIAL_ATRIBUTO,
  SOMA_CRIACAO_ATRIBUTOS,
} from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { CLASSES } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { GRAUS_TREINAMENTO, PASSOS_NEX, PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import type { GrauTreinamento } from "@/lib/dados/nex";
import { PERICIAS } from "@/lib/dados/pericias";
import { TIPOS_ACESSORIO } from "@/lib/dados/equipamentosGerais";
import { TIPOS_MODIFICACAO_ACESSORIO } from "@/lib/dados/acessoriosModificacoes";
import { ELEMENTOS } from "@/lib/dados/elementos";
import {
  ALCANCES_RITUAL,
  DURACOES_RITUAL,
  EFEITOS_RESISTENCIA,
  EXECUCOES_RITUAL,
  FORMATOS_AREA,
  ORIGENS_APRENDIZADO_RITUAL,
  PERICIAS_RESISTENCIA,
  TIPOS_EFEITO_RITUAL,
} from "@/lib/dados/rituais";
import type {
  AlcanceRitual,
  DuracaoRitual,
  EfeitoResistencia,
  ExecucaoRitual,
  FormatoArea,
  OrigemAprendizadoRitual,
  PericiaResistencia,
  TipoEfeitoRitual,
} from "@/lib/dados/rituais";
import type { ChavePericia } from "@/lib/dados/pericias";
import { TAMANHO_MAXIMO_IMAGEM_HABILIDADE_DATA_URL } from "@/lib/utils/imagemHabilidade";

/** Versão atual do formato JSON da ficha. */
export const VERSAO_SCHEMA_ATUAL = "1.0.0" as const;

/** Edição de regras padrão registrada (base da 1ª edição). */
export const EDICAO_PADRAO_ID = "op-1e" as const;

// ---------------------------------------------------------------------------
// Helpers compartilhados
// ---------------------------------------------------------------------------

const REGEX_ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

/** Data/hora ISO 8601 (ex.: 2026-12-19T00:00:00.000Z). */
export const dataIsoSchema = z
  .string()
  .regex(REGEX_ISO_8601, {
    message: "Deve ser uma data/hora ISO 8601 válida (ex.: 2026-12-19T00:00:00.000Z)",
  });

/** Página opcional do material do próprio usuário (nunca texto do livro). */
export const referenciaPaginaSchema = z.string().nullable();

/**
 * Caminho/URL seguro para o símbolo de um ritual.
 *
 * Aceita:
 * - caminho público iniciado por `/` (ex.: `/rituais/simbolos/arma_atroz.png`);
 * - URL absoluta em `https://`.
 *
 * Rejeita esquemas perigosos (`javascript:`, `data:`, `http:`), caminhos
 * protocol-relative (`//host`) e barras invertidas. Campo opcional: fichas
 * antigas sem símbolo continuam válidas.
 */
export function ehSimboloRitualSeguro(valor: string): boolean {
  const texto = valor.trim();
  if (texto.length === 0) return false;
  if (texto.startsWith("/")) {
    return !texto.startsWith("//") && !texto.includes("\\");
  }
  return /^https:\/\/[^\s]+$/i.test(texto);
}

/** Caminho ou URL https do símbolo do ritual (validado contra esquemas perigosos). */
export const simboloRitualSchema = z
  .string()
  .trim()
  .min(1, { message: "ritual.simbolo não pode ser vazio" })
  .max(500, { message: "ritual.simbolo deve ter no máximo 500 caracteres" })
  .refine(ehSimboloRitualSeguro, {
    message:
      "ritual.simbolo deve ser um caminho iniciado por / ou uma URL https:// segura",
  });

const CHAVES_ATRIBUTO = ATRIBUTOS.map((atributo) => atributo.chave) as [
  ChaveAtributo,
  ...ChaveAtributo[],
];
const CHAVES_CLASSE = CLASSES.map((classe) => classe.chave) as [
  ChaveClasse,
  ...ChaveClasse[],
];
const CHAVES_GRAU = GRAUS_TREINAMENTO.map((grau) => grau.chave) as [
  GrauTreinamento,
  ...GrauTreinamento[],
];
const CHAVES_PERICIA = PERICIAS.map((pericia) => pericia.chave) as [
  ChavePericia,
  ...ChavePericia[],
];

/** Chaves de classificação dos rituais, derivadas das tabelas de dados. */
const CHAVES_EXECUCAO_RITUAL = EXECUCOES_RITUAL.map((item) => item.chave) as [
  ExecucaoRitual,
  ...ExecucaoRitual[],
];
const CHAVES_ALCANCE_RITUAL = ALCANCES_RITUAL.map((item) => item.chave) as [
  AlcanceRitual,
  ...AlcanceRitual[],
];
const CHAVES_FORMATO_AREA = FORMATOS_AREA.map((item) => item.chave) as [
  FormatoArea,
  ...FormatoArea[],
];
const CHAVES_TIPO_EFEITO = TIPOS_EFEITO_RITUAL.map((item) => item.chave) as [
  TipoEfeitoRitual,
  ...TipoEfeitoRitual[],
];
const CHAVES_DURACAO_RITUAL = DURACOES_RITUAL.map((item) => item.chave) as [
  DuracaoRitual,
  ...DuracaoRitual[],
];
const CHAVES_PERICIA_RESISTENCIA = PERICIAS_RESISTENCIA.map((item) => item.chave) as [
  PericiaResistencia,
  ...PericiaResistencia[],
];
const CHAVES_EFEITO_RESISTENCIA = EFEITOS_RESISTENCIA.map((item) => item.chave) as [
  EfeitoResistencia,
  ...EfeitoResistencia[],
];
const CHAVES_ORIGEM_APRENDIZADO = ORIGENS_APRENDIZADO_RITUAL.map((item) => item.chave) as [
  OrigemAprendizadoRitual,
  ...OrigemAprendizadoRitual[],
];

/** Elementos de rituais aceitos na versão 1.0.0. */
export const elementoSchema = z.enum(
  ["morte", "conhecimento", "sangue", "energia", "medo", "generico"],
  {
    message: "elemento deve ser um de: morte, conhecimento, sangue, energia, medo ou generico",
  }
);

/**
 * Elementos que podem receber Afinidade em NEX 50%.
 *
 * Medo e Genérico existem em rituais, mas não são elementos de entidade para a
 * escolha de Afinidade descrita nas regras de exposição paranormal.
 */
export const elementoAfinidadeSchema = z.enum(
  ["conhecimento", "energia", "morte", "sangue"],
  {
    message: "afinidadeElemento deve ser conhecimento, energia, morte ou sangue",
  }
);

// ---------------------------------------------------------------------------
// Blocos da ficha
// ---------------------------------------------------------------------------

/** Atributos livres (pós-criação podem exceder 3). */
export const atributosSchema = z
  .object({
    agi: z
      .number()
      .int({ message: "Agilidade (agi) deve ser um número inteiro" })
      .min(0, { message: "Agilidade (agi) deve ser maior ou igual a 0" }),
    for: z
      .number()
      .int({ message: "Força (for) deve ser um número inteiro" })
      .min(0, { message: "Força (for) deve ser maior ou igual a 0" }),
    int: z
      .number()
      .int({ message: "Intelecto (int) deve ser um número inteiro" })
      .min(0, { message: "Intelecto (int) deve ser maior ou igual a 0" }),
    pre: z
      .number()
      .int({ message: "Presença (pre) deve ser um número inteiro" })
      .min(0, { message: "Presença (pre) deve ser maior ou igual a 0" }),
    vig: z
      .number()
      .int({ message: "Vigor (vig) deve ser um número inteiro" })
      .min(0, { message: "Vigor (vig) deve ser maior ou igual a 0" }),
  })
  .strict();

/**
 * Validação de criação de atributos (RULES_SPEC §3):
 * cada atributo inteiro em [0, 3] e soma exatamente 9.
 */
export const atributosCriacaoSchema = z
  .object({
    agi: z
      .number()
      .int({ message: "Agilidade (agi) deve ser um número inteiro" })
      .min(MIN_INICIAL_ATRIBUTO, {
        message: "Na criação, Agilidade (agi) não pode ser negativa",
      })
      .max(MAX_INICIAL_ATRIBUTO, {
        message: "Na criação, Agilidade (agi) não pode passar de 3",
      }),
    for: z
      .number()
      .int({ message: "Força (for) deve ser um número inteiro" })
      .min(MIN_INICIAL_ATRIBUTO, { message: "Na criação, Força (for) não pode ser negativa" })
      .max(MAX_INICIAL_ATRIBUTO, {
        message: "Na criação, Força (for) não pode passar de 3",
      }),
    int: z
      .number()
      .int({ message: "Intelecto (int) deve ser um número inteiro" })
      .min(MIN_INICIAL_ATRIBUTO, { message: "Na criação, Intelecto (int) não pode ser negativo" })
      .max(MAX_INICIAL_ATRIBUTO, {
        message: "Na criação, Intelecto (int) não pode passar de 3",
      }),
    pre: z
      .number()
      .int({ message: "Presença (pre) deve ser um número inteiro" })
      .min(MIN_INICIAL_ATRIBUTO, { message: "Na criação, Presença (pre) não pode ser negativa" })
      .max(MAX_INICIAL_ATRIBUTO, {
        message: "Na criação, Presença (pre) não pode passar de 3",
      }),
    vig: z
      .number()
      .int({ message: "Vigor (vig) deve ser um número inteiro" })
      .min(MIN_INICIAL_ATRIBUTO, { message: "Na criação, Vigor (vig) não pode ser negativo" })
      .max(MAX_INICIAL_ATRIBUTO, { message: "Na criação, Vigor (vig) não pode passar de 3" }),
  })
  .strict()
  .refine(
    (atributos) =>
      atributos.agi +
        atributos.for +
        atributos.int +
        atributos.pre +
        atributos.vig ===
      SOMA_CRIACAO_ATRIBUTOS,
    {
      message: `Na criação, a soma dos 5 atributos deve ser exatamente ${SOMA_CRIACAO_ATRIBUTOS}`,
    }
  );

/** Modificadores explícitos das fórmulas de Defesa, DT, carga e deslocamento (RULES_SPEC §10). */
export const modificadoresSchema = z
  .object({
    defesa: z
      .number()
      .int({ message: "modificadores.defesa deve ser um número inteiro" })
      .default(0),
    dtRitual: z
      .number()
      .int({ message: "modificadores.dtRitual deve ser um número inteiro" })
      .default(0),
    cargaBonus: z
      .number()
      .int({ message: "modificadores.cargaBonus deve ser um número inteiro" })
      .default(0),
    deslocamento: z
      .number()
      .int({ message: "modificadores.deslocamento deve ser um número inteiro" })
      .default(0),
  })
  .strict();

/** Progressão de NEX (RULES_SPEC §5 e §9). */
export const progressaoSchema = z
  .object({
    nex: z
      .number()
      .refine((valor) => (PASSOS_NEX as readonly number[]).includes(valor), {
        message: "NEX deve ser um passo válido: 5 a 95 de 5 em 5, ou 99",
      }),
    passo: z
      .number()
      .int({ message: "passo deve ser um número inteiro" })
      .min(1, { message: "passo deve ser maior ou igual a 1" }),
    g: z
      .number()
      .int({ message: "g deve ser um número inteiro" })
      .min(0, { message: "g deve ser maior ou igual a 0" }),
    limitePePorTurno: z
      .number()
      .int({ message: "limitePePorTurno deve ser um número inteiro" })
      .min(1, { message: "limitePePorTurno deve ser maior ou igual a 1" }),
    /**
     * Origem da ficha: slug do catálogo `op-1e`, `"personalizada"` ou string
     * livre (homebrew). Opcional e com default vazio, então fichas antigas
     * continuam válidas sem migração e sem mudar `versaoSchema`.
     */
    origemId: z
      .string({ message: "origemId deve ser texto" })
      .default(""),
    niveisTranscender: z
      .array(
        z.number().refine((valor) => (PASSOS_TRANSCENDER as readonly number[]).includes(valor), {
          message:
            "Cada nível de Transcender deve ser um passo de aumento de NEX (>= 10); o passo 5 (criação) não é válido",
        })
      )
      .refine((niveis) => new Set(niveis).size === niveis.length, {
        message: "niveisTranscender não pode conter valores repetidos",
      }),
    /**
     * Elemento da conexão que pode se tornar Afinidade em NEX 50%.
     * Opcional e sem default: fichas antigas continuam válidas sem migração e
     * sem mudar `versaoSchema`. A escolha é permanente; a UI só permite
     * definir uma vez.
     */
    afinidadeElemento: elementoAfinidadeSchema.optional(),
  })
  .strict()
  .refine(
    (progressao) =>
      progressao.afinidadeElemento === undefined || progressao.nex >= 50,
    {
      message: "Afinidade exige NEX 50% ou mais",
      path: ["afinidadeElemento"],
    }
  );

/** Estado de um recurso vital (PV, PE ou Sanidade). */
export const estadoVitalSchema = z
  .object({
    atual: z
      .number()
      .int({ message: "valor atual deve ser um número inteiro" })
      .min(0, { message: "valor atual deve ser maior ou igual a 0" }),
    max: z
      .number()
      .int({ message: "valor máximo deve ser um número inteiro" })
      .min(0, { message: "valor máximo deve ser maior ou igual a 0" }),
    temporario: z
      .number()
      .int({ message: "valor temporário deve ser um número inteiro" })
      .min(0, { message: "valor temporário deve ser maior ou igual a 0" })
      .default(0),
    sobrescreverMax: z
      .number()
      .int({ message: "sobrescreverMax deve ser um número inteiro ou null" })
      .min(0, { message: "sobrescreverMax deve ser maior ou igual a 0 ou null" })
      .nullable(),
  })
  .strict();

/**
 * Estado da Sanidade. Além dos campos comuns, guarda a perda **permanente**
 * acumulada (Custo do Paranormal de rituais de Medo, efeitos de Insanidade).
 * `perdaPermanente` tem default 0: ficha antiga lê como zero, sem migração.
 */
export const estadoSanidadeSchema = estadoVitalSchema
  .extend({
    perdaPermanente: z
      .number()
      .int({ message: "sanidade.perdaPermanente deve ser um número inteiro" })
      .min(0, { message: "sanidade.perdaPermanente deve ser maior ou igual a 0" })
      .default(0),
  })
  .strict();

/** Estados vitais da ficha. */
export const vitaisSchema = z
  .object({
    pv: estadoVitalSchema,
    pe: estadoVitalSchema,
    sanidade: estadoSanidadeSchema,
  })
  .strict();

/** Estado de uma perícia na ficha (atributo sobrescrevível, RULES_SPEC §10). */
export const periciaFichaSchema = z
  .object({
    grau: z.enum(CHAVES_GRAU, {
      message: "grau deve ser destreinado, treinado, veterano ou expert",
    }),
    atributo: z.enum(CHAVES_ATRIBUTO, {
      message: "atributo deve ser agi, for, int, pre ou vig",
    }),
    bonus: z
      .number()
      .int({ message: "bonus deve ser um número inteiro" })
      .default(0),
  })
  .strict();

/**
 * Mapa parcial de perícias: chave PT-BR conhecida -> estado.
 * Chaves desconhecidas são rejeitadas com mensagem em PT-BR.
 */
export const periciasSchema = z.record(
  z
    .string()
    .refine((chave): chave is ChavePericia => (CHAVES_PERICIA as readonly string[]).includes(chave), {
      message: "Chave de perícia desconhecida (use uma das 28 chaves PT-BR da tabela)",
    }),
  periciaFichaSchema
);

/**
 * Características de uma arma (`inventario.itens[].arma`).
 *
 * Todas as chaves são obrigatórias **dentro** do bloco, mas o bloco inteiro é
 * opcional no item — fichas antigas, sem arma nenhuma, continuam válidas.
 * `subtipoDistancia` é obrigatório nas armas à distância e proibido no corpo a
 * corpo, exatamente como a regra descreve.
 */
export const dadosArmaSchema = z
  .object({
    proficiencia: z.enum(["simples", "taticas", "pesadas"], {
      message: "arma.proficiencia deve ser simples, taticas ou pesadas",
    }),
    tipoAtaque: z.enum(["corpo_a_corpo", "distancia"], {
      message: "arma.tipoAtaque deve ser corpo_a_corpo ou distancia",
    }),
    subtipoDistancia: z
      .enum(["arremesso", "disparo", "fogo"], {
        message: "arma.subtipoDistancia deve ser arremesso, disparo ou fogo",
      })
      .optional(),
    empunhadura: z.enum(["leve", "uma_mao", "duas_maos"], {
      message: "arma.empunhadura deve ser leve, uma_mao ou duas_maos",
    }),
    dano: z.string().min(1, { message: "arma.dano é obrigatório (ex.: 1d8+3)" }),
    /**
     * Dano com as duas mãos (tabela 3.3 traz pares como `1d8/1d10`). Opcional e
     * livre de validação de expressão para não invalidar ficha antiga.
     */
    danoDuasMaos: z.string().optional(),
    margemCritico: z
      .number()
      .int({ message: "arma.margemCritico deve ser um número inteiro" })
      .min(1, { message: "arma.margemCritico deve ser maior ou igual a 1" })
      .max(20, { message: "arma.margemCritico deve ser menor ou igual a 20" }),
    multiplicadorCritico: z
      .number()
      .int({ message: "arma.multiplicadorCritico deve ser um número inteiro" })
      .min(2, { message: "arma.multiplicadorCritico deve ser maior ou igual a 2" }),
    alcance: z.string().optional(),
    tipoDano: z.string().optional(),
    ataqueId: z.string().optional(),
    /**
     * Arma favorita do poder **A Favorita** (trilha Aniquilador). Opcional:
     * arma sem a marca continua válida. A redução de categoria é derivada da
     * trilha e do NEX, não fica gravada no item.
     */
    favorita: z.boolean().optional(),
    /**
     * Modificações aplicadas (tabela 3.5). Opcional: arma sem modificação
     * continua válida e a categoria/espaços são derivados delas.
     */
    modificacoes: z
      .array(
        z.enum(
          [
            "certeira",
            "cruel",
            "discreta",
            "perigosa",
            "tatica",
            "alongada",
            "calibre-grosso",
            "compensador",
            "ferrolho-automatico",
            "mira-laser",
            "mira-telescopica",
            "silenciador",
            "visao-de-calor",
            "dum-dum",
            "explosiva",
          ],
          { message: "arma.modificacoes aceita as modificações da tabela 3.5" }
        )
      )
      .optional(),
  })
  .strict()
  .refine(
    (arma) =>
      arma.tipoAtaque === "distancia"
        ? arma.subtipoDistancia !== undefined
        : arma.subtipoDistancia === undefined,
    {
      message:
        "arma.subtipoDistancia é obrigatório em armas à distância e deve ficar vazio no corpo a corpo",
      path: ["subtipoDistancia"],
    }
  );

/**
 * Características de uma proteção (`inventario.itens[].protecao`), tabelas 3.6
 * e 3.7.
 *
 * Bloco opcional: ficha antiga, sem proteção nenhuma, continua válida, e a
 * interface trata item sem bloco como item comum.
 */
export const dadosProtecaoSchema = z
  .object({
    tipo: z.enum(["leve", "pesada", "escudo"], {
      message: "protecao.tipo deve ser leve, pesada ou escudo",
    }),
    /** Defesa da tabela (5, 10 ou 2); as modificações entram na leitura. */
    defesa: z
      .number()
      .int({ message: "protecao.defesa deve ser um número inteiro" })
      .min(0, { message: "protecao.defesa deve ser maior ou igual a 0" }),
    /** Modificações aplicadas, na ordem da tabela 3.7. */
    modificacoes: z
      .array(
        z.enum(["antibombas", "blindada", "discreta", "reforcada"], {
          message: "protecao.modificacoes aceita antibombas, blindada, discreta ou reforcada",
        })
      )
      .optional(),
    /** `true` quando está vestida e soma Defesa na ficha. */
    equipada: z.boolean().optional(),
  })
  .strict();

/** Ataque da ficha (expressões conforme RULES_SPEC §4.4). */
export const ataqueSchema = z
  .object({
    id: z.string().min(1, { message: "ataque: id é obrigatório" }),
    nome: z.string().min(1, { message: "ataque: nome é obrigatório" }),
    dano: z.string().min(1, { message: "ataque: dano é obrigatório (ex.: 1d8+3)" }),
    critico: z.string(),
    multiplicadorCritico: z
      .number()
      .int({ message: "multiplicadorCritico deve ser um número inteiro" })
      .min(2, { message: "multiplicadorCritico deve ser um inteiro maior ou igual a 2" })
      .default(2),
    alcance: z.string(),
    observacao: z.string(),
    /**
     * Campos opcionais da Parte 1 de Itens & Catálogo de Armas. Fichas antigas
     * (sem nenhum deles) continuam válidas sem migração e sem mudar
     * `versaoSchema`.
     */
    itemId: z.string().optional(),
    proficiencia: z.enum(["simples", "taticas", "pesadas"]).optional(),
    tipoAtaque: z.enum(["corpo_a_corpo", "distancia"]).optional(),
    subtipoDistancia: z.enum(["arremesso", "disparo", "fogo"]).optional(),
    empunhadura: z.enum(["leve", "uma_mao", "duas_maos"]).optional(),
    margemCritico: z
      .number()
      .int({ message: "ataque.margemCritico deve ser um número inteiro" })
      .min(1, { message: "ataque.margemCritico deve ser maior ou igual a 1" })
      .max(20, { message: "ataque.margemCritico deve ser menor ou igual a 20" })
      .optional(),
    tipoDano: z.string().optional(),
  })
  .strict();

/** Habilidade da classe/origem (textos do usuário; nunca texto do livro). */
export const habilidadeSchema = z
  .object({
    id: z.string().min(1, { message: "habilidade: id é obrigatório" }),
    nome: z.string().min(1, { message: "habilidade: nome é obrigatório" }),
    descricao: z.string(),
    custo: z
      .number()
      .int({ message: "habilidade.custo deve ser um número inteiro ou null" })
      .min(0, { message: "habilidade.custo deve ser maior ou igual a 0 ou null" })
      .nullable(),
    referenciaPagina: referenciaPaginaSchema,
    /**
     * Imagem anexada pelo usuário (URL, caminho do site ou Data URL de PNG /
     * JPEG / WebP). Opcional e sem default, então fichas antigas continuam
     * válidas sem migração e sem mudar `versaoSchema`. A validação de
     * conteúdo fica em `src/lib/utils/imagemHabilidade.ts`, no formulário.
     */
    imagemUrl: z
      .string()
      .max(TAMANHO_MAXIMO_IMAGEM_HABILIDADE_DATA_URL, {
        message: "habilidade.imagemUrl passa do limite de 500 KB de imagem",
      })
      .optional(),
    /**
     * Chave de uma arte pronta no manifesto `ARTES_HABILIDADES`. Opcional e
     * retrocompatível com fichas antigas.
     */
    arteId: z.string().min(1, { message: "habilidade.arteId não pode ser vazio" }).optional(),
    /**
     * Id do item do catálogo central (`src/lib/regras/catalogoHabilidades.ts`)
     * que originou a habilidade — `classe:ataque_especial`, `poder:transcender`…
     * Opcional: habilidade manual (homebrew) não tem origem no catálogo, e
     * fichas antigas continuam válidas sem migração e sem mudar `versaoSchema`.
     */
    origemCatalogoId: z
      .string()
      .min(1, { message: "habilidade.origemCatalogoId não pode ser vazio" })
      .optional(),
  })
  .strict();

/**
 * Forma aprimorada do ritual (Discente/Verdadeira). O custo extra é somado ao
 * custo base; `circuloMinimo` e `exigeAfinidade` são pré-requisitos opcionais.
 */
export const varianteRitualSchema = z
  .object({
    custoExtraPe: z
      .number()
      .int({ message: "variante.custoExtraPe deve ser um número inteiro" })
      .min(0, { message: "variante.custoExtraPe deve ser maior ou igual a 0" }),
    descricao: z.string(),
    circuloMinimo: z
      .number()
      .int({ message: "variante.circuloMinimo deve ser um número inteiro" })
      .min(1, { message: "variante.circuloMinimo deve ser de 1 a 4" })
      .max(4, { message: "variante.circuloMinimo deve ser de 1 a 4" })
      .optional(),
    exigeAfinidade: z.boolean().optional(),
  })
  .strict();

/**
 * Ritual da ficha (DT derivada em runtime, RULES_SPEC §6).
 *
 * O schema `1.0.0` nasceu com apenas `id`, `nome`, `elemento`, `custoPe`,
 * `descricao` e `referenciaPagina`. Todos os campos mecânicos do capítulo 5
 * entram como **opcionais**: fichas antigas continuam válidas sem migração e
 * sem trocar `versaoSchema`, e o motor aplica fallbacks documentados.
 */
export const ritualSchema = z
  .object({
    id: z.string().min(1, { message: "ritual: id é obrigatório" }),
    nome: z.string().min(1, { message: "ritual: nome é obrigatório" }),
    elemento: elementoSchema,
    custoPe: z
      .number()
      .int({ message: "ritual.custoPe deve ser um número inteiro" })
      .min(0, { message: "ritual.custoPe deve ser maior ou igual a 0" }),
    descricao: z.string(),
    referenciaPagina: referenciaPaginaSchema,
    /** Vínculo opcional com `CATALOGO_RITUAIS`; fichas antigas não têm. */
    catalogoId: z
      .string()
      .min(1, { message: "ritual.catalogoId não pode ser vazio" })
      .optional(),
    /** Miniatura opcional do símbolo, sempre validada contra esquemas perigosos. */
    simbolo: simboloRitualSchema.optional(),
    /** Círculo do ritual. Ausente em fichas antigas (fallback: 1º círculo). */
    circulo: z
      .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)], {
        message: "ritual.circulo deve ser 1, 2, 3 ou 4",
      })
      .optional(),
    /** De onde o ritual foi aprendido (classe, Aprender Ritual ou outro). */
    origemAprendizado: z
      .enum(CHAVES_ORIGEM_APRENDIZADO, {
        message: "ritual.origemAprendizado inválida",
      })
      .optional(),
    execucao: z
      .enum(CHAVES_EXECUCAO_RITUAL, { message: "ritual.execucao inválida" })
      .optional(),
    /** Texto curto quando `execucao === "outro"` (ex.: "10 minutos"). */
    execucaoDetalhe: z.string().optional(),
    alcance: z
      .enum(CHAVES_ALCANCE_RITUAL, { message: "ritual.alcance inválido" })
      .optional(),
    /** Detalhe livre do alcance (ex.: "9 m em linha reta"). */
    alcanceDetalhe: z.string().optional(),
    tipoEfeito: z
      .enum(CHAVES_TIPO_EFEITO, { message: "ritual.tipoEfeito inválido" })
      .optional(),
    /** Texto do alvo quando `tipoEfeito === "alvo"`. */
    alvo: z.string().optional(),
    /** Texto do formato quando `tipoEfeito === "area"`. */
    areaDetalhe: z.string().optional(),
    formatoArea: z
      .enum(CHAVES_FORMATO_AREA, { message: "ritual.formatoArea inválido" })
      .optional(),
    duracaoTipo: z
      .enum(CHAVES_DURACAO_RITUAL, { message: "ritual.duracaoTipo inválida" })
      .optional(),
    /** Texto da duração definida (ex.: "3 rodadas"). */
    duracaoDetalhe: z.string().optional(),
    periciaResistencia: z
      .enum(CHAVES_PERICIA_RESISTENCIA, {
        message: "ritual.periciaResistencia inválida",
      })
      .optional(),
    efeitoResistencia: z
      .enum(CHAVES_EFEITO_RESISTENCIA, {
        message: "ritual.efeitoResistencia inválido",
      })
      .optional(),
    /**
     * Componentes ritualísticos. Ausente = usa o padrão do elemento
     * (Medo nunca exige). O campo permite homebrew declarar o contrário.
     */
    exigeComponentes: z.boolean().optional(),
    /** Texto dos componentes exigidos (nunca material protegido do livro). */
    componentes: z.string().optional(),
    /** Permite redirecionar o efeito depois de conjurado (homebrew). */
    permiteRedirecionar: z.boolean().optional(),
    /** Forma Discente opcional; sem ela o ritual não pode ser conjurado assim. */
    discente: varianteRitualSchema.optional(),
    /** Forma Verdadeira opcional; sem ela o ritual não pode ser conjurado assim. */
    verdadeira: varianteRitualSchema.optional(),
    /** `true` enquanto este ritual estiver sustentado (no máximo um por ficha). */
    sustentadoAtivo: z.boolean().optional(),
    /** Expressão de dano/efeito rolável (ex.: "2d6+2"), validada na UI. */
    expressaoDano: z.string().optional(),
  })
  .strict();

/** Item do inventário (RULES_SPEC §7: espacos aceita número >= 0, padrão 1). */
/**
 * Munição (`inventario.itens[].municao`), tabela 3.5.
 *
 * Bloco opcional: item comum continua válido. Dum Dum e Explosiva só entram em
 * balas curtas e longas, e cada uma sobe I na categoria do item.
 */
export const dadosMunicaoSchema = z
  .object({
    tipo: z
      .enum(["flechas", "balas-curtas", "balas-longas", "cartuchos", "foguete", "combustivel"], {
        message: "municao.tipo deve ser um dos tipos da tabela 3.3",
      })
      .optional(),
    modificacoes: z
      .array(
        z.enum(["dum-dum", "explosiva"], {
          message: "municao.modificacoes aceita dum-dum ou explosiva",
        })
      )
      .optional(),
  })
  .strict();

/**
 * Acessório da tabela 3.8 (kit de perícia, utensílio ou vestimenta) e a perícia
 * que ele melhora. Opcional para não invalidar fichas antigas.
 */
export const modificacaoAcessorioSchema = z
  .object({
    tipo: z.enum(TIPOS_MODIFICACAO_ACESSORIO, {
      message: "acessorio.modificacoes[].tipo deve ser da tabela 3.9",
    }),
    pericia: z
      .enum(CHAVES_PERICIA, {
        message: "acessorio.modificacoes[].pericia deve ser uma perícia da tabela 2.1",
      })
      .optional(),
  })
  .strict();

export const acessorioSchema = z
  .object({
    tipo: z.enum(TIPOS_ACESSORIO, {
      message: "acessorio.tipo deve ser kit, utensilio ou vestimenta",
    }),
    pericia: z
      .enum(CHAVES_PERICIA, { message: "acessorio.pericia deve ser uma perícia da tabela 2.1" })
      .optional(),
    /** Modificações da tabela 3.9 (cada uma sobe I na categoria). */
    modificacoes: z.array(modificacaoAcessorioSchema).optional(),
  })
  .strict();

export const itemInventarioSchema = z
  .object({
    id: z.string().min(1, { message: "item de inventário: id é obrigatório" }),
    nome: z.string().min(1, { message: "item de inventário: nome é obrigatório" }),
    espacos: z
      .number()
      .min(0, { message: "espacos deve ser um número maior ou igual a 0 (aceita 0 e 0.5)" })
      .default(1),
    categoria: z.string(),
    observacao: z.string(),
    /**
     * Tipo do item (Parte 1 de Itens & Catálogo). Opcional de propósito: item
     * antigo, sem `tipoItem`, continua válido e a interface o trata como
     * "Geral" discreto.
     */
    tipoItem: z
      .enum(["arma", "municao", "protecao", "comum", "paranormal", "equipamento", "geral"], {
        message:
          "item de inventário: tipoItem deve ser arma, municao, protecao, comum, paranormal, equipamento ou geral",
      })
      .optional(),
    /** Características de arma (só quando `tipoItem === "arma"`). */
    arma: dadosArmaSchema.optional(),
    /** Características de proteção (só quando `tipoItem === "protecao"`). */
    protecao: dadosProtecaoSchema.optional(),
    /** Características de munição (só quando `tipoItem === "municao"`). */
    municao: dadosMunicaoSchema.optional(),
    /**
     * Como o item está em uso (cap. 3): empunhado (arma/equipamento tático) ou
     * vestido. Opcional: item guardado não tem marca.
     */
    uso: z.enum(["empunhado", "vestido"]).optional(),
    /** Acessório da tabela 3.8 (quando o item é kit, utensílio ou vestimenta). */
    acessorio: acessorioSchema.optional(),
    /** Elemento do Outro Lado dos itens paranormais (tabela 3.10). */
    elemento: z.enum(ELEMENTOS, { message: "elemento deve ser do Outro Lado" }).optional(),
    /** Espaços extras de carga (mochila militar: +2). */
    capacidadeExtra: z.number().min(0).optional(),
  })
  .strict();

/** Inventário da ficha. */
export const inventarioSchema = z
  .object({
    itens: z.array(itemInventarioSchema),
    nota: z.string(),
  })
  .strict();

/** Condição/estado aplicado ao personagem (textos livres). */
export const condicaoSchema = z
  .object({
    id: z.string().min(1, { message: "condição: id é obrigatório" }),
    nome: z.string().min(1, { message: "condição: nome é obrigatório" }),
    descricao: z.string(),
    duracao: z.string().nullable(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Documento completo da ficha
// ---------------------------------------------------------------------------

/** Schema estrito do documento da ficha — formato `1.0.0`. */
export const fichaSchema = z
  .object({
    versaoSchema: z.literal(VERSAO_SCHEMA_ATUAL, {
      message: `versaoSchema deve ser "${VERSAO_SCHEMA_ATUAL}"`,
    }),
    edicaoId: z.string().min(1, { message: "edicaoId é obrigatório" }),
    id: z.string().min(1, { message: "id é obrigatório" }),
    criadoEm: dataIsoSchema,
    atualizadoEm: dataIsoSchema,
    nome: z.string().min(1, { message: "nome do personagem é obrigatório" }),
    jogador: z.string(),
    classe: z.enum(CHAVES_CLASSE, {
      message: "classe deve ser combatente, especialista ou ocultista",
    }),
    subclasse: z.string().nullable(),
    /**
     * Slug da trilha oficial escolhida (`aniquilador`, `guerreiro`…). Opcional:
     * ficha antiga, sem trilha, continua válida; `null`/ausente = sem trilha.
     */
    trilhaId: z.string().nullable().optional(),
    origem: z.string(),
    avatarUrl: z.string().nullable(),
    patente: z
      .string()
      .default("Recruta"),
    prestigio: z
      .number()
      .int({ message: "prestigio deve ser um número inteiro" })
      .min(0, { message: "prestigio deve ser maior ou igual a 0" })
      .default(0),
    deslocamento: z
      .number()
      .min(0, { message: "deslocamento deve ser um número maior ou igual a 0" })
      .default(9),
    referenciaPagina: referenciaPaginaSchema,
    modificadores: modificadoresSchema,
    atributos: atributosSchema,
    progressao: progressaoSchema,
    vitais: vitaisSchema,
    pericias: periciasSchema,
    ataques: z.array(ataqueSchema),
    /**
     * Migração de ficha antiga: as habilidades prontas da classe já foram
     * aplicadas uma vez. Opcional para não invalidar ficha gravada antes disso
     * (e para que remover uma habilidade não a traga de volta na próxima
     * abertura). Ficha criada pelo Wizard já nasce com `true`.
     */
    habilidadesDeClasseSincronizadas: z.boolean().optional(),
    habilidades: z.array(habilidadeSchema),
    rituais: z.array(ritualSchema),
    inventario: inventarioSchema,
    condicoes: z.array(condicaoSchema),
    notas: z.string(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Tipos inferidos
// ---------------------------------------------------------------------------

export type Ficha = z.infer<typeof fichaSchema>;
export type Atributos = z.infer<typeof atributosSchema>;
export type Modificadores = z.infer<typeof modificadoresSchema>;
export type Progressao = z.infer<typeof progressaoSchema>;
export type ElementoAfinidade = z.infer<typeof elementoAfinidadeSchema>;
export type EstadoVital = z.infer<typeof estadoVitalSchema>;
export type EstadoSanidade = z.infer<typeof estadoSanidadeSchema>;
export type Vitais = z.infer<typeof vitaisSchema>;
export type VarianteRitual = z.infer<typeof varianteRitualSchema>;
export type PericiaFicha = z.infer<typeof periciaFichaSchema>;
export type Ataque = z.infer<typeof ataqueSchema>;
export type Habilidade = z.infer<typeof habilidadeSchema>;
export type Ritual = z.infer<typeof ritualSchema>;
export type ItemInventario = z.infer<typeof itemInventarioSchema>;
export type DadosArmaFicha = z.infer<typeof dadosArmaSchema>;
export type Condicao = z.infer<typeof condicaoSchema>;

// ---------------------------------------------------------------------------
// Exemplo fictício coerente (para testes e demonstração)
// ---------------------------------------------------------------------------

/**
 * Exemplo fictício padrão — Combatente NEX 35%:
 * atributos { agi 2, for 1, int 2, pre 1, vig 3 } (soma 9), `niveisTranscender: [30]`,
 * derivados: passo 7, G 6, limitePe 7; PV 65, PE 21, Sanidade 27.
 * Nenhum texto de livro — apenas campos estruturais e exemplos genéricos.
 */
export function criarExemploFichaPadrao(): Ficha {
  const instante = "2026-12-19T00:00:00.000Z";

  const exemplo = {
    versaoSchema: VERSAO_SCHEMA_ATUAL,
    edicaoId: EDICAO_PADRAO_ID,
    id: "exemplo-ficha-padrao",
    criadoEm: instante,
    atualizadoEm: instante,
    nome: "Exemplo Fictício",
    jogador: "Nome do Jogador",
    classe: "combatente",
    subclasse: null,
    trilhaId: null,
    origem: "Exemplo Genérico",
    avatarUrl: null,
    patente: "Recruta",
    prestigio: 0,
    deslocamento: 9,
    referenciaPagina: null,
    modificadores: { defesa: 0, dtRitual: 0, cargaBonus: 0, deslocamento: 0 },
    atributos: { agi: 2, for: 1, int: 2, pre: 1, vig: 3 },
    progressao: {
      nex: 35,
      passo: 7,
      g: 6,
      limitePePorTurno: 7,
      niveisTranscender: [30],
    },
    vitais: {
      pv: { atual: 65, max: 65, temporario: 0, sobrescreverMax: null },
      pe: { atual: 21, max: 21, temporario: 0, sobrescreverMax: null },
      sanidade: { atual: 27, max: 27, temporario: 0, sobrescreverMax: null },
    },
    pericias: {
      // Grupos da classe: pontaria (com luta) e reflexos (com fortitude)
      pontaria: { grau: "treinado", atributo: "agi", bonus: 0 },
      reflexos: { grau: "treinado", atributo: "agi", bonus: 0 },
      // Escolhas livres (1 + int 2 = 3)
      investigacao: { grau: "treinado", atributo: "int", bonus: 0 },
      percepcao: { grau: "treinado", atributo: "pre", bonus: 0 },
      vontade: { grau: "treinado", atributo: "pre", bonus: 0 },
      // 2 perícias da Origem
      furtividade: { grau: "treinado", atributo: "agi", bonus: 0 },
      intuicao: { grau: "destreinado", atributo: "pre", bonus: 0 },
    },
    ataques: [
      {
        id: "exemplo-ataque-1",
        nome: "Exemplo Genérico de Arma",
        dano: "1d8+3",
        critico: "19-20",
        multiplicadorCritico: 2,
        alcance: "Corpo a corpo",
        observacao: "",
      },
    ],
    habilidades: [
      {
        id: "exemplo-habilidade-1",
        nome: "Habilidade Exemplo",
        descricao: "",
        custo: null,
        referenciaPagina: null,
      },
    ],
    rituais: [],
    inventario: {
      itens: [
        {
          id: "exemplo-item-1",
          nome: "Item Exemplo",
          espacos: 1,
          categoria: "geral",
          observacao: "",
        },
      ],
      nota: "",
    },
    condicoes: [],
    notas: "",
  };

  return fichaSchema.parse(exemplo);
}
