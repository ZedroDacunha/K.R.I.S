import type { ItemIniciativa } from "@/schemas/escudo";

const ALFABETO_CONVITE = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function gerarCodigoConvite(tamanho = 16): string {
  const quantidade = Math.max(12, Math.floor(tamanho));
  const cripto = globalThis.crypto;
  if (!cripto || typeof cripto.getRandomValues !== "function") {
    throw new Error("Não foi possível gerar um código seguro neste ambiente.");
  }

  const resultado: string[] = [];
  const limite = Math.floor(256 / ALFABETO_CONVITE.length) * ALFABETO_CONVITE.length;
  while (resultado.length < quantidade) {
    const bytes = new Uint8Array(Math.max(quantidade - resultado.length, 16));
    cripto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= limite) continue;
      resultado.push(ALFABETO_CONVITE[byte % ALFABETO_CONVITE.length]);
      if (resultado.length === quantidade) break;
    }
  }
  return resultado.join("");
}

export function ordenarIniciativa(itens: ItemIniciativa[]): ItemIniciativa[] {
  return [...itens].sort((a, b) =>
    b.valor - a.valor ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.id.localeCompare(b.id)
  );
}

export function avancarTurno(
  rodadaAtual: number,
  turnoAtual: number,
  totalItens: number
): { rodadaAtual: number; turnoAtual: number } {
  const rodada = Math.max(1, Math.floor(rodadaAtual));
  const total = Math.max(0, Math.floor(totalItens));
  if (total === 0) return { rodadaAtual: rodada, turnoAtual: 0 };

  const turno = Math.max(0, Math.floor(turnoAtual));
  if (turno + 1 >= total) return { rodadaAtual: rodada + 1, turnoAtual: 0 };
  return { rodadaAtual: rodada, turnoAtual: turno + 1 };
}

export function voltarTurno(
  rodadaAtual: number,
  turnoAtual: number,
  totalItens: number
): { rodadaAtual: number; turnoAtual: number } {
  const rodada = Math.max(1, Math.floor(rodadaAtual));
  const total = Math.max(0, Math.floor(totalItens));
  if (total === 0) return { rodadaAtual: rodada, turnoAtual: 0 };

  const turno = Math.max(0, Math.floor(turnoAtual));
  if (turno > 0) return { rodadaAtual: rodada, turnoAtual: Math.min(turno, total - 1) - 1 };
  if (rodada > 1) return { rodadaAtual: rodada - 1, turnoAtual: total - 1 };
  return { rodadaAtual: 1, turnoAtual: 0 };
}

export function montarTopicoCampanha(campanhaId: string): string {
  if (!REGEX_UUID.test(campanhaId)) {
    throw new Error("O identificador da campanha não é um UUID válido.");
  }
  return `campanha:${campanhaId}`;
}

export function ehTopicoCampanhaValido(topico: string): boolean {
  if (!topico.startsWith("campanha:")) return false;
  return REGEX_UUID.test(topico.slice("campanha:".length));
}
