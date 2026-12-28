/**
 * **Modificações para armas** (manual do autor, Tabela 3.5, p. 60).
 *
 * **Transcrição, não invenção.** Cada modificação sobe a categoria do item em
 * I e dá um efeito; modificação igual não se acumula.
 *
 * Os grupos seguem a tabela: *armas corpo a corpo e de disparo*, *armas de
 * fogo* e *munições*. `Discreta` e `Tática` aparecem nos dois grupos de armas.
 * As modificações de **munição** (Dum Dum e Explosiva) ficam catalogadas com a
 * descrição, mas a ficha ainda não tem bloco de munição para aplicá-las.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Grupo da Tabela 3.5 em que a modificação pode entrar. */
export type GrupoModificacaoArma = "cac_disparo" | "fogo" | "municao";

/** Identificador estável de cada modificação. */
export type ModificacaoArmaId =
  | "certeira"
  | "cruel"
  | "discreta"
  | "perigosa"
  | "tatica"
  | "alongada"
  | "calibre-grosso"
  | "compensador"
  | "ferrolho-automatico"
  | "mira-laser"
  | "mira-telescopica"
  | "silenciador"
  | "visao-de-calor"
  | "dum-dum"
  | "explosiva";

/** Uma modificação de arma da tabela. */
export interface ModificacaoArma {
  id: ModificacaoArmaId;
  nome: string;
  /** Grupos da tabela em que a modificação entra (Discreta e Tática estão em dois). */
  grupos: readonly GrupoModificacaoArma[];
  /** Linha curta da tabela (para o selo e a dica). */
  resumo: string;
  descricao: string;
  /** Bônus em testes de ataque. */
  bonusAtaque: number;
  /** Bônus fixo em rolagens de dano. */
  bonusDano: number;
  /** Passos de margem de ameaça (`+2` = margem 2 menor). */
  bonusMargemAmeaca: number;
  /** Bônus no multiplicador de crítico. */
  bonusMultiplicadorCritico: number;
  /** Espaços a mais (negativo quando a modificação compacta a arma). */
  espacosExtra: number;
  /** Bônus em Crime para ocultar. */
  bonusOcultar: number;
  /** `true` quando ocultar dispensa treino em Crime. */
  dispensaTreinoOcultar: boolean;
  /** `true` quando a arma passa a ser automática. */
  automatica: boolean;
  /** `true` quando anula a penalidade de rajada (só em automáticas). */
  anulaRajada: boolean;
  /** `true` quando o saque vira ação livre. */
  saqueLivre: boolean;
  /** `true` quando ignora camuflagem do alvo. */
  ignoraCamuflagem: boolean;
  /** Passos de alcance ganhos (curto → médio → longo → extremo). */
  alcancePassos: number;
  /** `true` quando a arma ganha um dado de dano do mesmo tipo. */
  dadoExtraDano: boolean;
  /** Dano fixo somado (usado nas munições, ex.: `+2d6`). */
  danoExtra?: string;
}

/** A Tabela 3.5. */
export const MODIFICACOES_ARMA: readonly ModificacaoArma[] = [
  {
    id: "certeira",
    nome: "Certeira",
    grupos: ["cac_disparo"],
    resumo: "+2 em testes de ataque.",
    descricao:
      "Fabricada para ser mais precisa e balanceada, a arma fornece +2 nos testes de ataque.",
    bonusAtaque: 2,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "cruel",
    nome: "Cruel",
    grupos: ["cac_disparo"],
    resumo: "+2 em rolagens de dano.",
    descricao:
      "A arma possui a lâmina especialmente afiada ou foi fabricada com materiais mais densos. Fornece +2 nas rolagens de dano.",
    bonusAtaque: 0,
    bonusDano: 2,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "discreta",
    nome: "Discreta",
    grupos: ["cac_disparo", "fogo"],
    resumo: "+5 em testes para ser ocultada e reduz o espaço em –1.",
    descricao:
      "A arma possui modificações para chamar menos atenção e ocupar menos espaço. Fornece +5 em testes de Crime para ser ocultada (e permite que você faça esse teste mesmo que não seja treinado na perícia) e reduz o número de espaços ocupados em 1.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: -1,
    bonusOcultar: 5,
    dispensaTreinoOcultar: true,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "perigosa",
    nome: "Perigosa",
    grupos: ["cac_disparo"],
    resumo: "+2 em margem de ameaça.",
    descricao:
      "A arma possui a lâmina afiada como uma navalha ou foi fabricada com materiais maciços. Seja como for, seus golpes possuem impacto terrível. Aumenta a margem de ameaça em +2.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 2,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "tatica",
    nome: "Tática",
    grupos: ["cac_disparo", "fogo"],
    resumo: "Pode sacar como ação livre.",
    descricao:
      "A arma possui cabo texturizado, bandoleira e outros acessórios que facilitam seu manuseio. Você pode sacar a arma como uma ação livre.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: true,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "alongada",
    nome: "Alongada",
    grupos: ["fogo"],
    resumo: "+2 em testes de ataque.",
    descricao:
      "Com um cano mais longo, que aumenta a precisão dos disparos, a arma fornece +2 nos testes de ataque.",
    bonusAtaque: 2,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "calibre-grosso",
    nome: "Calibre Grosso",
    grupos: ["fogo"],
    resumo: "Aumenta o dano em mais um dado do mesmo tipo.",
    descricao:
      "A arma é modificada para disparar munição de maior calibre, aumentando seu dano em mais um dado do mesmo tipo. Por exemplo, um revólver de calibre grosso causa 3d6 pontos de dano, enquanto um fuzil de precisão causa 3d10. Armas com esta modificação precisam usar munição específica de calibre grosso. Munição de calibre grosso possui o mesmo custo em categoria de munição normal, mas não pode ser usada em armas normais.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: true,
  },
  {
    id: "compensador",
    nome: "Compensador",
    grupos: ["fogo"],
    resumo: "Anula penalidade por rajadas.",
    descricao:
      "Apenas para armas automáticas. Um sistema de amortecimento reduz o coice da arma, anulando a penalidade em testes de ataque por disparar rajadas.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: true,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "ferrolho-automatico",
    nome: "Ferrolho Automático",
    grupos: ["fogo"],
    resumo: "A arma se torna automática.",
    descricao:
      "O mecanismo de ação da arma é modificado para disparar várias vezes em sequência. A arma se torna automática.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: true,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "mira-laser",
    nome: "Mira Laser",
    grupos: ["fogo"],
    resumo: "+2 em margem de ameaça.",
    descricao:
      "Um laser interno cria um reflexo vermelho num retículo luminoso, que é visto pelo atirador e ajuda-o a realizar disparos mais letais. Aumenta a margem de ameaça em +2.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 2,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "mira-telescopica",
    nome: "Mira Telescópica",
    grupos: ["fogo"],
    resumo: "Aumenta o alcance da arma e da habilidade Ataque Furtivo.",
    descricao:
      "A arma possui uma luneta com marcações de medidas, ideal para disparos precisos de longa distância. Aumenta o alcance da arma em uma categoria (de curto para médio, de médio para longo, de longo para extremo) e permite que a habilidade Ataque Furtivo seja usada em qualquer alcance.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 1,
    dadoExtraDano: false,
  },
  {
    id: "silenciador",
    nome: "Silenciador",
    grupos: ["fogo"],
    resumo: "Reduz em –2d20 a penalidade em Furtividade para se esconder após atacar.",
    descricao:
      "Um silenciador reduz em –2d20 a penalidade em Furtividade para se esconder no mesmo turno em que atacou com a arma de fogo.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "visao-de-calor",
    nome: "Visão de Calor",
    grupos: ["fogo"],
    resumo: "Ignora camuflagem.",
    descricao:
      "A mira tem um sistema eletrônico que sobrepõe imagens visíveis e imagens em infravermelho, criando um contraste entre zonas frias e quentes. Ao disparar com a arma, você ignora qualquer camuflagem do alvo.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: true,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "dum-dum",
    nome: "Dum Dum",
    grupos: ["municao"],
    resumo: "+1 em multiplicador de crítico.",
    descricao:
      "Estas balas são feitas para se expandir durante o impacto, produzindo ferimentos terríveis. Esta modificação só pode ser aplicada em balas curtas e longas e aumenta o multiplicador de crítico em +1.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 1,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
  },
  {
    id: "explosiva",
    nome: "Explosiva",
    grupos: ["municao"],
    resumo: "Aumenta o dano em +2d6.",
    descricao:
      "Estas munições possuem uma gota de mercúrio ou glicerina, que fazem a bala explodir ao atingir o alvo. Esta modificação só pode ser aplicada em balas curtas e longas e aumenta o dano causado em +2d6.",
    bonusAtaque: 0,
    bonusDano: 0,
    bonusMargemAmeaca: 0,
    bonusMultiplicadorCritico: 0,
    espacosExtra: 0,
    bonusOcultar: 0,
    dispensaTreinoOcultar: false,
    automatica: false,
    anulaRajada: false,
    saqueLivre: false,
    ignoraCamuflagem: false,
    alcancePassos: 0,
    dadoExtraDano: false,
    danoExtra: "2d6",
  },
];

/** Modificações de um grupo, na ordem da tabela. */
export function modificacoesDoGrupo(grupo: GrupoModificacaoArma): readonly ModificacaoArma[] {
  return MODIFICACOES_ARMA.filter((modificacao) => modificacao.grupos.includes(grupo));
}

/** Modificação pelo id (`undefined` quando não é da tabela). */
export function modificacaoArma(id: ModificacaoArmaId): ModificacaoArma | undefined {
  return MODIFICACOES_ARMA.find((modificacao) => modificacao.id === id);
}
