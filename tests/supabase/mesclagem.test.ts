import { describe, expect, it } from "vitest";

import {
  compararAtualizadoEm,
  DIAS_RETENCAO_LAPIDE,
  filtrarFichasParaEnvio,
  filtrarLapidesDoDono,
  lapideVencida,
  planejarMesclagem,
  validarFichaDaNuvem,
} from "@/lib/supabase/mesclagem";
import { descreverResultadoSincronizacao } from "@/lib/supabase/mesclagem";
import type { LapideFicha } from "@/lib/supabase/mesclagem";
import { criarExemploFichaPadrao } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Ficha de exemplo com id e instante de atualização controlados. */
function ficha(id: string, atualizadoEm: string, nome = "Agente de Teste"): Ficha {
  return { ...criarExemploFichaPadrao(), id, nome, atualizadoEm, criadoEm: atualizadoEm };
}

const ANTIGA = "2026-12-01T10:00:00.000Z";
const NOVA = "2026-12-19T10:00:00.000Z";
/** Instante entre as duas datas acima (usado como momento da exclusão). */
const MEIO = "2026-12-10T10:00:00.000Z";

/** Lápide de exclusão com id, instante e (opcionalmente) dono/aplicação. */
function lapide(
  fichaId: string,
  excluidaEm: string,
  extras: Partial<Pick<LapideFicha, "dono" | "nome" | "aplicadaEm">> = {}
): LapideFicha {
  return {
    fichaId,
    excluidaEm,
    dono: extras.dono ?? null,
    nome: extras.nome ?? "Agente de Teste",
    aplicadaEm: extras.aplicadaEm ?? null,
  };
}

describe("compararAtualizadoEm", () => {
  it("indica qual instante ISO é mais recente", () => {
    expect(compararAtualizadoEm(NOVA, ANTIGA)).toBeGreaterThan(0);
    expect(compararAtualizadoEm(ANTIGA, NOVA)).toBeLessThan(0);
    expect(compararAtualizadoEm(NOVA, NOVA)).toBe(0);
  });

  it("trata data ausente ou inválida como a mais antiga", () => {
    expect(compararAtualizadoEm(null, NOVA)).toBeLessThan(0);
    expect(compararAtualizadoEm(undefined, NOVA)).toBeLessThan(0);
    expect(compararAtualizadoEm("não é data", NOVA)).toBeLessThan(0);
    expect(compararAtualizadoEm(NOVA, null)).toBeGreaterThan(0);
    expect(compararAtualizadoEm(null, null)).toBe(0);
  });
});

describe("planejarMesclagem", () => {
  it("envia a ficha que existe só no local", () => {
    const local = ficha("so-local", NOVA);
    const plano = planejarMesclagem([local], []);

    expect(plano.enviar.map((item) => item.id)).toEqual(["so-local"]);
    expect(plano.baixar).toEqual([]);
    expect(plano.erros).toEqual([]);
  });

  it("baixa a ficha que existe só na nuvem", () => {
    const nuvem = ficha("so-nuvem", NOVA);
    const plano = planejarMesclagem([], [nuvem]);

    expect(plano.baixar.map((item) => item.id)).toEqual(["so-nuvem"]);
    expect(plano.enviar).toEqual([]);
  });

  it("mantém a versão local quando ela é mais nova", () => {
    const local = ficha("mesma", NOVA, "Local novo");
    const nuvem = ficha("mesma", ANTIGA, "Nuvem velha");
    const plano = planejarMesclagem([local], [nuvem]);

    expect(plano.enviar.map((item) => item.nome)).toEqual(["Local novo"]);
    expect(plano.baixar).toEqual([]);
    expect(plano.iguais).toEqual([]);
  });

  it("traz a versão da nuvem quando ela é mais nova", () => {
    const local = ficha("mesma", ANTIGA, "Local velho");
    const nuvem = ficha("mesma", NOVA, "Nuvem nova");
    const plano = planejarMesclagem([local], [nuvem]);

    expect(plano.baixar.map((item) => item.nome)).toEqual(["Nuvem nova"]);
    expect(plano.enviar).toEqual([]);
  });

  it("não faz nada quando as duas versões têm o mesmo instante", () => {
    const plano = planejarMesclagem([ficha("igual", NOVA)], [ficha("igual", NOVA)]);

    expect(plano.iguais).toEqual(["igual"]);
    expect(plano.baixar).toEqual([]);
    expect(plano.enviar).toEqual([]);
  });

  it("nuvem vazia nunca apaga ficha local (só manda enviar)", () => {
    const locais = [ficha("a", ANTIGA), ficha("b", NOVA)];
    const plano = planejarMesclagem(locais, []);

    expect(plano.baixar).toEqual([]);
    expect(plano.enviar.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("preserva o atualizadoEm original ao baixar", () => {
    const plano = planejarMesclagem([], [ficha("baixada", ANTIGA)]);
    expect(plano.baixar[0].atualizadoEm).toBe(ANTIGA);
  });

  it("reporta linha inválida em PT-BR sem derrubar as demais fichas", () => {
    const boa = ficha("boa", NOVA);
    const plano = planejarMesclagem([], [boa, { id: "quebrada", nome: 42 }, null]);

    expect(plano.baixar.map((item) => item.id)).toEqual(["boa"]);
    expect(plano.erros).toHaveLength(2);
    expect(plano.erros[0]).toContain("ficha inválida na nuvem");
    expect(plano.erros[1]).toContain("ficha inválida na nuvem");
    // Nada de stack trace, token ou mensagem do Zod crua na interface.
    expect(plano.erros.join(" ")).not.toContain("ZodError");
  });

  it("ignora ficha local sem identificador em vez de quebrar o ciclo", () => {
    const plano = planejarMesclagem(
      [{ ...criarExemploFichaPadrao(), id: "" } as Ficha],
      []
    );

    expect(plano.erros).toHaveLength(1);
    expect(plano.erros[0]).toContain("ficha local ignorada");
  });
});

describe("validarFichaDaNuvem", () => {
  it("aceita uma ficha válida e devolve a versão recalculada", () => {
    const resultado = validarFichaDaNuvem(ficha("ok", NOVA));

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.ficha.id).toBe("ok");
      expect(resultado.ficha.versaoSchema).toBe("1.0.0");
    }
  });

  it("recusa objeto inválido descrevendo os campos", () => {
    const resultado = validarFichaDaNuvem({ id: "x", nome: 123 });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.erro).toContain("ficha inválida na nuvem");
      expect(resultado.erro.length).toBeLessThan(400);
    }
  });
});

describe("filtrarFichasParaEnvio", () => {
  const USUARIO_A = "11111111-1111-1111-1111-111111111111";
  const USUARIO_B = "22222222-2222-2222-2222-222222222222";

  it("envia fichas associadas à conta atual", () => {
    const filtro = filtrarFichasParaEnvio(
      [ficha("da-a", NOVA)],
      { ultimoDono: USUARIO_A, porFicha: { "da-a": USUARIO_A } },
      USUARIO_A
    );

    expect(filtro.enviar.map((item) => item.id)).toEqual(["da-a"]);
    expect(filtro.ignoradas).toEqual([]);
  });

  it("não envia fichas de outra conta usada no mesmo navegador", () => {
    const filtro = filtrarFichasParaEnvio(
      [ficha("da-a", NOVA), ficha("da-b", NOVA)],
      { ultimoDono: USUARIO_A, porFicha: { "da-a": USUARIO_A, "da-b": USUARIO_B } },
      USUARIO_B
    );

    expect(filtro.enviar.map((item) => item.id)).toEqual(["da-b"]);
    expect(filtro.ignoradas.map((item) => item.id)).toEqual(["da-a"]);
  });

  it("envia ficha sem registro quando nenhuma conta sincronizou aqui", () => {
    const filtro = filtrarFichasParaEnvio(
      [ficha("offline", NOVA)],
      { ultimoDono: null, porFicha: {} },
      USUARIO_A
    );

    expect(filtro.enviar.map((item) => item.id)).toEqual(["offline"]);
  });

  it("envia ficha sem registro quando a última conta é a atual", () => {
    const filtro = filtrarFichasParaEnvio(
      [ficha("offline", NOVA)],
      { ultimoDono: USUARIO_A, porFicha: {} },
      USUARIO_A
    );

    expect(filtro.enviar.map((item) => item.id)).toEqual(["offline"]);
  });

  it("não envia ficha sem registro depois de outra conta ter sincronizado", () => {
    const filtro = filtrarFichasParaEnvio(
      [ficha("ambigua", NOVA)],
      { ultimoDono: USUARIO_A, porFicha: {} },
      USUARIO_B
    );

    expect(filtro.enviar).toEqual([]);
    expect(filtro.ignoradas.map((item) => item.id)).toEqual(["ambigua"]);
  });
});

describe("planejarMesclagem com lápides de exclusão", () => {
  it("não baixa de volta a ficha excluída e manda removê-la da nuvem", () => {
    const plano = planejarMesclagem([], [ficha("apagada", ANTIGA)], [lapide("apagada", NOVA)]);

    expect(plano.baixar).toEqual([]);
    expect(plano.enviar).toEqual([]);
    expect(plano.excluirNaNuvem.map((item) => item.fichaId)).toEqual(["apagada"]);
    expect(plano.lapidesSuperadas).toEqual([]);
  });

  it("a exclusão vence quando a nuvem tem a mesma versão de antes", () => {
    const plano = planejarMesclagem([], [ficha("apagada", NOVA)], [lapide("apagada", NOVA)]);

    expect(plano.baixar).toEqual([]);
    expect(plano.excluirNaNuvem.map((item) => item.fichaId)).toEqual(["apagada"]);
  });

  it("não reenvia para a nuvem a cópia local de uma ficha marcada como excluída", () => {
    const plano = planejarMesclagem([ficha("apagada", ANTIGA)], [], [lapide("apagada", NOVA)]);

    expect(plano.enviar).toEqual([]);
    expect(plano.baixar).toEqual([]);
  });

  it("ressuscita a ficha editada em outro aparelho depois da exclusão", () => {
    const plano = planejarMesclagem([], [ficha("editada", NOVA)], [lapide("editada", ANTIGA)]);

    expect(plano.baixar.map((item) => item.id)).toEqual(["editada"]);
    expect(plano.excluirNaNuvem).toEqual([]);
    expect(plano.lapidesSuperadas).toEqual(["editada"]);
  });

  it("não mexe em fichas sem lápide", () => {
    const plano = planejarMesclagem([], [ficha("viva", NOVA)], [lapide("outra", NOVA)]);

    expect(plano.baixar.map((item) => item.id)).toEqual(["viva"]);
    expect(plano.excluirNaNuvem).toEqual([]);
  });

  it("a ficha importada depois da exclusão sobe de novo e a lápide cai", () => {
    // Cenário: o usuário excluiu a ficha e depois importou o JSON dela.
    const plano = planejarMesclagem(
      [ficha("recriada", NOVA)],
      [ficha("recriada", ANTIGA)],
      [lapide("recriada", MEIO)]
    );

    expect(plano.enviar.map((item) => item.id)).toEqual(["recriada"]);
    expect(plano.baixar).toEqual([]);
    expect(plano.excluirNaNuvem).toEqual([]);
    expect(plano.lapidesSuperadas).toEqual(["recriada"]);
  });

  it("a ficha importada sobe mesmo quando a nuvem não tem mais a linha", () => {
    const plano = planejarMesclagem([ficha("recriada", NOVA)], [], [lapide("recriada", MEIO)]);

    expect(plano.enviar.map((item) => item.id)).toEqual(["recriada"]);
    expect(plano.lapidesSuperadas).toEqual(["recriada"]);
  });

  it("cópia local mais antiga que a exclusão continua barrada", () => {
    const plano = planejarMesclagem([ficha("velha", ANTIGA)], [], [lapide("velha", MEIO)]);

    expect(plano.enviar).toEqual([]);
    expect(plano.lapidesSuperadas).toEqual([]);
  });

  it("ignora lápide sem identificador em vez de derrubar o plano", () => {
    const plano = planejarMesclagem([], [], [lapide("   ", NOVA)]);

    expect(plano.erros.length).toBe(1);
    expect(plano.excluirNaNuvem).toEqual([]);
  });
});

describe("lapideVencida", () => {
  const AGORA = "2026-12-19T12:00:00.000Z";

  it("nunca vence enquanto não foi aplicada na nuvem", () => {
    expect(lapideVencida(lapide("x", ANTIGA), AGORA)).toBe(false);
  });

  it("não vence antes do prazo de retenção", () => {
    expect(lapideVencida(lapide("x", ANTIGA, { aplicadaEm: NOVA }), AGORA)).toBe(false);
  });

  it("vence depois do prazo de retenção", () => {
    const aplicada = new Date(Date.parse(AGORA) - (DIAS_RETENCAO_LAPIDE + 1) * 86_400_000).toISOString();
    expect(lapideVencida(lapide("x", ANTIGA, { aplicadaEm: aplicada }), AGORA)).toBe(true);
  });

  it("data inválida não expira a lápide", () => {
    expect(lapideVencida(lapide("x", ANTIGA, { aplicadaEm: "não é data" }), AGORA)).toBe(false);
  });
});

describe("filtrarLapidesDoDono", () => {
  const USUARIO_A = "11111111-1111-1111-1111-111111111111";
  const USUARIO_B = "22222222-2222-2222-2222-222222222222";

  it("mantém lápides da conta atual e as criadas offline", () => {
    const filtradas = filtrarLapidesDoDono(
      [lapide("da-a", NOVA, { dono: USUARIO_A }), lapide("offline", NOVA), lapide("da-b", NOVA, { dono: USUARIO_B })],
      USUARIO_A
    );

    expect(filtradas.map((item) => item.fichaId)).toEqual(["da-a", "offline"]);
  });
});

describe("descreverResultadoSincronizacao", () => {
  it("não escreve nada quando a rodada não moveu ficha", () => {
    expect(
      descreverResultadoSincronizacao({ baixadas: 0, enviadas: 0, iguais: 4, excluidas: 0 })
    ).toBeNull();
  });

  it("usa singular com uma ficha", () => {
    expect(
      descreverResultadoSincronizacao({ baixadas: 1, enviadas: 0, iguais: 0, excluidas: 0 })
    ).toBe("Nuvem atualizada: 1 baixada.");
  });

  it("lista as três operações com plural e 'e' antes da última", () => {
    expect(
      descreverResultadoSincronizacao({ baixadas: 2, enviadas: 3, iguais: 1, excluidas: 0 })
    ).toBe("Nuvem atualizada: 2 baixadas e 3 enviadas.");

    expect(
      descreverResultadoSincronizacao({ baixadas: 2, enviadas: 1, iguais: 0, excluidas: 4 })
    ).toBe("Nuvem atualizada: 2 baixadas, 1 enviada e 4 excluídas.");
  });

  it("ignora contagens inválidas", () => {
    expect(
      descreverResultadoSincronizacao({
        baixadas: Number.NaN,
        enviadas: -3,
        iguais: 0,
        excluidas: 0,
      })
    ).toBeNull();
  });
});
