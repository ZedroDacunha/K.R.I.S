"use client";

/**
 * Mandala dos 5 atributos (Tela 1 do Wizard).
 *
 * Usa a arte `/atributos/pentagrama-atributos.png` como base e sobrepõe um
 * controle limpo em cada posição: número grande editável (clique ou setas
 * ↑/↓) e botões discretos `−`/`+`. Se a imagem ainda não existir em
 * `public/atributos/`, o componente troca sozinho por um SVG geométrico
 * minimalista e passa a exibir os rótulos dos atributos.
 *
 * Nenhuma fórmula aqui: os limites `[MIN_INICIAL_ATRIBUTO, MAX_INICIAL_ATRIBUTO]`
 * vêm de `src/lib/dados/atributos.ts` e a reserva de pontos é conferida pela
 * tela com `validarCriacaoAtributos`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

import { cn } from "@/components/ui/controles";
import {
  ATRIBUTOS,
  MAX_INICIAL_ATRIBUTO,
  MIN_INICIAL_ATRIBUTO,
} from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";

/** Caminho público da arte da mandala (pasta `public/atributos`). */
export const CAMINHO_IMAGEM_MANDALA = "/atributos/pentagrama-atributos.png";

/**
 * Posição de cada atributo sobre a arte, em `%` de `left`/`top` do contêiner
 * quadrado. Ajuste fino manual caso o recorte da imagem mude.
 */
export const POSICOES_ATRIBUTOS: Readonly<
  Record<ChaveAtributo, { left: number; top: number }>
> = {
  agi: { left: 50, top: 23 },
  for: { left: 21, top: 43 },
  int: { left: 79, top: 43 },
  pre: { left: 32, top: 77 },
  vig: { left: 68, top: 77 },
};

export interface PropsMandalaAtributos {
  /** Valores atuais dos 5 atributos. */
  atributos: Record<ChaveAtributo, number>;
  /** Chamado com o novo valor já limitado a `[0, 3]`. */
  onAlterar: (chave: ChaveAtributo, valor: number) => void;
  /** Reserva de pontos esgotada: bloqueia o `+` de todos os atributos. */
  bloqueadoAumentar?: boolean;
  /**
   * Esconde os rótulos quando a imagem PNG está carregada (a arte já traz os
   * nomes). Padrão `true`; mude para `false` em 1 linha se a arte não tiver
   * rótulos.
   */
  ocultarRotulosSobreImagem?: boolean;
  className?: string;
}

interface PropsControleAtributo {
  chave: ChaveAtributo;
  rotulo: string;
  valor: number;
  mostrarRotulo: boolean;
  podeAumentar: boolean;
  podeDiminuir: boolean;
  onAlterar: (chave: ChaveAtributo, valor: number) => void;
}

/** Número grande editável + botões `−`/`+` sobre um vértice da mandala. */
function ControleAtributo({
  chave,
  rotulo,
  valor,
  mostrarRotulo,
  podeAumentar,
  podeDiminuir,
  onAlterar,
}: PropsControleAtributo) {
  const [texto, setTexto] = useState(String(valor));

  // Sincroniza quando o valor muda por fora (outro controle, motor, teclado).
  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  const limitar = (numero: number) =>
    Math.min(MAX_INICIAL_ATRIBUTO, Math.max(MIN_INICIAL_ATRIBUTO, Math.trunc(numero)));

  const definir = (numero: number) => {
    const limitado = limitar(numero);
    if (limitado === valor) {
      setTexto(String(valor));
      return;
    }
    onAlterar(chave, limitado);
  };

  const classeBotao =
    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/70 " +
    "text-muted-foreground transition-all duration-200 hover:border-accent/60 hover:text-accent " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
    "disabled:cursor-not-allowed disabled:opacity-30 sm:h-7 sm:w-7 " +
    "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100";

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          aria-label={`Diminuir ${rotulo}`}
          disabled={!podeDiminuir}
          onClick={() => definir(valor - 1)}
          className={classeBotao}
        >
          <Minus aria-hidden="true" className="h-3 w-3" />
        </button>

        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={1}
          aria-label={`${rotulo} (${chave.toUpperCase()}): valor de criação`}
          value={texto}
          onChange={(evento) => {
            const digitos = evento.target.value.replace(/[^0-9]/g, "");
            if (digitos.length === 0) {
              setTexto("");
              return;
            }
            const limitado = limitar(Number(digitos.slice(0, 1)));
            setTexto(String(limitado));
            if (limitado !== valor) onAlterar(chave, limitado);
          }}
          onKeyDown={(evento) => {
            if (evento.key === "ArrowUp") {
              evento.preventDefault();
              if (podeAumentar) definir(valor + 1);
              return;
            }
            if (evento.key === "ArrowDown") {
              evento.preventDefault();
              if (podeDiminuir) definir(valor - 1);
            }
          }}
          onBlur={() => setTexto(String(valor))}
          className={cn(
            "w-7 shrink-0 border-0 border-b bg-transparent pb-0.5 text-center",
            "font-[var(--font-mono)] text-2xl font-semibold leading-none tabular-nums",
            "outline-none transition-colors focus:border-accent sm:w-8 sm:text-3xl md:text-4xl",
            valor === 0
              ? "border-estado-sobrecarga text-estado-sobrecarga"
              : "border-foreground/70 text-foreground"
          )}
        />

        <button
          type="button"
          aria-label={`Aumentar ${rotulo}`}
          disabled={!podeAumentar}
          onClick={() => definir(valor + 1)}
          className={classeBotao}
        >
          <Plus aria-hidden="true" className="h-3 w-3" />
        </button>
      </div>

      {mostrarRotulo ? (
        <p className="mt-1 text-center text-[9px] uppercase leading-none tracking-[0.18em] text-muted-foreground">
          {rotulo} / {chave.toUpperCase()}
        </p>
      ) : null}
    </div>
  );
}

/** Fallback geométrico exibido enquanto a arte PNG não está disponível. */
function MandalaFallback() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full text-accent/45"
    >
      <polygon
        points="50,23 79,43 68,77 32,77 21,43"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        opacity="0.7"
      />
      <polygon
        points="50,23 68,77 21,43 79,43 32,77"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.3"
        opacity="0.3"
      />
      <circle cx="50" cy="50" r="15" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.6" />
      <circle
        cx="50"
        cy="50"
        r="18.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.3"
        strokeDasharray="1 2"
        opacity="0.5"
      />
      <circle
        cx="50"
        cy="50"
        r="27"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.3"
        strokeDasharray="6 3"
        opacity="0.3"
      />
      <text
        x="50"
        y="49"
        textAnchor="middle"
        fontSize="3.4"
        letterSpacing="1.1"
        fill="currentColor"
        opacity="0.75"
      >
        ATRIBUTOS
      </text>
      <text
        x="50"
        y="54.5"
        textAnchor="middle"
        fontSize="2.2"
        letterSpacing="0.6"
        fill="currentColor"
        opacity="0.45"
      >
        K.R.I.S
      </text>
      {ATRIBUTOS.map(({ chave }) => (
        <circle
          key={chave}
          cx={POSICOES_ATRIBUTOS[chave].left}
          cy={POSICOES_ATRIBUTOS[chave].top}
          r="7.5"
          fill="hsl(var(--card))"
          stroke="currentColor"
          strokeWidth="0.4"
          opacity="0.85"
        />
      ))}
    </svg>
  );
}

/** Mandala interativa dos 5 atributos da criação. */
export function MandalaAtributos({
  atributos,
  onAlterar,
  bloqueadoAumentar = false,
  ocultarRotulosSobreImagem = true,
  className,
}: PropsMandalaAtributos) {
  const [imagemCarregada, setImagemCarregada] = useState(false);
  const [imagemFalhou, setImagemFalhou] = useState(false);

  const mostrarFallback = !imagemCarregada;
  const mostrarRotulos = mostrarFallback || ocultarRotulosSobreImagem === false;

  return (
    <div
      className={cn(
        "relative mx-auto aspect-square w-full max-w-[420px] select-none",
        className
      )}
    >
      {mostrarFallback ? <MandalaFallback /> : null}

      <img
        src={CAMINHO_IMAGEM_MANDALA}
        alt=""
        aria-hidden="true"
        draggable={false}
        onLoad={() => {
          setImagemCarregada(true);
          setImagemFalhou(false);
        }}
        onError={() => {
          setImagemFalhou(true);
          setImagemCarregada(false);
        }}
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full object-contain",
          "mix-blend-screen",
          imagemFalhou && "hidden"
        )}
      />

      {ATRIBUTOS.map(({ chave, rotulo }) => {
        const valor = atributos[chave];
        const posicao = POSICOES_ATRIBUTOS[chave];

        return (
          <div
            key={chave}
            className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${posicao.left}%`, top: `${posicao.top}%` }}
          >
            <ControleAtributo
              chave={chave}
              rotulo={rotulo}
              valor={valor}
              mostrarRotulo={mostrarRotulos}
              podeAumentar={!bloqueadoAumentar && valor < MAX_INICIAL_ATRIBUTO}
              podeDiminuir={valor > MIN_INICIAL_ATRIBUTO}
              onAlterar={onAlterar}
            />
          </div>
        );
      })}
    </div>
  );
}
