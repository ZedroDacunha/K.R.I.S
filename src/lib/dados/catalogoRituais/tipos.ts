/**
 * Tipos do catálogo estruturado de Rituais prontos.
 *
 * O catálogo é separado em arquivos por círculo para que o preenchimento
 * incremental (descrição, parâmetros mecânicos e símbolo) aconteça em edições
 * pequenas e seguras, sem tocar nos outros círculos.
 *
 * Os enums de domínio são os mesmos de `src/lib/dados/rituais.ts`; este arquivo
 * só define o formato do catálogo e os apelidos de leitura da UI.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type {
  AlcanceRitual,
  CirculoRitual,
  DuracaoRitual,
  EfeitoResistencia,
  ElementoRitual,
  ExecucaoRitual,
  FormatoArea,
  PericiaResistencia,
  TipoEfeitoRitual,
} from "@/lib/dados/rituais";

/** Nome usado no catálogo para o formato de área (alias do tipo existente). */
export type FormatoAreaRitual = FormatoArea;

/** Forma aprimorada opcional de um ritual do catálogo. */
export interface VarianteRitualCatalogo {
  custoExtraPe: number;
  descricao: string;
  circuloMinimo?: CirculoRitual;
  exigeAfinidade?: boolean;
}

/**
 * Entrada do catálogo. Apenas a identidade e o resumo são obrigatórios agora;
 * todo o restante é opcional para permitir o preenchimento 1 por 1.
 *
 * `simbolo` fica deliberadamente `undefined` enquanto o arquivo não existir em
 * `public/rituais/simbolos/`, para a UI nunca renderizar `<img>` quebrada.
 */
export interface RitualCatalogo {
  /** Slug único, sem acentos; variantes de Amaldiçoar Arma levam o elemento. */
  id: string;
  nome: string;
  elemento: ElementoRitual;
  circulo: CirculoRitual;
  /** Descrição curta exibida na lista. */
  resumo: string;
  /** Poder de trilha exigido (usado pelos rituais de Medo do 4º círculo). */
  requisitoTrilha?: string;
  /** Referência de página do material do usuário. */
  referencia?: string;
  /** Caminho público opcional, ex.: `/rituais/simbolos/<id>.png`. */
  simbolo?: string;
  execucao?: ExecucaoRitual;
  alcance?: AlcanceRitual;
  /** Detalhe livre do alcance quando ele não corresponde a uma categoria. */
  alcanceDetalhe?: string;
  tipoEfeito?: TipoEfeitoRitual;
  formatoArea?: FormatoAreaRitual;
  /** Texto do alvo, da área ou do efeito, conforme o tipo escolhido. */
  alvoAreaEfeito?: string;
  duracaoTipo?: DuracaoRitual;
  duracaoDetalhe?: string;
  /** Perícia que resiste ao ritual (`resistencia` na entrada do catálogo). */
  resistencia?: PericiaResistencia;
  efeitoResistencia?: EfeitoResistencia;
  /** Sempre `false` para Medo. */
  exigeComponentes?: boolean;
  permiteRedirecionar?: boolean;
  expressaoDano?: string;
  /** Texto completo do efeito; enquanto omitido, a UI usa `resumo`. */
  descricao?: string;
  discente?: VarianteRitualCatalogo;
  verdadeira?: VarianteRitualCatalogo;
}
