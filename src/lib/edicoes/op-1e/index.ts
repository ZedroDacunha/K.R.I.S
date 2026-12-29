/**
 * Adaptador da edição `op-1e` (base da 1ª edição).
 * Liga as funções puras de `src/lib/regras/` às tabelas de `src/lib/dados/`
 * sob o contrato `Edicao` e registra a edição (único efeito colateral: o registro).
 * Projeto de fã não oficial, gratuito e sem monetização.
 */
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { DESLOCAMENTO_PADRAO } from "@/lib/dados/classes";
import type { GrauTreinamento, PassoNex } from "@/lib/dados/nex";
import { PERICIAS, PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import type { ChavePericia, PericiaDef } from "@/lib/dados/pericias";
import { validarCriacaoAtributos } from "@/lib/regras/atributos";
import { calcularDefesa, calcularDtRitual } from "@/lib/regras/defesa";
import { parseExpressao, avaliarExpressao } from "@/lib/regras/expressoes";
import { calcularCargaMaxima, classificarEstadoCarga } from "@/lib/regras/inventario";
import { bonusDefesaOrigem } from "@/lib/regras/origens";
import { calcularProgressao } from "@/lib/regras/progressao";
import type { GeradorAleatorio } from "@/lib/regras/rng";
import {
  bonusGrauTreinamento,
  nexMinimoGrau as nexMinimoDoGrau,
  rolarDadosAtributo,
} from "@/lib/regras/teste";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import type {
  Edicao,
  ParamsTeste,
  ResultadoTeste,
  Rng,
  ValidacaoCriacaoAtributos,
} from "@/lib/edicoes/registro";
import { registrarEdicao } from "@/lib/edicoes/registro";

/**
 * Converte o `Rng` da edição (min, max) para o `GeradorAleatorio` do motor
 * (faces → inteiro em [1, faces]).
 */
function comoGerador(rng?: Rng): GeradorAleatorio | undefined {
  if (!rng) return undefined;
  return (faces) => rng(1, faces);
}

export const edicaoOp1e: Edicao = {
  id: "op-1e",
  nome: "Base da 1ª edição",

  progressao: {
    calcular(nex) {
      return calcularProgressao(nex);
    },
  },

  atributos: {
    validarCriacao(atributos: Record<ChaveAtributo, number>): ValidacaoCriacaoAtributos {
      return validarCriacaoAtributos(atributos);
    },
  },

  teste: {
    rolar(atributo, rng) {
      return rolarDadosAtributo(atributo, comoGerador(rng)).mantido;
    },
    bonusGrau(grau: GrauTreinamento) {
      return bonusGrauTreinamento(grau);
    },
    nexMinimoGrau(grau: GrauTreinamento): PassoNex {
      return nexMinimoDoGrau(grau);
    },
    calcular(params: ParamsTeste): ResultadoTeste {
      // Nota: ParamsTeste da edição não carrega NEX — as validações grau×NEX e
      // perícia somente-treinada ficam em `calcularResultadoTeste` (a UI passa
      // o NEX da ficha). Aqui ficam rolagem + bônus, para uso genérico.
      const rolagem = rolarDadosAtributo(params.atributo, comoGerador(params.rng));
      const bonusGrau = bonusGrauTreinamento(params.grau);
      const bonusExtras = params.bonusExtras ?? 0;
      return {
        rolagem: rolagem.mantido,
        bonusGrau,
        bonusExtras,
        total: rolagem.mantido + bonusGrau + bonusExtras,
      };
    },
  },

  vitais: {
    calcular(params) {
      const resultado = calcularVitaisMaximos({
        classe: params.classe,
        atributos: params.atributos,
        nex: params.nex,
        niveisTranscender: params.niveisTranscender,
        overrides: params.sobrescrever,
        desabilitarDescontoTranscender: params.desabilitarDescontoTranscender,
        perdaSanidadePermanente: params.perdaSanidadePermanente,
        origemId: params.origemId,
        trilhaId: params.trilhaId,
      });
      return {
        pv: resultado.pv.maxEfetivo,
        pe: resultado.pe.maxEfetivo,
        sanidade: resultado.sanidade.maxEfetivo,
      };
    },
  },

  defesa: {
    calcular(params) {
      return {
        // A Defesa soma o bônus fixo da Origem (ex.: Policial +2), além do
        // modificador manual da ficha.
        defesa: calcularDefesa(
          params.agi,
          params.modificadores.defesa + bonusDefesaOrigem(params.origemId)
        ),
        dtRitual: calcularDtRitual(
          params.limitePePorTurno,
          params.pre,
          params.modificadores.dtRitual
        ),
      };
    },
    deslocamentoPadrao() {
      return { metros: DESLOCAMENTO_PADRAO.metros, quadrados: DESLOCAMENTO_PADRAO.quadrados };
    },
  },

  inventario: {
    espacosMaximos(params) {
      return calcularCargaMaxima(params.forca, params.cargaBonus);
    },
    estadoCarga(usado, espacosMax) {
      return classificarEstadoCarga(usado, espacosMax);
    },
  },

  expressoes: {
    parsear(expressao) {
      return parseExpressao(expressao);
    },
    avaliar(expressao, rng) {
      return avaliarExpressao(expressao, { rng: comoGerador(rng) }).total;
    },
  },

  pericias: {
    listar(): readonly PericiaDef[] {
      return PERICIAS;
    },
    porChave(chave: ChavePericia): PericiaDef | undefined {
      return PERICIAS_POR_CHAVE[chave];
    },
  },
};

registrarEdicao(edicaoOp1e);
