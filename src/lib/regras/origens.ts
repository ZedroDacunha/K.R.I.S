/**
 * Catálogo das 26 Origens da base da 1ª edição (`edicaoId: "op-1e"`).
 *
 * Os dados estruturais (faixa de 2d20, página, perícias, nome do poder) e as
 * `descricaoCurta` são escritos com palavras próprias. As `descricaoLonga`
 * podem reproduzir o texto do material de referência: uso pessoal, entre
 * amigos, sem distribuição do material — ver `docs/` antes de publicar.
 *
 * Contrato com o resto do app:
 * - `id` é o valor gravado em `ficha.progressao.origemId` (slug em snake_case,
 *   sem acento). Campo livre: qualquer outra string (homebrew, `"personalizada"`
 *   ou vazio) simplesmente **não** aplica bônus automático e não gera erro.
 * - as 2 perícias treinadas e o poder viram dados da ficha no Wizard;
 * - `modificadoresAutomaticos` é a única fonte dos bônus numéricos lidos pelo
 *   motor (`src/lib/regras/vitais.ts`, `defesa.ts` e `motor.ts`).
 *
 * Módulo puro: sem IO, React, Dexie ou Supabase.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveAtributo } from "@/lib/dados/atributos";
import type { ChavePericia } from "@/lib/dados/pericias";
import { rngCriptografico } from "@/lib/regras/rng";
import type { GeradorAleatorio } from "@/lib/regras/rng";
import type { Habilidade } from "@/schemas/ficha";

/** Frequência de uso declarada por um poder de Origem. */
export type FrequenciaPoder = "livre" | "turno" | "cena" | "sessao" | "missao" | "interludio";

/** Como o poder se comporta na mesa (usado só para rótulo na interface). */
export type TagAutomacaoPoder = "auto" | "combate" | "ativavel" | "narrativa";

/** Poder/habilidade que acompanha uma Origem. */
export interface PoderOrigem {
  nome: string;
  /** Uma frase, clean-room, descrevendo o efeito. */
  descricaoCurta: string;
  /** Custo em PE; ausente = sem custo. */
  custoPe?: number;
  frequencia?: FrequenciaPoder;
  /** Fórmula auxiliar em notação do motor (ex.: `"1d4"`, `"1d6"`). */
  formulaAuxiliar?: string;
  /** Atributo somado à rolagem auxiliar (ex.: `"pre"` na cura do Religioso). */
  somaAtributoNaRolagem?: ChaveAtributo;
  tagAutomacao?: TagAutomacaoPoder;
}

/** Rolagem auxiliar pronta para o motor de dados. */
export interface RolagemAuxiliarOrigem {
  /** Fórmula sem atributo (`"1d4"`, `"1d6"`). */
  formula: string;
  /** Atributo a somar como valor fixo (`PRE`, por exemplo), se houver. */
  atributo?: ChaveAtributo;
  /** Nome do poder, para o título do histórico. */
  rotulo: string;
}

/**
 * Bônus numéricos aplicados pelo motor de cálculo.
 *
 * Nenhum deles é recalculado na UI: `calcularVitaisMaximos`,
 * `calcularResumoDerivados` e `recalcularFicha` leem daqui.
 */
export interface ModificadoresAutomaticosOrigem {
  /** Soma `passo` ao PV máximo (Desgarrado). */
  pvPorPasso?: boolean;
  /** Soma `passo` à Sanidade máxima (Vítima). */
  sanidadePorPasso?: boolean;
  /** Subtrai `floor(sanidadeInicialClasse / 2)` da Sanidade máxima (Cultista). */
  sanidadeMetadeInicial?: boolean;
  /** Soma `1 + floor((passo - 1) / 2)` ao PE máximo (Universitário). */
  pePorPassoUniversitario?: boolean;
  /** Soma N ao limite de PE por turno **exibido** (não entra na DT de Rituais). */
  limitePePorTurnoExtra?: number;
  /** Soma N à Defesa (Policial). */
  defesaExtra?: number;
  /** Expõe `resistenciaMental = max(0, INT)` (Teórico da Conspiração). */
  resistenciaMentalPorIntelecto?: boolean;
}

/**
 * Definição completa de uma Origem pronta.
 *
 * As artes do palco **não** ficam aqui: elas vivem no manifesto
 * `src/components/wizard/artesOrigem.ts`, indexado pelo `id`, para o domínio
 * seguir puro (regras) e o palco nunca requisitar caminho inexistente.
 */
export interface DefinicaoOrigem {
  /** Slug em snake_case, sem acento (chave estável em `progressao.origemId`). */
  id: string;
  /** Nome exibido, em PT-BR. */
  nome: string;
  /** Faixa de resultado em 2d20, inclusiva nas duas pontas. */
  faixa2d20: readonly [number, number];
  /** Referência de página do material do usuário. */
  referenciaPagina: string;
  /** Uma linha de sabor, escrita com palavras próprias. */
  descricaoCurta: string;
  /**
   * Histórico do arquétipo em 2 a 4 frases, exibido no palco: quem a pessoa era,
   * como o paranormal cruzou o caminho dela e por que a Ordem a chamou.
   *
   * Pode reproduzir o texto do material de referência (uso pessoal). A mecânica
   * fica **fora** daqui: perícias e poder já são renderizados em separado, então
   * não repita "Perícias treinadas" nem a descrição do poder neste campo.
   * Ausente = o palco usa a `descricaoCurta`.
   */
  descricaoLonga?: string;
  /** As 2 perícias treinadas (`[]` quando a escolha é manual). */
  pericias: readonly ChavePericia[];
  /** Especialização embutida na perícia (ex.: Profissão do Chef = Cozinheiro). */
  detalhePericias?: Readonly<Partial<Record<ChavePericia, string>>>;
  /** `true` quando o jogador escolhe as 2 perícias livremente (Amnésico). */
  escolhaLivrePericias: boolean;
  poder: PoderOrigem;
  /** Bônus puros lidos pelo motor; ausente = nenhum. */
  modificadoresAutomaticos?: ModificadoresAutomaticosOrigem;
}

/** Id reservado para origem criada pelo próprio jogador. */
export const ID_ORIGEM_PERSONALIZADA = "personalizada";

/** Prefixo dos ids de habilidade gerados a partir de uma Origem pronta. */
export const PREFIXO_HABILIDADE_ORIGEM = "origem:";

/** Catálogo completo, na ordem da tabela de 2d20. */
export const ORIGENS_OP_1E: readonly DefinicaoOrigem[] = [
  {
    id: "academico",
    nome: "Acadêmico",
    faixa2d20: [2, 8],
    referenciaPagina: "p. 16",
    descricaoCurta: "Viveu entre papers, bibliotecas e bancas — e aprendeu a duvidar de tudo.",
    descricaoLonga:
      "Você era um pesquisador ou professor universitário. De forma proposital ou não, seus estudos tocaram em assuntos misteriosos e chamaram a atenção da Ordo Realitas.",
    pericias: ["ciencias", "investigacao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Saber é Poder",
      descricaoCurta: "Gasta 2 PE para somar +5 em um teste de Intelecto.",
      custoPe: 2,
      frequencia: "livre",
      formulaAuxiliar: "+5",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "agente_de_saude",
    nome: "Agente de Saúde",
    faixa2d20: [9, 10],
    referenciaPagina: "p. 16",
    descricaoCurta: "Corredor de hospital, plantão duplo e mãos firmes no pior momento.",
    descricaoLonga:
      "Você era um profissional da saúde, como um enfermeiro, farmacêutico, médico, psicólogo ou socorrista, treinado no atendimento e cuidado de pessoas. Você pode ter sido surpreendido por um evento paranormal durante o trabalho ou mesmo cuidado de um agente da Ordem em uma emergência, que ficou surpreso com o quão bem você lidou com a situação.",
    pericias: ["intuicao", "medicina"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Técnica Medicinal",
      descricaoCurta: "Some o Intelecto ao total de PV curados por você.",
      frequencia: "livre",
      tagAutomacao: "auto",
    },
  },
  {
    id: "amnesico",
    nome: "Amnésico",
    faixa2d20: [11, 11],
    referenciaPagina: "p. 16",
    descricaoCurta: "Acordou sem passado e com duas habilidades que ninguém explica.",
    descricaoLonga:
      "Você perdeu a maior parte da memória. Sabe apenas o próprio nome, ou nem isso. Sua amnésia pode ser resultado de um trauma paranormal ou mesmo de um ritual. Talvez você tenha sido vítima de cultistas? Talvez você tenha sido um cultista? Seja como for, hoje a Ordem é a única família que conhece. Quem sabe, cumprindo missões, você descubra algo sobre seu passado.",
    pericias: [],
    escolhaLivrePericias: true,
    poder: {
      nome: "Vislumbres do Passado",
      descricaoCurta: "Uma vez por sessão: teste de Intelecto DT 10 para 1d4 PE temporário e uma pista.",
      frequencia: "sessao",
      formulaAuxiliar: "1d4",
      tagAutomacao: "narrativa",
    },
  },
  {
    id: "artista",
    nome: "Artista",
    faixa2d20: [12, 13],
    referenciaPagina: "p. 17",
    descricaoCurta: "Transforma o que viu em obra — e a obra em reputação.",
    descricaoLonga:
      "Você era um ator, músico, escritor, dançarino, influenciador… Seu trabalho pode ter sido inspirado por uma experiência paranormal do passado e o que o público acha que é pura criatividade, a Ordem sabe que tem um lado mais sombrio.",
    pericias: ["artes", "enganacao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Magnum Opus",
      descricaoCurta: "Uma vez por missão: +5 em Presença contra quem reconhece a sua obra.",
      frequencia: "missao",
      formulaAuxiliar: "+5",
      tagAutomacao: "narrativa",
    },
  },
  {
    id: "atleta",
    nome: "Atleta",
    faixa2d20: [14, 15],
    referenciaPagina: "p. 17",
    descricaoCurta: "Treinou o corpo até ele obedecer antes da cabeça pensar.",
    descricaoLonga:
      "Você competia em um esporte individual ou coletivo, como natação ou futebol. Seu desempenho pode ser fruto de uma influência paranormal que nem mesmo você conhecia ou você pode ter se envolvido em algum evento relacionado ao Outro Lado em uma de suas competições.",
    pericias: ["acrobacia", "atletismo"],
    escolhaLivrePericias: false,
    poder: {
      nome: "110%",
      descricaoCurta: "Gasta 2 PE para +5 em perícia de Força ou Agilidade (exceto Luta e Pontaria).",
      custoPe: 2,
      frequencia: "livre",
      formulaAuxiliar: "+5",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "chef",
    nome: "Chef",
    faixa2d20: [16, 16],
    referenciaPagina: "p. 17",
    descricaoCurta: "Sabe que moral também se cozinha — e que ninguém esquece uma boa refeição.",
    descricaoLonga:
      "Você é um cozinheiro amador ou profissional. Talvez trabalhasse em um restaurante, talvez simplesmente gostasse de cozinhar para a família e amigos. Como sua comida fez com que você se envolvesse com o paranormal? Ninguém sabe. Mas os outros agentes adoram quando você vai para a missão!",
    pericias: ["fortitude", "profissao"],
    detalhePericias: { profissao: "Cozinheiro" },
    escolhaLivrePericias: false,
    poder: {
      nome: "Ingrediente Secreto",
      descricaoCurta: "No interlúdio, a refeição concede o benefício de dois pratos e acumula.",
      frequencia: "interludio",
      tagAutomacao: "narrativa",
    },
  },
  {
    id: "criminoso",
    nome: "Criminoso",
    faixa2d20: [17, 17],
    referenciaPagina: "p. 17–18",
    descricaoCurta: "Conhece o valor de uma porta destrancada e o custo de ser visto.",
    descricaoLonga:
      "Você vivia uma vida fora da lei, seja como mero batedor de carteiras, seja como membro de uma facção criminosa. Em algum momento, você se envolveu em um assunto da Ordem — talvez tenha roubado um item amaldiçoado? A organização, por sua vez, achou melhor recrutar seus talentos do que ter você como um estorvo.",
    pericias: ["crime", "furtividade"],
    escolhaLivrePericias: false,
    poder: {
      nome: "O Crime Compensa",
      descricaoCurta: "Mantém um item da missão anterior sem ele contar no limite de patente.",
      frequencia: "missao",
      tagAutomacao: "narrativa",
    },
  },
  {
    id: "cultista_arrependido",
    nome: "Cultista Arrependido",
    faixa2d20: [18, 18],
    referenciaPagina: "p. 18",
    descricaoCurta: "Saiu do círculo levando um pedaço do Outro Lado na memória.",
    descricaoLonga:
      "Você fez parte de um culto paranormal. Talvez fossem ignorantes iludidos, que acreditavam estar contatando entidades benevolentes. Talvez soubessem exatamente o que estavam fazendo. Seja como for, algo abriu seus olhos e agora você luta pelo lado certo — embora carregue para sempre traços de sua vida pregressa. Outros membros da Ordem podem desconfiar de sua conversão e você sabe que precisará se esforçar para conquistar a confiança de todos.",
    pericias: ["ocultismo", "religiao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Traços do Outro Lado",
      descricaoCurta: "Um poder paranormal extra à escolha; entra em jogo com metade da Sanidade inicial da classe.",
      frequencia: "livre",
      tagAutomacao: "auto",
    },
    modificadoresAutomaticos: { sanidadeMetadeInicial: true },
  },
  {
    id: "desgarrado",
    nome: "Desgarrado",
    faixa2d20: [19, 19],
    referenciaPagina: "p. 18",
    descricaoCurta: "Cresceu longe de qualquer conforto e aprendeu a aguentar calado.",
    descricaoLonga:
      "Você não vivia de acordo com as normas da sociedade. Podia ser um eremita, uma pessoa em situação de rua ou simplesmente alguém que descobriu o paranormal e abandonou sua rotina — sabendo o quão frágil era a existência humana, não conseguia simplesmente continuar indo para o trabalho todo dia. De qualquer forma, a vida sem os confortos modernos o deixou mais forte.",
    pericias: ["fortitude", "sobrevivencia"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Calejado",
      descricaoCurta: "Soma +1 PV por cada 5% de NEX (o passo) ao máximo de PV.",
      frequencia: "livre",
      tagAutomacao: "auto",
    },
    modificadoresAutomaticos: { pvPorPasso: true },
  },
  {
    id: "engenheiro",
    nome: "Engenheiro",
    faixa2d20: [20, 20],
    referenciaPagina: "p. 18",
    descricaoCurta: "Resolve problema com o que tem na mão — e sabe exatamente o que tem.",
    descricaoLonga:
      "Enquanto os acadêmicos estão preocupados com teorias, você coloca a mão na massa, seja como engenheiro profissional, seja como inventor de garagem. Provavelmente você criou algum dispositivo paranormal que chamou a atenção da Ordem.",
    pericias: ["profissao", "tecnologia"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Ferramenta Favorita",
      descricaoCurta: "Um item escolhido (exceto arma) conta uma categoria de carga abaixo.",
      frequencia: "livre",
      tagAutomacao: "narrativa",
    },
  },
  {
    id: "executivo",
    nome: "Executivo",
    faixa2d20: [21, 21],
    referenciaPagina: "p. 18",
    descricaoCurta: "Fechou contratos piores que monstros e nunca perdeu o tom de voz.",
    descricaoLonga:
      "Você possuía um trabalho de escritório em uma grande empresa, banco ou corporação. Era um administrador, advogado, contador ou de qualquer outra profissão que lida com papelada e burocracia. Sua vida era bastante normal, até que você descobriu algo que não devia. Talvez o sucesso da empresa residisse em um ritual? Talvez toda a corporação fosse fachada para um culto e o presidente, um líder cultista envolvido com entidades paranormais? Após essa descoberta, você foi recrutado pela Ordem e trocou seu trabalho de escritório por missões de campo — hoje, sua vida é tudo, menos normal.",
    pericias: ["diplomacia", "profissao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Processo Otimizado",
      descricaoCurta: "Gasta 2 PE para +5 em teste estendido ou em revisão de documentos.",
      custoPe: 2,
      frequencia: "livre",
      formulaAuxiliar: "+5",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "investigador",
    nome: "Investigador",
    faixa2d20: [22, 23],
    referenciaPagina: "p. 19",
    descricaoCurta: "Aprendeu que detalhe pequeno é onde a história sempre racha.",
    descricaoLonga:
      "Você era um investigador do governo, como um perito forense ou policial federal, ou privado, como um detetive particular. Pode ter tido contato com o paranormal em algum caso ou ter sido recrutado pela Ordem por suas habilidades de resolução de mistérios.",
    pericias: ["investigacao", "percepcao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Faro para Pistas",
      descricaoCurta: "Uma vez por cena, gasta 1 PE para +5 ao procurar pistas.",
      custoPe: 1,
      frequencia: "cena",
      formulaAuxiliar: "+5",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "lutador",
    nome: "Lutador",
    faixa2d20: [24, 24],
    referenciaPagina: "p. 19",
    descricaoCurta: "Passou tempo suficiente apanhando para saber onde dói mais.",
    descricaoLonga:
      "Você pratica uma arte marcial ou esporte de luta, ou cresceu em um bairro perigoso onde aprendeu briga de rua. Já quebrou muitos ossos, tanto seus quanto dos outros. Pode ter conhecido a Ordem após um torneio secreto envolvendo entidades do Outro Lado ou ter sido recrutado pela sua capacidade de luta.",
    pericias: ["luta", "reflexos"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Mão Pesada",
      descricaoCurta: "Soma +2 de dano em ataques corpo a corpo.",
      frequencia: "livre",
      formulaAuxiliar: "+2",
      tagAutomacao: "combate",
    },
  },
  {
    id: "magnata",
    nome: "Magnata",
    faixa2d20: [25, 25],
    referenciaPagina: "p. 19",
    descricaoCurta: "Compra o silêncio e a pressa de quem precisa — quase sempre com desconto.",
    descricaoLonga:
      "Você possui muito dinheiro ou patrimônio. Pode ser o herdeiro de uma família antiga ligada ao oculto, ter criado e vendido uma empresa e decidido usar sua riqueza para uma causa maior, ou ter ganho uma loteria após inadvertidamente escolher números amaldiçoados que formavam um ritual.",
    pericias: ["diplomacia", "pilotagem"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Patrocinador da Ordem",
      descricaoCurta: "Seu limite de crédito fica sempre uma categoria acima do atual.",
      frequencia: "livre",
      formulaAuxiliar: "+1",
      tagAutomacao: "auto",
    },
  },
  {
    id: "mercenario",
    nome: "Mercenário",
    faixa2d20: [26, 26],
    referenciaPagina: "p. 20",
    descricaoCurta: "Já entrou em fogo cruzado por dinheiro e saiu por instinto.",
    descricaoLonga:
      "Você é um soldado de aluguel, que trabalha sozinho ou como parte de alguma organização que vende serviços militares. Escoltas e assassinatos fizeram parte de sua rotina por tempo o suficiente para você se envolver em alguma situação com o paranormal.",
    pericias: ["iniciativa", "intimidacao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Posição de Combate",
      descricaoCurta: "No primeiro turno de uma cena de ação, gasta 2 PE para uma ação de movimento extra.",
      custoPe: 2,
      frequencia: "cena",
      tagAutomacao: "combate",
    },
  },
  {
    id: "militar",
    nome: "Militar",
    faixa2d20: [27, 27],
    referenciaPagina: "p. 20",
    descricaoCurta: "Disciplina, cadência de tiro e a certeza de que piorar é possível.",
    descricaoLonga:
      "Você serviu em uma força militar, como o exército ou a marinha. Passou muito tempo treinando com armas de fogo, até se tornar um perito no uso delas. Acostumado a obedecer ordens e partir em missões, está em casa na Ordo Realitas. O inimigo é diferente, mas um tiro bem dado continua resolvendo o problema.",
    pericias: ["pontaria", "tatica"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Para Bellum",
      descricaoCurta: "Soma +2 de dano com armas de fogo.",
      frequencia: "livre",
      formulaAuxiliar: "+2",
      tagAutomacao: "combate",
    },
  },
  {
    id: "operario",
    nome: "Operário",
    faixa2d20: [28, 28],
    referenciaPagina: "p. 20",
    descricaoCurta: "Conhece o peso das ferramentas e o barulho certo de cada máquina.",
    descricaoLonga:
      "Pedreiro, industriário, operador de máquinas em uma fábrica… Você passou uma parte de sua vida em um emprego braçal, desempenhando atividades práticas que lhe deram uma visão pragmática do mundo. Sua rotina mundana, entretanto, foi confrontada de alguma forma pelo paranormal, e você não consegue mais esquecer tudo que viu sobre os mistérios do mundo.",
    pericias: ["fortitude", "profissao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Ferramenta de Trabalho",
      descricaoCurta: "Uma arma simples ou tática da profissão: proficiência e +1 em ataque, dano e margem de ameaça.",
      frequencia: "livre",
      formulaAuxiliar: "+1",
      tagAutomacao: "combate",
    },
  },
  {
    id: "policial",
    nome: "Policial",
    faixa2d20: [29, 30],
    referenciaPagina: "p. 20",
    descricaoCurta: "Viu demais nas ruas e aprendeu a ficar de pé mesmo assim.",
    descricaoLonga:
      "Você fez parte de uma força de segurança pública, civil ou militar. Em alguma patrulha ou chamado se deparou com um caso paranormal e sobreviveu para contar a história.",
    pericias: ["percepcao", "pontaria"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Patrulha",
      descricaoCurta: "Soma +2 na Defesa.",
      frequencia: "livre",
      formulaAuxiliar: "+2",
      tagAutomacao: "auto",
    },
    modificadoresAutomaticos: { defesaExtra: 2 },
  },
  {
    id: "religioso",
    nome: "Religioso",
    faixa2d20: [31, 31],
    referenciaPagina: "p. 20",
    descricaoCurta: "Leva fé a sério demais para duvidar do que viu no altar.",
    descricaoLonga:
      "Você é devoto ou sacerdote de uma fé. Independentemente da religião que pratica, se dedica a auxiliar as pessoas com problemas espirituais. A partir disso, teve contato com o paranormal, o que fez com que fosse convocado pela Ordem.",
    pericias: ["religiao", "vontade"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Acalentar",
      descricaoCurta: "+5 em Religião para acalmar alguém; também cura 1d6 + Presença de Sanidade.",
      frequencia: "livre",
      formulaAuxiliar: "1d6",
      somaAtributoNaRolagem: "pre",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "servidor_publico",
    nome: "Servidor Público",
    faixa2d20: [32, 32],
    referenciaPagina: "p. 20",
    descricaoCurta: "Sabe onde o processo trava — e a quem pedir para destravar.",
    descricaoLonga:
      "Você possuía carreira em um órgão do governo, lidando com burocracia e atendendo pessoas. Sua rotina foi quebrada quando você viu que o prefeito era um cultista ou que a câmara de vereadores se reunia à noite para realizar rituais. Quando os próprios representantes do povo estão dispostos a sacrificá-lo para entidades malignas, onde reside nossa esperança? Hoje, você sabe a resposta para essa pergunta: na Ordo Realitas.",
    pericias: ["intuicao", "vontade"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Espírito Cívico",
      descricaoCurta: "Ao ajudar alguém, gasta 1 PE para somar +2 no bônus concedido.",
      custoPe: 1,
      frequencia: "livre",
      formulaAuxiliar: "+2",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "teorico_da_conspiracao",
    nome: "Teórico da Conspiração",
    faixa2d20: [33, 33],
    referenciaPagina: "p. 21",
    descricaoCurta: "Passou anos ligando fios soltos — e às vezes acertou.",
    descricaoLonga:
      "A humanidade nunca pisou na lua. Reptilianos ocupam importantes cargos públicos. A Terra é plana… E secretamente governada pelos Illuminati. Você sabe isso tudo, pois investigou a fundo esses importantes assuntos. Quando sua pesquisa esbarrou no paranormal, você foi recrutado. Na Ordem, sua loucura determinação será usada para um bom propósito.",
    pericias: ["investigacao", "ocultismo"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Eu Já Sabia",
      descricaoCurta: "Redução de dano mental igual ao seu Intelecto.",
      frequencia: "livre",
      tagAutomacao: "auto",
    },
    modificadoresAutomaticos: { resistenciaMentalPorIntelecto: true },
  },
  {
    id: "ti",
    nome: "TI",
    faixa2d20: [34, 34],
    referenciaPagina: "p. 21",
    descricaoCurta: "Resolve em cinco minutos o que a equipe inteira não achou em cinco horas.",
    descricaoLonga:
      "Programador, engenheiro de software ou simplesmente “o cara da T.I.”, você tem treinamento e experiência para lidar com sistemas informatizados. Seu talento (ou curiosidade exagerada) chamou a atenção da Ordem.",
    pericias: ["investigacao", "tecnologia"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Motor de Busca",
      descricaoCurta: "Com internet, gasta 2 PE para trocar um teste de perícia por Tecnologia.",
      custoPe: 2,
      frequencia: "livre",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "trabalhador_rural",
    nome: "Trabalhador Rural",
    faixa2d20: [35, 35],
    referenciaPagina: "p. 21",
    descricaoCurta: "Leu o mato antes de saber ler placa — e nunca se perdeu de verdade.",
    descricaoLonga:
      "Você trabalhava no campo ou em áreas isoladas, como fazendeiro, pescador, biólogo, veterinário… Você se acostumou com o convívio com a natureza e os animais e talvez tenha ouvido uma ou outra história de fantasmas ao redor da fogueira. Em algum momento da sua vida, porém, descobriu que muitas dessas histórias são verdadeiras.",
    pericias: ["adestramento", "sobrevivencia"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Desbravador",
      descricaoCurta: "Gasta 2 PE para +5 em Adestramento ou Sobrevivência; ignora terreno difícil.",
      custoPe: 2,
      frequencia: "livre",
      formulaAuxiliar: "+5",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "trambiqueiro",
    nome: "Trambiqueiro",
    faixa2d20: [36, 36],
    referenciaPagina: "p. 21",
    descricaoCurta: "Entra em qualquer lugar como se fosse o dono dele.",
    descricaoLonga:
      "Uma vida digna exige muito trabalho, então é melhor nem tentar. Você vivia de pequenos golpes, jogatina ilegal e falcatruas. Certo dia, enganou a pessoa errada; no dia seguinte, se viu servindo à Ordem. Pelo menos agora tem a chance de usar sua lábia para o bem.",
    pericias: ["crime", "enganacao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Impostor",
      descricaoCurta: "Uma vez por cena, gasta 2 PE para trocar um teste de perícia por Enganação.",
      custoPe: 2,
      frequencia: "cena",
      tagAutomacao: "ativavel",
    },
  },
  {
    id: "universitario",
    nome: "Universitário",
    faixa2d20: [37, 38],
    referenciaPagina: "p. 21",
    descricaoCurta: "Estuda em turno dobrado e ainda aparece nas aulas — quase sempre.",
    descricaoLonga:
      "Você era aluno de uma faculdade. Em sua rotina de estudos, provas e festas, acabou descobrindo algo — talvez um livro amaldiçoado na antiga biblioteca do campus? Por seu achado, foi convocado pela Ordem. Agora, estuda com mais afinco: nesse novo curso, ouviu dizer que as provas podem ser mortais.",
    pericias: ["atualidades", "investigacao"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Dedicação",
      descricaoCurta: "+1 PE e +1 a cada NEX ímpar; +1 no limite de PE por turno (sem mexer na DT de rituais).",
      frequencia: "livre",
      formulaAuxiliar: "+1",
      tagAutomacao: "auto",
    },
    modificadoresAutomaticos: { pePorPassoUniversitario: true, limitePePorTurnoExtra: 1 },
  },
  {
    id: "vitima",
    nome: "Vítima",
    faixa2d20: [39, 40],
    referenciaPagina: "p. 21",
    descricaoCurta: "Sobreviveu a algo que ninguém acreditaria, e isso deixou marcas úteis.",
    descricaoLonga:
      "Em algum momento de sua vida — infância, juventude ou início da vida adulta — você encontrou o paranormal… E a experiência não foi nada boa. Você viu os espíritos dos mortos, foi atacado por uma entidade ou mesmo foi sequestrado para ser sacrificado em um ritual impedido no último momento. A experiência foi traumática, mas você não se abateu; em vez disso, decidiu lutar para impedir que outros inocentes passem pelo mesmo. E, já tendo sido vítima do paranormal, se tornou habilidoso em evitar perigos.",
    pericias: ["reflexos", "vontade"],
    escolhaLivrePericias: false,
    poder: {
      nome: "Cicatrizes Psicológicas",
      descricaoCurta: "Soma +1 de Sanidade por cada 5% de NEX (o passo) ao máximo de Sanidade.",
      frequencia: "livre",
      tagAutomacao: "auto",
    },
    modificadoresAutomaticos: { sanidadePorPasso: true },
  },
] as const;

/** Índice por id, para busca O(1). */
export const ORIGENS_POR_ID: Readonly<Record<string, DefinicaoOrigem>> = Object.freeze(
  ORIGENS_OP_1E.reduce<Record<string, DefinicaoOrigem>>((mapa, origem) => {
    mapa[origem.id] = origem;
    return mapa;
  }, {})
);

/**
 * Busca uma Origem pronta pelo id.
 *
 * Devolve `null` para `undefined`/vazio, `"personalizada"` e qualquer slug
 * desconhecido — é o que mantém o fallback seguro do catálogo no motor.
 */
export function buscarOrigemPorId(id: string | null | undefined): DefinicaoOrigem | null {
  if (typeof id !== "string") return null;
  const chave = id.trim();
  if (chave.length === 0) return null;
  if (chave === ID_ORIGEM_PERSONALIZADA) return null;
  return ORIGENS_POR_ID[chave] ?? null;
}

/** `true` quando o id existe no catálogo (usado pelo Wizard). */
export function ehOrigemPronta(id: string | null | undefined): boolean {
  return buscarOrigemPorId(id) !== null;
}

/** Rola 2d20 (soma) com o gerador informado; padrão: `rngCriptografico`. */
export function rolar2d20(gerador: GeradorAleatorio = rngCriptografico): number {
  return gerador(20) + gerador(20);
}

/**
 * Resolve a Origem de um resultado já conhecido de 2d20 (2..40).
 *
 * Separado do sorteio para a UI mostrar o valor tirado ("2d20 → 23") sem
 * recalcular nada.
 */
export function resolverOrigemPor2d20(valor: number): DefinicaoOrigem | null {
  if (!Number.isInteger(valor) || valor < 2 || valor > 40) {
    throw new Error(`Resultado de 2d20 inválido: "${valor}". Use um inteiro de 2 a 40.`);
  }

  return ORIGENS_OP_1E.find(({ faixa2d20: [minimo, maximo] }) => valor >= minimo && valor <= maximo) ?? null;
}

/**
 * Sorteia (ou resolve) uma Origem pela tabela de 2d20.
 *
 * @param valor resultado já conhecido (2..40) — útil para repetir um teste.
 * @param gerador PRNG injetável; padrão: `rngCriptografico`.
 */
export function sortearOrigem2d20(
  valor?: number,
  gerador: GeradorAleatorio = rngCriptografico
): DefinicaoOrigem | null {
  return resolverOrigemPor2d20(typeof valor === "number" ? valor : rolar2d20(gerador));
}

// ---------------------------------------------------------------------------
// Leitura dos bônus automáticos (consumida pelo motor)
// ---------------------------------------------------------------------------

/** Modificadores da origem, ou `{}` quando o id não é de uma origem pronta. */
function modificadoresDe(origemId: string | null | undefined): ModificadoresAutomaticosOrigem {
  return buscarOrigemPorId(origemId)?.modificadoresAutomaticos ?? {};
}

/** `true` quando a origem pronta soma o passo ao PV máximo. */
export function origemSomaPassoAoPv(origemId: string | null | undefined): boolean {
  return modificadoresDe(origemId).pvPorPasso === true;
}

/** `true` quando a origem pronta soma o passo à Sanidade máxima. */
export function origemSomaPassoASanidade(origemId: string | null | undefined): boolean {
  return modificadoresDe(origemId).sanidadePorPasso === true;
}

/** `true` quando a origem pronta retira metade da Sanidade inicial da classe. */
export function origemDescontaMetadeSanidadeInicial(origemId: string | null | undefined): boolean {
  return modificadoresDe(origemId).sanidadeMetadeInicial === true;
}

/** Bônus de PE máximo de uma origem pronta no passo de NEX informado. */
export function bonusPeOrigem(origemId: string | null | undefined, passo: number): number {
  const modificadores = modificadoresDe(origemId);
  if (modificadores.pePorPassoUniversitario !== true) return 0;
  return 1 + Math.floor((Math.max(1, passo) - 1) / 2);
}

/** Bônus no limite de PE por turno **exibido** (nunca entra na DT de Rituais). */
export function bonusLimitePePorTurnoOrigem(origemId: string | null | undefined): number {
  return modificadoresDe(origemId).limitePePorTurnoExtra ?? 0;
}

/** Bônus fixo de Defesa. */
export function bonusDefesaOrigem(origemId: string | null | undefined): number {
  return modificadoresDe(origemId).defesaExtra ?? 0;
}

/**
 * Redução de dano mental (`RD Mental = INT`, piso 0) ou `null` quando a origem
 * não concede essa proteção.
 */
export function resistenciaMentalOrigem(
  origemId: string | null | undefined,
  intelecto: number
): number | null {
  if (modificadoresDe(origemId).resistenciaMentalPorIntelecto !== true) return null;
  return Math.max(0, Math.trunc(intelecto));
}

/**
 * Rolagem auxiliar de um poder de Origem, pronta para o motor de dados.
 *
 * Só devolve algo quando a fórmula é realmente uma rolagem (`NdF`): `+5` e
 * `+2` são modificadores fixos, não dados. `null` para origem desconhecida.
 */
export function rolagemAuxiliarOrigem(
  origemId: string | null | undefined
): RolagemAuxiliarOrigem | null {
  const origem = buscarOrigemPorId(origemId);
  const formula = origem?.poder.formulaAuxiliar;
  if (!origem || !formula || !/\d+d\d+/i.test(formula)) return null;

  return {
    formula,
    ...(origem.poder.somaAtributoNaRolagem ? { atributo: origem.poder.somaAtributoNaRolagem } : {}),
    rotulo: origem.poder.nome,
  };
}

/** Id determinístico da habilidade gerada por uma Origem pronta. */
export function idHabilidadeOrigem(origemId: string): string {
  return `${PREFIXO_HABILIDADE_ORIGEM}${origemId}`;
}

/** `true` quando o id da habilidade foi gerado pelo catálogo de Origens. */
export function ehHabilidadeDeOrigem(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_HABILIDADE_ORIGEM);
}

/**
 * Monta a habilidade da Origem no formato de `ficha.habilidades`.
 *
 * O `id` é determinístico (`origem:<slug>`), então regerar ao trocar de origem
 * substitui a anterior em vez de duplicar — sem precisar de campo novo no
 * schema da ficha.
 */
export function criarHabilidadeOrigem(origem: DefinicaoOrigem): Habilidade {
  return {
    id: idHabilidadeOrigem(origem.id),
    nome: origem.poder.nome,
    descricao: origem.poder.descricaoCurta,
    custo: origem.poder.custoPe ?? null,
    referenciaPagina: origem.referenciaPagina,
  };
}

/**
 * Refaz a lista de habilidades trocando a habilidade de Origem.
 *
 * Remove **todas** as entradas com prefixo `origem:` (inclusive de uma origem
 * anterior) e, quando o id é conhecido, coloca a nova no início. Resultado:
 * trocar de Origem nunca duplica nem deixa poder órfão. Ids desconhecidos
 * (homebrew/vazio) apenas limpam a anterior. `ajustes` permite preservar o
 * texto/custo que o jogador editou no Wizard sem perder o id estável.
 */
export function habilidadesComOrigem(
  habilidades: readonly Habilidade[],
  origemId: string | null | undefined,
  ajustes?: { descricao?: string; custo?: number | null }
): Habilidade[] {
  const semOrigem = habilidades.filter((habilidade) => !ehHabilidadeDeOrigem(habilidade.id));
  const origem = buscarOrigemPorId(origemId);
  if (!origem) return [...semOrigem];

  const gerada = criarHabilidadeOrigem(origem);
  const descricao = ajustes?.descricao?.trim();
  const habilidade: Habilidade = {
    ...gerada,
    ...(descricao && descricao.length > 0 ? { descricao } : {}),
    ...(ajustes && "custo" in ajustes ? { custo: ajustes.custo ?? gerada.custo } : {}),
  };
  return [habilidade, ...semOrigem];
}

/**
 * Texto curto do impacto automático da origem, para `title`/tooltip na ficha.
 *
 * Só lista o que realmente se aplica: origem desconhecida devolve `[]`.
 */
export function descreverBonusOrigem(
  origemId: string | null | undefined,
  contexto: { passo: number; sanidadeInicialClasse: number; defesaExtra?: number; resistenciaMental?: number | null }
): string[] {
  const origem = buscarOrigemPorId(origemId);
  if (!origem) return [];

  const linhas: string[] = [];
  const { passo } = contexto;

  if (origemSomaPassoAoPv(origemId)) {
    linhas.push(`${origem.nome}: +${passo} PV máx.`);
  }
  if (origemSomaPassoASanidade(origemId)) {
    linhas.push(`${origem.nome}: +${passo} SAN máx.`);
  }
  if (origemDescontaMetadeSanidadeInicial(origemId)) {
    const desconto = Math.floor(Math.max(0, contexto.sanidadeInicialClasse) / 2);
    linhas.push(`${origem.nome}: −${desconto} SAN máx.`);
  }
  const bonusPe = bonusPeOrigem(origemId, passo);
  if (bonusPe > 0) linhas.push(`${origem.nome}: +${bonusPe} PE máx.`);

  const limite = bonusLimitePePorTurnoOrigem(origemId);
  if (limite > 0) linhas.push(`${origem.nome}: +${limite} limite PE/turno (DT de ritual inalterada)`);

  const defesa = contexto.defesaExtra ?? bonusDefesaOrigem(origemId);
  if (defesa > 0) linhas.push(`${origem.nome}: +${defesa} Defesa`);

  if (typeof contexto.resistenciaMental === "number" && contexto.resistenciaMental > 0) {
    linhas.push(`${origem.nome}: RD Mental = ${contexto.resistenciaMental}`);
  }

  return linhas;
}
