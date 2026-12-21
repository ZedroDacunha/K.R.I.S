"use client";

import { Printer } from "lucide-react";

export interface PropsBotaoImprimir {
  rotulo?: string;
  className?: string;
}

export function BotaoImprimir({
  rotulo = "Imprimir / PDF",
  className = "",
}: PropsBotaoImprimir) {
  const imprimir = () => {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
  };

  return (
    <button
      type="button"
      onClick={imprimir}
      className={`print:hidden inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`.trim()}
    >
      <Printer aria-hidden="true" className="h-3.5 w-3.5" />
      {rotulo}
    </button>
  );
}
