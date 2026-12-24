import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  ARTES_HABILIDADES,
  listarArtesHabilidades,
  normalizarSlugHabilidade,
  obterArteHabilidade,
  posicaoDaArteHabilidade,
  resolverArteHabilidade,
} from "@/components/ficha/artesHabilidade";

const RAIZ_PUBLIC = join(process.cwd(), "public");

/** Chaves usadas só nestes testes, removidas no fim de cada caso. */
const CHAVES_DE_TESTE = ["saber_e_poder", "origem:teste", "classe:teste", "xyz"];

afterEach(() => {
  for (const chave of CHAVES_DE_TESTE) delete ARTES_HABILIDADES[chave];
});

describe("slug de habilidade", () => {
  it("remove acentos, pontuação e espaços", () => {
    expect(normalizarSlugHabilidade("Saber é Poder")).toBe("saber_e_poder");
    expect(normalizarSlugHabilidade("Ataque Especial!")).toBe("ataque_especial");
    expect(normalizarSlugHabilidade("  ÀÉÎÕÜ  ")).toBe("aeiou");
    expect(normalizarSlugHabilidade("1d4 + PRE")).toBe("1d4_pre");
  });

  it("não deixa underscore nas pontas", () => {
    expect(normalizarSlugHabilidade("__já era__")).toBe("ja_era");
    expect(normalizarSlugHabilidade("---")).toBe("");
  });
});

describe("busca de arte no manifesto", () => {
  it("devolve null quando a habilidade não tem arte registrada", () => {
    expect(obterArteHabilidade({ id: "uuid-qualquer", nome: "Habilidade Solta" })).toBeNull();
    expect(obterArteHabilidade({})).toBeNull();
    expect(obterArteHabilidade({ id: "", nome: "  " })).toBeNull();
  });

  it("prefere arteId, depois id, depois o id normalizado e por fim o nome", () => {
    ARTES_HABILIDADES["origem:teste"] = { imagem: "/habilidades/origem_teste.jpg" };
    ARTES_HABILIDADES["classe:teste"] = { imagem: "/habilidades/classe_teste.jpg" };
    ARTES_HABILIDADES["saber_e_poder"] = { imagem: "/habilidades/saber_e_poder.jpg" };

    expect(obterArteHabilidade({ arteId: "classe:teste", id: "origem:teste" })?.imagem).toBe(
      "/habilidades/classe_teste.jpg"
    );
    expect(obterArteHabilidade({ id: "origem:teste" })?.imagem).toBe(
      "/habilidades/origem_teste.jpg"
    );
    // Sem entrada pelo id, o nome vira slug.
    expect(obterArteHabilidade({ id: "uuid-qualquer", nome: "Saber é Poder" })?.imagem).toBe(
      "/habilidades/saber_e_poder.jpg"
    );
  });

  it("ignora arteId que não existe e cai para o id", () => {
    ARTES_HABILIDADES["origem:teste"] = { imagem: "/habilidades/origem_teste.jpg" };

    expect(obterArteHabilidade({ arteId: "nao_registrada", id: "origem:teste" })?.imagem).toBe(
      "/habilidades/origem_teste.jpg"
    );
  });
});

describe("resolução da arte de uma habilidade da ficha", () => {
  it("arteId explícito vence a imagem anexada pelo usuário", () => {
    ARTES_HABILIDADES["classe:teste"] = { imagem: "/habilidades/classe_teste.jpg" };

    expect(
      resolverArteHabilidade({
        arteId: "classe:teste",
        imagemUrl: "data:image/png;base64,AAAA",
      })?.imagem
    ).toBe("/habilidades/classe_teste.jpg");
  });

  it("imagem anexada vence a arte achada pelo nome", () => {
    ARTES_HABILIDADES["saber_e_poder"] = { imagem: "/habilidades/saber_e_poder.jpg" };

    const arte = resolverArteHabilidade({
      nome: "Saber é Poder",
      imagemUrl: "https://exemplo.test/minha.png",
    });

    expect(arte?.imagem).toBe("https://exemplo.test/minha.png");
    expect(arte?.modo).toBe("cena");
    expect(arte?.alt).toBe("Imagem de Saber é Poder");
  });

  it("sem imagem e sem manifesto devolve null (cartão limpo, sem 404)", () => {
    expect(resolverArteHabilidade({ id: "sem-arte", nome: "Sem Arte" })).toBeNull();
  });
});

describe("posicionamento da arte", () => {
  it("converte atalhos do Tailwind e mantém CSS livre", () => {
    expect(posicaoDaArteHabilidade()).toBe("center center");
    expect(posicaoDaArteHabilidade("  ")).toBe("center center");
    expect(posicaoDaArteHabilidade("object-bottom")).toBe("bottom center");
    expect(posicaoDaArteHabilidade("object-center")).toBe("center center");
    expect(posicaoDaArteHabilidade("center 45%")).toBe("center 45%");
  });
});

describe("seletor de artes prontas", () => {
  it("lista chave + arte em ordem alfabética pelo rótulo", () => {
    ARTES_HABILIDADES["xyz"] = { imagem: "/habilidades/xyz.jpg", rotulo: "Zulu" };
    ARTES_HABILIDADES["origem:teste"] = { imagem: "/habilidades/origem_teste.jpg", rotulo: "Alfa" };

    const lista = listarArtesHabilidades();

    expect(lista.map((arte) => arte.chave)).toContain("xyz");
    expect(lista.map((arte) => arte.chave)).toContain("origem:teste");
    const rotulos = lista.map((arte) => arte.rotulo ?? arte.chave);
    expect(rotulos).toEqual([...rotulos].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
});

describe("artes já registradas", () => {
  it("Ataque Especial resolve pelo nome e pelo arteId", () => {
    const porNome = obterArteHabilidade({ id: "uuid-qualquer", nome: "Ataque Especial" });

    expect(porNome?.imagem).toBe("/habilidades/ataque_especial.jpg");
    expect(porNome?.modo).toBe("cena");
    expect(porNome?.acentoRgb).toBe("190, 72, 62");
    expect(obterArteHabilidade({ arteId: "ataque_especial" })).toBe(porNome);
  });

  it("a ficha acha a arte sem imagem anexada, ignorando caixa e acento do nome", () => {
    const arte = resolverArteHabilidade({ id: "habilidade-solta", nome: "ataque especial" });

    expect(arte?.imagem).toBe("/habilidades/ataque_especial.jpg");
  });
});

describe("manifesto aponta só para arquivos que existem", () => {
  it("cada entrada usa /habilidades/ e tem arquivo real com mais de 10 KB", () => {
    for (const [chave, arte] of Object.entries(ARTES_HABILIDADES)) {
      expect(arte.imagem.startsWith("/habilidades/"), `${chave}: fora de /habilidades/`).toBe(true);
      expect(arte.imagem, `${chave}: caminho com acento ou espaço`).toMatch(
        /^\/habilidades\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/
      );

      const caminho = join(RAIZ_PUBLIC, arte.imagem.replace(/^\//, ""));
      expect(existsSync(caminho), `${chave}: arquivo ausente -> ${arte.imagem}`).toBe(true);
      expect(statSync(caminho).size, `${chave}: arquivo vazio -> ${arte.imagem}`).toBeGreaterThan(
        10_000
      );
    }
  });

  it("toda arte declara alt descritivo e modo válido", () => {
    for (const [chave, arte] of Object.entries(ARTES_HABILIDADES)) {
      expect(arte.alt?.trim().length ?? 0, `${chave}: sem alt`).toBeGreaterThan(10);
      if (arte.modo) expect(["cena", "recorte"]).toContain(arte.modo);
      if (arte.acentoRgb) {
        expect(arte.acentoRgb, `${chave}: acento fora do formato "r, g, b"`).toMatch(
          /^\d{1,3}, \d{1,3}, \d{1,3}$/
        );
      }
    }
  });
});
