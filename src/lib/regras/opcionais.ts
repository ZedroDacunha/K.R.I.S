import { z } from "zod";

/** Contrato local das variantes opcionais de mesa; não integra o JSON da ficha. */
export const regrasOpcionaisSchema = z.object({
  criticoMultiplicaBonusFixo: z.boolean().default(false),
  desabilitarDescontoTranscender: z.boolean().default(false),
  liberarGrausTreinamentoSemNex: z.boolean().default(false),
  permitirPericiaSomenteTreinadaSemTreino: z.boolean().default(false),
  ignorarAlertasSobrecarga: z.boolean().default(false),
  exibirModoReservaAlternativa: z.boolean().default(false),
}).strict();

export type RegrasOpcionais = z.infer<typeof regrasOpcionaisSchema>;

export const REGRAS_OPCIONAIS_PADRAO: RegrasOpcionais = Object.freeze({
  criticoMultiplicaBonusFixo: false,
  desabilitarDescontoTranscender: false,
  liberarGrausTreinamentoSemNex: false,
  permitirPericiaSomenteTreinadaSemTreino: false,
  ignorarAlertasSobrecarga: false,
  exibirModoReservaAlternativa: false,
});

export const DESCRICOES_REGRAS_OPCIONAIS: readonly {
  chave: keyof RegrasOpcionais;
  titulo: string;
  descricao: string;
  aviso?: string;
}[] = [
  { chave: "criticoMultiplicaBonusFixo", titulo: "Multiplicar bônus fixos no crítico", descricao: "Além dos dados, multiplica também os valores inteiros positivos ou negativos da expressão de dano.", aviso: "Altera o total matemático de ataques críticos." },
  { chave: "desabilitarDescontoTranscender", titulo: "Desativar desconto automático de Sanidade", descricao: "Mantém os níveis registrados na ficha, mas não desconta Sanidade máxima por eles." },
  { chave: "liberarGrausTreinamentoSemNex", titulo: "Liberar graus sem requisito de NEX", descricao: "Permite selecionar Veterano e Expert independentemente do NEX atual." },
  { chave: "permitirPericiaSomenteTreinadaSemTreino", titulo: "Permitir perícias restritas sem treinamento", descricao: "Permite rolar uma perícia marcada como somente treinada mesmo no grau Destreinado.", aviso: "A interface informa quando essa exceção for usada." },
  { chave: "ignorarAlertasSobrecarga", titulo: "Ocultar alertas de sobrecarga", descricao: "Mantém os espaços usados e máximos reais, mas apresenta o estado como normal." },
  { chave: "exibirModoReservaAlternativa", titulo: "Exibir orientação de reserva alternativa", descricao: "Mostra uma orientação discreta para ajustar manualmente os máximos dos recursos, sem aplicar fórmulas adicionais." },
];

export function validarRegrasOpcionais(entrada: unknown): RegrasOpcionais {
  const objeto = entrada && typeof entrada === "object" && !Array.isArray(entrada)
    ? entrada as Record<string, unknown>
    : {};
  const valores = Object.fromEntries(
    Object.keys(REGRAS_OPCIONAIS_PADRAO).map((chave) => [
      chave,
      typeof objeto[chave] === "boolean" ? objeto[chave] : false,
    ])
  );
  const resultado = regrasOpcionaisSchema.safeParse(valores);
  return resultado.success ? resultado.data : { ...REGRAS_OPCIONAIS_PADRAO };
}

export function resolverRegrasOpcionaisEfetivas(
  globais: RegrasOpcionais,
  overrideFicha: Partial<RegrasOpcionais> | null
): RegrasOpcionais {
  if (overrideFicha === null) return validarRegrasOpcionais(globais);
  return validarRegrasOpcionais({ ...validarRegrasOpcionais(globais), ...overrideFicha });
}

export function contarRegrasOpcionaisAtivas(regras: RegrasOpcionais): number {
  return Object.values(validarRegrasOpcionais(regras)).filter(Boolean).length;
}
