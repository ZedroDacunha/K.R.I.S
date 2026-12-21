import type { RegistroRolagem } from "@/store/rolagemStore";
import type { Ameaca, DadosAmeaca, RolagemSessao, SessaoEscudo } from "@/schemas/escudo";
import { executarComUsuario, erroDeResposta } from "@/lib/supabase/resultado";

type LinhaSessao = {
  id: string; campanha_id: string; nome: string; ativa: boolean;
  rodada_atual: number; turno_atual: number; iniciativa: unknown;
  criado_em: string; atualizado_em: string;
};
type LinhaAmeaca = {
  id: string; campanha_id: string; dono_id: string; dados: DadosAmeaca;
  visivel_jogadores: boolean; criado_em: string; atualizado_em: string;
};
type LinhaRolagem = {
  id: string; campanha_id: string; usuario_id: string; agente_id: string | null;
  titulo: string; resultado: RegistroRolagem; oculta_mestre: boolean; criado_em: string;
};

function converterSessao(linha: LinhaSessao): SessaoEscudo {
  return {
    id: linha.id, campanhaId: linha.campanha_id, nome: linha.nome, ativa: linha.ativa,
    rodadaAtual: linha.rodada_atual, turnoAtual: linha.turno_atual,
    iniciativa: linha.iniciativa as SessaoEscudo["iniciativa"],
    criadoEm: linha.criado_em, atualizadoEm: linha.atualizado_em,
  };
}
function converterAmeaca(linha: LinhaAmeaca): Ameaca {
  return {
    id: linha.id, campanhaId: linha.campanha_id, donoId: linha.dono_id, dados: linha.dados,
    visivelJogadores: linha.visivel_jogadores, criadoEm: linha.criado_em, atualizadoEm: linha.atualizado_em,
  };
}
function converterRolagem(linha: LinhaRolagem): RolagemSessao {
  return {
    id: linha.id, campanhaId: linha.campanha_id, usuarioId: linha.usuario_id,
    agenteId: linha.agente_id, titulo: linha.titulo, resultado: linha.resultado,
    ocultaMestre: linha.oculta_mestre, criadoEm: linha.criado_em,
  };
}

export async function obterSessaoAtiva(campanhaId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("sessoes_escudo")
      .select("id,campanha_id,nome,ativa,rodada_atual,turno_atual,iniciativa,criado_em,atualizado_em")
      .eq("campanha_id", campanhaId)
      .eq("ativa", true)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível consultar a sessão ativa."));
    return data ? converterSessao(data as LinhaSessao) : null;
  });
}

export async function obterOuCriarSessaoAtiva(campanhaId: string, nomePadrao = "Sessão principal") {
  return executarComUsuario(async (supabase) => {
    const { data: existente, error: erroBusca } = await supabase
      .from("sessoes_escudo")
      .select("id,campanha_id,nome,ativa,rodada_atual,turno_atual,iniciativa,criado_em,atualizado_em")
      .eq("campanha_id", campanhaId)
      .eq("ativa", true)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (erroBusca) throw new Error(erroDeResposta(erroBusca, "Não foi possível consultar a sessão ativa."));
    if (existente) return converterSessao(existente as LinhaSessao);

    const { data, error } = await supabase
      .from("sessoes_escudo")
      .insert({ campanha_id: campanhaId, nome: nomePadrao.trim() || "Sessão principal", ativa: true })
      .select("id,campanha_id,nome,ativa,rodada_atual,turno_atual,iniciativa,criado_em,atualizado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível criar a sessão do Escudo."));
    return converterSessao(data as LinhaSessao);
  });
}

export async function atualizarSessaoEscudo(
  sessaoId: string,
  parcial: Partial<Pick<SessaoEscudo, "nome" | "ativa" | "rodadaAtual" | "turnoAtual" | "iniciativa">>
) {
  return executarComUsuario(async (supabase) => {
    const atualizacao: Record<string, unknown> = {};
    if (parcial.nome !== undefined) atualizacao.nome = parcial.nome;
    if (parcial.ativa !== undefined) atualizacao.ativa = parcial.ativa;
    if (parcial.rodadaAtual !== undefined) atualizacao.rodada_atual = parcial.rodadaAtual;
    if (parcial.turnoAtual !== undefined) atualizacao.turno_atual = parcial.turnoAtual;
    if (parcial.iniciativa !== undefined) atualizacao.iniciativa = parcial.iniciativa;

    const { data, error } = await supabase
      .from("sessoes_escudo")
      .update(atualizacao)
      .eq("id", sessaoId)
      .select("id,campanha_id,nome,ativa,rodada_atual,turno_atual,iniciativa,criado_em,atualizado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível atualizar a sessão do Escudo."));
    return converterSessao(data as LinhaSessao);
  });
}

export async function listarAmeacasCampanha(campanhaId: string) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("ameacas")
      .select("id,campanha_id,dono_id,dados,visivel_jogadores,criado_em,atualizado_em")
      .eq("campanha_id", campanhaId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar as ameaças."));
    return ((data ?? []) as LinhaAmeaca[]).map(converterAmeaca);
  });
}

export async function salvarAmeaca(
  campanhaId: string,
  dados: DadosAmeaca,
  opcoes: { ameacaId?: string; visivelJogadores?: boolean } = {}
) {
  return executarComUsuario(async (supabase, usuario) => {
    const valores = {
      campanha_id: campanhaId,
      dono_id: usuario.id,
      dados,
      visivel_jogadores: opcoes.visivelJogadores ?? false,
    };
    const consulta = opcoes.ameacaId
      ? supabase.from("ameacas").update(valores).eq("id", opcoes.ameacaId)
      : supabase.from("ameacas").insert(valores);
    const { data, error } = await consulta
      .select("id,campanha_id,dono_id,dados,visivel_jogadores,criado_em,atualizado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível salvar a ameaça."));
    return converterAmeaca(data as LinhaAmeaca);
  });
}

export async function alternarVisibilidadeAmeaca(ameacaId: string, visivelJogadores: boolean) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("ameacas")
      .update({ visivel_jogadores: visivelJogadores })
      .eq("id", ameacaId)
      .select("id,campanha_id,dono_id,dados,visivel_jogadores,criado_em,atualizado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível alterar a visibilidade da ameaça."));
    return converterAmeaca(data as LinhaAmeaca);
  });
}

export async function excluirAmeaca(ameacaId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase.from("ameacas").delete().eq("id", ameacaId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível excluir a ameaça."));
    return true;
  });
}

export async function listarRolagensSessao(campanhaId: string, limite = 50) {
  return executarComUsuario(async (supabase) => {
    const { data, error } = await supabase
      .from("rolagens_sessao")
      .select("id,campanha_id,usuario_id,agente_id,titulo,resultado,oculta_mestre,criado_em")
      .eq("campanha_id", campanhaId)
      .order("criado_em", { ascending: false })
      .limit(Math.max(1, Math.min(100, Math.floor(limite))));
    if (error) throw new Error(erroDeResposta(error, "Não foi possível listar as rolagens da sessão."));
    return ((data ?? []) as LinhaRolagem[]).map(converterRolagem);
  });
}

export async function enviarRolagemSessao(entrada: {
  campanhaId: string;
  agenteId: string | null;
  titulo: string;
  resultado: RegistroRolagem;
  ocultaMestre: boolean;
}) {
  return executarComUsuario(async (supabase, usuario) => {
    const { data, error } = await supabase
      .from("rolagens_sessao")
      .insert({
        campanha_id: entrada.campanhaId,
        usuario_id: usuario.id,
        agente_id: entrada.agenteId,
        titulo: entrada.titulo,
        resultado: entrada.resultado,
        oculta_mestre: entrada.ocultaMestre,
      })
      .select("id,campanha_id,usuario_id,agente_id,titulo,resultado,oculta_mestre,criado_em")
      .single();
    if (error) throw new Error(erroDeResposta(error, "Não foi possível enviar a rolagem para a sessão."));
    return converterRolagem(data as LinhaRolagem);
  });
}

export async function excluirRolagemSessao(rolagemId: string) {
  return executarComUsuario(async (supabase) => {
    const { error } = await supabase.from("rolagens_sessao").delete().eq("id", rolagemId);
    if (error) throw new Error(erroDeResposta(error, "Não foi possível excluir a rolagem da sessão."));
    return true;
  });
}
