"use client";

/**
 * Mandala dos 5 atributos (Tela 1 do Wizard).
 *
 * Usa a arte `/atributos/pentagrama-atributos.png` (1024×1024, fundo preto
 * puro) como base e sobrepõe um controle limpo na área livre de cada círculo:
 * número grande editável (clique ou setas ↑/↓) e botões discretos `−`/`+`.
 * A arte já traz os nomes dos atributos, então os rótulos só aparecem no
 * fallback SVG (controlado por `ocultarRotulosSobreImagem`).
 *
 * As posições de `POSICOES_ATRIBUTOS` foram calibradas nos círculos da arte
 * (canto superior interno de cada círculo, sobre o espaço vazio). Se a imagem
 * for recortada de outro jeito, basta ajustar esses 5 pares de `%`.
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

/** Raio dos círculos da arte, em `%` do lado do contêiner quadrado. */
export const RAIO_CIRCULO_ATRIBUTO = 10.7;

/**
 * Centro de cada controle sobre a arte, em `%` de `left`/`top` do contêiner
 * quadrado — calibrado nos círculos de `pentagrama-atributos.png`.
 */
export const POSICOES_ATRIBUTOS: Readonly<
  Record<ChaveAtributo, { left: number; top: number }>
> = {
  agi: { left: 46.8, top: 21.6 },
  for: { left: 21.5, top: 39.9 },
  int: { left: 72.8, top: 39.7 },
  pre: { left: 29.7, top: 69.9 },
  vig: { left: 63.5, top: 69.9 },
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

/** Número grande editável + botões `−`/`+` dentro de um círculo da mandala. */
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
    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border/70 sm:h-6 sm:w-6 " +
    "text-muted-foreground transition-all duration-200 hover:border-accent/60 hover:text-accent " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
    "disabled:cursor-not-allowed disabled:opacity-30 " +
    "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100";

  return (
    <div className="relative flex flex-col items-center">
      <div className="flex items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          aria-label={`Diminuir ${rotulo}`}
          disabled={!podeDiminuir}
          onClick={() => definir(valor - 1)}
          className={classeBotao}
        >
          <Minus aria-hidden="true" className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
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
            "w-7 shrink-0 border-0 border-b bg-transparent pb-0.5 text-center sm:w-8",
            "font-[var(--font-mono)] text-2xl font-semibold leading-none tabular-nums",
            "outline-none transition-colors focus:border-accent sm:text-3xl",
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
          <Plus aria-hidden="true" className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
        </button>
      </div>

      {mostrarRotulo ? (
        <p className="absolute left-1/2 top-full mt-1 w-32 -translate-x-1/2 text-center text-[9px] uppercase leading-none tracking-[0.18em] text-muted-foreground">
          {rotulo}
        </p>
      ) : null}
    </div>
  );
}

/** Fallback geométrico exibido enquanto a arte PNG não está disponível. */
function MandalaFallback() {
  const deslocamentoCentro = 4.5;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full text-accent/45"
    >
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
      <circle cx="50" cy="50" r="18" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.45" />
      <text
        x="50"
        y="49.5"
        textAnchor="middle"
        fontSize="3.2"
        letterSpacing="1"
        fill="currentColor"
        opacity="0.7"
      >
        ATRIBUTOS
      </text>

      {ATRIBUTOS.map(({ chave }) => {
        const { left, top } = POSICOES_ATRIBUTOS[chave];
        return (
          <circle
            key={chave}
            cx={left}
            cy={top + deslocamentoCentro}
            r={RAIO_CIRCULO_ATRIBUTO}
            fill="hsl(var(--card) / 0.55)"
            stroke="currentColor"
            strokeWidth="0.45"
            opacity="0.9"
          />
        );
      })}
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
        "relative mx-auto aspect-square w-full max-w-[440px] select-none",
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
