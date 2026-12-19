/**
 * Validação de avatar (arquivo local ou valor salvo na ficha).
 *
 * Regras (iguais no upload da Etapa 4, na importação JSON e na gravação):
 *  - vazio é permitido (ficha sem avatar);
 *  - URL http:// ou https://;
 *  - ou Data URL de imagem PNG/JPEG/WebP em base64, até 500 KB de imagem.
 *
 * Funções puras — nenhuma toca DOM, `FileReader` ou IndexedDB.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Limite do arquivo de imagem enviado por upload (500 KB). */
export const TAMANHO_MAXIMO_AVATAR = 500 * 1024;

/**
 * Limite do Data URL resultante: base64 cresce ~4/3 sobre o binário, mais o
 * prefixo `data:image/...;base64,` (margem fixa de 64 caracteres).
 */
export const TAMANHO_MAXIMO_AVATAR_DATA_URL = Math.ceil((TAMANHO_MAXIMO_AVATAR * 4) / 3) + 64;

/** Tipos MIME aceitos no upload de avatar. */
export const TIPOS_AVATAR_ACEITOS = ["image/png", "image/jpeg", "image/webp"] as const;

const REGEX_HTTP = /^https?:\/\/\S+$/i;
const REGEX_DATA_URL_IMAGEM = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/i;
const PREFIXO_DATA_URL = "data:";

/** `true` quando o valor é um Data URL de imagem embutida (upload local). */
export function ehDataUrlImagem(valor: string): boolean {
  return valor.trim().toLowerCase().startsWith(`${PREFIXO_DATA_URL}image/`);
}

/**
 * Valida o `avatarUrl` de uma ficha.
 * Retorna `null` quando aceitável, ou a mensagem de erro em PT-BR.
 */
export function validarAvatarUrl(avatarUrl: string | null | undefined): string | null {
  const valor = (avatarUrl ?? "").trim();
  if (valor.length === 0) return null;

  if (valor.toLowerCase().startsWith(PREFIXO_DATA_URL)) {
    if (!REGEX_DATA_URL_IMAGEM.test(valor)) {
      return "Avatar embutido inválido: use Data URL de imagem PNG, JPEG ou WebP em base64.";
    }
    if (valor.length > TAMANHO_MAXIMO_AVATAR_DATA_URL) {
      const kb = Math.ceil(valor.length / 1024);
      return `Avatar embutido com ${kb} KB — o limite é 500 KB de imagem. Envie uma imagem menor ou use uma URL.`;
    }
    return null;
  }

  if (!REGEX_HTTP.test(valor)) {
    return "O avatar deve ser uma URL iniciada por http:// ou https://, ou uma imagem enviada (PNG, JPEG ou WebP).";
  }

  return null;
}

/**
 * Valida um arquivo escolhido no upload de avatar (tipo e tamanho).
 * Retorna `null` quando aceitável, ou a mensagem de erro em PT-BR.
 */
export function validarArquivoAvatar(arquivo: Pick<File, "type" | "size" | "name">): string | null {
  if (!(TIPOS_AVATAR_ACEITOS as readonly string[]).includes(arquivo.type)) {
    return `Formato de imagem não suportado em "${arquivo.name}". Use PNG, JPEG ou WebP.`;
  }
  if (arquivo.size > TAMANHO_MAXIMO_AVATAR) {
    const kb = Math.ceil(arquivo.size / 1024);
    return `A imagem "${arquivo.name}" tem ${kb} KB e passa do limite de 500 KB.`;
  }
  return null;
}
