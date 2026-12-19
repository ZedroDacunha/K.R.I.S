"use client";

/**
 * Seletor de cor de destaque (token `--accent`).
 *
 * - presets sóbrios definidos em `temaStore`;
 * - ajuste fino com `<input type="color">`, convertido para `"H S% L%"`;
 * - prévia ao vivo: `aplicarCorDestaque` escreve `--accent` e
 *   `--accent-foreground` no `documentElement` (persistido no Dexie);
 * - o resto da interface continua usando apenas tokens (`bg-accent`, `text-accent`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useRef, useState } from "react";
import { Check, Palette, RotateCcw } from "lucide-react";

import { Badge, Botao, cn } from "@/components/ui/controles";
import {
  converterHexParaHsl,
  converterHslParaHex,
  COR_DESTAQUE_PADRAO,
  PRESETS_TEMA,
  useTemaStore,
} from "@/store/temaStore";

/** Botão compacto com painel de presets e seletor livre de cor. */
export function SeletorTema({ className }: { className?: string }) {
  const corDestaque = useTemaStore((estado) => estado.corDestaque);
  const aplicarCorDestaque = useTemaStore((estado) => estado.aplicarCorDestaque);
  const selecionarPreset = useTemaStore((estado) => estado.selecionarPreset);
  const restaurarPadrao = useTemaStore((estado) => estado.restaurarPadrao);
  const erro = useTemaStore((estado) => estado.erro);

  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const idErro = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Fecha o painel ao clicar fora ou pressionar Escape.
  useEffect(() => {
    if (!aberto) return;

    const aoClicarFora = (evento: MouseEvent) => {
      const alvo = evento.target as Node | null;
      if (alvo && containerRef.current && !containerRef.current.contains(alvo)) {
        setAberto(false);
      }
    };

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setAberto(false);
    };

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoPressionarTecla);

    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoPressionarTecla);
    };
  }, [aberto]);

  const valorHex = obterHexSeguro(corDestaque);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <Botao
        variante="contorno"
        tamanho="sm"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-controls={aberto ? idPainel : undefined}
        onClick={() => setAberto((anterior) => !anterior)}
      >
        <Palette aria-hidden="true" className="h-4 w-4 text-accent" />
        <span className="hidden sm:inline">Tema</span>
        <span
          aria-hidden="true"
          className="h-3 w-3 rounded-full border border-border"
          // Amostra da cor ATUAL: valor dinâmico vindo do token, não uma cor fixa.
          style={{ backgroundColor: `hsl(${corDestaque})` }}
        />
        <span className="sr-only">Cor de destaque atual: {corDestaque}</span>
      </Botao>

      {aberto ? (
        <div
          id={idPainel}
          role="dialog"
          aria-label="Escolher cor de destaque"
          className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-border bg-card p-4 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Cor de destaque
            </p>
            <Badge variante="destaque">{corDestaque}</Badge>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-1.5" role="group" aria-label="Cores predefinidas">
            {PRESETS_TEMA.map((preset) => {
              const selecionado = preset.hsl === corDestaque;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selecionado}
                  onClick={() => {
                    void selecionarPreset(preset.id);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selecionado
                      ? "border-accent/60 bg-accent/10 text-foreground"
                      : "border-border bg-transparent text-muted-foreground hover:bg-muted"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 rounded-full border border-border"
                    style={{ backgroundColor: `hsl(${preset.hsl})` }}
                  />
                  <span className="flex-1">{preset.nome}</span>
                  {selecionado ? <Check aria-hidden="true" className="h-4 w-4 text-accent" /> : null}
                </button>
              );
            })}
          </div>

          <div className="mt-4 space-y-2">
            <label
              htmlFor={`${idPainel}-cor-livre`}
              className="block text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              Cor personalizada
            </label>
            <input
              id={`${idPainel}-cor-livre`}
              type="color"
              value={valorHex}
              aria-describedby={erro ? idErro : undefined}
              onChange={(evento) => {
                try {
                  void aplicarCorDestaque(converterHexParaHsl(evento.target.value));
                } catch {
                  // Entrada de cor inválida do navegador: mantém a cor atual.
                }
              }}
              className="h-9 w-full cursor-pointer rounded-lg border border-border bg-background p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {erro ? (
            <p id={idErro} role="alert" className="mt-2 text-xs text-vital-pv">
              {erro}
            </p>
          ) : null}

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
            <Botao
              variante="fantasma"
              tamanho="sm"
              onClick={() => {
                void restaurarPadrao();
              }}
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Padrão
            </Botao>
            <Botao variante="contorno" tamanho="sm" onClick={() => setAberto(false)}>
              Fechar
            </Botao>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Converte HSL em hex; se o valor atual for inválido, devolve o padrão. */
function obterHexSeguro(hsl: string): string {
  try {
    return converterHslParaHex(hsl);
  } catch {
    return converterHslParaHex(COR_DESTAQUE_PADRAO);
  }
}
