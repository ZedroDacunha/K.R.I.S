import { describe, expect, it } from "vitest";

import { erroDeResposta, MENSAGEM_SESSAO_EXPIRADA } from "@/lib/supabase/resultado";

describe("erroDeResposta", () => {
  it("usa a mensagem padrão quando não há erro", () => {
    expect(erroDeResposta(null, "Não foi possível criar a campanha.")).toBe(
      "Não foi possível criar a campanha."
    );
  });

  it("traduz violação de RLS (42501) para PT-BR sem perder o detalhe", () => {
    const mensagem = erroDeResposta(
      {
        code: "42501",
        message: 'new row violates row-level security policy for table "campanhas"',
      },
      "Não foi possível criar a campanha."
    );
    expect(mensagem).toContain("permissão");
    expect(mensagem).toContain("/login");
    expect(mensagem).toContain('table "campanhas"');
  });

  it("traduz falta de vínculo na nuvem (23503) apontando a sincronização da ficha", () => {
    const mensagem = erroDeResposta(
      { code: "23503", message: "insert or update on table violates foreign key constraint" },
      "Não foi possível vincular a ficha à campanha."
    );
    expect(mensagem).toContain("Sincronize a ficha");
  });

  it("reconhece sessão expirada pelo status e pelo texto", () => {
    expect(erroDeResposta({ status: 401, message: "qualquer" }, "padrão")).toBe(
      MENSAGEM_SESSAO_EXPIRADA
    );
    expect(erroDeResposta({ message: "JWT expired" }, "padrão")).toBe(MENSAGEM_SESSAO_EXPIRADA);
    expect(erroDeResposta({ code: "PGRST301", message: "JWT expired" }, "padrão")).toBe(
      MENSAGEM_SESSAO_EXPIRADA
    );
  });

  it("mantém a mensagem original de erros desconhecidos e anexa o código", () => {
    expect(erroDeResposta({ code: "XX000", message: "falha interna" }, "padrão")).toBe(
      "falha interna (código XX000)"
    );
    expect(erroDeResposta({ message: "falha interna" }, "padrão")).toBe("falha interna");
    expect(erroDeResposta({ code: "XX000" }, "padrão")).toBe("padrão (código XX000)");
  });
});
