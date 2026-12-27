/**
 * Tabela 3.9 — **Modificações para acessórios** (transcrita do material).
 *
 * Cada modificação sobe **I** na categoria do acessório e só pode ser aplicada
 * uma vez ao mesmo item — a exceção é **Aprimorado**, que pode ser escolhido
 * uma segunda vez quando o acessório tem **Função Adicional**.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Ids das modificações da tabela 3.9. */
export const TIPOS_MODIFICACAO_ACESSORIO = [
  "aprimorado",
  "discreto",
  "funcao-adicional",
  "instrumental",
] as const;

/** Modificação de acessório. */
export type ModificacaoAcessorioId = (typeof TIPOS_MODIFICACAO_ACESSORIO)[number];

/**
 * Perícias que **não** recebem o +2 de utensílio/vestimenta (tabela 3.8):
 * Luta e Pontaria.
 */
export const PERICIAS_SEM_BONUS_ACESSORIO = ["luta", "pontaria"] as const;

/** Uma linha da tabela 3.9. */
export interface ModificacaoAcessorio {
  id: ModificacaoAcessorioId;
  nome: string;
  /** Efeito curto, como na coluna da tabela. */
  resumo: string;
  /** Texto de leitura transcrito do material. */
  descricao: string;
  /** Precisa escolher uma perícia ao aplicar. */
  pedePericia: boolean;
  /** `true` quando pode ser escolhida uma segunda vez (Aprimorado + Função Adicional). */
  podeRepetir: boolean;
}

/** As quatro modificações da tabela 3.9. */
export const MODIFICACOES_ACESSORIO: readonly ModificacaoAcessorio[] = [
  {
    id: "aprimorado",
    nome: "Aprimorado",
    resumo: "Aumenta um dos bônus em perícia para +5.",
    descricao:
      "O bônus em perícia concedido pelo acessório aumenta para +5. Se o item tiver função adicional, esta modificação poderá ser escolhida uma segunda vez para esta função.",
    pedePericia: true,
    podeRepetir: true,
  },
  {
    id: "discreto",
    nome: "Discreto",
    resumo: "+5 em testes de ocultar e reduz o espaço em −1.",
    descricao:
      "O item é miniaturizado ou disfarçado como outro item inócuo (como um relógio). Reduz o número de espaços ocupados em 1, fornece +5 em testes de Crime para ser ocultado e permite que você faça esse teste mesmo que não seja treinado na perícia.",
    pedePericia: false,
    podeRepetir: false,
  },
  {
    id: "funcao-adicional",
    nome: "Função Adicional",
    resumo: "Concede +2 a uma perícia adicional.",
    descricao:
      "O acessório fornece +2 em uma perícia adicional à sua escolha, sujeita à aprovação do mestre.",
    pedePericia: true,
    podeRepetir: false,
  },
  {
    id: "instrumental",
    nome: "Instrumental",
    resumo: "O acessório funciona como um kit de perícia.",
    descricao:
      "O acessório pode ser usado como um kit de perícia específico (escolhido ao aplicar esta modificação).",
    pedePericia: true,
    podeRepetir: false,
  },
];

/** Modificação pelo id. */
export function modificacaoAcessorio(id: ModificacaoAcessorioId): ModificacaoAcessorio | undefined {
  return MODIFICACOES_ACESSORIO.find((modificacao) => modificacao.id === id);
}

/** Nome da modificação pelo id. */
export function nomeModificacaoAcessorio(id: ModificacaoAcessorioId): string {
  return modificacaoAcessorio(id)?.nome ?? id;
}
