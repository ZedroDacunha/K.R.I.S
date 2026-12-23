/**
 * Validação da imagem anexada a uma habilidade (arquivo ou valor salvo).
 *
 * Mesmas regras do avatar (`src/lib/utils/avatar.ts`), com uma diferença: aqui
 * também vale um **caminho público local** (`/habilidades/minha_arte.jpg`),
 * porque a arte pode vir do próprio projeto — e não só de URL externa ou de um
 * arquivo embutido pelo usuário.
 *
 * Regras:
 *  - vazio é permitido (habilidade sem imagem);
 *  - `http://` ou `https://`;
 *  - caminho absoluto do site terminando em extensão de imagem conhecida;
 *  - Data URL de imagem PNG/JPEG/WebP em base64, até 500 KB de imagem.
 *
 * SVG fica de fora de propósito: Data URL de SVG pode carregar script e a
 * imagem é renderizada dentro da ficha autenticada.
 *
 * Funções puras — nenhuma toca DOM, `FileReader` ou IndexedDB.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Limite do arquivo de imagem anexado a uma habilidade (500 KB). */
export const TAMANHO_MAXIMO_IMAGEM_HABILIDADE = 500 * 1024;

/**
 * Limite do Data URL resultante: base64 cresce ~4/3 sobre o binário, mais o
 * prefixo `data:image/...;base64,` (margem fixa de 64 caracteres).
 */
export const TAMANHO_MAXIMO_IMAGEM_HABILIDADE_DATA_URL =
  Math.ceil((TAMANHO_MAXIMO_IMAGEM_HABILIDADE * 4) / 3) + 64;

/** Tipos MIME aceitos no upload de imagem da habilidade. */
export const TIPOS_IMAGEM_HABILIDADE = ["image/png", "image/jpeg", "image/webp"] as const;

const REGEX_HTTP = /^https?:\/\/\S+$/i;
const REGEX_DATA_URL_IMAGEM = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/i;
const REGEX_CAMINHO_PUBLICO = /^\/[A-Za-z0-9._\-/]+\.(?:png|jpe?g|webp|gif|avif)$/i;
const PREFIXO_DATA_URL = "data:";

/** `true` quando o valor é um Data URL de imagem embutida (upload local). */
export function ehImagemEmbutida(valor: string): boolean {
  return valor.trim().toLowerCase().startsWith(`${PREFIXO_DATA_URL}image/`);
}

/**
 * Valida a imagem de uma habilidade.
 * Retorna `null` quando aceitável, ou a mensagem de erro em PT-BR.
 */
export function validarImagemHabilidade(valor: string | null | undefined): string | null {
  const imagem = (valor ?? "").trim();
  if (imagem.length === 0) return null;

  if (imagem.toLowerCase().startsWith(PREFIXO_DATA_URL)) {
    if (!REGEX_DATA_URL_IMAGEM.test(imagem)) {
      return "Imagem embutida inválida: use Data URL de PNG, JPEG ou WebP em base64 (SVG não é aceito).";
    }
    if (imagem.length > TAMANHO_MAXIMO_IMAGEM_HABILIDADE_DATA_URL) {
      const kb = Math.ceil(imagem.length / 1024);
      return `Imagem embutida com ${kb} KB — o limite é 500 KB. Anexe uma imagem menor ou use uma URL.`;
    }
    return null;
  }

  if (REGEX_CAMINHO_PUBLICO.test(imagem)) return null;

  if (!REGEX_HTTP.test(imagem)) {
    return "A imagem deve ser uma URL (http:// ou https://), um caminho do site (/habilidades/arquivo.jpg) ou um arquivo anexado (PNG, JPEG ou WebP).";
  }

  return null;
}

/**
 * Valida um arquivo escolhido no anexo de imagem (tipo e tamanho).
 * Retorna `null` quando aceitável, ou a mensagem de erro em PT-BR.
 */
export function validarArquivoImagemHabilidade(
  arquivo: Pick<File, "type" | "size" | "name">
): string | null {
  if (!(TIPOS_IMAGEM_HABILIDADE as readonly string[]).includes(arquivo.type)) {
    return `Formato de imagem não suportado em "${arquivo.name}". Use PNG, JPEG ou WebP.`;
  }
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_HABILIDADE) {
    const kb = Math.ceil(arquivo.size / 1024);
    return `A imagem "${arquivo.name}" tem ${kb} KB e passa do limite de 500 KB.`;
  }
  return null;
}
