import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";
import { recalcularFicha } from "@/lib/regras/motor";
import { ameacaSchema } from "@/schemas/escudo";
import type { Ameaca } from "@/schemas/escudo";

export const EVENTO_BROADCAST_AMEACA_OCULTA = "ameaca_oculta";

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

export function converterRegistroAgenteRealtime(
  payloadNovo: unknown,
  idsPermitidos: ReadonlySet<string>
): { id: string; donoId: string; ficha: Ficha } | null {
  if (!ehRegistro(payloadNovo)) return null;
  const { id, dono_id: donoId, dados } = payloadNovo;
  if (typeof id !== "string" || !idsPermitidos.has(id) || typeof donoId !== "string") return null;
  const validacao = fichaSchema.safeParse(dados);
  if (!validacao.success || validacao.data.id !== id) return null;
  try {
    return { id, donoId, ficha: recalcularFicha(validacao.data) };
  } catch {
    return null;
  }
}

export function converterRegistroAmeacaRealtime(
  payloadNovo: unknown,
  campanhaIdEsperada: string
): Ameaca | null {
  if (!ehRegistro(payloadNovo)) return null;
  const validacao = ameacaSchema.safeParse({
    id: payloadNovo.id,
    campanhaId: payloadNovo.campanha_id,
    donoId: payloadNovo.dono_id,
    dados: payloadNovo.dados,
    visivelJogadores: payloadNovo.visivel_jogadores,
    criadoEm: payloadNovo.criado_em,
    atualizadoEm: payloadNovo.atualizado_em,
  });
  if (!validacao.success || validacao.data.campanhaId !== campanhaIdEsperada) return null;
  return validacao.data;
}

export function extrairIdExclusaoRealtime(payloadAntigo: unknown): string | null {
  if (!ehRegistro(payloadAntigo)) return null;
  const antigo = payloadAntigo.old;
  if (!ehRegistro(antigo) || typeof antigo.id !== "string" || antigo.id.trim().length === 0) return null;
  return antigo.id;
}

export function criarPayloadAmeacaOculta(ameacaId: string): { ameacaId: string } | null {
  return UUID_VALIDO.test(ameacaId) ? { ameacaId } : null;
}

export function lerPayloadAmeacaOculta(payload: unknown): string | null {
  if (!ehRegistro(payload) || typeof payload.ameacaId !== "string") return null;
  return UUID_VALIDO.test(payload.ameacaId) ? payload.ameacaId : null;
}
