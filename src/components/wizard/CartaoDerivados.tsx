import { Shield } from "lucide-react";
/**
 * Prévia dos derivados da ficha durante o Wizard.
 *
 * Todos os números vêm do motor de regras — `calcularProgressao`,
 * `calcularVitaisMaximos`, `calcularDefesa`, `calcularDtRitual`,
 * `calcularDeslocamento`, `calcularCargaMaxima` e
 * `calcularPenalidadeTranscender`. Nenhuma fórmula é reimplementada aqui.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { BarraVital } from "@/components/ficha/BarraVital";
import { Cartao, cn } from "@/components/ui/controles";
import { DESLOCAMENTO_PADRAO } from "@/lib/dados/classes";
import { calcularDeslocamento, calcularDefesa, calcularDtRitual } from "@/lib/regras/defesa";
import { calcularCargaMaxima } from "@/lib/regras/inventario";
import { calcularProgressao } from "@/lib/regras/progressao";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";

import type { RascunhoAgente } from "./estadoWizard";
import { chavesPericiasEscolhidas } from "./estadoWizard";

export interface PropsCartaoDerivados {
  rascunho: RascunhoAgente;
  className?: string;
  /** Título do cartão (padrão: "Prévia calculada pelo motor"). */
  titulo?: string;
}

interface ItemDerivado {
  rotulo: string;
  valor: string;
  descricao: string;
}

/** Prévia ao vivo de PV/PE/Sanidade, Defesa, DT, deslocamento e carga. */
export function CartaoDerivados({
  rascunho,
  className,
  titulo = "Prévia calculada pelo motor",
}: PropsCartaoDerivados) {
  const progressao = calcularProgressao(rascunho.nex);
  const vitais = calcularVitaisMaximos({
    classe: rascunho.classe,
    atributos: rascunho.atributos,
    nex: rascunho.nex,
    niveisTranscender: rascunho.niveisTranscender,
  });
  const transcender = calcularPenalidadeTranscender(
    rascunho.classe,
    rascunho.nex,
    rascunho.niveisTranscender
  );

  const defesa = calcularDefesa(rascunho.atributos.agi);
  const dtRitual = calcularDtRitual(progressao.limitePePorTurno, rascunho.atributos.pre);
  const deslocamento = calcularDeslocamento(DESLOCAMENTO_PADRAO.metros);
  const cargaMaxima = calcularCargaMaxima(rascunho.atributos.for);

  const itens: ItemDerivado[] = [
    {
      rotulo: "Limite de PE/turno",
      valor: String(progressao.limitePePorTurno),
      descricao: `NEX ${rascunho.nex}% · passo ${progressao.passo} · G ${progressao.g}`,
    },
    {
      rotulo: "Defesa",
      valor: String(defesa),
      descricao: `10 + AGI ${rascunho.atributos.agi}`,
    },
    {
      rotulo: "DT de Rituais",
      valor: String(dtRitual),
      descricao: `10 + limite ${progressao.limitePePorTurno} + PRE ${rascunho.atributos.pre}`,
    },
    {
      rotulo: "Deslocamento",
      valor: `${deslocamento.metros} m`,
      descricao: `${deslocamento.quadrados} quadrados de 1,5 m`,
    },
    {
      rotulo: "Carga máxima",
      valor: String(cargaMaxima),
      descricao:
        rascunho.atributos.for === 0 ? "FOR 0 → 2 espaços" : `5 × FOR ${rascunho.atributos.for}`,
    },
    {
      rotulo: "Perícias treinadas",
      valor: String(chavesPericiasEscolhidas(rascunho).length),
      descricao: "Origem + classe",
    },
  ];

  return (
    <Cartao
      titulo={titulo}
      descricao="Atualiza a cada alteração. Os valores finais são regravados por recalcularFicha ao salvar."
      espacamento="compacto"
      className={cn("card-interativo space-y-4", className)}
    >
      <div className="space-y-3 rounded-lg border border-border bg-background p-3">
        <BarraVital rotulo="PV" atual={vitais.pv.maxEfetivo} maximo={vitais.pv.maxEfetivo} variante="pv" />
        <BarraVital rotulo="PE" atual={vitais.pe.maxEfetivo} maximo={vitais.pe.maxEfetivo} variante="pe" />
        <BarraVital
          rotulo="Sanidade"
          atual={vitais.sanidade.maxEfetivo}
          maximo={vitais.sanidade.maxEfetivo}
          variante="sanidade"
        />
      </div>

      <dl className="grid grid-cols-2 gap-2">
        {itens.map((item) => (
          <div key={item.rotulo} className="rounded-lg border border-border/70 bg-background/70 p-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
              {item.rotulo === "Defesa" ? <Shield aria-hidden="true" className="h-3.5 w-3.5 text-accent" /> : null}{item.rotulo}
            </dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
              {item.valor}
            </dd>
            <p className="text-[11px] leading-snug text-muted-foreground">{item.descricao}</p>
          </div>
        ))}
      </dl>

      {transcender.penalidadeAplicada > 0 ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Transcender aplicado em {transcender.niveisAplicados.length} nível(is): −
          {transcender.penalidadeAplicada} de Sanidade máxima (já descontados acima).
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Nenhum nível de Transcender aplicado — a Sanidade máxima não tem desconto.
        </p>
      )}
    </Cartao>
  );
}
