/**
 * CRUD de fichas e preferências no banco local (Dexie/IndexedDB).
 * Toda ficha gravada passa por `fichaSchema` (Zod) e é recalculada pelo motor
 * de regras (`recalcularFicha`) — nenhuma fórmula de regra vive aqui.
 *
 * Este módulo é **de cliente**: funções lançam erro em PT-BR se chamadas fora
 * do navegador (ver `obterBancoLocal` em `./indice`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ZodError } from "zod";

import { recalcularFicha } from "@/lib/regras/motor";
import { notificarAtualizacaoPortraitLocal } from "@/lib/portrait/config";
import { validarAvatarUrl } from "@/lib/utils/avatar";
import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

import { obterBancoLocal } from "./indice";
import { registrarLapide } from "./lapides";

// ---------------------------------------------------------------------------
// Utilidades internas
// ---------------------------------------------------------------------------

/** Instante atual em ISO 8601 (ex.: 2026-12-19T00:00:00.000Z). */
export function criarInstanteAgora(): string {
  return new Date().toISOString();
}

/**
 * Gera um identificador único para fichas/cópias.
 * Usa `crypto.randomUUID` quando disponível (contexto seguro) e cai para um
 * identificador pseudoaleatório local quando não há suporte.
 */
export function gerarIdentificadorUnico(): string {
  const cripto = globalThis.crypto;
  if (cripto && typeof cripto.randomUUID === "function") {
    return cripto.randomUUID();
  }
  const partes = () => Math.random().toString(36).slice(2, 10);
  return `${partes()}-${partes()}-${partes()}`;
}

/**
 * Converte problemas do Zod em linhas legíveis em PT-BR.
 * Formato: `caminho.do.campo: mensagem`.
 */
export function descreverProblemasZod(erro: ZodError): string[] {
  return erro.issues.map((problema) => {
    const caminho = problema.path.map((parte) => String(parte)).join(".");
    return caminho ? `${caminho}: ${problema.message}` : problema.message;
  });
}

/**
 * Valida a ficha com `fichaSchema` e devolve a versão normalizada (defaults
 * do schema aplicados). Lança `Error` em PT-BR com a lista de campos inválidos.
 */
export function validarFichaOuLancar(ficha: unknown): Ficha {
  const resultado = fichaSchema.safeParse(ficha);
  if (resultado.success) return resultado.data;

  const problemas = descreverProblemasZod(resultado.error);
  throw new Error(
    `Ficha inválida: corrija os campos abaixo antes de salvar.\n- ${problemas.join("\n- ")}`
  );
}

// ---------------------------------------------------------------------------
// Fichas
// ---------------------------------------------------------------------------

/** Lista as fichas salvas, da mais recente para a mais antiga (`atualizadoEm`). */
export async function listarFichas(): Promise<Ficha[]> {
  const banco = obterBancoLocal();
  return banco.fichas.orderBy("atualizadoEm").reverse().toArray();
}

/** Busca uma ficha pelo `id`; retorna `null` quando não existe localmente. */
export async function obterFichaPorId(id: string): Promise<Ficha | null> {
  const banco = obterBancoLocal();
  const ficha = await banco.fichas.get(id);
  return ficha ?? null;
}

/**
 * Valida, recalcula os derivados pelo motor e grava a ficha (`put`).
 * `atualizadoEm` é sempre reescrito para o instante da gravação.
 */
export async function salvarFicha(ficha: Ficha): Promise<Ficha> {
  const validada = validarFichaOuLancar(ficha);

  // `avatarUrl` aceita apenas http(s) ou Data URL de imagem até 500 KB.
  const problemaAvatar = validarAvatarUrl(validada.avatarUrl);
  if (problemaAvatar) {
    throw new Error(`Avatar inválido: ${problemaAvatar}`);
  }

  const recalculada = recalcularFicha(validada);

  const registro: Ficha = { ...recalculada, atualizadoEm: criarInstanteAgora() };
  await obterBancoLocal().fichas.put(registro);
  notificarAtualizacaoPortraitLocal(registro.id);
  return registro;
}

/**
 * Grava uma ficha recebida da nuvem **preservando** o `atualizadoEm` remoto.
 *
 * `salvarFicha` sempre reescreve a data para "agora", o que é correto para
 * edição, mas errado na sincronização: uma cópia antiga baixada da nuvem
 * passaria a parecer a mais nova e voltaria no ciclo seguinte, sobrescrevendo
 * a versão boa. Validação (`fichaSchema`), avatar e recálculo continuam iguais.
 */
export async function gravarFichaDaNuvem(ficha: Ficha): Promise<Ficha> {
  const validada = validarFichaOuLancar(ficha);

  const problemaAvatar = validarAvatarUrl(validada.avatarUrl);
  if (problemaAvatar) {
    throw new Error(`Avatar inválido: ${problemaAvatar}`);
  }

  const recalculada = recalcularFicha(validada);
  await obterBancoLocal().fichas.put(recalculada);
  notificarAtualizacaoPortraitLocal(recalculada.id);
  return recalculada;
}

/**
 * Duplica uma ficha existente: novo `id`, nome com sufixo " (cópia)" e datas
 * de criação/atualização renovadas.
 */
export async function duplicarFicha(id: string): Promise<Ficha> {
  const original = await obterFichaPorId(id);
  if (!original) {
    throw new Error(`Ficha não encontrada localmente: "${id}".`);
  }

  const agora = criarInstanteAgora();
  const copia: Ficha = {
    ...original,
    id: gerarIdentificadorUnico(),
    nome: `${original.nome} (cópia)`,
    criadoEm: agora,
    atualizadoEm: agora,
  };

  return salvarFicha(copia);
}

/**
 * Remove uma ficha do banco local **e registra a lápide** que impede a cópia da
 * nuvem de voltar.
 *
 * Sem a lápide, a sincronização seguinte via a ficha só em `public.agentes` e
 * baixava de novo — a ficha excluída "ressuscitava" a cada recarregamento.
 *
 * Não lança erro se o `id` não existir localmente: a lápide é gravada mesmo
 * assim, porque a cópia pode estar apenas na nuvem.
 */
export async function excluirFicha(id: string): Promise<void> {
  const banco = obterBancoLocal();

  const ficha = await banco.fichas.get(id).catch(() => undefined);
  const donos: DonosLocaisGravados = await carregarDonosLocais().catch(() => ({
    ultimoDono: null,
    porFicha: {},
  }));

  await banco.fichas.delete(id);

  await registrarLapide({
    fichaId: id,
    excluidaEm: criarInstanteAgora(),
    dono: donos.porFicha[id] ?? donos.ultimoDono,
    nome: ficha?.nome ?? null,
    aplicadaEm: null,
  });

  // A associação "ficha → conta" perde a utilidade depois da exclusão.
  await banco.preferencias.delete(`${PREFIXO_DONO_FICHA}${id}`);
}

// ---------------------------------------------------------------------------
// Preferências locais (ex.: cor de destaque do tema)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Dono das fichas neste navegador (isolamento entre contas no mesmo aparelho)
// ---------------------------------------------------------------------------

/** Prefixo das preferências que associam uma ficha ao usuário da nuvem. */
const PREFIXO_DONO_FICHA = "kris:nuvem:dono-ficha:";

/** Preferência com o id do último usuário que sincronizou neste navegador. */
const CHAVE_ULTIMO_DONO = "kris:nuvem:ultimo-dono";

/** Donos conhecidos localmente (ver `DonosLocais` em `mesclagem.ts`). */
export interface DonosLocaisGravados {
  ultimoDono: string | null;
  porFicha: Record<string, string>;
}

/**
 * Lê a associação "ficha → conta" gravada nas preferências locais.
 *
 * Existe porque o `fichaSchema` não tem `dono_id` (e não deve mudar): sem esse
 * registro, ao entrar com outra conta no mesmo navegador as fichas da conta
 * anterior seriam enviadas para a conta nova.
 */
export async function carregarDonosLocais(): Promise<DonosLocaisGravados> {
  const registros = await obterBancoLocal().preferencias.toArray();
  const porFicha: Record<string, string> = {};
  let ultimoDono: string | null = null;

  for (const registro of registros) {
    if (registro.chave === CHAVE_ULTIMO_DONO && typeof registro.valor === "string") {
      ultimoDono = registro.valor;
      continue;
    }
    if (registro.chave.startsWith(PREFIXO_DONO_FICHA) && typeof registro.valor === "string") {
      porFicha[registro.chave.slice(PREFIXO_DONO_FICHA.length)] = registro.valor;
    }
  }

  return { ultimoDono, porFicha };
}

/**
 * Marca as fichas como pertencentes à conta informada e registra essa conta
 * como a última que sincronizou aqui. Nunca remove ficha nem preferência de
 * outra conta.
 */
export async function registrarDonosDeFichas(
  ids: readonly string[],
  usuarioId: string
): Promise<void> {
  for (const id of ids) {
    await salvarPreferencia(`${PREFIXO_DONO_FICHA}${id}`, usuarioId);
  }
  await salvarPreferencia(CHAVE_ULTIMO_DONO, usuarioId);
}

/** Lê uma preferência local; `null` quando nunca foi gravada. */
export async function obterPreferencia<T>(chave: string): Promise<T | null> {
  const registro = await obterBancoLocal().preferencias.get(chave);
  if (!registro) return null;
  return registro.valor as T;
}

/** Grava (ou sobrescreve) uma preferência local. */
export async function salvarPreferencia<T>(chave: string, valor: T): Promise<void> {
  await obterBancoLocal().preferencias.put({ chave, valor });
}
