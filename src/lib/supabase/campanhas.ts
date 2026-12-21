import { codigoConviteSchema, criarCampanhaSchema } from "@/schemas/campanha";
import type {
  AtribuicaoCampanha,
  Campanha,
  ConviteCampanha,
  MembroCampanha,
} from "@/schemas/campanha";
import { gerarCodigoConvite } from "@/lib/escudo/logica";
import { executarComUsuario, erroDeResposta } from "@/lib/supabase/resultado";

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

export async function listarMinhasCampanhas() {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("campanhas")
      .select("id,mestre_id,nome,criado_em")
      .order("criado_em", { ascending: false });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar suas campanhas."));
    return ((data ?? []) as LinhaCampanha[]).map(converterCampanha);
  });
}

export async function criarCampanha(nome: string) {
  const validacao = criarCampanhaSchema.safeParse({ nome });
  if (!validacao.success) return { ok: false as const, erro: validacao.error.issues[0]?.message ?? "Nome de campanha inválido." };

  return executarComUsuario(async (supabase, usuario) => {
    const { data, error } = await supabase
      .from("campanhas")
      .insert({ mestre_id: usuario.id, nome: validacao.data.nome })
      .select("id,mestre_id,nome,criado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível criar a campanha."));

    const campanha = data as LinhaCampanha;
    const { error: erroMembro } = await supabase
      .from("campanha_membros")
      .upsert({ campanha_id: campanha.id, usuario_id: usuario.id, papel: "mestre" }, { onConflict: "campanha_id,usuario_id" });
    if (erroMembro) throw new Error(erroDeResposta(erroMembro, "A campanha foi criada, mas não foi possível registrar o mestre como membro."));
    return converterCampanha(campanha);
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
    return ((data ?? []) as LinhaMembro[]).map(converterMembro);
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
    return ((data ?? []) as LinhaAtribuicao[]).map(converterAtribuicao);
  });
}

export async function vincularAgenteCampanha(campanhaId: string, agenteId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase
      .from("campanha_atribuicoes")
      .upsert({ campanha_id: campanhaId, agente_id: agenteId }, { onConflict: "campanha_id,agente_id" });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível vincular a ficha à campanha."));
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
      .select("id,campanha_id,codigo,ativo,criado_por,criado_em")
      .eq("campanha_id", campanhaId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar os convites."));
    return ((data ?? []) as LinhaConvite[]).map(converterConvite);
  });
}

export async function criarConviteCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase, usuario) => {
    const codigo = gerarCodigoConvite();
    const { data, error } = await supabase
      .from("campanha_convites")
      .insert({ campanha_id: campanhaId, codigo, ativo: true, criado_por: usuario.id })
      .select("id,campanha_id,codigo,ativo,criado_por,criado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível criar o convite."));
    return converterConvite(data as LinhaConvite);
  });
}

export async function revogarConviteCampanha(conviteId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase.from("campanha_convites").update({ ativo: false }).eq("id", conviteId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível revogar o convite."));
    return true;
  });
}

export async function entrarPorCodigoConvite(codigo: string) {
  const validacao = codigoConviteSchema.safeParse(codigo);
  if (!validacao.success) return { ok: false as const, erro: validacao.error.issues[0]?.message ?? "Código de convite inválido." };

  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase.rpc("entrar_campanha_por_codigo", { p_codigo: validacao.data.trim() });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível entrar na campanha com este convite."));
    const linha = Array.isArray(data) ? data[0] : data;
    if (!linha) throw new Error("O convite não retornou uma campanha válida.");
    return { campanhaId: linha.campanha_id as string, nome: linha.nome as string };
  });
}
