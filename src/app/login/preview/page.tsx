"use client";

/**
 * PRÉVIA TEMPORÁRIA — não faz parte do projeto.
 *
 * Rota pública (sob /login) usada só para conferir, no navegador, o palco de
 * Classe e a aba de Habilidades com imagem enquanto o app não pode rodar com
 * Supabase nesta sandbox. Remover antes de qualquer commit.
 */
import { useState } from "react";

import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { CabecalhoFicha } from "@/components/ficha/CabecalhoFicha";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { EtapaClasse } from "@/components/wizard/EtapaClasse";
import { criarRascunhoInicial } from "@/components/wizard/estadoWizard";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import type { Ficha } from "@/schemas/ficha";

function fichaDeExemplo(): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.habilidades = [
    {
      id: "origem:academico",
      nome: "Saber é Poder",
      descricao: "Poder concedido pela Origem Acadêmico — exemplo de habilidade sem arte (cartão limpo).",
      custo: null,
      referenciaPagina: "p. 12 do meu material",
    },
    {
      id: "habilidade-ataque-especial",
      nome: "Ataque Especial",
      descricao: "Sem imagem anexada: a arte vem do manifesto, pelo slug do nome.",
      custo: 2,
      referenciaPagina: null,
    },
    {
      id: "teste-com-imagem",
      nome: "Habilidade com imagem anexada",
      descricao: "Aqui a imagem vem de um caminho público, como se o usuário tivesse colado a URL.",
      custo: 2,
      referenciaPagina: null,
      imagemUrl: "/classes/fundos/ocultista.jpg",
    },
  ];

  // Prévia do catálogo do Combatente: a classe já entra com as prontas.
  ficha.classe = "combatente";
  ficha.progressao = { ...ficha.progressao, nex: 55 };
  ficha.habilidades = sincronizarHabilidadesDeClasse(
    ficha.habilidades,
    ficha.classe,
    ficha.progressao.nex
  );

  return ficha;
}

export default function PreviewClasse() {
  const [rascunho, setRascunho] = useState(() => criarRascunhoInicial());
  const [ficha, setFicha] = useState<Ficha>(() => fichaDeExemplo());

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
      <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        Prévia temporária — palco de Classe e aba de Habilidades com imagem. Nada aqui entra no repositório.
      </p>

      <EtapaClasse
        rascunho={rascunho}
        atualizar={(parcial) => setRascunho((atual) => ({ ...atual, ...parcial }))}
      />

      <CabecalhoFicha
        ficha={ficha}
        resumoDerivados={calcularResumoDerivados(ficha)}
        vitaisCalculados={calcularVitaisMaximos({
          classe: ficha.classe,
          atributos: ficha.atributos,
          nex: ficha.progressao.nex,
          niveisTranscender: ficha.progressao.niveisTranscender,
          origemId: ficha.progressao.origemId,
        })}
        onAtualizar={(parcial) =>
          setFicha((atual) =>
            typeof parcial === "function" ? parcial(atual) : { ...atual, ...parcial }
          )
        }
        identidadeAberta={false}
        aoAlternarIdentidade={() => undefined}
      />

      <AbaHabilidades
        ficha={ficha}
        onAtualizar={(parcial) =>
          setFicha((atual) =>
            typeof parcial === "function" ? parcial(atual) : { ...atual, ...parcial }
          )
        }
      />
    </main>
  );
}
