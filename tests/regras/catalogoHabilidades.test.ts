import { describe, expect, it } from "vitest";

import { HABILIDADES_PRONTAS } from "@/lib/dados/habilidades";
import { PODERES_COMBATE } from "@/lib/dados/habilidades/poderesCombate";
import { PODERES_ESPECIALISTA } from "@/lib/dados/habilidades/poderesEspecialista";
import { PODERES_OCULTISTA } from "@/lib/dados/habilidades/poderesOcultista";
import { PODERES_PARANORMAIS } from "@/lib/dados/habilidades/poderesParanormais";
import {
  CATALOGO_HABILIDADES,
  CLASSES_HABILIDADE,
  contarPorClasse,
  filtrarCatalogo,
  itemCatalogoPorId,
  itensDaClasse,
  tiposDaClasse,
} from "@/lib/regras/catalogoHabilidades";
import { criarExemploFichaPadrao, fichaSchema, habilidadeSchema } from "@/schemas/ficha";

describe("catálogo central de habilidades", () => {
  it("tem ids únicos e coerentes com o prefixo", () => {
    const ids = CATALOGO_HABILIDADES.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const item of CATALOGO_HABILIDADES) {
      const prefixoValido =
        item.id === `classe:${item.arteId}` ||
        item.id === `poder:${item.arteId}` ||
        item.id === `poder_esp:${item.arteId}` ||
        item.id === `poder_ocu:${item.arteId}` ||
        item.id === `poder_par:${item.arteId}`;
      expect(prefixoValido).toBe(true);
      expect(item.classes.length).toBeGreaterThan(0);
      expect(item.nome.trim().length).toBeGreaterThan(0);
    }
  });

  it("cobre todas as habilidades prontas e todos os poderes de combatente", () => {
    for (const definicao of HABILIDADES_PRONTAS) {
      expect(itemCatalogoPorId(`classe:${definicao.chave}`)).not.toBeNull();
    }

    for (const poder of PODERES_COMBATE) {
      const item = itemCatalogoPorId(`poder:${poder.chave}`);
      expect(item).not.toBeNull();
      expect(item?.nome).toBe(poder.nome);
      expect(item?.nexMinimo).toBe(poder.nexMinimo);
      expect(item?.custoPe).toBe(poder.custoPe ?? undefined);
      expect(item?.permiteRepetir === true).toBe(poder.repetivel === true);
    }
  });

  it("cobre todos os poderes de especialista, com prefixo próprio", () => {
    for (const poder of PODERES_ESPECIALISTA) {
      const item = itemCatalogoPorId(`poder_esp:${poder.chave}`);
      expect(item).not.toBeNull();
      expect(item?.nome).toBe(poder.nome);
      expect(item?.classes).toEqual(["especialista"]);
      expect(item?.tipo).toBe("poder");
      expect(item?.nexMinimo).toBe(poder.nexMinimo);
      expect(item?.custoPe).toBe(poder.custoPe ?? undefined);
      expect(item?.permiteRepetir === true).toBe(poder.repetivel === true);
      expect(item?.resumo).toBe(poder.resumo);
    }

    // Prefixos distintos: o mesmo nome pode existir nas duas listas sem colidir.
    expect(itemCatalogoPorId("poder:artista_marcial")).not.toBeNull();
    expect(itemCatalogoPorId("poder_esp:artista_marcial")).not.toBeNull();
    expect(itemCatalogoPorId("poder_esp:inexistente")).toBeNull();
  });

  it("lista as classes nas abas com contagem", () => {
    expect(CLASSES_HABILIDADE).toEqual([
      "combatente",
      "especialista",
      "ocultista",
      "paranormais",
    ]);

    const contagem = contarPorClasse();
    expect(contagem.combatente).toBe(PODERES_COMBATE.length + 1);
    // Eclético, Perito, Engenhosidade + os 15 poderes de especialista.
    expect(contagem.especialista).toBe(PODERES_ESPECIALISTA.length + 3);
    // Escolhido pelo Outro Lado, Camuflar Ocultismo, Criar Selo, Envolto em
    // Mistério + os 13 poderes de ocultista.
    expect(contagem.ocultista).toBe(PODERES_OCULTISTA.length + 4);
    expect(contagem.paranormais).toBe(PODERES_PARANORMAIS.length);
    expect(itensDaClasse("combatente").every((item) => item.classes.includes("combatente"))).toBe(
      true
    );
  });

  it("filtra por tipo e só mostra tipos existentes na classe", () => {
    const poderes = filtrarCatalogo({ classe: "combatente", tipo: "poder" });
    expect(poderes.every((item) => item.tipo === "poder")).toBe(true);
    expect(poderes).toHaveLength(PODERES_COMBATE.length);

    expect(filtrarCatalogo({ classe: "combatente", tipo: "base" }).map((item) => item.nome)).toEqual(
      ["Ataque Especial"]
    );

    expect(tiposDaClasse("combatente")).toEqual(["base", "poder"]);
    expect(tiposDaClasse("especialista")).toEqual(["base", "poder"]);
    expect(tiposDaClasse("paranormais")).toEqual(["poder"]);

    const poderesEspecialista = filtrarCatalogo({ classe: "especialista", tipo: "poder" });
    expect(poderesEspecialista).toHaveLength(PODERES_ESPECIALISTA.length);
    expect(poderesEspecialista.every((item) => item.id.startsWith("poder_esp:"))).toBe(true);
  });

  it("busca sem acento por nome, resumo e pré-requisito", () => {
    const porNome = filtrarCatalogo({ classe: "combatente", busca: "protecao pesada" });
    expect(porNome.map((item) => item.nome)).toContain("Proteção Pesada");

    const porPreRequisito = filtrarCatalogo({ classe: "combatente", busca: "iniciativa" });
    expect(porPreRequisito.map((item) => item.nome)).toContain("Saque Rápido");

    const porResumo = filtrarCatalogo({ classe: "ocultista", busca: "rituais" });
    expect(porResumo.map((item) => item.nome)).toContain("Escolhido pelo Outro Lado");

    const porPreRequisitoEspecialista = filtrarCatalogo({
      classe: "especialista",
      busca: "tecnologia",
    });
    expect(porPreRequisitoEspecialista.map((item) => item.nome)).toContain("Hacker");
  });

  it("filtra pelo NEX quando pedido e mantém tudo fora do filtro", () => {
    const liberados = filtrarCatalogo({
      classe: "combatente",
      apenasLiberados: true,
      nex: 15,
    });
    expect(liberados.every((item) => (item.nexMinimo ?? 0) <= 15)).toBe(true);
    expect(liberados.map((item) => item.nome)).not.toContain("Segurar o Gatilho");
    expect(filtrarCatalogo({ classe: "combatente" })).toHaveLength(PODERES_COMBATE.length + 1);
  });

  it("mapeia os poderes paranormais na aba própria, com elemento e Afinidade", () => {
    for (const poder of PODERES_PARANORMAIS) {
      const item = itemCatalogoPorId(`poder_par:${poder.chave}`);
      expect(item).not.toBeNull();
      expect(item?.nome).toBe(poder.nome);
      expect(item?.classes).toEqual(["paranormais"]);
      expect(item?.elemento).toBeDefined();
      expect(item?.referencia).toBe("Cap. 6 — Poderes paranormais");
      if (poder.afinidade) expect(item?.afinidade).toBe(poder.afinidade);
    }
    expect(itensDaClasse("paranormais")).toHaveLength(PODERES_PARANORMAIS.length);
  });

  it("mantém o resumo curto e sem marcador interno do texto longo", () => {
    for (const item of CATALOGO_HABILIDADES) {
      expect(item.resumo.length).toBeLessThanOrEqual(200);
      expect(item.resumo).not.toContain("{d20");
    }
  });

  it("devolve null para id fora do catálogo", () => {
    expect(itemCatalogoPorId("poder:inexistente")).toBeNull();
    expect(itemCatalogoPorId("classe:nao_existe")).toBeNull();
  });
});

describe("retrocompatibilidade do schema 1.0.0", () => {
  it("aceita habilidade antiga sem origemCatalogoId e a nova com o campo", () => {
    const antiga = {
      id: "habilidade-antiga",
      nome: "Antiga",
      descricao: "Sem campo novo",
      custo: null,
      referenciaPagina: null,
    };
    expect(habilidadeSchema.parse(antiga).origemCatalogoId).toBeUndefined();

    const nova = habilidadeSchema.parse({ ...antiga, origemCatalogoId: "poder:transcender" });
    expect(nova.origemCatalogoId).toBe("poder:transcender");
  });

  it("não muda a versão do schema da ficha", () => {
    const ficha = fichaSchema.parse(criarExemploFichaPadrao());
    expect(ficha.versaoSchema).toBe("1.0.0");
  });
});
