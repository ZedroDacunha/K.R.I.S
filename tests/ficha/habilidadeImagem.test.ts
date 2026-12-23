import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { afterEach, describe, expect, it } from "vitest";

import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { ARTES_HABILIDADES } from "@/components/ficha/artesHabilidade";
import type { Ficha, Habilidade } from "@/schemas/ficha";
import { criarExemploFichaPadrao, fichaSchema, VERSAO_SCHEMA_ATUAL } from "@/schemas/ficha";

const DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";

afterEach(() => {
  delete ARTES_HABILIDADES["teste_cena"];
  delete ARTES_HABILIDADES["teste_recorte"];
});

function fichaCom(habilidade: Partial<Habilidade>): Ficha {
  const ficha = criarExemploFichaPadrao();
  ficha.habilidades = [
    {
      id: "habilidade-teste",
      nome: "Habilidade Teste",
      descricao: "Descrição da habilidade de teste.",
      custo: null,
      referenciaPagina: null,
      ...habilidade,
    },
  ];
  return ficha;
}

function montar(ficha: Ficha): string {
  return renderToStaticMarkup(
    createElement(AbaHabilidades, { ficha, onAtualizar: () => undefined })
  );
}

describe("imagem nas habilidades — schema", () => {
  it("mantém a ficha antiga válida, sem imagem e na versão 1.0.0", () => {
    const ficha = fichaSchema.parse(criarExemploFichaPadrao());

    expect(ficha.versaoSchema).toBe(VERSAO_SCHEMA_ATUAL);
    expect(ficha.versaoSchema).toBe("1.0.0");
    expect(ficha.habilidades[0].imagemUrl).toBeUndefined();
    expect(ficha.habilidades[0].arteId).toBeUndefined();
  });

  it("aceita imagemUrl e arteId opcionais", () => {
    const ficha = fichaSchema.parse(
      fichaCom({ imagemUrl: DATA_URL, arteId: "teste_cena" })
    );

    expect(ficha.habilidades[0].imagemUrl).toBe(DATA_URL);
    expect(ficha.habilidades[0].arteId).toBe("teste_cena");
  });

  it("continua recusando campo desconhecido no item (schema estrito)", () => {
    const invalida = { ...fichaCom({}), habilidades: [{ ...fichaCom({}).habilidades[0], cor: "azul" }] };

    expect(fichaSchema.safeParse(invalida).success).toBe(false);
  });

  it("recusa imagem acima do limite de 500 KB", () => {
    const gigante = `data:image/png;base64,${"A".repeat(800_000)}`;
    expect(fichaSchema.safeParse(fichaCom({ imagemUrl: gigante })).success).toBe(false);
  });
});

describe("imagem nas habilidades — cartão da aba", () => {
  it("sem arte, o cartão não renderiza nenhuma <img>", () => {
    const html = montar(fichaCom({}));

    expect(html).toContain("Habilidade Teste");
    expect(html).not.toContain("<img");
  });

  it("mostra a imagem anexada pelo usuário com alt do nome", () => {
    const html = montar(fichaCom({ imagemUrl: DATA_URL }));

    expect(html).toContain(`src="${DATA_URL}"`);
    expect(html).toContain('alt="Imagem de Habilidade Teste"');
    // Modo padrão da imagem anexada é cena (cobre a moldura).
    expect(html).toContain("object-cover");
  });

  it("usa a arte do manifesto quando o arteId aponta para ela", () => {
    ARTES_HABILIDADES["teste_recorte"] = {
      imagem: "/habilidades/teste_recorte.png",
      modo: "recorte",
      posicao: "object-bottom",
      acentoRgb: "214, 158, 76",
      alt: "Recorte de teste com fundo transparente",
    };

    const html = montar(fichaCom({ arteId: "teste_recorte" }));

    expect(html).toContain('src="/habilidades/teste_recorte.png"');
    expect(html).toContain('alt="Recorte de teste com fundo transparente"');
    // Recorte transparente é contido, não esticado.
    expect(html).toContain("object-contain");
    expect(html).toContain("object-position:bottom center");
    expect(html).toContain("rgba(214, 158, 76");
  });

  it("habilidade chamada Ataque Especial mostra a arte registrada no manifesto", () => {
    const html = montar(fichaCom({ nome: "Ataque Especial" }));

    expect(html).toContain('src="/habilidades/ataque_especial.jpg"');
    expect(html).toContain(
      'alt="Mão enfaixada empunhando uma faca de caça serrilhada contra um clarão vermelho e faíscas, num beco de tijolos."'
    );
    expect(html).toContain("rgba(190, 72, 62");
  });

  it("a imagem anexada vence a arte do manifesto achada pelo nome", () => {
    ARTES_HABILIDADES["teste_cena"] = {
      imagem: "/habilidades/teste_cena.jpg",
      modo: "cena",
      alt: "Cena de teste",
    };

    const html = montar(
      fichaCom({ nome: "Teste Cena", imagemUrl: "https://exemplo.test/minha.png" })
    );

    expect(html).toContain('src="https://exemplo.test/minha.png"');
    expect(html).not.toContain('src="/habilidades/teste_cena.jpg"');
  });
});
