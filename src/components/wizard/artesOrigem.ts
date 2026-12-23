/**
 * Manifesto de artes do palco de escolha de Origem.
 *
 * **Por que um registro explícito:** o palco nunca monta caminho "no chute"
 * (`/origens/fundos/${id}.jpg`). Se o arquivo não existisse, o navegador
 * dispararia 404 vermelhos no DevTools a cada troca de origem. Aqui só entra o
 * que existe de fato em `public/origens/`, conferido por teste
 * (`tests/wizard/artesOrigem.test.ts` varre o disco).
 *
 * Como plugar uma origem nova (1 entrada por vez):
 * 1. salve o fundo em `public/origens/fundos/<id>.jpg` (ou `.webp`/`.png`);
 * 2. salve o recorte em `public/origens/personagens/<id>.webp` (PNG/WebP **com
 *    alfa real** — nunca fundo branco sólido: no palco escuro vira um retângulo).
 *    O WebP precisa ser gravado **lossless com `exact`**: por padrão o libwebp
 *    reescreve o RGB dos pixels transparentes com a cor da vizinhança e, em
 *    qualquer visualizador que ignore o alfa, sobra uma caixa clara fantasma
 *    atrás do personagem. Aqui os 26 recortes usam RGB escuro contínuo sob o
 *    alfa (gradiente sem emenda) e ficam byte a byte idênticos no personagem;
 * 3. acrescente uma entrada em `ARTES_ORIGENS` com o `id` do catálogo
 *    (`src/lib/regras/origens.ts`);
 * 4. rode `npm test` — o teste falha se algum caminho do manifesto não existir.
 *
 * Origem sem entrada no manifesto continua funcionando: o palco cai para o
 * fundo atmosférico em CSS (matizado pelo acento) e para a silhueta com
 * iniciais, sem nenhuma requisição de imagem. Com a série fechada, todas as 26
 * origens do catálogo têm entrada — o fallback fica para origens futuras.
 * As entradas ficam em ordem alfabética pelo `id`.
 *
 * Módulo puro: só declaras caminhos, cores e nomes. Nenhum acesso ao DOM.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Artes e ajustes visuais de uma Origem (todos os campos são opcionais). */
export interface ArteOrigem {
  /** Fundo de palco (widescreen). Ausente = fundo só em CSS. */
  fundo?: string;
  /** Recorte do personagem com transparência real. Ausente = silhueta. */
  personagem?: string;
  /**
   * Enquadramento do recorte. Aceita CSS (`"center bottom"`) ou o atalho do
   * Tailwind (`"object-bottom"`), normalizado por `posicaoComoCss`.
   * Padrão do palco: `object-bottom`.
   */
  posicaoPersonagem?: string;
  /** Cor de acento em RGB ("214, 158, 76") para brilho, borda e chips. */
  acentoRgb?: string;
  /** Foco do fundo no enquadramento widescreen (`"center 45%"`). */
  posicaoFundo?: string;
  /**
   * Brilho do fundo (0–1) quando a arte é mais escura ou mais clara que o
   * padrão do palco (0.55). Ausente = padrão. O `blur` e o `saturate` ficam
   * por conta do palco; aqui só se ajusta a luz.
   */
  brilhoFundo?: number;
  /** Texto alternativo descritivo do personagem. */
  altPersonagem?: string;
}

/**
 * Registro das origens com arte. A chave é sempre o `id` do catálogo
 * (snake_case, sem acento) — o mesmo gravado em `progressao.origemId`.
 */
export const ARTES_ORIGENS: Readonly<Record<string, ArteOrigem>> = {
  academico: {
    fundo: "/origens/fundos/academico.jpg",
    personagem: "/origens/personagens/academico.webp",
    posicaoFundo: "center 45%",
    posicaoPersonagem: "bottom center",
    // Âmbar da luminária da mesa no fundo do Acadêmico.
    acentoRgb: "214, 158, 76",
    altPersonagem:
      "Ilustração de um professor de óculos ajeitando os vidros, paletó de tweed surrado e pasta de couro cheia de papéis sob o braço",
  },
  agente_de_saude: {
    fundo: "/origens/fundos/agente_de_saude.jpg",
    personagem: "/origens/personagens/agente_de_saude.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Enfermaria escura: sem levantar a luz, o biombo e o leito somem no preto.
    brilhoFundo: 0.85,
    // Verde-clínico das cortinas e da parede da enfermaria.
    acentoRgb: "124, 190, 178",
    altPersonagem:
      "Ilustração de uma agente de saúde de scrub verde-cirúrgico e colete tático, estetoscópio no pescoço, lanterna e bolsa de atendimento na mão",
  },
  amnesico: {
    fundo: "/origens/fundos/amnesico.jpg",
    personagem: "/origens/personagens/amnesico.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Rua noturna quase toda em sombra: sem subir a luz, o beco e a escada de incêndio somem.
    brilhoFundo: 0.95,
    // Violeta frio da neblina no fim da rua.
    acentoRgb: "150, 136, 196",
    altPersonagem:
      "Ilustração de um jovem de sobretudo puído e moletom, crachá pendurado no pescoço e papéis amassados na mão",
  },
  artista: {
    fundo: "/origens/fundos/artista.jpg",
    personagem: "/origens/personagens/artista.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Camarim de teatro, luz de bastidor: sem subir um pouco, o piano e o biombo somem.
    brilhoFundo: 0.9,
    // Vinho da cortina do palco e da camisa no retrato.
    acentoRgb: "168, 96, 110",
    altPersonagem:
      "Ilustração de um artista de blazer escuro e camisa vinho, caderno de couro e câmera analógica pendurada a tiracolo",
  },
  atleta: {
    fundo: "/origens/fundos/atleta.jpg",
    personagem: "/origens/personagens/atleta.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Ginásio fechado, azul-aço e quase sem luz: 1.0 é o mínimo para a pista e o banco aparecerem.
    brilhoFundo: 1,
    // Azul-aço do concreto das arquibancadas.
    acentoRgb: "118, 150, 172",
    altPersonagem:
      "Ilustração de uma atleta de jaqueta esportiva e mão enfaixada, com garrafa e toalha na bolsa a tiracolo",
  },
  chef: {
    fundo: "/origens/fundos/chef.jpg",
    personagem: "/origens/personagens/chef.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Cozinha industrial em fim de turno: 0.85 mantém o fogão e as prateleiras legíveis.
    brilhoFundo: 0.85,
    // Ocre do avental do retrato e da luz pendurada.
    acentoRgb: "176, 152, 108",
    altPersonagem:
      "Ilustração de um chef de avental gasto e dólmã escuro, concha na mão e vidrinho de tempero na outra",
  },
  criminoso: {
    fundo: "/origens/fundos/criminoso.jpg",
    personagem: "/origens/personagens/criminoso.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Depósito sem janela decente: 0.9 para as prateleiras e o cofre não virarem mancha.
    brilhoFundo: 0.9,
    // Verde-musgo frio do muro e das lonas do depósito.
    acentoRgb: "150, 176, 118",
    altPersonagem:
      "Ilustração de uma ladra de jaqueta de couro e luva sem dedos, bússola na mão e estojo de gazuas no bolso",
  },
  cultista_arrependido: {
    fundo: "/origens/fundos/cultista_arrependido.jpg",
    personagem: "/origens/personagens/cultista_arrependido.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Cripta de pedra com vela: 1.0 para os arcos e a janela não virarem borrão.
    brilhoFundo: 1,
    // Roxo profundo do Outro Lado, irmão do violeta pálido do Amnésico.
    acentoRgb: "126, 96, 170",
    altPersonagem:
      "Ilustração de uma ex-cultista de casaco de campo e xale vinho, cruz no peito, livro encadernado e terço na mão",
  },
  desgarrado: {
    fundo: "/origens/fundos/desgarrado.jpg",
    personagem: "/origens/personagens/desgarrado.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Viaduto em fim de tarde: 0.9 para o abrigo de lona e a fogueira aparecerem.
    brilhoFundo: 0.9,
    // Brasa do tonel aceso debaixo do viaduto.
    acentoRgb: "194, 122, 74",
    altPersonagem:
      "Ilustração de um homem de gorro e casaco de campo remendado, lamparina de querosene na mão e caneca pendurada no peito",
  },
  engenheiro: {
    fundo: "/origens/fundos/engenheiro.jpg",
    personagem: "/origens/personagens/engenheiro.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Oficina bem iluminada na bancada e escura nas bordas: 0.85 equilibra.
    brilhoFundo: 0.85,
    // Azul de planta baixa, o rolo de projeto sobre a bancada.
    acentoRgb: "96, 124, 190",
    altPersonagem:
      "Ilustração de uma engenheira de óculos de proteção na testa e avental de couro, chave de fenda na mão e um dispositivo paranormal na outra",
  },
  executivo: {
    fundo: "/origens/fundos/executivo.jpg",
    personagem: "/origens/personagens/executivo.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Escritório noturno já desenhado no escuro: a vidraça, os arquivos e a
    // mesa somem abaixo de 1. Primeira origem da série acima de 1 — 1.25 é o
    // ponto onde a sala volta a ter contorno sem estourar o abajur.
    brilhoFundo: 1.25,
    // Oxblood da gravata do retrato: o único vermelho fechado da série (o
    // vinho do Artista é rosado, a brasa do Desgarrado é laranja).
    acentoRgb: "158, 72, 76",
    altPersonagem:
      "Ilustração de um executivo de óculos ajeitando a gravata vinho, terno cinza escuro e pasta de papelão cheia de documentos sob o braço",
  },
  investigador: {
    fundo: "/origens/fundos/investigador.jpg",
    personagem: "/origens/personagens/investigador.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Delegacia de porão com abajur de mesa: a luz morre fora do círculo da
    // lâmpada. 1.05 é onde o mural de cortiça com as fotos aparece.
    brilhoFundo: 1.05,
    // Azul de luva de nitrila e da chuva na vidraça — petróleo, mais escuro
    // que o aço do Atleta e mais frio que o índigo do Engenheiro.
    acentoRgb: "86, 130, 148",
    altPersonagem:
      "Ilustração de uma investigadora de trancas com sobretudo cáqui e luvas de nitrila, saco de evidências na mão e lanterna na outra",
  },
  lutador: {
    fundo: "/origens/fundos/lutador.jpg",
    personagem: "/origens/personagens/lutador.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Ginásio de porão: o ringue, os sacos e o balde só aparecem com a luz
    // levada acima do neutro — 1.1, sem lavar o cimento frio.
    brilhoFundo: 1.1,
    // Couro das luvas penduradas no ombro: vermelho de sangue, mais claro e
    // mais saturado que o oxblood do Executivo.
    acentoRgb: "180, 78, 72",
    altPersonagem:
      "Ilustração de um lutador de colete jeans sem mangas e mãos enfaixadas, luvas de boxe penduradas no ombro e um curativo no rosto",
  },
  magnata: {
    fundo: "/origens/fundos/magnata.jpg",
    personagem: "/origens/personagens/magnata.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Salão de madeira escura com abajur e lareira: a arte é desenhada no
    // escuro (luma 54). 1.3 é onde a redoma com o d20, os quadros e a lareira
    // aparecem sem apagar a penumbra de mansão antiga.
    brilhoFundo: 1.3,
    // Champanhe das molduras douradas, do relógio e da calota do abajur — o
    // único tom claro da série, contra o âmbar alaranjado do Acadêmico.
    acentoRgb: "226, 198, 146",
    altPersonagem:
      "Ilustração de uma magnata de cabelo grisalho preso e colete vinho sob casaco longo cinza, luvas e chaves na mão, bolsa de couro a tiracolo",
  },
  mercenario: {
    fundo: "/origens/fundos/mercenario.jpg",
    personagem: "/origens/personagens/mercenario.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Garagem-depósito com lâmpada industrial e chuva no portão: 1.1 é onde o
    // painel de ferramentas, os engradados e a bancada aparecem.
    brilhoFundo: 1.1,
    // Verde-oliva do colete tático e dos engradados — mais escuro e mais sujo
    // que o verde-musgo do Criminoso.
    acentoRgb: "124, 132, 86",
    altPersonagem:
      "Ilustração de um mercenário de barba e colete tático oliva, fuzil atravessado no peito e rádio no ombro",
  },
  militar: {
    fundo: "/origens/fundos/militar.jpg",
    personagem: "/origens/personagens/militar.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Estande de tiro interno com lâmpadas frias: 1.0 mantém o reflexo da
    // vidraça e a mesa de mapas legíveis sem lavar o cimento claro.
    brilhoFundo: 1,
    // Luz fria dos tubos fluorescentes do estande — o tom claro e gélido da
    // série, oposto ao champanhe quente da Magnata.
    acentoRgb: "176, 200, 190",
    altPersonagem:
      "Ilustração de uma militar de farda verde-oliva e protetor auricular no pescoço, fuzil com luneta apoiado no ombro e luva tática",
  },
  operario: {
    fundo: "/origens/fundos/operario.jpg",
    personagem: "/origens/personagens/operario.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Obra parada: 1.05 é o mínimo para a parede de tijolo, o buraco no muro e
    // os sacos de cimento saírem da sombra.
    brilhoFundo: 1.05,
    // Amarelo de capacete de obra — mais limpo e mais frio que o âmbar
    // alaranjado do Acadêmico.
    acentoRgb: "220, 186, 62",
    altPersonagem:
      "Ilustração de um operário de bigode e camisa azul de trabalho, marreta apoiada no ombro, máscara de poeira no peito e capacete amarelo na mão",
  },
  policial: {
    fundo: "/origens/fundos/policial.jpg",
    personagem: "/origens/personagens/policial.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Garagem da delegacia com o carro na chuva: 1.05 para a mesa, o mural e a
    // viatura do lado de fora não virarem silhueta.
    brilhoFundo: 1.05,
    // Vermelho do giroflex na chuva — o único vermelho puro da série, contra o
    // tijolo do Lutador e o oxblood do Executivo.
    acentoRgb: "206, 70, 64",
    altPersonagem:
      "Ilustração de uma policial de farda azul-escura e colete balístico, lanterna erguida em uma mão e pistola na outra, rádio no ombro",
  },
  religioso: {
    fundo: "/origens/fundos/religioso.jpg",
    personagem: "/origens/personagens/religioso.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Capela de pedra com vela e lampadário: 1.05 é onde o altar, o cibório e
    // o confessionário aparecem sem perder a penumbra.
    brilhoFundo: 1.05,
    // Prata da luz da lua entrando pela janela gótica — o único tom frio
    // claro-lavanda da série, já que todos os ouros estão ocupados.
    acentoRgb: "156, 164, 190",
    altPersonagem:
      "Ilustração de um religioso de barba grisalha e colarinho clerical, cruz no peito, terço entre os dedos e livro encadernado sob o braço",
  },
  servidor_publico: {
    fundo: "/origens/fundos/servidor_publico.jpg",
    personagem: "/origens/personagens/servidor_publico.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Repartição vazia sob luz fria: a arte mais clara da série (luma 80), que
    // pede 0.9 para não lavar a parede descascada.
    brilhoFundo: 0.9,
    // Verde da cúpula da luminária de balcão — mais saturado que o verde-musgo
    // do Criminoso e sem o amarelo do oliva do Mercenário.
    acentoRgb: "112, 160, 88",
    altPersonagem:
      "Ilustração de uma servidora pública de óculos e blazer cinza, crachá no pescoço, molho de chaves na mão e pasta de documentos sob o braço",
  },
  teorico_da_conspiracao: {
    fundo: "/origens/fundos/teorico_da_conspiracao.jpg",
    personagem: "/origens/personagens/teorico_da_conspiracao.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Porão com uma única lâmpada: 1.05 é onde a parede de recortes, o barbante
    // vermelho e as prateleiras de caixas aparecem.
    brilhoFundo: 1.05,
    // Verde-acinzentado do radar no monitor de tubo — mais apagado e mais cinza
    // que o teal de enfermaria do Agente de Saúde.
    acentoRgb: "133, 168, 162",
    altPersonagem:
      "Ilustração de um teórico da conspiração de jaqueta de campo surrada, medidor de campo eletromagnético na mão e caderno cheio de marcadores sob o braço",
  },
  ti: {
    fundo: "/origens/fundos/ti.jpg",
    personagem: "/origens/personagens/ti.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Sala de servidores quase apagada: 1.05 é onde os racks, os três monitores
    // e a mesa aparecem.
    brilhoFundo: 1.05,
    // Azul de tela acesa no escuro — o único azul-céu saturado da série, entre
    // o índigo do Engenheiro e o teal do Agente de Saúde.
    acentoRgb: "106, 176, 200",
    altPersonagem:
      "Ilustração de um técnico de TI de moletom e óculos, fones no pescoço, pendrive com cabo na mão e notebook aberto sob o braço",
  },
  trabalhador_rural: {
    fundo: "/origens/fundos/trabalhador_rural.jpg",
    personagem: "/origens/personagens/trabalhador_rural.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Noite no campo: a varanda e o lampião só aparecem em 1.2. Fica entre a
    // Magnata (1.3) e as outras cenas noturnas (1.05).
    brilhoFundo: 1.2,
    // Laranja da fogueira — saturado como o ouro do Operário não é, e mais
    // quente que o ferrugem do Desgarrado.
    acentoRgb: "214, 132, 52",
    altPersonagem:
      "Ilustração de uma trabalhadora rural de chapéu de aba e camisa xadrez, lampião aceso na mão, corda no ombro, faca na cintura e luva pendurada no bolso",
  },
  trambiqueiro: {
    fundo: "/origens/fundos/trambiqueiro.jpg",
    personagem: "/origens/personagens/trambiqueiro.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Salão de jogos com uma única lâmpada pendente: 1.15 é onde as mesas de
    // feltro, a cortina e o balcão saem do breu.
    brilhoFundo: 1.15,
    // Verde de feltro — o único esmeralda da série, ao lado do verde-lima do
    // Servidor e do oliva encardido do Mercenário.
    acentoRgb: "74, 138, 88",
    altPersonagem:
      "Ilustração de um trambiqueiro de terno cinza e colete vinho, baralho aberto em leque na mão e moeda de ouro entre os dedos",
  },
  universitario: {
    fundo: "/origens/fundos/universitario.jpg",
    personagem: "/origens/personagens/universitario.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Biblioteca alta e sem luz no teto: 1.15 é onde as estantes, a mesa do
    // lampião e os arcos aparecem.
    brilhoFundo: 1.15,
    // Marrom do tomo de couro debaixo do braço — a família que faltava na série,
    // longe do tan do Chef e do ferrugem do Desgarrado.
    acentoRgb: "112, 78, 58",
    altPersonagem:
      "Ilustração de uma universitária de jaqueta jeans, lápis erguido em uma mão e caderno de argolas mais um tomo de couro sob o braço, bolsa a tiracolo",
  },
  vitima: {
    fundo: "/origens/fundos/vitima.jpg",
    personagem: "/origens/personagens/vitima.webp",
    posicaoFundo: "center 50%",
    posicaoPersonagem: "bottom center",
    // Quarto abandonado com uma luminária fraca: 1.15 é onde o espelho
    // quebrado, a cama e a corda no chão aparecem.
    brilhoFundo: 1.15,
    // Prata gélida do espelho rachado — o único cinza neutro da série, sem o
    // lilás do Religioso nem o verde-cinza do Teórico.
    acentoRgb: "150, 158, 166",
    altPersonagem:
      "Ilustração de um sobrevivente de jaqueta de campo, lanterna acesa numa mão, bússola pendurada no peito, atadura no punho e mochila nas costas",
  },
};

/**
 * Acentos de reserva (RGB) para origens sem arte declarada.
 * A escolha é determinística pelo id: a mesma origem sempre pega o mesmo tom.
 */
const ACENTOS_RESERVA = [
  "168, 140, 220", // violeta
  "96, 206, 220", // ciano
  "220, 96, 104", // sangue
  "226, 190, 96", // conhecimento
  "104, 210, 150", // perícia
  "176, 196, 214", // medo
] as const;

/** Hash estável (djb2) — só para sortear o acento de reserva. */
function hashDoId(id: string): number {
  let hash = 5381;
  for (let indice = 0; indice < id.length; indice += 1) {
    hash = ((hash << 5) + hash + id.charCodeAt(indice)) >>> 0;
  }
  return hash;
}

/**
 * Artes de uma Origem, ou `null` quando ela ainda não tem nenhuma.
 *
 * `null` é o sinal para o palco **não** pedir imagem alguma (zero 404).
 */
export function obterArteOrigem(origemId: string | null | undefined): ArteOrigem | null {
  if (typeof origemId !== "string") return null;
  const chave = origemId.trim();
  if (chave.length === 0) return null;
  return ARTES_ORIGENS[chave] ?? null;
}

/** `true` quando a origem tem pelo menos uma arte registrada. */
export function temArteOrigem(origemId: string | null | undefined): boolean {
  return obterArteOrigem(origemId) !== null;
}

/**
 * Acento RGB da origem: o do manifesto quando existe, senão um tom estável
 * derivado do id. Usado em gradientes, brilho e bordas.
 */
export function acentoRgbDaOrigem(origemId: string | null | undefined): string {
  const doManifesto = obterArteOrigem(origemId)?.acentoRgb;
  if (doManifesto && doManifesto.trim().length > 0) return doManifesto.trim();

  const chave = typeof origemId === "string" && origemId.trim().length > 0 ? origemId.trim() : "origem";
  return ACENTOS_RESERVA[hashDoId(chave) % ACENTOS_RESERVA.length];
}

/** Atalhos do Tailwind para `object-position` (aceitos em `posicaoPersonagem`). */
const POSICOES_TAILWIND: Readonly<Record<string, string>> = {
  "object-bottom": "bottom center",
  "object-center": "center center",
  "object-left": "left center",
  "object-left-bottom": "left bottom",
  "object-left-top": "left top",
  "object-right": "right center",
  "object-right-bottom": "right bottom",
  "object-right-top": "right top",
  "object-top": "top center",
};

/**
 * Normaliza a posição da arte para CSS (`object-position`).
 *
 * Aceita o atalho do Tailwind (`"object-bottom"` → `"bottom center"`) e passa
 * adiante qualquer valor de CSS (`"center 45%"`, `"50% 80%"`). Valor vazio ou
 * inválido devolve `undefined` para a classe padrão do palco valer.
 */
export function posicaoComoCss(posicao?: string | null): string | undefined {
  if (typeof posicao !== "string") return undefined;
  const valor = posicao.trim();
  if (valor.length === 0) return undefined;
  return POSICOES_TAILWIND[valor] ?? valor;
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
