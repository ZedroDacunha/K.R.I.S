"use client";

/**
 * Botão de gasto de PE com confirmação quando o custo passa do PE atual.
 *
 * Compartilhado pelas abas de Habilidades e de Rituais para não duplicar a
 * mesma regra de interface: o PE **nunca** fica negativo — em vez disso o
 * usuário confirma explicitamente que o valor vai a zero.
 *
 * A matemática do gasto é só `atual - custo` com piso 0 (campo da ficha);
 * nenhuma fórmula de regra do motor é reimplementada aqui.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { Coins } from "lucide-react";

import { Botao } from "@/components/ui/controles";
import type { TamanhoBotao } from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";

export interface PropsBotaoGastoPe {
  /** Custo em PE (inteiro `>= 0`). */
  custo: number;
  /** Nome do que está sendo usado (vai nas mensagens em PT-BR). */
  rotulo: string;
  /** PE atual da ficha. */
  peAtual: number;
  /** Recebe o novo PE (já com piso 0) para o chamador gravar na ficha. */
  onGastar: (novoPe: number) => void;
  /** Texto do botão (padrão: "Gastar (-{custo} PE)"). */
  rotuloBotao?: string;
  tamanho?: TamanhoBotao;
  larguraTotal?: boolean;
}

/** Botão "Gastar PE" com confirmação de PE insuficiente. */
export function BotaoGastoPe({
  custo,
  rotulo,
  peAtual,
  onGastar,
  rotuloBotao,
  tamanho = "sm",
  larguraTotal = false,
}: PropsBotaoGastoPe) {
  const idBase = useId();
  const [confirmando, setConfirmando] = useState(false);

  const texto = rotuloBotao ?? (custo > 0 ? `Gastar (-${custo} PE)` : "Gastar");

  const tentarGastar = () => {
    if (custo <= 0) return;
    if (peAtual >= custo) {
      onGastar(peAtual - custo);
      return;
    }
    setConfirmando(true);
  };

  return (
    <>
      <Botao
        variante="contorno"
        tamanho={tamanho}
        larguraTotal={larguraTotal}
        onClick={tentarGastar}
        disabled={custo <= 0}
        aria-label={`Gastar ${custo} PE com ${rotulo}`}
      >
        <Coins aria-hidden="true" className="h-3.5 w-3.5" />
        {texto}
      </Botao>

      <ModalConfirmacao
        idBase={`${idBase}-pe-insuficiente`}
        aberto={confirmando}
        titulo="PE insuficiente"
        descricao={
          <>
            Você tem <strong className="text-foreground">{peAtual} PE</strong> e{" "}
            <strong className="text-foreground">&quot;{rotulo}&quot;</strong> custa{" "}
            <strong className="text-foreground">{custo} PE</strong>. Ao confirmar, o PE vai a{" "}
            <strong className="text-foreground">0</strong> — nunca fica negativo.
          </>
        }
        rotuloConfirmar="Gastar mesmo assim"
        rotuloCancelar="Cancelar"
        onConfirmar={() => {
          setConfirmando(false);
          onGastar(0);
        }}
        onCancelar={() => setConfirmando(false)}
        focoInicial="cancelar"
      >
        Se a mesa permitir outra fonte de PE, ajuste o campo &quot;temporário&quot; ou o valor
        atual manualmente depois do gasto.
      </ModalConfirmacao>
    </>
  );
}
