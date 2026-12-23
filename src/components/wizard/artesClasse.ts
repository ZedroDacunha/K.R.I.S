/**
 * Manifesto de artes do palco de escolha de Classe.
 *
 * Mesma convenção de `artesOrigem.ts`: o palco **nunca** monta caminho "no
 * chute" (`/classes/fundos/${id}.jpg`). Se o arquivo não existisse, o navegador
 * dispararia 404 a cada troca de classe. Aqui só entra o que existe de fato em
 * `public/classes/`, conferido por teste (`tests/wizard/artesClasse.test.ts`
 * varre o disco quando um caminho é declarado).
 *
 * Convenção de arquivos:
 * - fundo: `public/classes/fundos/<classeId>.jpg` (widescreen);
 * - recorte: `public/classes/personagens/<classeId>.png` (PNG com alfa real —
 *   grave com transparência exata, sem fundo chapado atrás do personagem).
 *
 * Enquanto uma arte não existir, basta omitir `fundo` e/ou `personagem`: o
 * palco cai para o gradiente atmosférico em CSS (matizado pelo `acentoRgb`) e
 * para a silhueta da classe, sem nenhuma requisição de imagem.
 *
 * Módulo puro: só declara caminhos, cores e nomes. Nenhum acesso ao DOM.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

export type IdClasseArte = "combatente" | "especialista" | "ocultista";

export interface ArteClasse {
  fundo?: string;
  personagem?: string;
  /** Foco opcional do fundo widescreen (padrão: "center center") */
  posicaoFundo?: string;
  /** Alinhamento opcional do recorte (padrão: "object-bottom") */
  posicaoPersonagem?: string;
  /** Cor de acento sutil em RGB ("r, g, b") para harmonizar destaque e brilho radial */
  acentoRgb: string;
  /** Texto alternativo descritivo */
  altPersonagem?: string;
}

/**
 * Adicione os caminhos de `fundo` e `personagem` conforme cada arte for salva em `public/classes/`.
 * Enquanto estiverem ausentes, o palco usa o fallback atmosférico em CSS sem disparar 404.
 */
export const ARTES_CLASSES: Record<IdClasseArte, ArteClasse> = {
  combatente: {
    acentoRgb: "190, 72, 62", // tom quente/carmesim sóbrio
    posicaoFundo: "center center",
    posicaoPersonagem: "object-bottom",
  },
  especialista: {
    acentoRgb: "212, 162, 76", // âmbar tático
    posicaoFundo: "center center",
    posicaoPersonagem: "object-bottom",
  },
  ocultista: {
    acentoRgb: "138, 108, 214", // violeta paranormal
    posicaoFundo: "center center",
    posicaoPersonagem: "object-bottom",
  },
};

export function obterArteClasse(classeId: string): ArteClasse | null {
  return ARTES_CLASSES[classeId as IdClasseArte] ?? null;
}
