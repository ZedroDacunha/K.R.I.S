"use client";

/**
 * Gatilho da escolha de trilha: um botão com a trilha atual que abre o
 * `ModalTrilhas`. Usado no wizard, na aba de Habilidades e em "Editar
 * identidade" — os três com o mesmo comportamento.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { ChevronDown, ListTree } from "lucide-react";

import { CLASSES_CAMPO, cn } from "@/components/ui/controles";
import type { ChaveClasse } from "@/lib/dados/classes";
import { trilhaPorChave } from "@/lib/dados/habilidades/trilhas";

import { ModalTrilhas } from "./ModalTrilhas";

export interface PropsSeletorTrilha {
  classe: ChaveClasse;
  /** NEX atual, para o modal marcar o que já está liberado. */
  nex: number;
  /** Trilha atual: slug oficial, `"autoral"` ou `""`. */
  valor: string;
  /** Nome livre da trilha de autoria própria (aparece no botão). */
  nomeAutoral?: string | null;
  /** `""` = sem trilha; `"autoral"` = de minha autoria; outro = slug oficial. */
  onChange: (valor: string) => void;
  rotulo?: string;
  ajuda?: string;
  disabled?: boolean;
  className?: string;
}

/** Botão + modal de escolha de trilha. */
export function SeletorTrilha({
  classe,
  nex,
  valor,
  nomeAutoral = null,
  onChange,
  rotulo = "Trilha",
  ajuda,
  disabled = false,
  className,
}: PropsSeletorTrilha) {
  const idBase = useId();
  const [aberto, setAberto] = useState(false);

  const oficial = trilhaPorChave(valor);
  const autoral = valor === "autoral";
  const nomeNoBotao = oficial
    ? oficial.nome
    : autoral
      ? (nomeAutoral ?? "").trim() || "De minha autoria"
      : "Escolher trilha";

  return (
    <div className={cn("space-y-1.5", className)}>
      <span
        id={`${idBase}-rotulo`}
        className="block text-xs font-medium uppercase tracking-wide text-muted-foreground"
      >
        {rotulo}
      </span>

      <button
        type="button"
        id={`${idBase}-botao`}
        onClick={() => setAberto(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-labelledby={`${idBase}-rotulo ${idBase}-botao`}
        className={cn(
          CLASSES_CAMPO,
          "flex items-center justify-between gap-2 text-left",
          !oficial && !autoral && "text-muted-foreground"
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <ListTree aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate">{nomeNoBotao}</span>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {ajuda ? <p className="text-[11px] leading-snug text-muted-foreground">{ajuda}</p> : null}

      <ModalTrilhas
        aberto={aberto}
        classe={classe}
        nex={nex}
        valor={valor}
        onFechar={() => setAberto(false)}
        onEscolher={(novo) => onChange(novo)}
      />
    </div>
  );
}
