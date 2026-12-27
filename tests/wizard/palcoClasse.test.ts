import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EtapaClasse } from "@/components/wizard/EtapaClasse";
import { criarRascunhoInicial } from "@/components/wizard/estadoWizard";
import type { RascunhoAgente } from "@/components/wizard/estadoWizard";

/**
 * O palco de Classe é um componente de cliente, mas também renderiza no
 * servidor (a página `/agentes/novo` é pré-renderizada). Estes testes garantem
 * que as três classes aparecem lado a lado sem tocar em `window`/`document`.
 */
function montar(rascunho: RascunhoAgente = criarRascunhoInicial()): string {
  return renderToStaticMarkup(
    createElement(EtapaClasse, { rascunho, atualizar: () => undefined })
  );
}

/** Fundo do palco (full-bleed, atrás dos cartões) — só da classe em evidência. */
function fundoDoPalco(html: string): string[] {
  return [...html.matchAll(/<img[^>]*src="(\/classes\/fundos\/[^"]+)"[^>]*data-camada="palco"/g)].map(
    (achado) => achado[1]
  );
}

/** Fundo dentro de cada cartão, atrás do recorte — um por classe. */
function fundosDosCartoes(html: string): string[] {
  return [
    ...html.matchAll(/<img[^>]*src="(\/classes\/fundos\/[^"]+)"[^>]*data-camada="cartao"/g),
  ].map((achado) => achado[1]);
}

describe("palco de classe — renderização", () => {
  it("mostra as três classes ao mesmo tempo, lado a lado", () => {
    const html = montar();

    expect(html).toContain("palco-classe");
    expect(html).toContain("Combatente");
    expect(html).toContain("Especialista");
    expect(html).toContain("Ocultista");
    // Um radiogroup só, com três opções — sem carrossel de uma por vez.
    expect(html.match(/role="radiogroup"/g)?.length).toBe(1);
    expect(html.match(/role="radio"/g)?.length).toBe(3);
  });

  it("marca só a classe do rascunho como ativa", () => {
    const html = montar();
    expect(html.match(/aria-checked="true"/g)?.length).toBe(1);
    expect(html.match(/aria-checked="false"/g)?.length).toBe(2);
  });

  it("carrega a classe escolhida do rascunho", () => {
    const html = montar({ ...criarRascunhoInicial(), classe: "ocultista" });

    expect(html).toContain("Classe Ocultista");
    expect(html).toContain("aria-checked=\"true\"");
  });

  it("mostra PV, PE e Sanidade das três classes vindos do motor", () => {
    const html = montar();

    // NEX 5% e atributos 1: Combatente 20+1 / 2+1 / 12, Especialista 16+1 / 3+1 / 16, Ocultista 12+1 / 4+1 / 20.
    expect(html).toContain(">21<");
    expect(html).toContain(">3<");
    expect(html).toContain(">12<");
    expect(html).toContain(">17<");
    expect(html).toContain(">4<");
    expect(html).toContain(">16<");
    expect(html).toContain(">13<");
    expect(html).toContain(">5<");
    expect(html).toContain(">20<");
  });

  it("mostra os três recortes e o cenário de cada classe atrás deles", () => {
    const html = montar();

    // Os recortes das três classes aparecem nos cards.
    expect(html).toContain('src="/classes/personagens/combatente.png"');
    expect(html).toContain(
      "Dois combatentes da Ordem lado a lado: um espadachim de colete e um agente tático com fuzil, em um arsenal subterrâneo."
    );
    expect(html).toContain('src="/classes/personagens/especialista.png"');
    expect(html).toContain(
      "Dois especialistas lado a lado: um pesquisador de jaleco com óculos e uma técnica de jaqueta, fones e celular na mão, em um arquivo de pesquisa."
    );

    // Cada cartão leva o próprio cenário, atrás do recorte (como no palco de
    // Origem): os três convivem, um por cartão.
    expect(fundosDosCartoes(html)).toEqual([
      "/classes/fundos/combatente.jpg",
      "/classes/fundos/especialista.jpg",
      "/classes/fundos/ocultista.jpg",
    ]);

    // O fundo full-bleed do palco é só o da classe em evidência.
    expect(fundoDoPalco(html)).toEqual(["/classes/fundos/combatente.jpg"]);

    expect(html).toContain('src="/classes/personagens/ocultista.png"');
    expect(html).toContain(
      "Dois ocultistas lado a lado: uma mulher de jaqueta vermelha com a mão erguida e um homem de cabelos grisalhos com um caderno, em um gabinete de estudos ocultos."
    );
  });

  it("troca o cenário full-bleed ao escolher a outra classe", () => {
    const html = montar({ ...criarRascunhoInicial(), classe: "especialista" });

    expect(fundoDoPalco(html)).toEqual(["/classes/fundos/especialista.jpg"]);
    // Os cenários dos cartões e os recortes continuam nos três cards.
    expect(fundosDosCartoes(html)).toHaveLength(3);
    expect(html).toContain('src="/classes/personagens/combatente.png"');
    expect(html).toContain('src="/classes/personagens/especialista.png"');
  });

  it("leva o cenário do Ocultista ao escolhê-lo", () => {
    const html = montar({ ...criarRascunhoInicial(), classe: "ocultista" });

    expect(fundoDoPalco(html)).toEqual(["/classes/fundos/ocultista.jpg"]);
    expect(fundosDosCartoes(html)).toContain("/classes/fundos/ocultista.jpg");
    expect(html).toContain('src="/classes/personagens/ocultista.png"');
  });

  it("declara preload do recorte que o palco vai usar", () => {
    const html = montar();
    // O Next injeta o preload da primeira imagem usada pelo palco.
    expect(html).toMatch(
      /<link rel="preload" as="image" href="\/classes\/(personagens|fundos)\/(combatente|especialista|ocultista)\.(png|jpg)"/
    );
  });

  it("usa o acento da classe ativa na moldura do card", () => {
    const html = montar();

    // Combatente é a inicial do rascunho: acento carmesim 190, 72, 62.
    expect(html).toContain("rgba(190, 72, 62");
  });

  it("descreve cada card para leitores de tela", () => {
    const html = montar();

    expect(html).toContain("Foco em combate e resistência.");
    expect(html).toContain("Versátil e focado em perícias.");
    expect(html).toContain("Rituais e resistência mental.");
    expect(html).toContain("Classe Combatente selecionada");
  });

  it("mantém o NEX e esconde trilha/Transcender em NEX 5%", () => {
    const html = montar();

    expect(html).toContain("classe-nex");
    expect(html).toContain("NEX");
    expect(html).not.toContain("classe-trilha");
    expect(html).not.toContain("Marcar níveis com Transcender");
  });

  it("libera trilha e Transcender a partir de NEX 10%", () => {
    const html = montar({ ...criarRascunhoInicial(), nex: 15 });

    // A escolha da trilha é um botão que abre o modal (não é mais um `select`).
    expect(html).toContain("Trilha (escolhida em NEX 10%)");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("Marcar níveis com Transcender");
    expect(html).toContain("−3 SAN");
    expect(html).toContain("Aplicado agora: −0 SAN");
  });

  it("mostra o desconto de Transcender já aplicado", () => {
    const html = montar({ ...criarRascunhoInicial(), nex: 30, niveisTranscender: [15, 30] });

    expect(html).toContain("Aplicado agora: −6 SAN");
    expect(html).toContain("aria-pressed=\"true\"");
  });
});
