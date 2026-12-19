/**
 * Exportação de ficha para JSON (portabilidade local, sem servidor).
 * As funções de serialização e de nome de arquivo são **puras** (testáveis em
 * Node/Vitest); apenas `baixarFichaJson` toca o DOM.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { recalcularFicha } from "@/lib/regras/motor";
import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** MIME usado no download do arquivo de ficha. */
export const MIME_JSON_UTF8 = "application/json;charset=utf-8" as const;

/** Extensão padrão dos arquivos exportados. */
export const EXTENSAO_FICHA = ".json" as const;

/**
 * Serializa a ficha em JSON legível (indentação de 2 espaços).
 * Valida com `fichaSchema` e recalcula os derivados pelo motor antes de
 * exportar, para que o arquivo nunca carregue valores derivados obsoletos.
 */
export function serializarFichaParaJson(ficha: Ficha): string {
  const validada = fichaSchema.parse(ficha);
  const recalculada = recalcularFicha(validada);
  return `${JSON.stringify(recalculada, null, 2)}\n`;
}

/**
 * Converte texto livre em "slug" seguro para nome de arquivo:
 * remove acentos, troca espaços/símbolos por hífen e usa apenas [a-z0-9-].
 * Indicadores ordinais (ª/º) viram "a"/"o" — não decompõem em NFD.
 */
export function transformarEmSlug(texto: string): string {
  return texto
    .replace(/[ªº]/g, (ordinal) => (ordinal === "ª" ? "a" : "o"))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/**
 * Nome de arquivo sugerido para o download, derivado do nome do personagem.
 * Ex.: "Exemplo Fictício" → `ficha-exemplo-ficticio.json`.
 */
export function gerarNomeArquivoFicha(ficha: Pick<Ficha, "nome">): string {
  const identificador = transformarEmSlug(ficha.nome);
  return `ficha-${identificador.length > 0 ? identificador : "sem-nome"}${EXTENSAO_FICHA}`;
}

/**
 * Dispara o download do JSON da ficha no navegador.
 * Cria um link temporário, clica, remove do DOM e revoga a URL do blob.
 */
export function baixarFichaJson(ficha: Ficha): void {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error(
      "O download da ficha só pode ser iniciado no navegador. Chame baixarFichaJson a partir de um componente de cliente."
    );
  }

  const conteudo = serializarFichaParaJson(ficha);
  const nomeArquivo = gerarNomeArquivoFicha(ficha);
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

  // Libera a memória do blob depois que o navegador inicia o download.
  URL.revokeObjectURL(url);
}
