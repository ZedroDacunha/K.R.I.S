"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Shield, UserRound, UserRoundX } from "lucide-react";

import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { AvisoEstado, Badge, Botao, Cartao } from "@/components/ui/controles";
import { listarMembrosCampanha, removerMembroCampanha } from "@/lib/supabase/campanhas";
import type { MembroCampanha } from "@/schemas/campanha";

interface PropsPainelMembrosCampanha {
  campanhaId: string;
  mestreId: string;
  usuarioId: string;
  ehMestre: boolean;
  aoAtualizarContagem?: (quantidade: number) => void;
}

/**
 * Painel de membros da mesa.
 *
 * O **Mestre** é sempre exibido a partir de `campanhas.mestre_id`, mesmo quando
 * não existe linha dele em `campanha_membros` — e nenhum dado de outros
 * jogadores é buscado em `auth.users`/`perfis`: só o identificador da tabela
 * `campanha_membros` (encurtado na tela) e o papel.
 */
export function PainelMembrosCampanha({
  campanhaId, mestreId, usuarioId, ehMestre, aoAtualizarContagem,
}: PropsPainelMembrosCampanha) {
  const [membros, setMembros] = useState<MembroCampanha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [remover, setRemover] = useState<MembroCampanha | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const jogadores = useMemo(
    () => membros.filter((membro) => membro.papel === "jogador" && membro.usuarioId !== mestreId),
    [membros, mestreId]
  );

  const carregar = useCallback(async () => {
    setCarregando(true);
    const resultado = await listarMembrosCampanha(campanhaId);
    if (resultado.ok) {
      const semMestre = resultado.dados.filter((membro) => membro.usuarioId !== mestreId);
      setMembros(semMestre);
      setErro(null);
      aoAtualizarContagem?.(semMestre.filter((membro) => membro.papel === "jogador").length + 1);
    } else {
      setErro(resultado.erro);
    }
    setCarregando(false);
  }, [campanhaId, mestreId, aoAtualizarContagem]);

  useEffect(() => { void carregar(); }, [carregar]);

  async function confirmarRemocao() {
    if (!remover) return;
    setRemovendo(true);
    const resultado = await removerMembroCampanha(campanhaId, remover.usuarioId);
    if (resultado.ok) {
      setMembros((atuais) => {
        const proximos = atuais.filter((membro) => membro.usuarioId !== remover.usuarioId);
        aoAtualizarContagem?.(proximos.filter((membro) => membro.papel === "jogador").length + 1);
        return proximos;
      });
      setRemover(null);
      setErro(null);
    } else {
      setErro(resultado.erro);
    }
    setRemovendo(false);
  }

  return (
    <Cartao espacamento="compacto" titulo="Membros" descricao="Participantes com acesso à campanha."
      acoes={<Botao variante="contorno" tamanho="sm" onClick={() => void carregar()} disabled={carregando}><RefreshCw className="h-3.5 w-3.5" />Atualizar</Botao>}>
      {erro ? <div className="mb-3"><AvisoEstado variante="erro" titulo="Não foi possível carregar os membros">{erro}</AvisoEstado></div> : null}

      <ul className="divide-y divide-border">
        <li className="flex min-h-14 flex-wrap items-center gap-3 px-1 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">
              Mestre{mestreId === usuarioId ? <span className="text-muted-foreground"> (você)</span> : null}
            </span>
            <span className="block truncate font-[var(--font-mono)] text-xs tabular-nums text-muted-foreground">
              {mestreId.slice(0, 8)}
            </span>
          </span>
          <Badge variante="destaque">Mestre</Badge>
        </li>

        {carregando ? (
          <li className="px-1 py-4 text-sm text-muted-foreground">Carregando jogadores…</li>
        ) : jogadores.length === 0 ? (
          <li className="px-1 py-4 text-sm text-muted-foreground">Ainda não há jogadores nesta campanha.</li>
        ) : (
          jogadores.map((membro) => (
            <li key={membro.usuarioId} className="flex flex-wrap items-center gap-3 px-1 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground">
                  Jogador{membro.usuarioId === usuarioId ? <span className="text-muted-foreground"> (você)</span> : null}
                </span>
                <span className="block truncate font-[var(--font-mono)] text-xs tabular-nums text-muted-foreground">
                  {membro.usuarioId.slice(0, 8)}
                </span>
              </span>
              <Badge>Jogador</Badge>
              {ehMestre ? (
                <Botao variante="perigo" tamanho="sm" onClick={() => setRemover(membro)}>
                  <UserRoundX className="h-3.5 w-3.5" aria-hidden="true" />Remover
                </Botao>
              ) : null}
            </li>
          ))
        )}
      </ul>

      <ModalConfirmacao idBase={`remover-membro-${campanhaId}`} aberto={remover !== null}
        titulo="Remover jogador da campanha?"
        descricao={remover ? `O jogador ${remover.usuarioId.slice(0, 8)} perderá acesso a esta campanha.` : ""}
        rotuloConfirmar="Remover jogador" varianteConfirmar="perigo" carregando={removendo}
        onConfirmar={() => void confirmarRemocao()} onCancelar={() => setRemover(null)} />
    </Cartao>
  );
}
