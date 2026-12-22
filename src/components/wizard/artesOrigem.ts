/**
 * Artes do palco de escolha de Origem.
 *
 * Convenção de pastas (troque a extensão em **um** lugar só):
 * - fundo:     `/origens/fundos/<id>.jpg`
 * - personagem:`/origens/personagens/<id>.png` (recorte com transparência)
 *
 * As artes entram aos poucos, então nada aqui garante que o arquivo exista: o
 * palco trata `onError` imagem a imagem (sem ícone de imagem quebrada) e cai
 * para um fundo atmosférico em CSS + silhueta discreta. Se um registro quiser
 * apontar para outro arquivo, basta preencher `arte` em `DefinicaoOrigem`
 * (`src/lib/regras/origens.ts`) — este módulo respeita a sobrescrita.
 *
 * Módulo puro (só monta strings e hashes): nenhum acesso ao DOM.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { buscarOrigemPorId } from "@/lib/regras/origens";

/** Pasta dos fundos de palco (16:9, desfocados pela UI). */
const PASTA_FUNDOS = "/origens/fundos";

/** Pasta dos personagens (PNG com transparência, recorte vertical). */
const PASTA_PERSONAGENS = "/origens/personagens";

/** Extensão dos fundos — troque aqui para `webp`/`png` quando mudar o acervo. */
const EXTENSAO_FUNDO = "jpg";

/** Extensão das artes de personagem. */
const EXTENSAO_PERSONAGEM = "png";

/**
 * Acentos aceitos pelo palco (HSL puro, para casar com os tokens do tema).
 * Ordem estável: o mesmo id cai sempre no mesmo acento.
 */
const ACENTOS = [
  "268 88% 66%", // violeta (acento padrão)
  "186 94% 52%", // ciano
  "0 82% 58%", // sangue
  "42 96% 56%", // conhecimento
  "142 62% 52%", // perícia/verde
  "210 38% 82%", // medo/gelo
] as const;

/** Artes resolvidas de uma Origem. */
export interface ArtesOrigem {
  /** URL do fundo de palco (pode não existir ainda). */
  fundo: string;
  /** URL do recorte do personagem (pode não existir ainda). */
  personagem: string;
  /** Acento em HSL puro usado no fallback de CSS. */
  acento: string;
}

/** Hash estável (djb2 simples) — só para escolher o acento. */
function hashDoId(id: string): number {
  let hash = 5381;
  for (let indice = 0; indice < id.length; indice += 1) {
    hash = ((hash << 5) + hash + id.charCodeAt(indice)) >>> 0;
  }
  return hash;
}

/**
 * Resolve as artes de uma Origem.
 *
 * Aceita qualquer string (slug do catálogo, `"personalizada"` ou lixo): o que
 * não existir no catálogo usa as convenções de pasta mesmo assim, então uma
 * origem homebrew pode ganhar arte própria no futuro sem mudar código.
 */
export function obterArtesOrigem(origemId: string): ArtesOrigem {
  const id = (origemId ?? "").trim();
  const definicao = buscarOrigemPorId(id);
  const acento = ACENTOS[hashDoId(id || "origem") % ACENTOS.length];

  return {
    fundo: definicao?.arte?.fundo ?? `${PASTA_FUNDOS}/${id}.${EXTENSAO_FUNDO}`,
    personagem: definicao?.arte?.personagem ?? `${PASTA_PERSONAGENS}/${id}.${EXTENSAO_PERSONAGEM}`,
    acento,
  };
}

/** Iniciais para a silhueta de fallback (ex.: "Teórico da Conspiração" → "TC"). */
export function iniciaisOrigem(nome: string): string {
  const palavras = nome
    .trim()
    .split(/\s+/)
    .filter((palavra) => palavra.length > 2 || /^[A-ZÀ-Ý]/.test(palavra));

  if (palavras.length === 0) return "??";
  if (palavras.length === 1) return palavras[0].slice(0, 2).toUpperCase();

  return `${palavras[0][0]}${palavras[palavras.length - 1][0]}`.toUpperCase();
}
