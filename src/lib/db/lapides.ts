/**
 * Lápides locais: fichas excluídas neste navegador.
 *
 * O Dexie não tem tabela própria para isso (e o `fichaSchema` não pode ganhar
 * campo de exclusão), então cada exclusão vira uma preferência
 * `kris:lapide:<id>` com `{ fichaId, excluidaEm, dono, nome, aplicadaEm }`.
 *
 * Para que serve: sem esse registro, apagar a ficha local não apagava a cópia
 * de `public.agentes` e a sincronização seguinte baixava a ficha de volta — a
 * ficha "ressuscitava" a cada recarregamento da página.
 *
 * A lógica de decisão (quem vence, o que sai da nuvem) vive em
 * `@/lib/supabase/mesclagem`, que é puro e testado. Aqui só há leitura e
 * escrita no IndexedDB, sempre no cliente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { lapideVencida } from "@/lib/supabase/mesclagem";
import type { LapideFicha } from "@/lib/supabase/mesclagem";

import { obterBancoLocal } from "./indice";

/** Prefixo das preferências que guardam lápides. */
export const PREFIXO_LAPIDE = "kris:lapide:";

/** Chave da preferência de uma lápide. */
export function chaveDaLapide(fichaId: string): string {
  return `${PREFIXO_LAPIDE}${fichaId}`;
}

/**
 * Normaliza o valor lido das preferências.
 *
 * Preferência corrompida (ou gravada por uma versão futura) não derruba a
 * sincronização: devolve `null` e a lápide é ignorada.
 */
function normalizarLapide(chave: string, valor: unknown): LapideFicha | null {
  if (typeof valor !== "object" || valor === null) return null;
  const bruto = valor as Record<string, unknown>;

  const idNaChave = chave.slice(PREFIXO_LAPIDE.length);
  const fichaId =
    typeof bruto.fichaId === "string" && bruto.fichaId.trim().length > 0
      ? bruto.fichaId.trim()
      : idNaChave.trim();
  const excluidaEm = typeof bruto.excluidaEm === "string" ? bruto.excluidaEm : "";

  if (!fichaId || !excluidaEm) return null;

  return {
    fichaId,
    excluidaEm,
    dono: typeof bruto.dono === "string" && bruto.dono ? bruto.dono : null,
    nome: typeof bruto.nome === "string" && bruto.nome ? bruto.nome : null,
    aplicadaEm: typeof bruto.aplicadaEm === "string" && bruto.aplicadaEm ? bruto.aplicadaEm : null,
  };
}

/** Lista as lápides gravadas, da exclusão mais antiga para a mais recente. */
export async function listarLapides(): Promise<LapideFicha[]> {
  const registros = await obterBancoLocal().preferencias.toArray();
  const lapides: LapideFicha[] = [];

  for (const registro of registros) {
    if (!registro.chave.startsWith(PREFIXO_LAPIDE)) continue;
    const lapide = normalizarLapide(registro.chave, registro.valor);
    if (lapide) lapides.push(lapide);
  }

  return lapides.sort((a, b) => Date.parse(a.excluidaEm) - Date.parse(b.excluidaEm));
}

/** Lê a lápide de uma ficha; `null` quando a ficha nunca foi excluída aqui. */
export async function obterLapide(fichaId: string): Promise<LapideFicha | null> {
  const registro = await obterBancoLocal().preferencias.get(chaveDaLapide(fichaId));
  if (!registro) return null;
  return normalizarLapide(registro.chave, registro.valor);
}

/** Grava (ou sobrescreve) a lápide de uma ficha excluída. */
export async function registrarLapide(lapide: LapideFicha): Promise<void> {
  await obterBancoLocal().preferencias.put({
    chave: chaveDaLapide(lapide.fichaId),
    valor: lapide,
  });
}

/** Esquece as lápides informadas (usado quando a ficha volta a viver). */
export async function esquecerLapides(ids: readonly string[]): Promise<void> {
  const banco = obterBancoLocal();
  for (const id of ids) {
    await banco.preferencias.delete(chaveDaLapide(id));
  }
}

/**
 * Marca como aplicadas as lápides cuja linha já saiu de `public.agentes`.
 * Só a partir daí elas podem ser descartadas pela retenção.
 */
export async function marcarLapidesAplicadas(
  ids: readonly string[],
  quando: string = new Date().toISOString()
): Promise<void> {
  const banco = obterBancoLocal();
  for (const id of ids) {
    const registro = await banco.preferencias.get(chaveDaLapide(id));
    if (!registro) continue;
    const lapide = normalizarLapide(registro.chave, registro.valor);
    if (!lapide) continue;
    if (lapide.aplicadaEm) continue;
    await banco.preferencias.put({
      chave: registro.chave,
      valor: { ...lapide, aplicadaEm: quando } satisfies LapideFicha,
    });
  }
}

/**
 * Remove lápides já aplicadas e mais antigas que a retenção.
 * Lápides pendentes (nunca aplicadas) ficam — a intenção de excluir continua.
 */
export async function limparLapidesAntigas(
  agora: string = new Date().toISOString()
): Promise<number> {
  const lapides = await listarLapides();
  const vencidas = lapides.filter((lapide) => lapideVencida(lapide, agora)).map((l) => l.fichaId);
  if (vencidas.length > 0) await esquecerLapides(vencidas);
  return vencidas.length;
}
