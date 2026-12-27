/**
 * Descrições oficiais de armas e munições (tabela 3.3 do material do usuário).
 *
 * **Transcrição, não invenção.** Cada texto abaixo é a descrição da arma como
 * ela aparece no material de referência; nada foi acrescentado além de ajuste
 * de espaçamento e da correção de hifenização quebrada pela coluna do PDF
 * (`dis paro` → `disparo`, `cozi nha` → `cozinha`).
 *
 * O catálogo (`catalogoItens.ts`) usa este mapa só para preencher o campo
 * `descricaoOficial`; a `descricao` mecânica continua sendo montada pelas
 * colunas da tabela.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Descrição de leitura de cada arma, pela chave normalizada do nome. */
export const DESCRICOES_ARMAS: Readonly<Record<string, string>> = {
  acha: "Um machado grande e pesado, usado no corte de árvores largas.",
  arco: "Um arco e flecha comum, próprio para tiro ao alvo.",
  "arco composto":
    "Este arco moderno usa materiais de alta tensão e um sistema de roldanas para gerar mais pressão. Ao contrário de outras armas de disparo, permite que você aplique seu valor de Força às rolagens de dano.",
  balestra:
    "Uma besta pesada, capaz de disparos poderosos. Exige uma ação de movimento para ser recarregada a cada disparo.",
  bastao:
    "Um cilindro de madeira maciça. Pode ser um taco de beisebol, um cassetete da polícia, uma tonfa ou apenas uma clava envolta em pregos ou arame farpado. Você pode empunhar um bastão com uma mão (dano 1d6) ou com as duas (dano 1d8).",
  bazuca:
    "Este lança-foguetes foi concebido como uma arma anti-tanques, mas também se mostrou eficaz contra criaturas. A bazuca causa seu dano no alvo atingido e em todos os seres num raio de 3m; esses seres (mas não o alvo atingido diretamente) têm direito a um teste de Reflexos (DT Agi) para reduzir o dano à metade. Você pode disparar o foguete num ponto qualquer em alcance médio, em vez de num ser específico; nesse caso, não precisa rolar ataque e não tem chance de errar (mas também não acerta nenhum ser diretamente). A bazuca exige uma ação de movimento para ser recarregada a cada disparo.",
  besta:
    "Esta arma da antiguidade exige uma ação de movimento para ser recarregada a cada disparo.",
  cajado:
    "Um cabo de madeira ou barra de ferro longos. Inclui o bo usado em artes marciais. É uma arma ágil. Além disso, pode ser usado com Combater com Duas Armas (e poderes similares) para fazer ataques adicionais, como se fosse uma arma de uma mão e uma arma leve.",
  corrente:
    "Um pedaço de corrente grossa pode ser usado como uma arma bastante efetiva. A corrente fornece +2 em testes para desarmar e derrubar.",
  espada:
    "Uma arma medieval, como uma espada longa dos cavaleiros europeus ou uma cimitarra sarracena. Você pode empunhar uma espada com uma mão (dano 1d8) ou com as duas (dano 1d10).",
  espingarda:
    "Arma de fogo longa e com cano liso. A espingarda causa apenas metade do dano em alcance médio ou maior.",
  faca: "Uma lâmina afiada, como uma navalha, uma faca de churrasco ou uma faca militar (facas de cozinha pequenas causam apenas 1d3 pontos de dano). É uma arma ágil e pode ser arremessada.",
  florete:
    "Esta espada de lâmina fina e comprida é usada por esgrimistas. É uma arma ágil.",
  "fuzil de assalto":
    "A arma de fogo padrão da maioria dos exércitos modernos. É uma arma automática.",
  "fuzil de caca":
    "Esta arma de fogo é bastante popular entre fazendeiros, caçadores e atiradores esportistas.",
  "fuzil de precisao":
    "Esta arma de fogo de uso militar é projetada para disparos longos e precisos. Se for veterano em Pontaria e mirar com um fuzil de precisão, você recebe +5 na margem de ameaça de seu ataque.",
  gadanho:
    "Uma ferramenta agrícola, o gadanho é uma versão maior da foice, para uso com as duas mãos. Foi criada para ceifar cereais, mas também pode ceifar vidas.",
  katana:
    "Originária do Japão, esta espada longa e levemente curvada transcendeu os séculos. É uma arma ágil. Se você for veterano em Luta pode usá-la como uma arma de uma mão.",
  lanca:
    "Uma haste de madeira com uma ponta metálica afiada, a lança é uma arma arcaica, mas usada ainda hoje por artistas marciais. Pode ser arremessada.",
  "lanca-chamas":
    "Equipamento militar que esguicha líquido inflamável incandescente. Um lança-chamas atinge todos os seres em uma linha de 1,5m de largura com alcance curto, mas não alcança além disso. Faça um único teste de ataque e compare o resultado com a Defesa de todos os seres na área. Além de sofrer dano, seres atingidos ficam em chamas.",
  machadinha:
    "Ferramenta útil para cortar madeira, muito comum em fazendas e canteiros de obras. Pode ser arremessada.",
  machado:
    "Uma ferramenta importante para lenhadores e bombeiros, um machado pode causar ferimentos terríveis.",
  maca: "Bastão com uma cabeça metálica cheia de protuberâncias.",
  machete:
    "Uma lâmina longa e larga, muito usada como ferramenta para abrir trilhas.",
  marreta:
    "Normalmente usada para demolir paredes, também pode ser usada para demolir pessoas. Use estas estatísticas para outras ferramentas de construção civil, como picaretas.",
  martelo:
    "Esta ferramenta comum pode ser usada como arma na falta de opções melhores.",
  metralhadora:
    "Uma arma de fogo pesada, de uso militar. Para atacar com uma metralhadora, você precisa ter Força 4 ou maior ou gastar uma ação de movimento para apoiá-la em seu tripé ou suporte apropriado; caso contrário, sofre –5 em seus ataques. Uma metralhadora é uma arma automática.",
  montante:
    "Enorme e pesada, esta espada de 1,5m de comprimento foi uma das armas mais poderosas em seu tempo.",
  motosserra:
    "Uma ferramenta capaz de causar ferimentos profundos; sempre que rolar um 6 em um dado de dano com uma motosserra, role um dado de dano adicional. Apesar de potente, esta arma é desajeitada e impõe –2 nos seus testes de ataque. Ligar uma motosserra gasta uma ação de movimento.",
  nunchaku:
    "Dois bastões curtos de madeira ligados por uma corrente. É uma arma ágil.",
  pistola:
    "Uma arma de mão comum entre policiais e militares por ser facilmente recarregável.",
  punhal:
    "Uma faca de lâmina longa e pontiaguda, usada por cultistas em seus rituais. É uma arma ágil.",
  revolver: "A arma de fogo mais comum, e uma das mais confiáveis.",
  submetralhadora:
    "Esta arma de fogo automática pode ser empunhada com apenas uma mão.",
};

/** Descrição de leitura de cada munição, pela chave normalizada do nome. */
export const DESCRICOES_MUNICOES: Readonly<Record<string, string>> = {
  "balas curtas":
    "Munição básica, usada em pistolas, revólveres e submetralhadoras. Um pacote de balas curtas dura duas cenas.",
  "balas longas":
    "Maior e mais potente, esta munição é usada em fuzis e metralhadoras. Um pacote de balas longas dura uma cena.",
  cartuchos:
    "Usados em espingardas, esses cartuchos são carregados com esferas de chumbo. Um pacote de cartuchos dura uma cena.",
  combustivel: "Um tanque de combustível para lança-chamas. Dura uma cena.",
  flechas:
    "Usadas em arcos e bestas, flechas podem ser reaproveitadas após cada combate. Por isso, um pacote de flechas dura uma missão inteira.",
  foguete:
    "Disparado por bazucas. Ao contrário de outras munições, cada foguete dura um único disparo, não uma cena. Para fazer vários ataques, você precisará carregar vários foguetes.",
};

/**
 * Descrições oficiais dos acessórios da tabela 3.8 (transcritas do material).
 *
 * Só os três acessórios têm texto de leitura transcrito até agora; explosivos e
 * itens operacionais continuam sem descrição no material recebido.
 */
export const DESCRICOES_EQUIPAMENTOS: Readonly<Record<string, string>> = {
  "kit de pericia":
    "Um conjunto de ferramentas necessárias para algumas perícias ou usos de perícias. Sem o kit, você sofre –5 no teste. Existe um kit de perícia para cada perícia que exige este item.",
  utensilio:
    "Um item comum que tenha uma utilidade específica, como um canivete, uma lupa, um smartphone ou um notebook. Um utensílio fornece +2 em uma perícia (exceto Luta e Pontaria). Por exemplo, um smartphone pode ser usado para acessar a internet e fornecer bônus em Ciências, enquanto um notebook pode ser preparado para invadir sistemas e fornecer bônus em Tecnologia. Você pode inventar itens menos realistas, como um “detector de mentiras portátil” que fornece +2 em Intuição, mas o mestre tem a palavra final se o utensílio é apropriado ou não. Utensílios sempre ocupam 1 espaço e precisam ser empunhados para que o bônus seja aplicado.",
  vestimenta:
    "Uma peça de vestuário que fornece +2 em uma perícia (exceto Luta ou Pontaria). Por exemplo, um par de botas militares pode fornecer +2 em Atletismo, um terno ou vestido elegante pode fornecer +2 em Diplomacia e um manto com glifos pode fornecer +2 em Ocultismo. Assim como utensílios, o benefício de cada vestimenta deve ser aprovado pelo mestre. Você pode receber os bônus de no máximo duas vestimentas ao mesmo tempo. Vestir ou despir uma vestimenta é uma ação completa.",
};

/** Chave de busca: minúscula, sem acento e com espaço simples. */
function chaveDescricao(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Descrição oficial de uma arma pelo nome, ou `null` quando não há. */
export function descricaoDaArma(nome: string): string | null {
  return DESCRICOES_ARMAS[chaveDescricao(nome)] ?? null;
}

/** Descrição oficial de um equipamento geral pelo nome, ou `null` quando não há. */
export function descricaoDoEquipamento(nome: string): string | null {
  return DESCRICOES_EQUIPAMENTOS[chaveDescricao(nome)] ?? null;
}

/** Descrição oficial de uma munição pelo nome, ou `null` quando não há. */
export function descricaoDaMunicao(nome: string): string | null {
  return DESCRICOES_MUNICOES[chaveDescricao(nome)] ?? null;
}
