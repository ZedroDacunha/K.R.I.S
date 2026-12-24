/**
 * Manifesto de artes das Habilidades & Poderes.
 *
 * **Por que um registro explícito:** a ficha nunca monta caminho "no chute"
 * (`/habilidades/${slug}.jpg`). Se o arquivo não existisse, cada habilidade
 * aberta na aba dispararia 404 vermelhos no DevTools. Aqui só entra o que
 * existe de fato em `public/habilidades/`, conferido por teste
 * (`tests/ficha/artesHabilidade.test.ts` varre o disco).
 *
 * Isso é a mesma convenção de `artesOrigem.ts` e `artesClasse.ts`: a arte é
 * opcional, declarada uma a uma, e a ausência dela não gera requisição alguma.
 *
 * Como plugar uma arte nova (1 entrada por vez):
 * 1. salve a imagem em `public/habilidades/<slug>.jpg` (ou `.png`/`.webp`);
 * 2. acrescente a entrada em `ARTES_HABILIDADES` com `imagem`, `modo`, `alt` e,
 *    se quiser, `acentoRgb`, `posicao` e `rotulo`;
 * 3. rode `npm test` — o teste falha se o caminho do manifesto não existir.
 *
 * Chave de busca (a primeira que existir vence):
 * - `arteId` gravado na própria habilidade (escolha explícita no formulário);
 * - o `id` da habilidade (`origem:academico`, `classe:ataque_especial`, UUID);
 * - o `id` normalizado para snake_case sem acentos;
 * - o `nome` normalizado (`Saber é Poder` → `saber_e_poder`).
 *
 * Habilidade sem arte registrada continua funcionando: a aba mostra o cartão
 * limpo, sem `<img>` quebrada e sem erro no console. A imagem que o usuário
 * anexou por conta própria (`habilidade.imagemUrl`) tem precedência sobre a
 * arte do manifesto — quem manda é o que ele escolheu.
 *
 * Módulo puro: só declara caminhos, cores e nomes. Nenhum acesso ao DOM.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Arte de uma habilidade (todos os campos de estilo são opcionais). */
export interface ArteHabilidade {
  imagem: string;
  /** "cena" para ilustrações 1:1 com fundo (object-cover) | "recorte" para PNG transparente isolado (object-contain) */
  modo?: "cena" | "recorte";
  /** Foco opcional para object-position em ilustrações "cena" (padrão: "center center") */
  posicao?: string;
  /** Cor de acento sutil em RGB ("r, g, b") para harmonizar moldura, brilho e badge */
  acentoRgb?: string;
  /** Rótulo amigável exibido no seletor de artes prontas */
  rotulo?: string;
  /** Texto alternativo descritivo */
  alt?: string;
}

/**
 * Registre cada arte salva em `public/habilidades/` usando como chave:
 * - o ID estável da habilidade (ex.: "origem:academico", "classe:ataque_especial"), OU
 * - o slug em snake_case sem acentos do nome (ex.: "saber_e_poder", "ataque_especial").
 *
 * Enquanto uma habilidade não estiver registrada aqui, a UI exibe fallback
 * limpo sem disparar 404.
 */
export const ARTES_HABILIDADES: Record<string, ArteHabilidade> = {
  // Habilidade de Combatente. Casa por slug do nome ("Ataque Especial") e por
  // `arteId` escolhido no formulário.
  ataque_especial: {
    imagem: "/habilidades/ataque_especial.jpg",
    modo: "cena",
    posicao: "center 35%",
    acentoRgb: "190, 72, 62",
    rotulo: "Ataque Especial (Combatente)",
    alt: "Mão enfaixada empunhando uma faca de caça serrilhada contra um clarão vermelho e faíscas, num beco de tijolos.",
  },
  // Habilidade de Especialista. Mesma chave do catálogo (`ecletico`), então o
  // card já abre com a arte ao adicionar pela aba.
  ecletico: {
    imagem: "/habilidades/ecletico.jpg",
    modo: "cena",
    posicao: "center 30%",
    acentoRgb: "212, 162, 76",
    rotulo: "Eclético (Especialista)",
    alt: "Mão de luva segurando um canivete multiferramenta aberto sobre uma bolsa de lona com chaves de fenda, soquetes e cabo de força, sob uma lâmpada fraca.",
  },
  // Habilidade de Especialista, recorte com transparência (WebP + alfa): a
  // moldura soma o brilho dourado por baixo, então não precisa de fundo próprio.
  perito: {
    imagem: "/habilidades/perito.webp",
    modo: "recorte",
    acentoRgb: "212, 162, 76",
    rotulo: "Perito (Especialista)",
    alt: "Lupa de bronze com a lente rachada sobre um cortador de vidro e um furador cruzados, com uma faísca dourada presa no aro.",
  },
  // Habilidade de Ocultista. Cena com fundo (pedra rachada + círculo ritual):
  // o corte sobe para 45% para manter o sigilo da palma centrado.
  escolhido_pelo_outro_lado: {
    imagem: "/habilidades/escolhido_pelo_outro_lado.jpg",
    modo: "cena",
    posicao: "center 45%",
    acentoRgb: "138, 108, 214",
    rotulo: "Escolhido pelo Outro Lado (Ocultista)",
    alt: "Mão aberta com um sigilo em brasa na palma, cercada por fumaça e um círculo ritual luminoso desenhado no chão de pedra.",
  },
};

/** Normaliza um texto livre em slug snake_case sem acentos (`Saber é Poder` → `saber_e_poder`). */
export function normalizarSlugHabilidade(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Busca a arte registrada para uma habilidade (ou `null` quando não há). */
export function obterArteHabilidade(habilidade: {
  id?: string;
  arteId?: string;
  nome?: string;
}): ArteHabilidade | null {
  const candidatos = [
    habilidade.arteId,
    habilidade.id,
    habilidade.id ? normalizarSlugHabilidade(habilidade.id) : undefined,
    habilidade.nome ? normalizarSlugHabilidade(habilidade.nome) : undefined,
  ].filter(Boolean) as string[];

  for (const chave of candidatos) {
    if (ARTES_HABILIDADES[chave]) return ARTES_HABILIDADES[chave];
  }
  return null;
}

/** Atalhos do Tailwind aceitos em `posicao`, como em `artesOrigem.ts`. */
const POSICOES_ATALHO: Record<string, string> = {
  "object-center": "center center",
  "object-bottom": "bottom center",
  "object-top": "top center",
  "object-left": "center left",
  "object-right": "center right",
};

/** Converte `posicao` em valor aceito por `object-position` (padrão: centro). */
export function posicaoDaArteHabilidade(posicao?: string | null): string {
  const valor = (posicao ?? "").trim();
  if (valor.length === 0) return "center center";
  return POSICOES_ATALHO[valor] ?? valor;
}

/**
 * Resolve a arte exibida em uma habilidade da ficha, respeitando a escolha do
 * usuário: `arteId` explícito → imagem anexada por ele → manifesto por id/slug.
 */
export function resolverArteHabilidade(habilidade: {
  id?: string;
  nome?: string;
  arteId?: string;
  imagemUrl?: string;
}): ArteHabilidade | null {
  if (habilidade.arteId) {
    const explicita = ARTES_HABILIDADES[habilidade.arteId];
    if (explicita) return explicita;
  }

  const anexada = (habilidade.imagemUrl ?? "").trim();
  if (anexada.length > 0) {
    return {
      imagem: anexada,
      modo: "cena",
      acentoRgb: obterArteHabilidade(habilidade)?.acentoRgb,
      alt: habilidade.nome ? `Imagem de ${habilidade.nome}` : undefined,
    };
  }

  return obterArteHabilidade(habilidade);
}

/** Artes prontas para o seletor do formulário, em ordem alfabética pelo rótulo. */
export function listarArtesHabilidades(): Array<{ chave: string } & ArteHabilidade> {
  return Object.entries(ARTES_HABILIDADES)
    .map(([chave, arte]) => ({ chave, ...arte }))
    .sort((a, b) => (a.rotulo ?? a.chave).localeCompare(b.rotulo ?? b.chave, "pt-BR"));
}
