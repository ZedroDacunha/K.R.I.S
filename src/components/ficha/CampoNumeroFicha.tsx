"use client";

/**
 * Campo numérico inteiro da ficha (controle compacto reutilizável).
 *
 * Existe para evitar que cada painel repita a mesma lógica de "texto livre
 * enquanto digita → número só quando o valor é um inteiro válido". Aceita
 * negativos quando `minimo` é negativo (ex.: modificadores manuais).
 *
 * Não contém regra nenhuma: só formatação/validação de digitação.
 * Usa apenas tokens CSS (`border-border`, `bg-background`, `ring-ring`…).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useState } from "react";

import { CLASSES_CAMPO, CLASSES_CAMPO_INVALIDO, cn } from "@/components/ui/controles";

export interface PropsCampoNumeroFicha {
  /** `id` do input — obrigatório para associar o rótulo. */
  id: string;
  /** Rótulo curto em PT-BR. */
  rotulo: string;
  /** Valor inteiro atual. */
  valor: number;
  /** Chamado quando a digitação vira um inteiro válido dentro dos limites. */
  onValor: (valor: number) => void;
  /** Menor valor aceito (padrão 0; use negativo para permitir déficits). */
  minimo?: number;
  /** Maior valor aceito (opcional). */
  maximo?: number;
  /** Texto de apoio abaixo do campo. */
  dica?: string;
  /** Erro em PT-BR (substitui a dica e marca o campo como inválido). */
  erro?: string | null;
  /** Esconde o rótulo visual (o rótulo continua acessível por `sr-only`). */
  rotuloOculto?: boolean;
  /** Desabilita a edição (mantém o valor visível). */
  desabilitado?: boolean;
  /** Classes do contêiner externo (permite layouts em grade). */
  className?: string;
  /** Classes extras do rótulo (ex.: `truncate` em colunas estreitas). */
  classNameRotulo?: string;
  /** Classes extras do `<input>` (ex.: `text-center`). */
  classNameInput?: string;
  /** Texto completo do rótulo em `title` (fallback quando ele é truncado). */
  tituloRotulo?: string;
  /** `nenhum` dispensa o `space-y-1` quando o wrapper cuida do espaçamento. */
  espacamento?: "padrao" | "nenhum";
}

/** Campo numérico inteiro com estado de texto local. */
export function CampoNumeroFicha({
  id,
  rotulo,
  valor,
  onValor,
  minimo = 0,
  maximo,
  dica,
  erro,
  rotuloOculto = false,
  desabilitado = false,
  className,
  classNameRotulo,
  classNameInput,
  tituloRotulo,
  espacamento = "padrao",
}: PropsCampoNumeroFicha) {
  const [texto, setTexto] = useState(String(valor));

  // Sincroniza quando o valor muda por fora (motor, botões +/-).
  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  const confirmar = (bruto: string) => {
    const numero = Number(bruto);
    if (bruto.trim().length === 0 || !Number.isFinite(numero) || !Number.isInteger(numero)) {
      return;
    }
    if (numero < minimo) return;
    if (maximo !== undefined && numero > maximo) return;
    onValor(numero);
  };

  return (
    <div className={cn("min-w-0", espacamento === "padrao" && "space-y-1", className)}>
      <label
        htmlFor={id}
        title={tituloRotulo}
        className={cn(
          "text-[11px] font-medium uppercase tracking-wide text-muted-foreground",
          rotuloOculto && "sr-only",
          classNameRotulo
        )}
      >
        {rotulo}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        step={1}
        min={minimo}
        max={maximo}
        value={texto}
        disabled={desabilitado}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : dica ? `${id}-dica` : undefined}
        onChange={(evento) => {
          setTexto(evento.target.value);
          confirmar(evento.target.value);
        }}
        onBlur={() => setTexto(String(valor))}
        className={cn(
          CLASSES_CAMPO,
          "min-w-0 tabular-nums",
          erro && CLASSES_CAMPO_INVALIDO,
          "disabled:opacity-60",
          classNameInput
        )}
      />
      {erro ? (
        <p id={`${id}-erro`} className="text-[11px] text-vital-pv">
          {erro}
        </p>
      ) : dica ? (
        <p id={`${id}-dica`} className="text-[11px] leading-snug text-muted-foreground">
          {dica}
        </p>
      ) : null}
    </div>
  );
}
