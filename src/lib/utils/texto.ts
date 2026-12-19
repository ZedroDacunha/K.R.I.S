/**
 * Utilitários de texto compartilhados (busca e avatares de reserva).
 * Funções puras — sem DOM, sem estado global.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/**
 * Normaliza texto para busca: remove acentos (NFD + diacríticos), converte
 * para minúsculas e apara espaços das pontas.
 */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Iniciais (até 2 letras) de um nome, usadas como avatar de reserva.
 * Símbolos são descartados; devolve `reserva` (padrão "AG") quando o nome
 * não tem nenhuma letra ou número (ex.: "!!!").
 */
export function iniciaisDeNome(nome: string, reserva = "AG"): string {
  const iniciais = nome
    .trim()
    .split(/\s+/)
    .filter((parte) => parte.length > 0)
    .slice(0, 2)
    .map((parte) => normalizarTexto(parte).charAt(0))
    .filter((caractere) => /[a-z0-9]/.test(caractere))
    .map((caractere) => caractere.toUpperCase())
    .join("");

  return iniciais.length > 0 ? iniciais : reserva;
}
