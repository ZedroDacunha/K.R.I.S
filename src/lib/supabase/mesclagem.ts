/**
 * Lógica pura de mesclagem entre as fichas locais (Dexie/IndexedDB) e as
 * fichas de `public.agentes` (Supabase).
 *
 * A regra é uma só: **última escrita vence**, comparando o `atualizadoEm` ISO
 * que a própria ficha carrega (e não o `atualizado_em` da tabela, que é
 * reescrito pelo gatilho do Postgres a cada `upsert` e por isso reflete o
 * momento do envio, não o momento da edição).
 *
 * Garantias importantes:
 * - ficha só na nuvem → desce para o local;
 * - ficha só no local → sobe para a nuvem;
 * - ficha nos dois lados → o `atualizadoEm` mais recente vence;
 * - nuvem vazia ou ilegível **nunca** apaga ficha local: esta função só
 *   devolve listas de `baixar`/`enviar`, nunca de exclusão **local**;
 * - linha da nuvem inválida vira uma mensagem legível em PT-BR no array
 *   `erros`, sem derrubar as demais fichas.
 *
 * Exclusão (lápides): apagar uma ficha só no Dexie não bastava — a cópia da
 * nuvem voltava na sincronização seguinte (e a cada recarregamento da página).
 * Por isso `excluirFicha` grava uma **lápide** (`LapideFicha`) nas preferências
 * locais. Com ela, o plano passa a:
 * - remover da nuvem (`excluirNaNuvem`) a linha de uma ficha excluída;
 * - nunca rebaixar para o Dexie uma ficha cuja exclusão é mais recente que a
 *   última edição conhecida;
 * - ressuscitar a ficha apenas quando ela foi **editada depois** da exclusão
 *   (outro aparelho salvou algo novo) — aí a lápide é superada e descartada.
 *
 * Módulo puro (sem React, Dexie ou Supabase) para rodar nos testes em `node`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { recalcularFicha } from "@/lib/regras/motor";
import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Plano de mesclagem: o que descer, o que subir e o que já está igual. */
export interface PlanoMesclagem {
  /** Fichas que existem (ou são mais novas) na nuvem e devem ir para o Dexie. */
  baixar: Ficha[];
  /** Fichas que existem (ou são mais novas) no Dexie e devem subir. */
  enviar: Ficha[];
  /** Ids que estão idênticos dos dois lados (nada a fazer). */
  iguais: string[];
  /** Lápides a aplicar: a linha correspondente precisa sair de `public.agentes`. */
  excluirNaNuvem: LapideFicha[];
  /** Ids de lápides superadas (a ficha voltou a viver e pode ser esquecida). */
  lapidesSuperadas: string[];
  /** Problemas legíveis em PT-BR (linha inválida da nuvem, id duplicado…). */
  erros: string[];
}

/**
 * Compara dois instantes ISO 8601.
 *
 * Devolve `> 0` quando `primeiro` é mais recente, `< 0` quando é mais antigo e
 * `0` quando são iguais. Data ausente ou inválida conta como "muito antiga",
 * ou seja: a ficha com data válida vence.
 */
export function compararAtualizadoEm(
  primeiro: string | null | undefined,
  segundo: string | null | undefined
): number {
  const valorPrimeiro = Date.parse(primeiro ?? "");
  const valorSegundo = Date.parse(segundo ?? "");
  const primeiroValido = Number.isFinite(valorPrimeiro);
  const segundoValido = Number.isFinite(valorSegundo);

  if (!primeiroValido && !segundoValido) return 0;
  if (!primeiroValido) return -1;
  if (!segundoValido) return 1;
  if (valorPrimeiro === valorSegundo) return 0;
  return valorPrimeiro > valorSegundo ? 1 : -1;
}

/**
 * Donos conhecidos neste navegador: quem foi o último a sincronizar e a qual
 * conta cada ficha local foi associada.
 *
 * O Dexie não guarda `dono_id` na ficha (o `fichaSchema` não tem esse campo e
 * não pode mudar), então a associação vive nas preferências locais. Isso evita
 * o pior cenário de conta compartilhada: pessoa B entra no mesmo navegador e
 * sobe para a conta dela as fichas que a pessoa A deixou aqui.
 */
export interface DonosLocais {
  /** Última conta que sincronizou neste navegador. */
  ultimoDono: string | null;
  /** `id da ficha` → `id do usuário` que a criou/sincronizou aqui. */
  porFicha: Readonly<Record<string, string>>;
}

/** Resultado do filtro de envio por dono. */
export interface FiltroEnvioPorDono {
  /** Fichas que podem subir para a conta atual. */
  enviar: Ficha[];
  /** Fichas barradas por pertencerem a outra conta (só local, nunca apagadas). */
  ignoradas: Ficha[];
}

/**
 * Decide quais fichas locais podem ser enviadas para a conta atual.
 *
 * - ficha com dono registrado igual ao usuário atual → envia;
 * - ficha com dono registrado diferente → **não** envia (fica intacta no Dexie);
 * - ficha sem registro (criada offline antes do primeiro login): envia apenas
 *   se este navegador nunca sincronizou com outra conta.
 */
export function filtrarFichasParaEnvio(
  locais: readonly Ficha[],
  donos: DonosLocais,
  usuarioAtual: string
): FiltroEnvioPorDono {
  const filtro: FiltroEnvioPorDono = { enviar: [], ignoradas: [] };

  for (const ficha of locais) {
    const donoRegistrado = donos.porFicha[ficha.id];
    if (donoRegistrado) {
      if (donoRegistrado === usuarioAtual) filtro.enviar.push(ficha);
      else filtro.ignoradas.push(ficha);
      continue;
    }

    if (donos.ultimoDono && donos.ultimoDono !== usuarioAtual) {
      filtro.ignoradas.push(ficha);
      continue;
    }

    filtro.enviar.push(ficha);
  }

  return filtro;
}

/** Converte problemas do Zod em linhas curtas (`campo: mensagem`). */
function descreverProblema(caminho: ReadonlyArray<PropertyKey>, mensagem: string): string {
  const chave = caminho.map((parte) => String(parte)).join(".");
  return chave ? `${chave}: ${mensagem}` : mensagem;
}

/** Valida uma linha crua de `public.agentes.dados` com `fichaSchema`. */
export function validarFichaDaNuvem(
  dados: unknown
): { ok: true; ficha: Ficha } | { ok: false; erro: string } {
  const validacao = fichaSchema.safeParse(dados);
  if (!validacao.success) {
    const problemas = validacao.error.issues
      .slice(0, 3)
      .map((problema) => descreverProblema(problema.path, problema.message));
    const restantes = validacao.error.issues.length - problemas.length;
    const sufixo = restantes > 0 ? ` (+${restantes} problema(s))` : "";
    return { ok: false, erro: `ficha inválida na nuvem — ${problemas.join("; ")}${sufixo}` };
  }

  try {
    return { ok: true, ficha: recalcularFicha(validacao.data) };
  } catch {
    return { ok: false, erro: "ficha inválida na nuvem — o motor não conseguiu recalcular os derivados" };
  }
}

// ---------------------------------------------------------------------------
// Resumo legível de uma rodada de sincronização (para a interface)
// ---------------------------------------------------------------------------

/** Contadores de uma rodada de sincronização. */
export interface ContagemSincronizacao {
  baixadas: number;
  enviadas: number;
  iguais: number;
  excluidas: number;
}

/** "1 baixada", "3 excluídas"… ou `null` quando nada aconteceu. */
function descreverContagem(quantidade: number, singular: string, plural: string): string | null {
  if (!Number.isFinite(quantidade) || quantidade <= 0) return null;
  const inteiro = Math.trunc(quantidade);
  if (inteiro <= 0) return null;
  return `${inteiro} ${inteiro === 1 ? singular : plural}`;
}

/**
 * Frase curta com o que a rodada mudou (PT-BR), pronta para a interface.
 *
 * Devolve `null` quando nada precisou ser movido — assim a página não fica
 * repetindo "nada a fazer" em toda sincronização automática.
 */
export function descreverResultadoSincronizacao(
  contagem: ContagemSincronizacao
): string | null {
  const partes = [
    descreverContagem(contagem.baixadas, "baixada", "baixadas"),
    descreverContagem(contagem.enviadas, "enviada", "enviadas"),
    descreverContagem(contagem.excluidas, "excluída", "excluídas"),
  ].filter((parte): parte is string => parte !== null);

  if (partes.length === 0) return null;

  const lista =
    partes.length === 1
      ? partes[0]
      : `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;

  return `Nuvem atualizada: ${lista}.`;
}

// ---------------------------------------------------------------------------
// Lápides (fichas excluídas neste navegador)
// ---------------------------------------------------------------------------

/**
 * Registro local de uma ficha excluída.
 *
 * Vive nas preferências do Dexie (chave `kris:lapide:<id>`) porque o
 * `fichaSchema` não tem campo de exclusão e não deve mudar.
 */
export interface LapideFicha {
  /** Id da ficha excluída. */
  fichaId: string;
  /** Instante ISO da exclusão — vence qualquer edição anterior a ele. */
  excluidaEm: string;
  /** Conta dona da ficha quando foi excluída (`null` = criada offline). */
  dono: string | null;
  /** Nome guardado só para mensagens legíveis. */
  nome: string | null;
  /** Instante em que a linha foi removida da nuvem (`null` = ainda pendente). */
  aplicadaEm: string | null;
}

/**
 * Dias que uma lápide já aplicada continua valendo.
 *
 * Enquanto ela existir, um aparelho antigo que ainda tenha a ficha não
 * consegue ressuscitá-la (o envio dele é removido de novo). Depois desse
 * prazo a lápide é descartada para a lista não crescer sem fim.
 */
export const DIAS_RETENCAO_LAPIDE = 180;

const MS_POR_DIA = 86_400_000;

/**
 * Lápide que já pode ser esquecida: já foi aplicada na nuvem **e** está mais
 * velha que `DIAS_RETENCAO_LAPIDE`. Lápide pendente (nunca aplicada) fica
 * para sempre — a intenção de excluir continua valendo.
 */
export function lapideVencida(
  lapide: LapideFicha,
  agora: string = new Date().toISOString()
): boolean {
  if (!lapide.aplicadaEm) return false;
  const aplicada = Date.parse(lapide.aplicadaEm);
  const referencia = Date.parse(agora);
  if (!Number.isFinite(aplicada) || !Number.isFinite(referencia)) return false;
  return referencia - aplicada > DIAS_RETENCAO_LAPIDE * MS_POR_DIA;
}

/**
 * Lápides que podem agir na conta atual.
 *
 * Lápide sem dono (ficha criada offline) vale para qualquer conta; lápide com
 * dono só age ao entrar naquela conta — evita que a exclusão feita na conta A
 * apague uma ficha homônima da conta B no mesmo navegador.
 */
export function filtrarLapidesDoDono(
  lapides: readonly LapideFicha[],
  usuarioAtual: string
): LapideFicha[] {
  return lapides.filter((lapide) => !lapide.dono || lapide.dono === usuarioAtual);
}

/**
 * Monta o plano de mesclagem.
 *
 * @param locais fichas do IndexedDB.
 * @param nuvem linhas cruas (`dados` jsonb) lidas de `public.agentes`.
 * @param lapides exclusões locais ainda pendentes (`kris:lapide:<id>`).
 */
export function planejarMesclagem(
  locais: readonly Ficha[],
  nuvem: readonly unknown[],
  lapides: readonly LapideFicha[] = []
): PlanoMesclagem {
  const plano: PlanoMesclagem = {
    baixar: [],
    enviar: [],
    iguais: [],
    excluirNaNuvem: [],
    lapidesSuperadas: [],
    erros: [],
  };

  const locaisPorId = new Map<string, Ficha>();
  for (const ficha of locais) {
    if (!ficha || typeof ficha.id !== "string" || ficha.id.trim().length === 0) {
      plano.erros.push("ficha local ignorada — registro sem identificador válido");
      continue;
    }
    locaisPorId.set(ficha.id, ficha);
  }

  const lapidesPorId = new Map<string, LapideFicha>();
  for (const lapide of lapides) {
    const id = typeof lapide?.fichaId === "string" ? lapide.fichaId.trim() : "";
    if (!id) {
      plano.erros.push("exclusão pendente ignorada — registro sem identificador válido");
      continue;
    }
    if (!lapidesPorId.has(id)) lapidesPorId.set(id, lapide);
  }

  const lapidesSuperadas = new Set<string>();

  /**
   * A ficha reapareceu com edição **posterior** à exclusão?
   *
   * Nesse caso a última escrita vence: a ficha volta a viver e a lápide é
   * superada (descartada pelo chamador). Exclusão mais recente que a edição
   * devolve `false` e a lápide continua valendo.
   */
  const revivida = (id: string, atualizadoEm: string | null | undefined): boolean => {
    const lapide = lapidesPorId.get(id);
    if (!lapide) return false;
    if (compararAtualizadoEm(atualizadoEm, lapide.excluidaEm) <= 0) return false;
    lapidesPorId.delete(id);
    lapidesSuperadas.add(id);
    return true;
  };

  // Primeiro a ficha local: se ela foi recriada/importada **depois** da
  // exclusão, a lápide cai antes de a nuvem ser analisada — senão a linha
  // antiga seria apagada e a cópia nova nunca subiria.
  for (const [id, local] of locaisPorId) {
    revivida(id, local.atualizadoEm);
  }

  const idsNaNuvem = new Set<string>();

  for (const [indice, dados] of nuvem.entries()) {
    const validada = validarFichaDaNuvem(dados);
    if (!validada.ok) {
      plano.erros.push(`Linha ${indice + 1} de public.agentes: ${validada.erro}.`);
      continue;
    }

    const remota = validada.ficha;
    if (idsNaNuvem.has(remota.id)) {
      plano.erros.push(`A nuvem devolveu a ficha "${remota.id}" mais de uma vez; a primeira foi usada.`);
      continue;
    }
    idsNaNuvem.add(remota.id);

    // Ficha excluída aqui: some da nuvem e nunca volta para o Dexie — a menos
    // que tenha sido editada em outro aparelho depois da exclusão.
    const lapide = lapidesPorId.get(remota.id);
    if (lapide && !revivida(remota.id, remota.atualizadoEm)) {
      if (!plano.excluirNaNuvem.some((item) => item.fichaId === lapide.fichaId)) {
        plano.excluirNaNuvem.push(lapide);
      }
      continue;
    }

    const local = locaisPorId.get(remota.id);
    if (!local) {
      plano.baixar.push(remota);
      continue;
    }

    const comparacao = compararAtualizadoEm(remota.atualizadoEm, local.atualizadoEm);
    if (comparacao > 0) {
      plano.baixar.push(remota);
    } else if (comparacao < 0) {
      plano.enviar.push(local);
    } else {
      plano.iguais.push(remota.id);
    }
  }

  for (const [id, local] of locaisPorId) {
    if (idsNaNuvem.has(id)) continue;
    // Exclusão pendente sem contrapartida na nuvem: a cópia local não sobe de
    // novo (é o que fazia a ficha "voltar" depois de excluída).
    if (lapidesPorId.has(id) && !revivida(id, local.atualizadoEm)) continue;
    plano.enviar.push(local);
  }

  plano.lapidesSuperadas = [...lapidesSuperadas];

  return plano;
}
