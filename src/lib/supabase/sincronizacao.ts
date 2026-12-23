/**
 * Sincronização entre o Dexie/IndexedDB (fonte da verdade offline) e
 * `public.agentes` no Supabase.
 *
 * Princípios:
 * - o local sempre manda na disponibilidade: nada aqui apaga ficha local;
 * - exceção explícita: a **lápide** de uma ficha excluída pelo usuário manda
 *   remover a linha de `public.agentes` (senão a ficha voltava sozinha);
 * - o envio é **opcional** e nunca bloqueia o salvamento local;
 * - nenhuma falha é engolida: erro de rede, RLS (`42501`), recursão de policy
 *   (`42P17`) ou linha inválida viram mensagem legível em PT-BR no array
 *   `erros` — sem vazar token, chave ou detalhe interno de credencial;
 * - a comparação de versões vive em `./mesclagem` (módulo puro, testado).
 *
 * Colunas usadas: `id`, `dono_id`, `dados`, `versao_schema`, `edicao_id`,
 * `atualizado_em` — exatamente as de `supabase/migrations/0001_inicial.sql`
 * (`create table public.agentes`). O `select` e o `upsert` usam o mesmo
 * conjunto, então não há divergência de nome entre leitura e escrita.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  carregarDonosLocais,
  gravarFichaDaNuvem,
  listarFichas,
  registrarDonosDeFichas,
} from "@/lib/db/fichas";
import {
  esquecerLapides,
  limparLapidesAntigas,
  listarLapides,
  marcarLapidesAplicadas,
  obterLapide,
} from "@/lib/db/lapides";
import { recalcularFicha } from "@/lib/regras/motor";
import {
  filtrarFichasParaEnvio,
  filtrarLapidesDoDono,
  planejarMesclagem,
} from "@/lib/supabase/mesclagem";
import type { LapideFicha } from "@/lib/supabase/mesclagem";
import type { ClienteSupabaseNavegador, ResultadoSupabase } from "@/lib/supabase/resultado";
import { erroDeResposta, executarComUsuario } from "@/lib/supabase/resultado";
import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";

/** Colunas lidas de `public.agentes` (mesmo conjunto usado no `upsert`). */
const COLUNAS_AGENTE = "id,dono_id,dados,versao_schema,edicao_id,atualizado_em";

/** Resultado do envio de uma ficha (compatível com a UI da ficha). */
export type ResultadoEnvioFicha = { ok: true } | { ok: false; erro: string };

/** Resumo de uma rodada de sincronização. */
export interface ResultadoSincronizacao {
  /** `true` quando a leitura da nuvem funcionou (mesmo com erros pontuais). */
  ok: boolean;
  baixadas: number;
  enviadas: number;
  iguais: number;
  /** Fichas removidas de `public.agentes` porque foram excluídas aqui. */
  excluidas: number;
  /** Mensagens legíveis em PT-BR para exibir na interface. */
  erros: string[];
}

/** Mensagem curta e segura para qualquer exceção. */
function mensagemDe(causa: unknown, padrao: string): string {
  return causa instanceof Error && causa.message ? causa.message : padrao;
}

/** `upsert` de uma ficha já validada para `public.agentes`. */
async function enviarLinha(
  cliente: ClienteSupabaseNavegador,
  donoId: string,
  ficha: Ficha
): Promise<void> {
  const { error } = await cliente.from("agentes").upsert(
    {
      id: ficha.id,
      dono_id: donoId,
      dados: ficha,
      versao_schema: ficha.versaoSchema,
      edicao_id: ficha.edicaoId,
    },
    { onConflict: "id" }
  );

  if (error) {
    throw new Error(erroDeResposta(error, "Não foi possível enviar a ficha para a nuvem."));
  }
}

/**
 * Remove de `public.agentes` a linha de uma ficha excluída neste navegador.
 *
 * O filtro `dono_id` repete a regra do RLS (`agentes_dono_gerencia`): só a
 * própria conta apaga a própria ficha. Excluir linha inexistente não é erro,
 * então a operação é idempotente.
 */
async function excluirLinhaNaNuvem(
  cliente: ClienteSupabaseNavegador,
  donoId: string,
  fichaId: string
): Promise<void> {
  const { error } = await cliente
    .from("agentes")
    .delete()
    .eq("id", fichaId)
    .eq("dono_id", donoId);

  if (error) {
    throw new Error(erroDeResposta(error, "Não foi possível excluir a ficha da nuvem."));
  }
}

/**
 * Envia uma cópia validada da ficha para a nuvem. A persistência local deve
 * acontecer antes desta função e nunca depende do sucesso remoto.
 */
export async function enviarFichaParaNuvem(ficha: Ficha): Promise<ResultadoEnvioFicha> {
  const validacao = fichaSchema.safeParse(ficha);
  if (!validacao.success) {
    return { ok: false, erro: "A ficha local não passou pela validação antes do envio." };
  }

  let recalculada: Ficha;
  try {
    recalculada = recalcularFicha(validacao.data);
  } catch {
    return { ok: false, erro: "Não foi possível recalcular a ficha antes do envio." };
  }

  const resultado = await executarComUsuario(async (cliente, usuario) => {
    await enviarLinha(cliente, usuario.id, recalculada);
    return recalculada;
  });

  if (!resultado.ok) return { ok: false, erro: resultado.erro };
  return { ok: true };
}

/**
 * Lê as fichas do usuário autenticado em `public.agentes`.
 *
 * O filtro `dono_id = usuário` é explícito (além do RLS) porque a policy
 * `agentes_membros_leitura` também devolve fichas de campanhas em que a pessoa
 * é membro — elas não pertencem a esta conta e não devem entrar no Dexie.
 */
export async function listarFichasNuvem(): Promise<
  ResultadoSupabase<{ fichas: Ficha[]; erros: string[]; linhasInvalidas: number }>
> {
  return executarComUsuario(async (cliente, usuario) => {
    const { data, error } = await cliente
      .from("agentes")
      .select(COLUNAS_AGENTE)
      .eq("dono_id", usuario.id);

    if (error) {
      throw new Error(erroDeResposta(error, "Não foi possível listar as fichas da nuvem."));
    }

    const linhas = Array.isArray(data) ? data : [];
    const plano = planejarMesclagem([], linhas.map((linha) => (linha as { dados?: unknown })?.dados));

    return { fichas: plano.baixar, erros: plano.erros, linhasInvalidas: plano.erros.length };
  });
}

/**
 * Busca uma ficha específica na nuvem (usado quando o link direto de uma ficha
 * é aberto em outro computador, onde o Dexie ainda está vazio).
 */
export async function buscarFichaNaNuvem(id: string): Promise<ResultadoSupabase<Ficha | null>> {
  // Ficha excluída aqui não volta por link direto: a linha da nuvem já pode ter
  // sido removida (ou está prestes a ser), e reabrir ressuscitaria o registro.
  const lapide = await obterLapide(id).catch(() => null);
  if (lapide) return { ok: true, dados: null };

  return executarComUsuario(async (cliente, usuario) => {
    const { data, error } = await cliente
      .from("agentes")
      .select(COLUNAS_AGENTE)
      .eq("id", id)
      .eq("dono_id", usuario.id)
      .maybeSingle();

    if (error) {
      throw new Error(erroDeResposta(error, "Não foi possível buscar a ficha na nuvem."));
    }
    if (!data) return null;

    const validacao = fichaSchema.safeParse((data as { dados?: unknown }).dados);
    if (!validacao.success) {
      throw new Error("A ficha na nuvem está inválida e não pôde ser aberta.");
    }

    return recalcularFicha(validacao.data);
  });
}

/**
 * Sincronização bidirecional completa, segura e idempotente.
 *
 * 1. lê as fichas locais e a associação "ficha → conta" deste navegador;
 * 2. lê as fichas do dono na nuvem (`dono_id = usuário`, além do RLS);
 * 3. descarta do envio as fichas de **outra** conta já usada neste aparelho;
 * 4. monta o plano (`planejarMesclagem`, última escrita vence);
 * 5. aplica as lápides: remove de `public.agentes` as fichas excluídas aqui;
 * 6. grava da nuvem → local preservando `atualizadoEm`;
 * 7. envia do local → nuvem e marca o dono das fichas sincronizadas.
 *
 * Nunca apaga ficha local — a única remoção que existe é a da **nuvem**, para
 * cumprir uma exclusão que o usuário já pediu neste navegador.
 */
export async function sincronizarFichas(): Promise<ResultadoSincronizacao> {
  const vazio: ResultadoSincronizacao = {
    ok: false,
    baixadas: 0,
    enviadas: 0,
    iguais: 0,
    excluidas: 0,
    erros: [],
  };

  let locais: Ficha[];
  let donos: Awaited<ReturnType<typeof carregarDonosLocais>>;
  let lapides: LapideFicha[];
  try {
    locais = await listarFichas();
    donos = await carregarDonosLocais();
    // Lápide ilegível não pode derrubar a sincronização inteira.
    lapides = await listarLapides().catch(() => []);
  } catch {
    return {
      ...vazio,
      erros: ["Não foi possível ler as fichas deste navegador (IndexedDB indisponível)."],
    };
  }

  const resultado = await executarComUsuario(async (cliente, usuario) => {
    const { data, error } = await cliente
      .from("agentes")
      .select(COLUNAS_AGENTE)
      .eq("dono_id", usuario.id);

    if (error) {
      throw new Error(erroDeResposta(error, "Não foi possível listar as fichas da nuvem."));
    }

    const linhas = Array.isArray(data) ? data : [];

    // Ids presentes na nuvem (tolerante a linha estranha): serve para saber
    // quais lápides já não têm nada para remover.
    const idsNaNuvem = new Set<string>();
    for (const linha of linhas) {
      const dados = (linha as { dados?: unknown } | null)?.dados;
      const id = dados && typeof dados === "object" ? (dados as { id?: unknown }).id : undefined;
      if (typeof id === "string" && id.trim().length > 0) idsNaNuvem.add(id);
    }

    // Fichas que pertencem a outra conta neste mesmo navegador ficam fora do
    // ciclo: nem sobem, nem entram na comparação — e nunca são apagadas.
    const filtro = filtrarFichasParaEnvio(locais, donos, usuario.id);

    // Só lápides da conta atual (ou de fichas criadas offline neste aparelho).
    const lapidesDaConta = filtrarLapidesDoDono(lapides, usuario.id);

    const plano = planejarMesclagem(
      filtro.enviar,
      linhas.map((linha) => (linha as { dados?: unknown })?.dados),
      lapidesDaConta
    );

    const erros = [...plano.erros];

    // Exclusões primeiro: assim nenhuma ficha excluída volta a subir no mesmo
    // ciclo e a lista local já sai coerente do `recarregar`.
    let excluidas = 0;
    const lapidesAplicadas: string[] = [];

    for (const lapide of plano.excluirNaNuvem) {
      const rotulo = lapide.nome ? `"${lapide.nome}"` : `"${lapide.fichaId}"`;
      try {
        await excluirLinhaNaNuvem(cliente, usuario.id, lapide.fichaId);
        excluidas += 1;
        lapidesAplicadas.push(lapide.fichaId);
      } catch (causa) {
        erros.push(
          `A ficha ${rotulo} já foi excluída deste navegador, mas não pôde ser removida da nuvem ` +
            `e ainda pode voltar: ${mensagemDe(causa, "erro desconhecido")}`
        );
      }
    }

    // Lápide cuja linha nem existe na nuvem já cumpriu o papel (exclusão feita,
    // ou ficha que nunca chegou a subir): pode entrar na retenção.
    const lapidesResolvidas = [
      ...lapidesAplicadas,
      ...lapidesDaConta
        .filter((lapide) => !idsNaNuvem.has(lapide.fichaId))
        .map((lapide) => lapide.fichaId),
    ];

    if (lapidesResolvidas.length > 0) {
      try {
        await marcarLapidesAplicadas(lapidesResolvidas);
      } catch {
        // A lápide continua valendo mesmo sem a marca de "aplicada".
      }
    }

    // Ficha editada em outro aparelho depois da exclusão: volta a viver.
    if (plano.lapidesSuperadas.length > 0) {
      try {
        await esquecerLapides(plano.lapidesSuperadas);
      } catch {
        // Falha ao limpar a lápide não bloqueia a sincronização.
      }
    }

    if (filtro.ignoradas.length > 0) {
      erros.push(
        `${filtro.ignoradas.length} ficha(s) deste navegador pertencem a outra conta e não foram enviadas ` +
          `(${filtro.ignoradas
            .slice(0, 3)
            .map((ficha) => `"${ficha.nome}"`)
            .join(", ")}${filtro.ignoradas.length > 3 ? "…" : ""}). ` +
          "Entre na conta de origem para sincronizá-las."
      );
    }

    let baixadas = 0;
    let enviadas = 0;
    const idsSincronizados: string[] = [];

    for (const ficha of plano.baixar) {
      try {
        await gravarFichaDaNuvem(ficha);
        baixadas += 1;
        idsSincronizados.push(ficha.id);
      } catch (causa) {
        erros.push(
          `A ficha "${ficha.nome}" veio da nuvem, mas não pôde ser gravada neste navegador: ${mensagemDe(
            causa,
            "erro desconhecido"
          )}`
        );
      }
    }

    for (const ficha of plano.enviar) {
      try {
        await enviarLinha(cliente, usuario.id, ficha);
        enviadas += 1;
        idsSincronizados.push(ficha.id);
      } catch (causa) {
        erros.push(
          `A ficha "${ficha.nome}" continua salva neste navegador, mas não foi enviada para a nuvem: ${mensagemDe(
            causa,
            "erro desconhecido"
          )}`
        );
      }
    }

    if (idsSincronizados.length > 0) {
      try {
        await registrarDonosDeFichas(idsSincronizados, usuario.id);
      } catch {
        // Falha ao gravar metadado de dono não invalida a sincronização.
      }
    }

    return { baixadas, enviadas, iguais: plano.iguais.length, excluidas, erros };
  });

  if (!resultado.ok) {
    return { ...vazio, erros: [resultado.erro] };
  }

  // Lápides já aplicadas e vencidas saem da lista (as pendentes ficam).
  await limparLapidesAntigas().catch(() => 0);

  return { ok: true, ...resultado.dados };
}
