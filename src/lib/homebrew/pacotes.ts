/**
 * Pacotes Compêndio/Homebrew — funções **puras** (rodam em Node/Vitest).
 *
 * O pacote é um JSON do próprio usuário (`versaoSchema: "1.0.0"`), com origens,
 * habilidades, rituais e itens fictícios criados por ele. Nada de conteúdo
 * oficial é gerado, pré-cadastrado ou reproduzido aqui.
 *
 * Responsabilidades deste arquivo:
 *  - criar pacote vazio e um exemplo claramente fictício;
 *  - validar JSON desconhecido com `pacoteHomebrewSchema` (erros em PT-BR);
 *  - mesclar pacotes por `id` de entrada (modo "acrescentar");
 *  - serializar/exportar e resumir contadores.
 *
 * Acesso ao IndexedDB e download ficam em `src/lib/db/homebrew.ts`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  criarInstanteAgora,
  descreverProblemasZod,
  gerarIdentificadorUnico,
} from "@/lib/db/fichas";
import { transformarEmSlug } from "@/lib/db/exportar";
import { pacoteHomebrewSchema } from "@/schemas/homebrew";
import type {
  HabilidadeHomebrew,
  ItemHomebrew,
  OrigemHomebrew,
  PacoteHomebrew,
  RitualHomebrew,
} from "@/schemas/homebrew";

/** Versão de schema aceita nos pacotes (igual à da ficha). */
export const VERSAO_PACOTE_HOMEBREW = "1.0.0" as const;

/** Edição padrão dos pacotes criados no app. */
export const EDICAO_PACOTE_HOMEBREW = "op-1e" as const;

/** Seções de entrada de um pacote. */
export const TIPOS_ENTRADA = ["origens", "habilidades", "rituais", "itens"] as const;

/** Nome de uma seção de entrada do pacote. */
export type TipoEntrada = (typeof TIPOS_ENTRADA)[number];

/** Rótulo curto de cada seção (PT-BR). */
export const ROTULO_TIPO_ENTRADA: Record<TipoEntrada, string> = {
  origens: "Origens",
  habilidades: "Habilidades",
  rituais: "Rituais",
  itens: "Itens",
};

/** Rótulo no singular, usado nos botões "Nova origem", "Novo ritual"… */
export const ROTULO_ENTRADA_SINGULAR: Record<TipoEntrada, string> = {
  origens: "origem",
  habilidades: "habilidade",
  rituais: "ritual",
  itens: "item",
};

/** Qualquer entrada aceita pelo pacote. */
export type EntradaHomebrew = OrigemHomebrew | HabilidadeHomebrew | RitualHomebrew | ItemHomebrew;

/** Elementos aceitos pelo schema de ritual (`elementoSchema`). */
export const ELEMENTOS_PACOTE: readonly { valor: RitualHomebrew["elemento"]; rotulo: string }[] = [
  { valor: "morte", rotulo: "Morte" },
  { valor: "conhecimento", rotulo: "Conhecimento" },
  { valor: "sangue", rotulo: "Sangue" },
  { valor: "energia", rotulo: "Energia" },
  { valor: "medo", rotulo: "Medo" },
  { valor: "generico", rotulo: "Genérico" },
];

/** Rótulo PT-BR de um elemento de ritual. */
export function rotuloElemento(valor: RitualHomebrew["elemento"]): string {
  return ELEMENTOS_PACOTE.find((item) => item.valor === valor)?.rotulo ?? "Genérico";
}

/** Resultado da validação de um pacote vindo de JSON. */
export type ResultadoValidacaoPacote =
  | { ok: true; pacote: PacoteHomebrew }
  | { ok: false; erro: string; detalhes: string[] };

/** Contadores de um pacote. */
export interface ResumoPacote {
  origens: number;
  habilidades: number;
  rituais: number;
  itens: number;
  total: number;
}

/** Cria um pacote vazio pronto para edição. */
export function criarPacoteVazio(nome = "Novo pacote", autor = ""): PacoteHomebrew {
  return {
    versaoSchema: VERSAO_PACOTE_HOMEBREW,
    edicaoId: EDICAO_PACOTE_HOMEBREW,
    id: gerarIdentificadorUnico(),
    nome: nome.trim().length > 0 ? nome.trim() : "Novo pacote",
    autor,
    criadoEm: criarInstanteAgora(),
    origens: [],
    habilidades: [],
    rituais: [],
    itens: [],
  };
}

/**
 * Pacote de exemplo **fictício**, usado só para o usuário ver o formato.
 * Nomes e textos são genéricos e não descrevem nenhum material publicado.
 */
export function criarPacoteExemplo(): PacoteHomebrew {
  return {
    versaoSchema: VERSAO_PACOTE_HOMEBREW,
    edicaoId: EDICAO_PACOTE_HOMEBREW,
    id: gerarIdentificadorUnico(),
    nome: "Pacote Exemplo (fictício)",
    autor: "Você",
    criadoEm: criarInstanteAgora(),
    origens: [
      {
        id: gerarIdentificadorUnico(),
        nome: "Origem Exemplo",
        descricao: "Origem fictícia criada só para testar o formato do pacote.",
        referenciaPagina: "p. 1 do meu material",
      },
    ],
    habilidades: [
      {
        id: gerarIdentificadorUnico(),
        nome: "Habilidade Exemplo",
        descricao: "Habilidade fictícia, sem vínculo com nenhum livro.",
        custo: 2,
      },
    ],
    rituais: [
      {
        id: gerarIdentificadorUnico(),
        nome: "Ritual Exemplo",
        elemento: "generico",
        custoPe: 3,
        descricao: "Ritual fictício de exemplo; edite ou exclua à vontade.",
      },
    ],
    itens: [
      {
        id: gerarIdentificadorUnico(),
        nome: "Item Exemplo",
        espacos: 0.5,
        categoria: "Exemplo",
        observacao: "Item genérico para testar a contagem de espaços.",
      },
    ],
  };
}

/** `true` quando o valor é um objeto simples (não array, não nulo). */
function ehObjetoSimples(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Valida um valor desconhecido como pacote Homebrew.
 * Mensagens em PT-BR; os detalhes apontam o caminho do campo inválido.
 */
export function validarPacote(dados: unknown): ResultadoValidacaoPacote {
  if (!ehObjetoSimples(dados)) {
    return {
      ok: false,
      erro: "O arquivo não contém um objeto de pacote Homebrew.",
      detalhes: [],
    };
  }

  const validacao = pacoteHomebrewSchema.safeParse(dados);
  if (!validacao.success) {
    return {
      ok: false,
      erro: "O pacote Homebrew não passou na validação.",
      detalhes: descreverProblemasZod(validacao.error).slice(0, 12),
    };
  }

  return { ok: true, pacote: validacao.data };
}

/** Devolve a lista de entradas de uma seção (sempre um array novo). */
export function obterEntradas(pacote: PacoteHomebrew, tipo: TipoEntrada): EntradaHomebrew[] {
  if (tipo === "origens") return [...pacote.origens];
  if (tipo === "habilidades") return [...pacote.habilidades];
  if (tipo === "rituais") return [...pacote.rituais];
  return [...pacote.itens];
}

/** Troca a lista de entradas de uma seção sem espalhar casts pela UI. */
export function definirEntradas(
  pacote: PacoteHomebrew,
  tipo: TipoEntrada,
  lista: readonly EntradaHomebrew[]
): PacoteHomebrew {
  if (tipo === "origens") return { ...pacote, origens: [...lista] as OrigemHomebrew[] };
  if (tipo === "habilidades") {
    return { ...pacote, habilidades: [...lista] as HabilidadeHomebrew[] };
  }
  if (tipo === "rituais") return { ...pacote, rituais: [...lista] as RitualHomebrew[] };
  return { ...pacote, itens: [...lista] as ItemHomebrew[] };
}

/** Acrescenta/substitui uma entrada na seção pelo `id`. */
export function aplicarEntrada(
  pacote: PacoteHomebrew,
  tipo: TipoEntrada,
  entrada: EntradaHomebrew
): PacoteHomebrew {
  const lista = obterEntradas(pacote, tipo);
  const existe = lista.some((item) => item.id === entrada.id);
  const proxima = existe
    ? lista.map((item) => (item.id === entrada.id ? entrada : item))
    : [...lista, entrada];
  return definirEntradas(pacote, tipo, proxima);
}

/** Remove uma entrada da seção pelo `id`. */
export function removerEntrada(
  pacote: PacoteHomebrew,
  tipo: TipoEntrada,
  entradaId: string
): PacoteHomebrew {
  const lista = obterEntradas(pacote, tipo).filter((item) => item.id !== entradaId);
  return definirEntradas(pacote, tipo, lista);
}

/**
 * Mescla um pacote recebido em um pacote local (modo "acrescentar").
 *
 * Regras:
 *  - `id`, `nome`, `autor` e `criadoEm` do pacote local são preservados;
 *  - entradas com o mesmo `id` são substituídas pela versão recebida;
 *  - entradas novas são anexadas ao final de cada seção;
 *  - nada é duplicado (uma entrada nunca aparece duas vezes).
 */
export function mesclarPacotes(local: PacoteHomebrew, recebido: PacoteHomebrew): PacoteHomebrew {
  let resultado = local;
  for (const tipo of TIPOS_ENTRADA) {
    for (const entrada of obterEntradas(recebido, tipo)) {
      resultado = aplicarEntrada(resultado, tipo, entrada);
    }
  }
  return { ...resultado, id: local.id, nome: local.nome, autor: local.autor, criadoEm: local.criadoEm };
}

/** Pacote padrão (vazio) do Compêndio. */
export function contarEntradas(pacote: PacoteHomebrew): ResumoPacote {
  const origens = pacote.origens.length;
  const habilidades = pacote.habilidades.length;
  const rituais = pacote.rituais.length;
  const itens = pacote.itens.length;
  return { origens, habilidades, rituais, itens, total: origens + habilidades + rituais + itens };
}

/** Nome de arquivo sugerido: `homebrew-<slug-do-nome>.json`. */
export function gerarNomeArquivoPacote(pacote: Pick<PacoteHomebrew, "nome">): string {
  const identificador = transformarEmSlug(pacote.nome);
  return `homebrew-${identificador.length > 0 ? identificador : "sem-nome"}.json`;
}

/** Serializa o pacote em JSON legível (indentação de 2 espaços). */
export function serializarPacoteParaJson(pacote: PacoteHomebrew): string {
  const validado = pacoteHomebrewSchema.parse(pacote);
  return `${JSON.stringify(validado, null, 2)}\n`;
}
