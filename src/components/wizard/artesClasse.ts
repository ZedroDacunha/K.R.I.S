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
 * Estado da série: **fechada (3/3)** — Combatente (arsenal subterrâneo,
 * espadachim + agente tático), Especialista (arquivo de pesquisa, pesquisador
 * de jaleco + técnica com fones) e Ocultista (gabinete de estudos ocultos,
 * mulher de jaqueta vermelha + homem com caderno) têm fundo e recorte.
 *
 * O fallback em CSS continua valendo para qualquer classe futura que entrar no
 * catálogo sem arte: basta omitir os caminhos aqui.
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
    fundo: "/classes/fundos/combatente.jpg",
    personagem: "/classes/personagens/combatente.png",
    altPersonagem:
      "Dois combatentes da Ordem lado a lado: um espadachim de colete e um agente tático com fuzil, em um arsenal subterrâneo.",
    acentoRgb: "190, 72, 62", // tom quente/carmesim sóbrio
    posicaoFundo: "center center",
    posicaoPersonagem: "object-bottom",
  },
  especialista: {
    fundo: "/classes/fundos/especialista.jpg",
    personagem: "/classes/personagens/especialista.png",
    altPersonagem:
      "Dois especialistas lado a lado: um pesquisador de jaleco com óculos e uma técnica de jaqueta, fones e celular na mão, em um arquivo de pesquisa.",
    acentoRgb: "212, 162, 76", // âmbar tático
    posicaoFundo: "center center",
    posicaoPersonagem: "object-bottom",
  },
  ocultista: {
    fundo: "/classes/fundos/ocultista.jpg",
    personagem: "/classes/personagens/ocultista.png",
    altPersonagem:
      "Dois ocultistas lado a lado: uma mulher de jaqueta vermelha com a mão erguida e um homem de cabelos grisalhos com um caderno, em um gabinete de estudos ocultos.",
    acentoRgb: "138, 108, 214", // violeta paranormal
    posicaoFundo: "center center",
    posicaoPersonagem: "object-bottom",
  },
};

export function obterArteClasse(classeId: string): ArteClasse | null {
  return ARTES_CLASSES[classeId as IdClasseArte] ?? null;
}
