import { describe, expect, it } from "vitest";

import { idPertenceAoCatalogo, proximoIdDoCatalogo } from "@/lib/regras/catalogoItens";

/**
 * Itens de elemento (tabela 3.10) podem se repetir: cada cópia recebe um id
 * com sufixo numérico. O id não pode colidir com o de uma cópia que ficou na
 * mochila depois de excluir a primeira.
 */
describe("ids das cópias de item do catálogo", () => {
  const base = "paranormal:amarras-de-elemento";

  it("reconhece o id de base e as cópias numeradas", () => {
    expect(idPertenceAoCatalogo(base, base)).toBe(true);
    expect(idPertenceAoCatalogo(`${base}-2`, base)).toBe(true);
    expect(idPertenceAoCatalogo(`${base}-12`, base)).toBe(true);
  });

  it("não confunde outro item que só começa com o mesmo texto", () => {
    expect(idPertenceAoCatalogo(`${base}-grande`, base)).toBe(false);
    expect(idPertenceAoCatalogo(`${base}-`, base)).toBe(false);
    expect(idPertenceAoCatalogo(`${base}2`, base)).toBe(false);
    expect(idPertenceAoCatalogo("outro-item", base)).toBe(false);
  });

  it("escolhe o próximo id livre sem repetir cópia existente", () => {
    expect(proximoIdDoCatalogo(base, [])).toBe(base);
    expect(proximoIdDoCatalogo(base, [base])).toBe(`${base}-2`);
    expect(proximoIdDoCatalogo(base, [base, `${base}-2`])).toBe(`${base}-3`);
    expect(proximoIdDoCatalogo(base, [`${base}-2`, `${base}-3`])).toBe(base);
    expect(proximoIdDoCatalogo(base, [base, `${base}-2`, `${base}-4`])).toBe(`${base}-3`);
    expect(proximoIdDoCatalogo(base, [`${base}-grande`])).toBe(base);
  });
});
