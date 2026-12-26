"use client";

/**
 * PRÉVIA TEMPORÁRIA — não faz parte do projeto.
 *
 * Rota pública (sob /login) usada só para conferir, no navegador, o layout das
 * colunas GRAU e BÔN. da aba de Perícias com valores reais (+0/+5/+10/+15 e
 * -5/0/12/+20). Remover antes de qualquer commit.
 */
import { useMemo, useState } from "react";

import { AbaPericias } from "@/components/ficha/AbaPericias";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

function fichaDeExemplo(): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.progressao = { ...ficha.progressao, nex: 99 };
  // AGI = 0 para exercitar a leitura `2 + d20 + ↓` (atributo 0 pega o menor).
  ficha.atributos = { ...ficha.atributos, agi: 0 };
  const variacoes: Partial<Ficha["pericias"]> = {
    acrobacia: { grau: "destreinado", atributo: "agi", bonus: 0 },
    crime: { grau: "treinado", atributo: "agi", bonus: -5 },
    furtividade: { grau: "veterano", atributo: "agi", bonus: 0 },
    iniciativa: { grau: "expert", atributo: "agi", bonus: 12 },
    pilotagem: { grau: "treinado", atributo: "agi", bonus: 20 },
    pontaria: { grau: "veterano", atributo: "agi", bonus: -99 },
    atletismo: { grau: "expert", atributo: "for", bonus: 99 },
    luta: { grau: "expert", atributo: "pre", bonus: 0 },
    ciencias: { grau: "veterano", atributo: "int", bonus: 5 },
    sobrevivencia: { grau: "treinado", atributo: "pre", bonus: -1 },
  };
  ficha.pericias = { ...ficha.pericias, ...variacoes };
  return ficha;
}

export default function PreviaPericias() {
  const fichaInicial = useMemo(fichaDeExemplo, []);
  const [ficha, setFicha] = useState<Ficha>(fichaInicial);

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      {/* 580px: largura real da coluna de perícias em 1280px */}
      <section className="mx-auto w-[580px] max-w-full" aria-label="Prévia 580px">
        <AbaPericias ficha={ficha} onAtualizar={(parcial) => setFicha((atual) => (typeof parcial === "function" ? parcial(atual) : { ...atual, ...parcial }))} />
      </section>

      {/* 480px: mínimo da track `minmax(480px,1fr)` em xl */}
      <section className="mx-auto mt-6 w-[480px] max-w-full" aria-label="Prévia 480px">
        <AbaPericias ficha={ficha} onAtualizar={() => undefined} />
      </section>
    </main>
  );
}
