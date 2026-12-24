import { codigoConviteSchema, criarCampanhaSchema } from "@/schemas/campanha";
import type {
  AtribuicaoCampanha,
  Campanha,
  ConviteCampanha,
  MembroCampanha,
} from "@/schemas/campanha";
import { gerarCodigoConvite } from "@/lib/escudo/logica";
import { executarComUsuario, erroDeResposta, MENSAGEM_SESSAO_EXPIRADA } from "@/lib/supabase/resultado";

type LinhaCampanha = {
  id: string;
  mestre_id: string;
  nome: string;
  criado_em: string;
};

type LinhaMembro = {
  campanha_id: string;
  usuario_id: string;
  papel: "mestre" | "jogador";
};

type LinhaAtribuicao = { campanha_id: string; agente_id: string };
type LinhaConvite = {
  id: string;
  campanha_id: string;
  codigo: string;
  ativo: boolean;
  criado_por: string;
  criado_em: string;
};

/** Campanha com um aviso opcional (ex.: criada, mas sem o vínculo do mestre). */
export type CampanhaCriada = Campanha & { aviso?: string };

/** Resultado de entrar por convite, com o motivo em vez de uma mensagem genérica. */
export type EntradaCampanha = {
  campanhaId: string;
  nome: string;
  /** `true` quando o usuário já era mestre ou já estava na mesa. */
  jaParticipava: boolean;
  ehMestre: boolean;
};

const COLUNAS_CAMPANHA = "id,mestre_id,nome,criado_em";
const COLUNAS_CONVITE = "id,campanha_id,codigo,ativo,criado_por,criado_em";

function converterCampanha(linha: LinhaCampanha): Campanha {
  return { id: linha.id, mestreId: linha.mestre_id, nome: linha.nome, criadoEm: linha.criado_em };
}

function converterMembro(linha: LinhaMembro): MembroCampanha {
  return { campanhaId: linha.campanha_id, usuarioId: linha.usuario_id, papel: linha.papel };
}

function converterAtribuicao(linha: LinhaAtribuicao): AtribuicaoCampanha {
  return { campanhaId: linha.campanha_id, agenteId: linha.agente_id };
}

function converterConvite(linha: LinhaConvite): ConviteCampanha {
  return {
    id: linha.id,
    campanhaId: linha.campanha_id,
    codigo: linha.codigo,
    ativo: linha.ativo,
    criadoPor: linha.criado_por,
    criadoEm: linha.criado_em,
  };
}

/** Data em ms para ordenar sem depender do formato textual do Postgres. */
function instante(linha: LinhaCampanha): number {
  const valor = Date.parse(linha.criado_em);
  return Number.isNaN(valor) ? 0 : valor;
}

/**
 * Lista as campanhas em que o usuário é mestre **ou** membro, sem duplicar.
 *
 * A policy de SELECT já devolve as duas situações; a segunda consulta em
 * `campanha_membros` cobre o caso de a campanha do vínculo não entrar na
 * primeira leitura (ex.: cache/expiração), e o `Map` por `id` garante que
 * ninguém apareça duas vezes na lista.
 */
export async function listarMinhasCampanhas() {
  return executarComUsuario(async (supabase, usuario) => {
    const [respostaCampanhas, respostaVinculos] = await Promise.all([
      supabase.from("campanhas").select(COLUNAS_CAMPANHA).order("criado_em", { ascending: false }),
      supabase.from("campanha_membros").select("campanha_id").eq("usuario_id", usuario.id),
    ]);

    if (respostaCampanhas.error) {
      throw new Error(erroDeResposta(respostaCampanhas.error, "Não foi possível listar suas campanhas."));
    }

    const porId = new Map<string, LinhaCampanha>();
    for (const linha of (respostaCampanhas.data ?? []) as unknown as LinhaCampanha[]) {
      porId.set(linha.id, linha);
    }

    const vinculos = (respostaVinculos.data ?? []) as unknown as { campanha_id: string }[];
    const faltantes = vinculos
      .map((vinculo) => vinculo.campanha_id)
      .filter((id) => !porId.has(id));

    if (faltantes.length > 0) {
      const { data, error } = await supabase
        .from("campanhas")
        .select(COLUNAS_CAMPANHA)
        .in("id", faltantes);
      if (error) {
        throw new Error(erroDeResposta(error, "Não foi possível listar as campanhas das quais você participa."));
      }
      for (const linha of (data ?? []) as unknown as LinhaCampanha[]) {
        porId.set(linha.id, linha);
      }
    }

    return [...porId.values()]
      .sort((a, b) => instante(b) - instante(a))
      .map(converterCampanha);
  });
}

/**
 * Cria uma campanha com `mestre_id` explícito.
 *
 * A confirmação de sessão acontece antes do `insert` — nunca enviamos
 * `mestre_id` nulo. Erros `42501` (RLS) e de sessão expirada saem em PT-BR
 * pelo `erroDeResposta`, e a falha ao registrar o mestre em `campanha_membros`
 * não descarta a campanha recém-criada: ela volta com `aviso`.
 */
export async function criarCampanha(nome: string): Promise<
  | { ok: true; dados: CampanhaCriada }
  | { ok: false; erro: string }
> {
  const validacao = criarCampanhaSchema.safeParse({ nome });
  if (!validacao.success) {
    return {
      ok: false,
      erro: validacao.error.issues[0]?.message ?? "Nome de campanha inválido.",
    };
  }

  return executarComUsuario(async (supabase, usuario) => {
    const { data: sessao, error: erroSessao } = await supabase.auth.getUser();
    const dono = sessao?.user ?? usuario;
    if (erroSessao || !dono?.id) {
      throw new Error(erroDeResposta(erroSessao, MENSAGEM_SESSAO_EXPIRADA));
    }

    const { data, error } = await supabase
      .from("campanhas")
      .insert({ mestre_id: dono.id, nome: validacao.data.nome })
      .select(COLUNAS_CAMPANHA)
      .single();

    if (error) {
      throw new Error(erroDeResposta(error, "Não foi possível criar a campanha."));
    }
    if (!data) {
      throw new Error("O banco não devolveu a campanha criada. Atualize a página e confira a lista.");
    }

    const campanha = converterCampanha(data as LinhaCampanha);

    const { error: erroMembro } = await supabase
      .from("campanha_membros")
      .upsert(
        { campanha_id: campanha.id, usuario_id: dono.id, papel: "mestre" },
        { onConflict: "campanha_id,usuario_id" }
      );

    if (erroMembro) {
      return {
        ...campanha,
        aviso: `A campanha foi criada, mas o mestre não pôde ser registrado como membro: ${erroDeResposta(erroMembro, "erro desconhecido")}`,
      };
    }

    return campanha;
  });
}

export async function excluirCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase.from("campanhas").delete().eq("id", campanhaId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível excluir a campanha."));
    return true;
  });
}

export async function listarMembrosCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("campanha_membros")
      .select("campanha_id,usuario_id,papel")
      .eq("campanha_id", campanhaId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar os membros da campanha."));
    return ((data ?? []) as unknown as LinhaMembro[]).map(converterMembro);
  });
}

export async function removerMembroCampanha(campanhaId: string, usuarioId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase
      .from("campanha_membros")
      .delete()
      .eq("campanha_id", campanhaId)
      .eq("usuario_id", usuarioId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível remover o membro da campanha."));
    return true;
  });
}

export async function listarAtribuicoesCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("campanha_atribuicoes")
      .select("campanha_id,agente_id")
      .eq("campanha_id", campanhaId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar as fichas atribuídas."));
    return ((data ?? []) as unknown as LinhaAtribuicao[]).map(converterAtribuicao);
  });
}

export async function vincularAgenteCampanha(campanhaId: string, agenteId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("campanha_atribuicoes")
      .upsert(
        { campanha_id: campanhaId, agente_id: agenteId },
        { onConflict: "campanha_id,agente_id" }
      )
      .select("campanha_id,agente_id")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível vincular a ficha à campanha."));
    if (!data) throw new Error("O vínculo não foi confirmado pelo banco. Atualize a página e tente novamente.");
    return true;
  });
}

export async function desvincularAgenteCampanha(campanhaId: string, agenteId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase
      .from("campanha_atribuicoes")
      .delete()
      .eq("campanha_id", campanhaId)
      .eq("agente_id", agenteId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível desvincular a ficha da campanha."));
    return true;
  });
}

export async function listarConvitesCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("campanha_convites")
      .select(COLUNAS_CONVITE)
      .eq("campanha_id", campanhaId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar os convites."));
    return ((data ?? []) as unknown as LinhaConvite[]).map(converterConvite);
  });
}

/**
 * Cria um convite com código de convite válido (mínimo de 12 caracteres, sem
 * espaços nas pontas) e `criado_por` explícito.
 *
 * Se o código sorteado colidir com o `unique (codigo)`, tentamos uma vez com
 * outro código em vez de devolver erro ao mestre.
 */
export async function criarConviteCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase, usuario) => {
    async function tentar(): Promise<{ convite: ConviteCampanha } | { colisao: true }> {
      const codigo = gerarCodigoConvite().trim();
      const validacao = codigoConviteSchema.safeParse(codigo);
      if (!validacao.success) {
        throw new Error("Não foi possível gerar um código de convite válido. Tente novamente.");
      }

      const { data, error } = await supabase
        .from("campanha_convites")
        .insert({
          campanha_id: campanhaId,
          codigo: validacao.data,
          ativo: true,
          criado_por: usuario.id,
        })
        .select(COLUNAS_CONVITE)
        .single();

      if (error) {
        if (error.code === "23505") return { colisao: true };
        throw new Error(erroDeResposta(error, "Não foi possível criar o convite."));
      }
      if (!data) throw new Error("O banco não devolveu o convite criado. Atualize a página.");

      return { convite: converterConvite(data as LinhaConvite) };
    }

    const primeira = await tentar();
    if ("convite" in primeira) return primeira.convite;

    const segunda = await tentar();
    if ("convite" in segunda) return segunda.convite;

    throw new Error("Não foi possível gerar um código único para o convite. Tente novamente em instantes.");
  });
}

export async function revogarConviteCampanha(conviteId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("campanha_convites")
      .update({ ativo: false })
      .eq("id", conviteId)
      .select("id")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível revogar o convite."));
    if (!data) throw new Error("O convite não foi atualizado. Atualize a página e tente novamente.");
    return true;
  });
}

/**
 * Entra em uma campanha a partir do código de convite.
 *
 * O código é aparado e validado no cliente antes da RPC (que também valida).
 * Como a RPC é idempotente, comparamos a lista de campanhas antes da chamada
 * para saber se o usuário já participava — mestre não é reinserido como
 * jogador, e o resultado diz exatamente o que aconteceu.
 */
export async function entrarPorCodigoConvite(codigo: string) {
  const limpo = codigo.trim();
  const validacao = codigoConviteSchema.safeParse(limpo);
  if (!validacao.success) {
    return {
      ok: false as const,
      erro:
        validacao.error.issues[0]?.message ??
        "Informe um código de convite válido (mínimo de 12 caracteres).",
    };
  }

  return executarComUsuario(async (supabase, usuario) => {
    const { data: anteriores } = await supabase.from("campanhas").select("id");
    const idsAnteriores = new Set(
      ((anteriores ?? []) as unknown as { id: string }[]).map((linha) => linha.id)
    );

    const { data, error } = await supabase.rpc("entrar_campanha_por_codigo", {
      p_codigo: validacao.data,
    });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível entrar na campanha com este convite."));

    const linha = (Array.isArray(data) ? data[0] : data) as
      | { campanha_id?: string; nome?: string }
      | null
      | undefined;

    if (!linha?.campanha_id) {
      throw new Error("O convite não retornou uma campanha válida. Peça um novo código ao mestre.");
    }

    const campanhaId = String(linha.campanha_id);
    const nome = linha.nome?.trim() || "Campanha sem nome";

    const { data: campanha } = await supabase
      .from("campanhas")
      .select("mestre_id")
      .eq("id", campanhaId)
      .maybeSingle();
    const ehMestre = (campanha as { mestre_id?: string } | null)?.mestre_id === usuario.id;

    return {
      campanhaId,
      nome,
      jaParticipava: ehMestre || idsAnteriores.has(campanhaId),
      ehMestre,
    } satisfies EntradaCampanha;
  });
}
