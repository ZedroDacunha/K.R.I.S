/**
 * Preparação pura dos dados da ficha para a folha de impressão.
 * Os valores derivados são sempre obtidos pelos adaptadores e regras existentes.
 */
import type { ChaveAtributo } from "@/lib/dados/atributos";
import type { ChavePericia } from "@/lib/dados/pericias";
import { resolverEdicao } from "@/lib/edicoes/registro";
import type { Ficha } from "@/schemas/ficha";
import "@/lib/edicoes/op-1e";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { penalidadeDeCargaNaPericia, periciaSofreCarga } from "@/lib/regras/cargaPericias";
import {
  bonusDeItensNaPericia,
  penalidadeDeKit,
  temKitDaPericia,
} from "@/lib/regras/itensGerais";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

export interface LinhaPericiaImpressao {
  chave: ChavePericia;
  nome: string;
  somenteTreinada: boolean;
  atributoEfetivo: ChaveAtributo;
  atributoAlterado: boolean;
  grau: "destreinado" | "treinado" | "veterano" | "expert";
  rotuloGrau: string;
  bonusGrau: number;
  bonusExtra: number;
  /** Bônus de grau + bônus digitado + acessórios, sem a carga. */
  bonusTotal: number;
  /** Penalidade de sobrecarga (`-5` em Acrobacia, Crime e Furtividade). */
  penalidadeCarga: number;
  /** Bônus de acessório da tabela 3.8 (utensílio/vestimenta, `+2` no máximo). */
  bonusItens: number;
  /** Penalidade por falta do kit da perícia (`-5` em Crime, Enganação, Medicina e Tecnologia). */
  penalidadeKit: number;
  parada: string;
}

export interface VitalImpressao {
  atual: number;
  maxEfetivo: number;
  temporario: number;
  sobrescrito: boolean;
}

export function formatarSinalNumero(valor: number): string {
  return valor > 0 ? `+${valor}` : String(valor === 0 ? "+0" : valor);
}

export function formatarParadaAtributo(valorAtributo: number): string {
  return valorAtributo <= 0 ? "2d20 (menor)" : `${valorAtributo}d20 (maior)`;
}

const ROTULOS_GRAU = {
  destreinado: "Destreinado",
  treinado: "Treinado",
  veterano: "Veterano",
  expert: "Expert",
} as const;

export function montarLinhasPericiasImpressao(
  ficha: Ficha,
  opcionais?: Partial<RegrasOpcionais>
): LinhaPericiaImpressao[] {
  const edicao = resolverEdicao(ficha.edicaoId);
  const derivados = calcularResumoDerivados(ficha, opcionais);
  const sobrecarregado = derivados.carga.penalidades.sobrecarregado;
  const penalidadeDaProtecao = derivados.protecao.penalidadeCarga;
  const ignorarCarga = opcionais?.ignorarPenalidadeDeCarga === true;
  const ignorarKit = opcionais?.ignorarPenalidadeDeKit === true;
  return [...edicao.pericias.listar()]
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .map((definicao) => {
      const dados = ficha.pericias[definicao.chave];
      const atributoEfetivo = dados?.atributo ?? definicao.atributoPadrao;
      const grau = dados?.grau ?? "destreinado";
      const bonusGrau = edicao.teste.bonusGrau(grau);
      const bonusExtra = dados?.bonus ?? 0;
      const bonusItens = bonusDeItensNaPericia(ficha.inventario.itens, definicao.chave);
      return {
        chave: definicao.chave,
        nome: definicao.nome,
        somenteTreinada: definicao.somenteTreinada,
        atributoEfetivo,
        atributoAlterado: atributoEfetivo !== definicao.atributoPadrao,
        grau,
        rotuloGrau: ROTULOS_GRAU[grau],
        bonusGrau,
        bonusExtra,
        bonusTotal: bonusGrau + bonusExtra + bonusItens,
        penalidadeCarga: ignorarCarga
          ? 0
          : penalidadeDeCargaNaPericia(definicao.chave, sobrecarregado) +
            (periciaSofreCarga(definicao.chave) ? penalidadeDaProtecao : 0),
        bonusItens,
        penalidadeKit: ignorarKit
          ? 0
          : penalidadeDeKit(
              definicao.usaKit,
              temKitDaPericia(ficha.inventario.itens, definicao.chave)
            ),
        parada: formatarParadaAtributo(ficha.atributos[atributoEfetivo]),
      };
    });
}

export function resumirVitaisImpressao(ficha: Ficha): {
  pv: VitalImpressao;
  pe: VitalImpressao;
  sanidade: VitalImpressao;
} {
  const calculados = calcularVitaisMaximos({
    classe: ficha.classe,
    atributos: ficha.atributos,
    nex: ficha.progressao.nex,
    niveisTranscender: ficha.progressao.niveisTranscender,
    perdaSanidadePermanente: ficha.vitais.sanidade.perdaPermanente,
    origemId: ficha.progressao.origemId,
    trilhaId: ficha.trilhaId,
    overrides: {
      pv: ficha.vitais.pv.sobrescreverMax,
      pe: ficha.vitais.pe.sobrescreverMax,
      sanidade: ficha.vitais.sanidade.sobrescreverMax,
    },
  });
  return {
    pv: {
      atual: ficha.vitais.pv.atual,
      maxEfetivo: calculados.pv.maxEfetivo,
      temporario: ficha.vitais.pv.temporario,
      sobrescrito: calculados.pv.sobrescrito,
    },
    pe: {
      atual: ficha.vitais.pe.atual,
      maxEfetivo: calculados.pe.maxEfetivo,
      temporario: ficha.vitais.pe.temporario,
      sobrescrito: calculados.pe.sobrescrito,
    },
    sanidade: {
      atual: ficha.vitais.sanidade.atual,
      maxEfetivo: calculados.sanidade.maxEfetivo,
      temporario: ficha.vitais.sanidade.temporario,
      sobrescrito: calculados.sanidade.sobrescrito,
    },
  };
}
