"use client";

/**
 * Mandala dos 5 atributos — componente único do Wizard, da Ficha e da ficha
 * compartilhada.
 *
 * A arte `public/atributos/pentagrama-atributos.png` já traz os nomes dos
 * atributos, então **nenhum rótulo HTML** é desenhado sobre ela: os valores
 * ficam na área livre superior de cada círculo e o SVG de fallback só existe
 * quando o PNG falha (`erroImagem`). O PNG é RGBA com fundo 100% transparente
 * (o próprio texto "ATRIBUTOS" do círculo central é um recorte), então ele se
 * apoia em `--background`/`--card` de qualquer tema, sem quadrado preto.
 *
 * Modos:
 * - `criacao` (Wizard): valores editáveis em `[0, 3]`, `−`/`+` e setas ↑/↓.
 * - `ficha`: número clicável rola o atributo (`.dado-rolando`); o lápis
 *   alterna a edição livre (`>= 0`, sem teto de criação).
 * - `leitura` (ficha compartilhada): só os números.
 *
 * Escala por *container queries* (`cqi`), então funciona largo no Wizard e
 * compacto na coluna da ficha. Na impressão A4 a arte é invertida por CSS
 * (`.mandala-atributos-imagem`), saindo escura no papel branco.
 *
 * Nenhuma fórmula vive aqui: os limites vêm de `src/lib/dados/atributos.ts`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Pencil, Plus } from "lucide-react";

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
 * quadrado (aplicado com `translate(-50%, -50%)`). Calibrado na área vazia
 * superior de cada círculo de `pentagrama-atributos.png`, acima dos nomes
 * impressos na imagem.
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

/** Duração da animação `.dado-rolando` no número. */
const DURACAO_ROLAGEM_MS = 620;

/** Tamanho do número, proporcional ao contêiner (`cqi`). */
const CLASSES_VALOR =
  "font-[var(--font-mono)] font-semibold leading-none tabular-nums " +
  "text-[clamp(1.25rem,8.5cqi,2.25rem)]";

/** Botões `−`/`+` proporcionais ao contêiner. */
const CLASSES_BOTAO =
  "mandala-botao-atributo flex shrink-0 items-center justify-center rounded-full " +
  "border border-border/70 bg-transparent " +
  "w-[clamp(1.25rem,6.5cqi,1.75rem)] h-[clamp(1.25rem,6.5cqi,1.75rem)] " +
  "text-muted-foreground hover:border-accent/60 hover:text-accent " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
  "disabled:cursor-not-allowed disabled:opacity-30";

/** Modo de uso da mandala. */
export type ModoMandalaAtributos = "criacao" | "ficha" | "leitura";

export interface PropsMandalaAtributos {
  /** Valores atuais dos 5 atributos. */
  atributos: Record<ChaveAtributo, number>;
  /** `criacao` (Wizard), `ficha` (rolagem + edição) ou `leitura`. */
  modo?: ModoMandalaAtributos;
  /** Chamado quando o valor muda (criação ou edição na ficha). */
  onAlterar?: (chave: ChaveAtributo, valor: number) => void;
  /** Chamado ao clicar no número no modo `ficha` (rolagem do atributo). */
  onRolar?: (chave: ChaveAtributo, valor: number) => void;
  /** Criação: reserva de pontos esgotada bloqueia o `+` de todos. */
  bloqueadoAumentar?: boolean;
  className?: string;
}

interface PropsAtributo {
  chave: ChaveAtributo;
  rotulo: string;
  valor: number;
  /** Mostra o campo editável (criação ou ficha em modo edição). */
  editavel: boolean;
  /** Mostra os botões `−`/`+` ao lado do número. */
  comBotoes: boolean;
  /** Clique no número rola o atributo (modo ficha fora da edição). */
  rolavel: boolean;
  /** Aplicado por um instante para a animação `.dado-rolando`. */
  rolando: boolean;
  minimo: number;
  maximo?: number;
  podeAumentar: boolean;
  onAlterar: (chave: ChaveAtributo, valor: number) => void;
  onRolar?: (chave: ChaveAtributo, valor: number) => void;
}

/** Um atributo sobre a arte: número editável, rolável ou apenas leitura. */
function Atributo({
  chave,
  rotulo,
  valor,
  editavel,
  comBotoes,
  rolavel,
  rolando,
  minimo,
  maximo,
  podeAumentar,
  onAlterar,
  onRolar,
}: PropsAtributo) {
  const [texto, setTexto] = useState(String(valor));

  // Sincroniza quando o valor muda por fora (motor, botões, teclado).
  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  const limitar = useCallback(
    (numero: number) => {
      const inteiro = Math.trunc(numero);
      const comPiso = Math.max(minimo, inteiro);
      return maximo === undefined ? comPiso : Math.min(maximo, comPiso);
    },
    [minimo, maximo]
  );

  const definir = (numero: number) => {
    if (!editavel) return;
    const limitado = limitar(numero);
    if (limitado === valor) {
      setTexto(String(valor));
      return;
    }
    onAlterar(chave, limitado);
  };

  const podeDiminuir = editavel && valor > minimo;
  const podeSubir = editavel && podeAumentar && (maximo === undefined || valor < maximo);

  const classesNumero = cn(
    CLASSES_VALOR,
    "border-b pb-[0.08em] text-center transition-colors",
    rolando && "dado-rolando",
    valor === 0
      ? "border-estado-sobrecarga/80 text-estado-sobrecarga"
      : "border-foreground/75 text-foreground"
  );

  return (
    <div className="relative flex flex-col items-center">
      <div className="flex items-center gap-[0.35cqi]">
        {comBotoes ? (
          <button
            type="button"
            aria-label={`Diminuir ${rotulo}`}
            disabled={!podeDiminuir}
            onClick={() => definir(valor - 1)}
            className={CLASSES_BOTAO}
          >
            <Minus aria-hidden="true" className="h-[45%] w-[45%]" />
          </button>
        ) : null}

        {editavel ? (
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            aria-label={`${rotulo} (${chave.toUpperCase()}): valor do atributo`}
            value={texto}
            onChange={(evento) => {
              const digitos = evento.target.value.replace(/[^0-9]/g, "");
              if (digitos.length === 0) {
                setTexto("");
                return;
              }
              const limitado = limitar(Number(digitos));
              setTexto(String(limitado));
              if (limitado !== valor) onAlterar(chave, limitado);
            }}
            onKeyDown={(evento) => {
              if (evento.key === "ArrowUp") {
                evento.preventDefault();
                if (podeSubir) definir(valor + 1);
                return;
              }
              if (evento.key === "ArrowDown") {
                evento.preventDefault();
                if (podeDiminuir) definir(valor - 1);
              }
            }}
            onBlur={() => setTexto(String(valor))}
            className={cn(
              classesNumero,
              "w-[1.6em] bg-transparent outline-none focus:border-accent"
            )}
          />
        ) : rolavel ? (
          <button
            type="button"
            title={`Rolar ${rotulo} (valor ${valor})`}
            aria-label={`Rolar ${rotulo} (valor ${valor})`}
            onClick={() => onRolar?.(chave, valor)}
            className={cn(
              classesNumero,
              "cursor-pointer bg-transparent px-[0.1em] hover:border-accent hover:text-accent",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            {valor}
          </button>
        ) : (
          <span className={cn(classesNumero, "px-[0.1em]")}>{valor}</span>
        )}

        {comBotoes ? (
          <button
            type="button"
            aria-label={`Aumentar ${rotulo}`}
            disabled={!podeSubir}
            onClick={() => definir(valor + 1)}
            className={CLASSES_BOTAO}
          >
            <Plus aria-hidden="true" className="h-[45%] w-[45%]" />
          </button>
        ) : null}
      </div>

      {!editavel && !rolavel ? (
        <span className="sr-only">
          {rotulo}: {valor}
        </span>
      ) : null}
    </div>
  );
}

/** Fallback geométrico: existe **apenas** quando a arte não carrega. */
function MandalaFallback() {
  const deslocamentoCentro = 4.5;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full text-accent/45"
    >
      <polygon
        points="50,26 79,44 68,78 32,78 21,44"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.4"
        opacity="0.6"
      />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="0.3" strokeDasharray="6 3" opacity="0.3" />
      <circle cx="50" cy="50" r="17" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.45" />
      <text x="50" y="49.5" textAnchor="middle" fontSize="3.2" letterSpacing="1" fill="currentColor" opacity="0.7">
        ATRIBUTOS
      </text>

      {ATRIBUTOS.map(({ chave }) => {
        const { left, top } = POSICOES_ATRIBUTOS[chave];
        return (
          <g key={chave}>
            <circle
              cx={left}
              cy={top + deslocamentoCentro}
              r={RAIO_CIRCULO_ATRIBUTO}
              fill="hsl(var(--card) / 0.5)"
              stroke="currentColor"
              strokeWidth="0.45"
              opacity="0.85"
            />
            <text
              x={left}
              y={top + deslocamentoCentro + 8.4}
              textAnchor="middle"
              fontSize="2.6"
              letterSpacing="0.5"
              fill="currentColor"
              opacity="0.8"
            >
              {chave.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Mandala interativa dos 5 atributos. */
export function MandalaAtributos({
  atributos,
  modo = "leitura",
  onAlterar,
  onRolar,
  bloqueadoAumentar = false,
  className,
}: PropsMandalaAtributos) {
  const [erroImagem, setErroImagem] = useState(false);
  const [editando, setEditando] = useState(false);
  const [rolando, setRolando] = useState<ChaveAtributo | null>(null);
  const tempoRolagem = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tempoRolagem.current) clearTimeout(tempoRolagem.current);
    };
  }, []);

  const alterar = useCallback(
    (chave: ChaveAtributo, valor: number) => {
      onAlterar?.(chave, valor);
    },
    [onAlterar]
  );

  const rolar = useCallback(
    (chave: ChaveAtributo, valor: number) => {
      onRolar?.(chave, valor);
      setRolando(chave);
      if (tempoRolagem.current) clearTimeout(tempoRolagem.current);
      tempoRolagem.current = setTimeout(() => setRolando(null), DURACAO_ROLAGEM_MS);
    },
    [onRolar]
  );

  const ehFicha = modo === "ficha";
  const ehCriacao = modo === "criacao";
  const editavel = (ehCriacao || (ehFicha && editando)) && Boolean(onAlterar);
  const rolavel = ehFicha && !editando && Boolean(onRolar);

  return (
    <div
      className={cn(
        "relative mx-auto aspect-square w-full select-none @container",
        className
      )}
    >
      {erroImagem ? <MandalaFallback /> : null}

      <img
        src={CAMINHO_IMAGEM_MANDALA}
        alt=""
        aria-hidden="true"
        draggable={false}
        onLoad={() => setErroImagem(false)}
        onError={() => setErroImagem(true)}
        className={cn(
          "mandala-atributos-imagem pointer-events-none block h-full w-full select-none object-contain",
          "bg-transparent mix-blend-screen brightness-95 contrast-125",
          "print:invert print:mix-blend-normal print:brightness-100 print:contrast-100",
          erroImagem && "hidden"
        )}
      />

      {ehFicha ? (
        <button
          type="button"
          onClick={() => setEditando((valor) => !valor)}
          aria-pressed={editando}
          aria-label={editando ? "Concluir edição dos atributos" : "Editar atributos"}
          title={editando ? "Concluir edição dos atributos" : "Editar atributos"}
          className={cn(
            "absolute right-0 top-0 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border",
            "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            editando
              ? "border-accent/70 bg-accent/15 text-accent"
              : "border-border/70 bg-transparent text-muted-foreground hover:text-accent"
          )}
        >
          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      ) : null}

      {ATRIBUTOS.map(({ chave, rotulo }) => {
        const posicao = POSICOES_ATRIBUTOS[chave];
        const valor = atributos[chave];

        return (
          <div
            key={chave}
            className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${posicao.left}%`, top: `${posicao.top}%` }}
          >
            <Atributo
              chave={chave}
              rotulo={rotulo}
              valor={valor}
              editavel={editavel}
              comBotoes={editavel}
              rolavel={rolavel}
              rolando={rolando === chave}
              minimo={MIN_INICIAL_ATRIBUTO}
              maximo={ehCriacao ? MAX_INICIAL_ATRIBUTO : undefined}
              podeAumentar={!ehCriacao || !bloqueadoAumentar}
              onAlterar={alterar}
              onRolar={rolar}
            />
          </div>
        );
      })}
    </div>
  );
}
