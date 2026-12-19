/**
 * Barra sutil de recurso vital (PV, PE ou Sanidade).
 *
 * Usa exclusivamente os tokens de estado vital de `src/app/globals.css`
 * (`--vital-pv`, `--vital-pe`, `--vital-sanidade` mapeados no `@theme inline`)
 * — nenhuma cor é escrita diretamente no componente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { cn } from "@/components/ui/controles";

/** Variantes de recurso vital disponíveis. */
export type VarianteVital = "pv" | "pe" | "sanidade";

const CLASSES_VITAL: Record<VarianteVital, { barra: string; texto: string }> = {
  pv: { barra: "bg-vital-pv", texto: "text-vital-pv" },
  pe: { barra: "bg-vital-pe", texto: "text-vital-pe" },
  sanidade: { barra: "bg-vital-sanidade", texto: "text-vital-sanidade" },
};

export interface PropsBarraVital {
  /** Rótulo curto em PT-BR (ex.: "PV"). */
  rotulo: string;
  /** Valor atual do recurso. */
  atual: number;
  /** Valor máximo (já recalculado pelo motor). */
  maximo: number;
  /** Valor temporário, exibido à parte e nunca somado ao máximo. */
  temporario?: number;
  variante: VarianteVital;
  /** Versão compacta (usada nos cartões da lista de agentes). */
  compacta?: boolean;
}

/** Barra de recurso vital com valor atual, máximo e temporário. */
export function BarraVital({
  rotulo,
  atual,
  maximo,
  temporario = 0,
  variante,
  compacta = false,
}: PropsBarraVital) {
  const classes = CLASSES_VITAL[variante];
  const maximoSeguro = Math.max(0, maximo);
  const percentual =
    maximoSeguro > 0 ? Math.min(100, Math.max(0, (atual / maximoSeguro) * 100)) : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={cn("font-semibold uppercase tracking-wide", classes.texto)}>{rotulo}</span>
        <span className="tabular-nums text-muted-foreground">
          {atual} / {maximoSeguro}
          {temporario > 0 ? (
            <span className={cn("ml-1 font-medium", classes.texto)}>+{temporario} temp.</span>
          ) : null}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${rotulo}: ${atual} de ${maximoSeguro}`}
        aria-valuemin={0}
        aria-valuemax={maximoSeguro}
        aria-valuenow={Math.min(atual, maximoSeguro)}
        className={cn("w-full overflow-hidden rounded-full bg-muted", compacta ? "h-1.5" : "h-2")}
      >
        <div
          className={cn("h-full rounded-full transition-all", classes.barra)}
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  );
}
