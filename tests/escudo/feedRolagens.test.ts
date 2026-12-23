import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { FeedRolagens } from "@/components/escudo/FeedRolagens";
import type { RolagemSessao } from "@/schemas/escudo";

const CAMPANHA = "11111111-1111-4111-8111-111111111111";
const USUARIO = "22222222-2222-4222-8222-222222222222";

/** Rolagem de expressão mínima, com um termo `1d20`. */
function rolagem(id: string, titulo = "Ataque da ameaça"): RolagemSessao {
  return {
    id,
    campanhaId: CAMPANHA,
    usuarioId: USUARIO,
    agenteId: null,
    titulo,
    resultado: {
      tipo: "expressao",
      id: `resultado-${id}`,
      criadoEm: "2026-12-19T10:00:00.000Z",
      titulo,
      expressaoOriginal: "1d20",
      expressaoAvaliada: "1d20",
      total: 13,
      termos: [{ tipo: "lancamento", quantidade: 1, faces: 20, rolados: [13] }],
      detalhes: [],
    } as unknown as RolagemSessao["resultado"],
    ocultaMestre: false,
    criadoEm: "2026-12-19T10:00:00.000Z",
  };
}

function montar(props: {
  rolagens?: RolagemSessao[];
  ehMestre?: boolean;
  aoExcluirRolagem?: (item: RolagemSessao) => void;
  excluindoId?: string | null;
}): string {
  return renderToStaticMarkup(
    createElement(FeedRolagens, {
      rolagens: props.rolagens ?? [rolagem("r1")],
      ehMestre: props.ehMestre ?? true,
      aoExcluirRolagem: props.aoExcluirRolagem,
      excluindoId: props.excluindoId ?? null,
    })
  );
}

describe("FeedRolagens — exclusão pelo mestre", () => {
  it("mostra o botão de excluir apenas quando o mestre pode apagar", () => {
    const comAcao = montar({ aoExcluirRolagem: vi.fn() });
    expect(comAcao).toContain("Excluir a rolagem");
    expect(comAcao).toContain('aria-label="Excluir a rolagem &quot;Ataque da ameaça&quot; do feed da sessão"');
  });

  it("não mostra o botão para jogadores", () => {
    const html = montar({ ehMestre: false, aoExcluirRolagem: vi.fn() });
    expect(html).not.toContain("Excluir a rolagem");
  });

  it("não mostra o botão quando a ação não é oferecida", () => {
    const html = montar({});
    expect(html).not.toContain("Excluir a rolagem");
  });

  it("desabilita o botão da rolagem em exclusão", () => {
    const html = montar({ aoExcluirRolagem: vi.fn(), excluindoId: "r1" });
    expect(html).toContain('disabled=""');
  });

  it("continua renderizando o total e o título da rolagem", () => {
    const html = montar({ aoExcluirRolagem: vi.fn() });
    expect(html).toContain("Ataque da ameaça");
    expect(html).toContain("13");
  });
});
