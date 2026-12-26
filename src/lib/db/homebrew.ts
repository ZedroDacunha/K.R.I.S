/**
 * Persistência local dos pacotes Compêndio/Homebrew (Dexie) + importação de
 * arquivo e download do JSON.
 *
 * O banco local continua sendo a fonte da verdade (offline-first, Fase 1 não
 * regride); nada aqui depende de Supabase.
 *
 * As funções de leitura/gravação só rodam no navegador (`obterBancoLocal`
 * lança erro em PT-BR no SSR). A validação e a mesclagem vivem em
 * `src/lib/homebrew/pacotes.ts` (puras e testadas).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  gerarNomeArquivoPacote,
  mesclarPacotes,
  serializarPacoteParaJson,
  validarPacote,
} from "@/lib/homebrew/pacotes";
import { MIME_JSON_UTF8 } from "@/lib/db/exportar";
import { pacoteHomebrewSchema } from "@/schemas/homebrew";
import type { HabilidadeHomebrew, PacoteHomebrew } from "@/schemas/homebrew";
import { EDICAO_PADRAO_ID } from "@/schemas/ficha";

import { criarInstanteAgora, descreverProblemasZod, gerarIdentificadorUnico } from "./fichas";
import { obterBancoLocal } from "./indice";

/** Como resolver a importação quando o `id` do pacote já existe localmente. */
export type ModoImportacaoPacote = "acrescentar" | "substituir" | "manter-os-dois";

/** Resultado da leitura de um arquivo de pacote. */
export type ResultadoLeituraPacote =
  | { ok: true; pacote: PacoteHomebrew; conflitoId: boolean }
  | { ok: false; erro: string; detalhes: string[] };

/** Mensagem de erro em PT-BR a partir de qualquer causa. */
function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

/** Valida o pacote antes de gravar; lança erro em PT-BR quando inválido. */
function validarOuLancar(pacote: unknown): PacoteHomebrew {
  const validacao = pacoteHomebrewSchema.safeParse(pacote);
  if (!validacao.success) {
    const detalhes = descreverProblemasZod(validacao.error).slice(0, 6);
    throw new Error(`O pacote Homebrew é inválido: ${detalhes.join("; ")}`);
  }
  return validacao.data;
}

/** Lista os pacotes salvos neste dispositivo (mais recentes primeiro). */
export async function listarPacotesHomebrew(): Promise<PacoteHomebrew[]> {
  const banco = obterBancoLocal();
  const pacotes = await banco.homebrew.toArray();
  return pacotes.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

/** Busca um pacote pelo `id` (ou `null` quando não existe). */
export async function obterPacoteHomebrew(id: string): Promise<PacoteHomebrew | null> {
  const banco = obterBancoLocal();
  const pacote = await banco.homebrew.get(id);
  return pacote ?? null;
}

/** Grava (cria ou atualiza) um pacote validado. */
export async function salvarPacoteHomebrew(pacote: PacoteHomebrew): Promise<PacoteHomebrew> {
  const validado = validarOuLancar(pacote);
  const banco = obterBancoLocal();
  await banco.homebrew.put(validado);
  return validado;
}

/** Remove um pacote deste dispositivo. */
export async function excluirPacoteHomebrew(id: string): Promise<void> {
  const banco = obterBancoLocal();
  await banco.homebrew.delete(id);
}

/**
 * Lê um arquivo JSON escolhido pelo usuário e valida com Zod.
 * Não grava nada: devolve o pacote e se já existe um pacote com o mesmo `id`.
 */
export async function importarPacoteDeArquivo(arquivo: File): Promise<ResultadoLeituraPacote> {
  let texto: string;
  try {
    texto = await arquivo.text();
  } catch (causa) {
    return {
      ok: false,
      erro: "Não foi possível ler o arquivo escolhido.",
      detalhes: [mensagemDeErro(causa)],
    };
  }

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto) as unknown;
  } catch (causa) {
    return {
      ok: false,
      erro: "O arquivo não contém um JSON válido.",
      detalhes: [mensagemDeErro(causa)],
    };
  }

  const validacao = validarPacote(bruto);
  if (!validacao.ok) return validacao;

  const existente = await obterPacoteHomebrew(validacao.pacote.id);
  return { ok: true, pacote: validacao.pacote, conflitoId: existente !== null };
}

/**
 * Grava o pacote importado conforme a escolha do usuário:
 *  - `acrescentar`: mescla as entradas no pacote local (mesmo `id`);
 *  - `substituir`: sobrescreve o pacote local;
 *  - `manter-os-dois`: grava uma cópia com novo `id` e nome marcado.
 */
export async function confirmarImportacaoPacote(
  pacote: PacoteHomebrew,
  modo: ModoImportacaoPacote
): Promise<PacoteHomebrew> {
  const recebido = validarOuLancar(pacote);
  const banco = obterBancoLocal();

  if (modo === "manter-os-dois") {
    const copia = validarOuLancar({
      ...recebido,
      id: gerarIdentificadorUnico(),
      nome: `${recebido.nome} (importado)`,
      criadoEm: criarInstanteAgora(),
    });
    await banco.homebrew.put(copia);
    return copia;
  }

  if (modo === "substituir") {
    await banco.homebrew.put(recebido);
    return recebido;
  }

  const local = await obterPacoteHomebrew(recebido.id);
  const resultado = local ? validarOuLancar(mesclarPacotes(local, recebido)) : recebido;
  await banco.homebrew.put(resultado);
  return resultado;
}

/** Cria uma cópia local de um pacote existente. */
export async function duplicarPacoteHomebrew(pacote: PacoteHomebrew): Promise<PacoteHomebrew> {
  const copia = validarOuLancar({
    ...pacote,
    id: gerarIdentificadorUnico(),
    nome: `${pacote.nome} (cópia)`,
    criadoEm: criarInstanteAgora(),
  });
  const banco = obterBancoLocal();
  await banco.homebrew.put(copia);
  return copia;
}

/** Dispara o download do JSON do pacote no navegador. */
export function baixarPacoteJson(pacote: PacoteHomebrew): void {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error(
      "O download do pacote só pode ser iniciado no navegador. Chame baixarPacoteJson a partir de um componente de cliente."
    );
  }

  const conteudo = serializarPacoteParaJson(pacote);
  const nomeArquivo = gerarNomeArquivoPacote(pacote);
  const blob = new Blob([conteudo], { type: MIME_JSON_UTF8 });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  link.rel = "noopener";
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

/** Nome do pacote que recebe as habilidades criadas direto na ficha. */
export const NOME_PACOTE_HABILIDADES_DA_FICHA = "Minhas habilidades";

/**
 * Guarda uma habilidade na biblioteca local (pacote Homebrew) para reutilizar
 * em outra ficha.
 *
 * O pacote `"Minhas habilidades"` é criado no primeiro uso; nas próximas vezes a
 * habilidade é acrescentada a ele (ou substituída, quando o `id` já existe).
 * Roda só no navegador, como o resto do Dexie — a interface trata o erro em
 * PT-BR quando chamada no servidor.
 */
export async function salvarHabilidadeNaBiblioteca(
  habilidade: HabilidadeHomebrew
): Promise<{ pacote: PacoteHomebrew; criado: boolean; substituida: boolean }> {
  const pacotes = await listarPacotesHomebrew();
  const existente =
    pacotes.find((pacote) => pacote.nome === NOME_PACOTE_HABILIDADES_DA_FICHA) ?? null;

  const base: PacoteHomebrew =
    existente ??
    validarOuLancar({
      versaoSchema: "1.0.0",
      edicaoId: EDICAO_PADRAO_ID,
      id: gerarIdentificadorUnico(),
      nome: NOME_PACOTE_HABILIDADES_DA_FICHA,
      autor: "Biblioteca local",
      criadoEm: criarInstanteAgora(),
      origens: [],
      habilidades: [],
      rituais: [],
      itens: [],
    });

  const substituida = base.habilidades.some((item) => item.id === habilidade.id);
  const habilidades = substituida
    ? base.habilidades.map((item) => (item.id === habilidade.id ? habilidade : item))
    : [...base.habilidades, habilidade];

  const pacote = await salvarPacoteHomebrew({ ...base, habilidades });
  return { pacote, criado: existente === null, substituida };
}
