"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link2Off, RefreshCw, UploadCloud, UserRound } from "lucide-react";

import { AvisoEstado, Badge, Botao, Cartao, SelectCampo } from "@/components/ui/controles";
import { listarFichas } from "@/lib/db/fichas";
import { recalcularFicha } from "@/lib/regras/motor";
import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { erroDeResposta } from "@/lib/supabase/resultado";
import {
  desvincularAgenteCampanha,
  listarAtribuicoesCampanha,
  vincularAgenteCampanha,
} from "@/lib/supabase/campanhas";

interface PropsPainelAgentesCampanha {
  campanhaId: string;
  usuarioId: string;
  ehMestre: boolean;
  aoAtualizarContagem?: (quantidade: number) => void;
}

interface FichaResumo {
  id: string;
  nome: string;
  classe: string;
  nex: number | null;
  donoId: string | null;
  local: boolean;
  fichaLocal?: Ficha;
}

interface LinhaAgente {
  id: string;
  dono_id: string;
  dados: Partial<Ficha> & { nome?: string; classe?: string; progressao?: { nex?: number } };
}

const ROTULOS_CLASSE: Record<string, string> = {
  combatente: "Combatente",
  especialista: "Especialista",
  ocultista: "Ocultista",
};

const MENSAGEM_SEM_SESSAO = "Entre na sua conta em /login para gerenciar as fichas da campanha.";

export function PainelAgentesCampanha({
  campanhaId, usuarioId, ehMestre, aoAtualizarContagem,
}: PropsPainelAgentesCampanha) {
  const [atribuicoes, setAtribuicoes] = useState<string[]>([]);
  const [fichas, setFichas] = useState<FichaResumo[]>([]);
  const [fichaSelecionada, setFichaSelecionada] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [processandoId, setProcessandoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    if (!supabaseEstaConfigurado()) {
      setErro("O Supabase não está configurado neste ambiente.");
      setCarregando(false);
      return;
    }
    try {
      const cliente = criarClienteSupabaseNavegador();
      const { data: autenticacao, error: erroAuth } = await cliente.auth.getUser();
      if (erroAuth || !autenticacao.user) throw new Error(erroDeResposta(erroAuth, MENSAGEM_SEM_SESSAO));
      if (autenticacao.user.id !== usuarioId) throw new Error("A sessão de usuário mudou. Atualize a página.");

      const [resultadoAtribuicoes, fichasLocais, respostaNuvem] = await Promise.all([
        listarAtribuicoesCampanha(campanhaId),
        listarFichas(),
        cliente.from("agentes").select("id,dono_id,dados").eq("dono_id", usuarioId),
      ]);
      if (!resultadoAtribuicoes.ok) throw new Error(resultadoAtribuicoes.erro);
      if (respostaNuvem.error) {
        throw new Error(erroDeResposta(respostaNuvem.error, "Não foi possível listar suas fichas na nuvem."));
      }

      const atribuicoesAtuais = resultadoAtribuicoes.dados.map((item) => item.agenteId);
      const linhas = (respostaNuvem.data ?? []) as unknown as LinhaAgente[];
      const fichasNuvem = new Map<string, FichaResumo>();
      for (const linha of linhas) {
        const dados = linha.dados ?? {};
        fichasNuvem.set(linha.id, {
          id: linha.id,
          nome: dados.nome || "Ficha sem nome",
          classe: dados.classe || "—",
          nex: dados.progressao?.nex ?? null,
          donoId: linha.dono_id,
          local: false,
        });
      }

      const locais = new Map<string, Ficha>();
      for (const ficha of fichasLocais) locais.set(ficha.id, ficha);
      const combinadas = new Map<string, FichaResumo>(fichasNuvem);
      for (const [id, ficha] of locais) {
        combinadas.set(id, {
          id,
          nome: ficha.nome,
          classe: ficha.classe,
          nex: ficha.progressao.nex,
          donoId: usuarioId,
          local: !fichasNuvem.has(id),
          fichaLocal: ficha,
        });
      }

      const idsVinculados = atribuicoesAtuais;
      const idsSemDetalhe = idsVinculados.filter((id) => !combinadas.has(id));
      let detalhesRemotos: LinhaAgente[] = [];
      if (idsSemDetalhe.length > 0) {
        const { data, error: erroDetalhes } = await cliente
          .from("agentes")
          .select("id,dono_id,dados")
          .in("id", idsSemDetalhe);
        if (erroDetalhes) {
          throw new Error(erroDeResposta(erroDetalhes, "Não foi possível carregar as fichas vinculadas."));
        }
        detalhesRemotos = (data ?? []) as unknown as LinhaAgente[];
      }
      const resumosRemotos = detalhesRemotos.map((linha) => ({
        id: linha.id,
        nome: linha.dados?.nome || "Ficha vinculada",
        classe: linha.dados?.classe || "—",
        nex: linha.dados?.progressao?.nex ?? null,
        donoId: linha.dono_id,
        local: false,
      }));
      for (const resumo of resumosRemotos) combinadas.set(resumo.id, resumo);

      setAtribuicoes(atribuicoesAtuais);
      setFichas([...combinadas.values()]);
      setFichaSelecionada((atual) => atual && combinadas.has(atual) && !idsVinculados.includes(atual)
        ? atual
        : [...combinadas.values()].find((ficha) => !idsVinculados.includes(ficha.id))?.id ?? "");
      aoAtualizarContagem?.(atribuicoesAtuais.length);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível carregar as fichas da campanha.");
    } finally {
      setCarregando(false);
    }
  }, [campanhaId, usuarioId, aoAtualizarContagem]);

  useEffect(() => { void carregar(); }, [carregar]);

  const disponiveis = useMemo(
    () => fichas.filter((ficha) => ficha.donoId === usuarioId && !atribuicoes.includes(ficha.id)),
    [fichas, usuarioId, atribuicoes]
  );
  const fichaSelecionadaDetalhe = disponiveis.find((ficha) => ficha.id === fichaSelecionada);
  const vinculadas = useMemo(
    () => atribuicoes.map((id) => fichas.find((ficha) => ficha.id === id) ?? {
      id, nome: `Ficha ${id.slice(0, 8)}`, classe: "—", nex: null, donoId: null, local: false,
    }),
    [atribuicoes, fichas]
  );

  /**
   * Envia a ficha local para `public.agentes` com `dono_id` do usuário logado e
   * **confirma** que a linha voltou do banco antes de criar o vínculo — assim a
   * FK de `campanha_atribuicoes` nunca é violada por uma ficha só do Dexie.
   */
  async function sincronizarFichaLocal(cliente: ReturnType<typeof criarClienteSupabaseNavegador>, ficha: FichaResumo, donoId: string) {
    if (!ficha.fichaLocal) {
      throw new Error("A ficha local não foi encontrada no dispositivo. Abra a ficha, salve-a e tente novamente.");
    }

    let recalculada: Ficha;
    try {
      const validada = fichaSchema.parse(ficha.fichaLocal);
      recalculada = fichaSchema.parse(recalcularFicha(validada));
    } catch {
      throw new Error("A ficha local está inconsistente e não pôde ser enviada. Abra a ficha, salve novamente e tente de novo.");
    }

    const { data, error } = await cliente
      .from("agentes")
      .upsert({
        id: recalculada.id,
        dono_id: donoId,
        dados: recalculada,
        versao_schema: recalculada.versaoSchema,
        edicao_id: recalculada.edicaoId,
      }, { onConflict: "id" })
      .select("id,dono_id")
      .single();

    if (error) {
      throw new Error(`Não foi possível sincronizar a ficha local com a nuvem: ${erroDeResposta(error, "erro desconhecido")}`);
    }
    if (!data || data.id !== recalculada.id || data.dono_id !== donoId) {
      throw new Error("A nuvem não confirmou a ficha com o seu usuário. Nada foi vinculado à campanha; tente novamente.");
    }
  }

  async function vincular() {
    const ficha = disponiveis.find((item) => item.id === fichaSelecionada);
    if (!ficha) return;
    setProcessandoId(ficha.id);
    setErro(null);
    setSucesso(null);
    try {
      if (!supabaseEstaConfigurado()) throw new Error("O Supabase não está configurado neste ambiente.");
      const cliente = criarClienteSupabaseNavegador();
      const { data: autenticacao, error: erroAuth } = await cliente.auth.getUser();
      if (erroAuth || !autenticacao.user) throw new Error(erroDeResposta(erroAuth, MENSAGEM_SEM_SESSAO));
      if (autenticacao.user.id !== usuarioId) throw new Error("A sessão de usuário mudou. Entre novamente em /login.");

      if (ficha.local) {
        await sincronizarFichaLocal(cliente, ficha, autenticacao.user.id);
      }

      const resultado = await vincularAgenteCampanha(campanhaId, ficha.id);
      if (!resultado.ok) throw new Error(resultado.erro);
      setSucesso(ficha.local ? "Ficha sincronizada e vinculada à campanha." : "Ficha vinculada à campanha.");
      await carregar();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível vincular a ficha.");
    } finally {
      setProcessandoId(null);
    }
  }

  async function desvincular(agenteId: string) {
    setProcessandoId(agenteId);
    setErro(null);
    setSucesso(null);
    const ficha = fichas.find((item) => item.id === agenteId);
    if (ficha?.donoId !== usuarioId && !ehMestre) {
      setErro("Somente o dono da ficha ou o mestre pode desvinculá-la.");
      setProcessandoId(null);
      return;
    }
    const resultado = await desvincularAgenteCampanha(campanhaId, agenteId);
    if (resultado.ok) {
      setAtribuicoes((atuais) => atuais.filter((id) => id !== agenteId));
      setSucesso("Ficha desvinculada da campanha.");
      aoAtualizarContagem?.(Math.max(0, atribuicoes.length - 1));
    } else {
      setErro(resultado.erro);
    }
    setProcessandoId(null);
  }

  return (
    <Cartao espacamento="compacto" titulo="Agentes da campanha" descricao="Vincule fichas próprias à mesa. Fichas locais são enviadas à nuvem antes da vinculação."
      acoes={<Botao variante="contorno" tamanho="sm" onClick={() => void carregar()} disabled={carregando}><RefreshCw className="h-3.5 w-3.5" />Atualizar</Botao>}>
      {erro ? <div className="mb-3"><AvisoEstado variante="erro" titulo="Não foi possível concluir">{erro}</AvisoEstado></div> : null}
      {sucesso ? <div className="mb-3"><AvisoEstado variante="sucesso">{sucesso}</AvisoEstado></div> : null}
      {carregando ? <p className="py-4 text-sm text-muted-foreground">Carregando fichas…</p> : <>
        <div className="mb-4 flex flex-col gap-3 rounded-md border border-border bg-background/60 p-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <SelectCampo id={`ficha-campanha-${campanhaId}`} rotulo="Ficha própria" value={fichaSelecionada}
              onChange={(evento) => setFichaSelecionada(evento.target.value)}
              placeholder="Selecione uma ficha"
              opcoes={disponiveis.map((ficha) => ({ valor: ficha.id, rotulo: `${ficha.nome} · ${ROTULOS_CLASSE[ficha.classe] ?? ficha.classe}${ficha.nex !== null ? ` · NEX ${ficha.nex}%` : ""}${ficha.local ? " · Local" : ""}` }))} />
          </div>
          {fichaSelecionadaDetalhe?.local ? <Badge>Local · será enviada à nuvem</Badge> : null}
          <Botao onClick={() => void vincular()} disabled={!fichaSelecionada || processandoId !== null}
            carregando={processandoId === fichaSelecionada}><UploadCloud className="h-4 w-4" />Vincular</Botao>
        </div>
        {disponiveis.length === 0 ? <p className="mb-4 text-xs text-muted-foreground">Não há fichas próprias disponíveis para vincular.</p> : null}
        <div className="space-y-2 divide-y divide-border">
          <h3 className="text-sm font-semibold">Fichas vinculadas <Badge>{vinculadas.length}</Badge></h3>
          {vinculadas.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma ficha vinculada ainda.</p> : vinculadas.map((ficha) => (
            <div key={ficha.id} className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-background p-3 transition-colors hover:bg-muted/30">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground"><UserRound className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{ficha.nome}</p>
                <p className="text-xs text-muted-foreground">{ROTULOS_CLASSE[ficha.classe] ?? ficha.classe}{ficha.nex !== null ? ` · NEX ${ficha.nex}%` : ""} · <code>{ficha.id.slice(0, 8)}</code></p>
              </div>
              {ficha.local ? <Badge>Local</Badge> : null}
              {ficha.donoId === usuarioId ? <Link href={`/agentes/${ficha.id}`} className="text-xs font-medium text-accent underline-offset-4 hover:underline">Abrir ficha</Link> : null}
              {(ficha.donoId === usuarioId || ehMestre) ? <Botao variante="contorno" tamanho="sm" carregando={processandoId === ficha.id} onClick={() => void desvincular(ficha.id)}><Link2Off className="h-3.5 w-3.5" />Desvincular</Botao> : null}
            </div>
          ))}
        </div>
      </>}
    </Cartao>
  );
}
