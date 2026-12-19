/**
 * Importação de ficha a partir de JSON, com validação em camadas:
 *   1. JSON bem formado;
 *   2. `versaoSchema` compatível com `VERSAO_SCHEMA_ATUAL`;
 *   3. `edicaoId` registrado (via `resolverEdicao` do registro multi-edição);
 *   4. estrutura completa validada por `fichaSchema`;
 *   5. derivados recalculados pelo motor (`recalcularFicha`) — os valores do
 *      arquivo nunca têm prioridade sobre a matemática do motor.
 *
 * As funções `prepararImportacaoFicha` e `coletarDivergenciasDerivados` são
 * **puras** (rodam em Node/Vitest sem `File` nem IndexedDB). As funções
 * `importarFichaDeArquivo` e `confirmarImportacaoFicha` são de cliente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { listarEdicoesRegistradas, resolverEdicao } from "@/lib/edicoes/registro";
import { recalcularFicha } from "@/lib/regras/motor";
import { validarAvatarUrl } from "@/lib/utils/avatar";
import { fichaSchema, VERSAO_SCHEMA_ATUAL } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

import {
  criarInstanteAgora,
  descreverProblemasZod,
  gerarIdentificadorUnico,
  obterFichaPorId,
  salvarFicha,
} from "./fichas";

// ---------------------------------------------------------------------------
// Tipos de resultado
// ---------------------------------------------------------------------------

/** Valor derivado que o arquivo trazia diferente do valor calculado pelo motor. */
export interface DivergenciaDerivado {
  /** Caminho do campo na ficha (ex.: `progressao.g`). */
  campo: string;
  /** Rótulo legível em PT-BR (ex.: "Ganho de NEX (G)"). */
  rotulo: string;
  /** Valor que veio no arquivo importado. */
  valorArquivo: number;
  /** Valor recalculado pelo motor — é o valor gravado. */
  valorMotor: number;
}

/** Preparação concluída: ficha pronta para confirmação de gravação. */
export interface ResultadoPreparacaoSucesso {
  sucesso: true;
  ficha: Ficha;
  avisos: string[];
  divergenciasDerivados: DivergenciaDerivado[];
}

/** Preparação recusada: mensagem curta + lista de detalhes em PT-BR. */
export interface ResultadoPreparacaoErro {
  sucesso: false;
  erro: string;
  detalhes: string[];
}

/** Resultado da leitura de um arquivo (função pura, sem IO). */
export type ResultadoPreparacaoImportacao =
  | ResultadoPreparacaoSucesso
  | ResultadoPreparacaoErro;

/** Resultado da leitura de um `File` no navegador. */
export type ResultadoImportacaoArquivo =
  | (ResultadoPreparacaoSucesso & {
      /** `true` quando já existe ficha local com o mesmo `id`. */
      conflitoId: boolean;
    })
  | ResultadoPreparacaoErro;

/** Como resolver a importação quando o `id` já existe localmente. */
export type ModoImportacao = "nova-copia" | "substituir";

// ---------------------------------------------------------------------------
// Utilidades internas
// ---------------------------------------------------------------------------

function falha(erro: string, detalhes: string[] = []): ResultadoPreparacaoErro {
  return { sucesso: false, erro, detalhes };
}

function ehObjetoSimples(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

/**
 * Compara os derivados do arquivo com os do motor e devolve a lista de
 * divergências (o motor sempre vence; aqui só registramos o que mudou).
 */
export function coletarDivergenciasDerivados(
  doArquivo: Ficha,
  doMotor: Ficha
): DivergenciaDerivado[] {
  const candidatos: Array<{
    campo: string;
    rotulo: string;
    valorArquivo: number;
    valorMotor: number;
  }> = [
    {
      campo: "progressao.passo",
      rotulo: "Passo de progressão",
      valorArquivo: doArquivo.progressao.passo,
      valorMotor: doMotor.progressao.passo,
    },
    {
      campo: "progressao.g",
      rotulo: "Ganho de NEX (G)",
      valorArquivo: doArquivo.progressao.g,
      valorMotor: doMotor.progressao.g,
    },
    {
      campo: "progressao.limitePePorTurno",
      rotulo: "Limite de PE por turno",
      valorArquivo: doArquivo.progressao.limitePePorTurno,
      valorMotor: doMotor.progressao.limitePePorTurno,
    },
    {
      campo: "vitais.pv.max",
      rotulo: "PV máximos",
      valorArquivo: doArquivo.vitais.pv.max,
      valorMotor: doMotor.vitais.pv.max,
    },
    {
      campo: "vitais.pe.max",
      rotulo: "PE máximos",
      valorArquivo: doArquivo.vitais.pe.max,
      valorMotor: doMotor.vitais.pe.max,
    },
    {
      campo: "vitais.sanidade.max",
      rotulo: "Sanidade máxima",
      valorArquivo: doArquivo.vitais.sanidade.max,
      valorMotor: doMotor.vitais.sanidade.max,
    },
  ];

  return candidatos
    .filter((candidato) => candidato.valorArquivo !== candidato.valorMotor)
    .map((candidato) => ({ ...candidato }));
}

// ---------------------------------------------------------------------------
// Preparação (pura)
// ---------------------------------------------------------------------------

/**
 * Lê o texto de um arquivo JSON de ficha e devolve a ficha pronta para gravar,
 * com derivados recalculados e divergências registradas.
 * Nunca lança: todos os caminhos de erro retornam `{ sucesso: false }`.
 */
export function prepararImportacaoFicha(conteudoJson: string): ResultadoPreparacaoImportacao {
  // 0. Conteúdo vazio
  if (typeof conteudoJson !== "string" || conteudoJson.trim().length === 0) {
    return falha("O arquivo está vazio: nenhum conteúdo JSON foi encontrado.", [
      "Selecione um arquivo .json exportado pela própria aplicação.",
    ]);
  }

  // 1. JSON bem formado
  let bruto: unknown;
  try {
    bruto = JSON.parse(conteudoJson);
  } catch (causa) {
    return falha("Não foi possível ler o arquivo: o conteúdo não é um JSON válido.", [
      mensagemDeErro(causa),
      "Verifique se o arquivo foi exportado pelo K.R.I.S e não foi editado parcialmente.",
    ]);
  }

  if (!ehObjetoSimples(bruto)) {
    return falha("O JSON importado deve ser um objeto de ficha.", [
      `Recebido: ${Array.isArray(bruto) ? "lista (array)" : typeof bruto}.`,
      "Exporte a ficha novamente pela aplicação para obter o formato esperado.",
    ]);
  }

  // 2. Versão do formato
  const versao = bruto.versaoSchema;
  if (typeof versao !== "string" || versao.trim().length === 0) {
    return falha("O arquivo não informa a versão do formato (versaoSchema).", [
      `Versão esperada: "${VERSAO_SCHEMA_ATUAL}".`,
    ]);
  }
  if (versao !== VERSAO_SCHEMA_ATUAL) {
    return falha(`Versão de formato não suportada: "${versao}".`, [
      `Esta aplicação lê apenas a versão "${VERSAO_SCHEMA_ATUAL}".`,
      "Exporte a ficha novamente em uma versão compatível antes de importar.",
    ]);
  }

  // 3. Edição de regras registrada
  const edicaoId = bruto.edicaoId;
  if (typeof edicaoId !== "string" || edicaoId.trim().length === 0) {
    return falha("O arquivo não informa a edição de regras (edicaoId).", [
      `Edições registradas: ${listarEdicoesRegistradas().join(", ") || "(nenhuma)"}.`,
    ]);
  }
  try {
    resolverEdicao(edicaoId);
  } catch (causa) {
    return falha(`Edição de regras não registrada: "${edicaoId}".`, [
      mensagemDeErro(causa),
      "Instale ou selecione uma edição registrada antes de importar esta ficha.",
    ]);
  }

  // 4. Estrutura completa (Zod)
  const validacao = fichaSchema.safeParse(bruto);
  if (!validacao.success) {
    const problemas = descreverProblemasZod(validacao.error);
    return falha("A ficha do arquivo não passou na validação de campos.", [
      ...problemas,
      "Corrija os campos acima no arquivo (ou exporte novamente) e tente importar de novo.",
    ]);
  }

  // 5. Avatar: formato/tamanho validados; fora do padrão é descartado com aviso
  const problemaAvatar = validarAvatarUrl(validacao.data.avatarUrl);
  const fichaDoArquivo: Ficha = problemaAvatar
    ? { ...validacao.data, avatarUrl: null }
    : validacao.data;

  // 6. Derivados: o motor manda
  const ficha = recalcularFicha(fichaDoArquivo);
  const divergenciasDerivados = coletarDivergenciasDerivados(fichaDoArquivo, ficha);

  const avisos: string[] = [];
  if (problemaAvatar) {
    avisos.push(`O avatar do arquivo foi ignorado: ${problemaAvatar}`);
  }
  if (divergenciasDerivados.length > 0) {
    avisos.push(
      "Valores derivados do arquivo foram recalculados pelo motor de regras (passo, G, limite de PE por turno e máximos vitais)."
    );
  }

  const sobrescritas = (
    [
      ["PV", ficha.vitais.pv.sobrescreverMax],
      ["PE", ficha.vitais.pe.sobrescreverMax],
      ["Sanidade", ficha.vitais.sanidade.sobrescreverMax],
    ] as const
  ).filter(([, valor]) => valor !== null);
  if (sobrescritas.length > 0) {
    const nomes = sobrescritas.map(([nome]) => nome).join(", ");
    avisos.push(
      `A ficha define sobrescreverMax em ${nomes}; o máximo calculado respeita esse ajuste manual.`
    );
  }

  const acimaDoMaximo = (
    [
      ["PV", ficha.vitais.pv],
      ["PE", ficha.vitais.pe],
      ["Sanidade", ficha.vitais.sanidade],
    ] as const
  )
    .filter(([, vital]) => vital.atual > vital.max)
    .map(([nome]) => nome);
  if (acimaDoMaximo.length > 0) {
    avisos.push(
      `Recursos com valor atual acima do máximo recalculado: ${acimaDoMaximo.join(", ")}. Ajuste-os manualmente na ficha.`
    );
  }

  return { sucesso: true, ficha, avisos, divergenciasDerivados };
}

// ---------------------------------------------------------------------------
// Funções de cliente (arquivo + IndexedDB)
// ---------------------------------------------------------------------------

/**
 * Lê um `File` escolhido pelo usuário, prepara a ficha e informa se o `id`
 * já existe localmente (`conflitoId`) — sem sobrescrever nada automaticamente.
 */
export async function importarFichaDeArquivo(arquivo: File): Promise<ResultadoImportacaoArquivo> {
  let conteudo: string;
  try {
    if (!arquivo || typeof arquivo.text !== "function") {
      return falha("Nenhum arquivo válido foi selecionado.", [
        "Selecione um arquivo .json exportado pela aplicação.",
      ]);
    }
    conteudo = await arquivo.text();
  } catch (causa) {
    return falha("Não foi possível ler o arquivo selecionado.", [mensagemDeErro(causa)]);
  }

  const preparacao = prepararImportacaoFicha(conteudo);
  if (!preparacao.sucesso) return preparacao;

  const existente = await obterFichaPorId(preparacao.ficha.id);
  return { ...preparacao, conflitoId: existente !== null };
}

/**
 * Grava a ficha importada conforme a escolha do usuário:
 * - `"nova-copia"`: gera novo `id`, renova as datas e preserva a ficha original;
 * - `"substituir"`: mantém o `id` e regrava explicitamente sobre a ficha local.
 */
export async function confirmarImportacaoFicha(
  ficha: Ficha,
  modo: ModoImportacao
): Promise<Ficha> {
  if (modo === "nova-copia") {
    const agora = criarInstanteAgora();
    const copia: Ficha = {
      ...ficha,
      id: gerarIdentificadorUnico(),
      criadoEm: agora,
      atualizadoEm: agora,
    };
    return salvarFicha(copia);
  }

  if (modo !== "substituir") {
    throw new Error(`Modo de importação desconhecido: "${String(modo)}".`);
  }

  return salvarFicha(ficha);
}
