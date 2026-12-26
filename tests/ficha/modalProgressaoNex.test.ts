import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import "@/lib/edicoes/op-1e"; // registra a edição antes de resolver

import {
  ConteudoProgressaoNex,
  GradeConcessoes,
  GradeTranscender,
  ListaMarcos,
} from "@/components/ficha/ModalProgressaoNex";
import { PainelAtributosProgressao } from "@/components/ficha/PainelAtributosProgressao";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { resumoConcessoesNex } from "@/lib/regras/concessoesNex";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";
import { PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { marcosDaClasse } from "@/lib/dados/habilidades";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

function fichaCom(parcial: { nex?: number; niveisTranscender?: number[]; classe?: Ficha["classe"] } = {}): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.classe = parcial.classe ?? "combatente";
  ficha.progressao = {
    ...ficha.progressao,
    nex: parcial.nex ?? 35,
    niveisTranscender: parcial.niveisTranscender ?? [],
  };
  return ficha;
}

/** Props derivadas exatamente como o painel faz (mesma fonte, sem duplicar regra). */
function propsDe(ficha: Ficha, somenteLeitura = false) {
  const classe = CLASSES_POR_CHAVE[ficha.classe];
  return {
    ficha,
    concessoes: resumoConcessoesNex(ficha),
    transcender: calcularPenalidadeTranscender(
      ficha.classe,
      ficha.progressao.nex,
      ficha.progressao.niveisTranscender
    ),
    penalidadePorNivel: classe.penalidadeTranscender,
    onAlternarTranscender: () => undefined,
    somenteLeitura,
  };
}

function classesDe(html: string, recorte: RegExp): string[] {
  return [...html.matchAll(recorte)].map((achado) => (achado[1] ?? "").replaceAll("&amp;", "&"));
}

describe("modal Progressão & NEX", () => {
  it("não renderiza nada no portal durante o SSR", () => {
    const html = renderToStaticMarkup(
      createElement(PainelAtributosProgressao, {
        ficha: fichaCom(),
        onAtualizar: () => undefined,
        resumoDerivados: calcularResumoDerivados(fichaCom()),
      })
    );
    // O diálogo só existe depois do clique (portal no document.body).
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("Progressão da classe");
  });

  it("o painel mostra só o atalho de 1 linha, sem os três blocos", () => {
    const ficha = fichaCom();
    const html = renderToStaticMarkup(
      createElement(PainelAtributosProgressao, {
        ficha,
        onAtualizar: () => undefined,
        resumoDerivados: calcularResumoDerivados(ficha),
      })
    );

    // Atalho presente, com papel de gatilho de diálogo.
    expect(html).toContain("Progressão &amp; NEX");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');

    // Nada de chips de Transcender nem das pílulas de concessão no fluxo:
    // o painel não tem mais botão com `aria-pressed` nem o rótulo dos blocos.
    expect(html).not.toContain('aria-label="Níveis de Transcender"');
    expect(html).not.toContain("· pendente");
    expect(html).not.toContain("Concessões do NEX");
    expect(html).not.toContain("Aumentos de atributo");
    expect(html).not.toContain("SAN aplicados");
    expect(html).not.toContain("Progressão da classe");
    // O único "NEX xx%" que sobra é o do cabeçalho e o do micro-badge do atalho.
    expect(html.match(/NEX 35%/g)?.length).toBe(2);
  });

  it("o atalho resume a Sanidade descontada quando há Transcender aplicado", () => {
    const ficha = fichaCom({ nex: 35, niveisTranscender: [10, 15, 20] });
    const html = renderToStaticMarkup(
      createElement(PainelAtributosProgressao, {
        ficha,
        onAtualizar: () => undefined,
        resumoDerivados: calcularResumoDerivados(ficha),
      })
    );
    expect(html).toContain("−9 SAN");
  });

  it("agrupa concessões em três cartões com contadores", () => {
    const html = renderToStaticMarkup(
      createElement(GradeConcessoes, {
        concessoes: resumoConcessoesNex(fichaCom({ nex: 50 })),
        classe: "combatente",
      })
    );
    expect(html).toContain("Concessões do NEX");
    expect(html).toContain("Aumentos de atributo");
    expect(html).toContain("Graus de treinamento");
    expect(html).toContain("Versatilidade");
    // NEX 50% libera a Versatilidade.
    expect(html).toContain("Liberada");
    const grade = classesDe(html, /class="([^"]*grid-cols-1[^"]*sm:grid-cols-3[^"]*)"/g);
    expect(grade.length).toBe(1);
    expect(grade[0]).toContain("gap-2.5");
  });

  it("mostra os 19 passos de Transcender em grade, com os três estados", () => {
    const ficha = fichaCom({ nex: 35, niveisTranscender: [10, 20, 60] });
    const html = renderToStaticMarkup(createElement(GradeTranscender, propsDe(ficha)));

    for (const passo of PASSOS_TRANSCENDER) {
      expect(html).toContain(`NEX ${passo}%`);
    }
    expect(PASSOS_TRANSCENDER.length).toBe(19);

    // Grade responsiva (2/3/4 colunas), não a coluna vertical antiga.
    const grade = classesDe(html, /class="([^"]*md:grid-cols-4[^"]*)"/g);
    expect(grade.length).toBe(1);
    expect(grade[0]).toContain("grid-cols-2");
    expect(grade[0]).toContain("sm:grid-cols-3");

    // Estado aplicado: marcado, dentro do NEX e com fundo do acento.
    const aplicados = classesDe(html, /class="([^"]*border-accent\/60 bg-accent\/15[^"]*)"/g);
    expect(aplicados.length).toBe(2); // 10 e 20 (60 está marcado, mas acima do NEX 35)
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
    // 60% marcado acima do NEX continua marcado, mas dimmed e rotulado.
    expect(html.match(/aria-pressed="true"/g)?.length).toBe(3);

    // Estado futuro: opacidade + micro-tag.
    const futuros = classesDe(html, /class="([^"]*opacity-55[^"]*)"/g);
    expect(futuros.length).toBeGreaterThan(10);
    expect(html).toContain("· pendente");

    // Total aplicado só conta os níveis <= NEX (10 e 20 → 6 SAN de combatente).
    expect(html).toContain("−6 SAN aplicados");
  });

  it("desabilita os passos quando a ficha é somente leitura", () => {
    const ficha = fichaCom({ nex: 35 });
    const html = renderToStaticMarkup(createElement(GradeTranscender, propsDe(ficha, true)));

    const botoes = [...html.matchAll(/<button[^>]*>/g)].map((achado) => achado[0]);
    expect(botoes.length).toBe(19);
    for (const botao of botoes) {
      expect(botao).toContain("disabled");
      expect(botao).toContain("cursor-not-allowed");
      expect(botao).toContain("Ficha somente leitura");
    }
  });

  it("lista os marcos da classe, destacando os já alcançados", () => {
    const ficha = fichaCom({ nex: 35 });
    const html = renderToStaticMarkup(createElement(ListaMarcos, { ficha }));

    const marcos = marcosDaClasse(ficha.classe);
    expect(marcos.length).toBeGreaterThan(0);
    expect(html).toContain(`Progressão da classe (${marcos.length})`);

    // Duas colunas a partir de `sm`, porcentagem com largura fixa.
    const listas = classesDe(html, /class="([^"]*sm:grid-cols-2[^"]*)"/g);
    expect(listas.length).toBe(1);
    expect(html).toContain("w-10 shrink-0");
    expect(html).toContain("font-semibold");
    // Marco futuro (99%) continua listado.
    expect(html).toContain("99%");
  });

  it("mantém a ordem dos três blocos no conteúdo do modal", () => {
    const ficha = fichaCom({ nex: 35 });
    const html = renderToStaticMarkup(createElement(ConteudoProgressaoNex, propsDe(ficha)));

    const posConcessoes = html.indexOf("Concessões do NEX");
    const posTranscender = html.indexOf("Transcender");
    const posMarcos = html.indexOf("Progressão da classe");

    expect(posConcessoes).toBeGreaterThan(-1);
    expect(posTranscender).toBeGreaterThan(posConcessoes);
    expect(posMarcos).toBeGreaterThan(posTranscender);
    expect(html).toContain("space-y-5");
  });
});
