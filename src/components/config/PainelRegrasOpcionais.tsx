"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Botao } from "@/components/ui/controles";
import {
  DESCRICOES_REGRAS_OPCIONAIS,
  REGRAS_OPCIONAIS_PADRAO,
  validarRegrasOpcionais,
} from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";
import {
  lerRegrasGlobais,
  salvarRegrasGlobais,
  salvarOverrideRegrasFicha,
} from "@/lib/config/regrasOpcionaisStorage";

export interface PropsPainelRegrasOpcionais {
  aberto: boolean;
  modo: "global" | "ficha";
  fichaId?: string;
  globais?: RegrasOpcionais;
  overrideFicha?: RegrasOpcionais | null;
  aoFechar: () => void;
  aoAplicar?: (globais: RegrasOpcionais, overrideFicha: RegrasOpcionais | null) => void;
}

const AVISO = "Estas regras opcionais são variantes genéricas de mesa salvas localmente no navegador — não alteram o arquivo JSON (versaoSchema: 1.0.0) nem reproduzem regras de suplementos oficiais.";

export function PainelRegrasOpcionais({
  aberto, modo, fichaId, globais, overrideFicha = null, aoFechar, aoAplicar,
}: PropsPainelRegrasOpcionais) {
  const id = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const [origem, setOrigem] = useState<"global" | "personalizada">(overrideFicha === null ? "global" : "personalizada");
  const [valores, setValores] = useState<RegrasOpcionais>(validarRegrasOpcionais(overrideFicha ?? globais ?? lerRegrasGlobais()));

  useEffect(() => {
    if (!aberto) return;
    setOrigem(overrideFicha === null ? "global" : "personalizada");
    setValores(validarRegrasOpcionais(overrideFicha ?? globais ?? lerRegrasGlobais()));
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const tecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") { aoFechar(); return; }
      if (evento.key !== "Tab") return;
      const elementos = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!elementos?.length) return;
      const primeiro = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("keydown", tecla); anterior?.focus(); };
  }, [aberto, overrideFicha, globais, aoFechar]);

  if (!aberto) return null;

  const alterar = (chave: keyof RegrasOpcionais, marcado: boolean) => {
    setValores((atual) => validarRegrasOpcionais({ ...atual, [chave]: marcado }));
  };
  const restaurar = () => setValores({ ...REGRAS_OPCIONAIS_PADRAO });
  const aplicar = () => {
    if (modo === "global") {
      salvarRegrasGlobais(valores);
      aoAplicar?.(valores, null);
    } else if (fichaId) {
      const override = origem === "global" ? null : valores;
      salvarOverrideRegrasFicha(fichaId, override);
      aoAplicar?.(globais ?? lerRegrasGlobais(), override);
    }
    aoFechar();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-background/80 p-2 backdrop-blur-sm sm:items-center"
      onMouseDown={(evento) => { if (evento.target === evento.currentTarget) aoFechar(); }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
      >
        <header className="mb-4 space-y-1">
          <h2 id={`${id}-titulo`} className="text-lg font-semibold">Regras opcionais</h2>
          <p className="text-xs leading-relaxed text-muted-foreground">{AVISO}</p>
        </header>

        {modo === "ficha" ? (
          <fieldset className="mb-4 space-y-2 rounded-lg border border-border p-3">
            <legend className="px-1 text-xs font-semibold text-muted-foreground">Origem das regras desta ficha</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name={`${id}-origem`} checked={origem === "global"} onChange={() => setOrigem("global")} />
              Usar padrão global
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name={`${id}-origem`} checked={origem === "personalizada"} onChange={() => setOrigem("personalizada")} />
              Personalizar apenas nesta ficha
            </label>
            <p className="text-[11px] text-muted-foreground">
              {origem === "global" ? "Esta ficha herda as regras padrão do navegador." : "As opções abaixo ficam salvas somente para esta ficha."}
            </p>
          </fieldset>
        ) : null}

        <div className="space-y-3">
          {DESCRICOES_REGRAS_OPCIONAIS.map((regra) => (
            <label key={regra.chave} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
              <input
                type="checkbox"
                checked={valores[regra.chave]}
                disabled={modo === "ficha" && origem === "global"}
                onChange={(evento) => alterar(regra.chave, evento.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{regra.titulo}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{regra.descricao}</span>
                {regra.aviso ? <span className="mt-1 block text-[11px] text-muted-foreground">{regra.aviso}</span> : null}
              </span>
            </label>
          ))}
        </div>

        <footer className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Botao variante="contorno" tamanho="sm" onClick={restaurar}>Restaurar padrão (op-1e)</Botao>
          <div className="flex justify-end gap-2">
            <Botao variante="fantasma" tamanho="sm" onClick={aoFechar}>Fechar</Botao>
            <Botao tamanho="sm" onClick={aplicar}>Aplicar</Botao>
          </div>
        </footer>
      </section>
    </div>
  );
}
