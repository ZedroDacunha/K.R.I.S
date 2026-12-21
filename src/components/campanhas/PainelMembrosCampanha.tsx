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

export function PainelMembrosCampanha({
  campanhaId, mestreId, usuarioId, ehMestre, aoAtualizarContagem,
}: PropsPainelMembrosCampanha) {
  const [membros, setMembros] = useState<MembroCampanha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [remover, setRemover] = useState<MembroCampanha | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const resultado = await listarMembrosCampanha(campanhaId);
    if (resultado.ok) {
      setMembros(resultado.dados.filter((membro) => membro.usuarioId !== mestreId));
      setErro(null);
      aoAtualizarContagem?.(resultado.dados.filter((membro) => membro.usuarioId !== mestreId).length + 1);
    } else {
      setErro(resultado.erro);
    }
    setCarregando(false);
  }, [campanhaId, mestreId, aoAtualizarContagem]);

  useEffect(() => { void carregar(); }, [carregar]);

  const jogadores = useMemo(() => membros.filter((membro) => membro.papel === "jogador"), [membros]);

  async function confirmarRemocao() {
    if (!remover) return;
    setRemovendo(true);
    const resultado = await removerMembroCampanha(campanhaId, remover.usuarioId);
    if (resultado.ok) {
      setMembros((atuais) => {
        const proximos = atuais.filter((membro) => membro.usuarioId !== remover.usuarioId);
        aoAtualizarContagem?.(proximos.length + 1);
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
      {carregando ? <p className="py-4 text-sm text-muted-foreground">Carregando membros…</p> : (
        <ul className="divide-y divide-border">
          <li className="flex min-h-14 items-center gap-3 border-b border-border bg-transparent px-2 py-3 last:border-b-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground"><Shield className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium">Mestre <span className="text-muted-foreground">{mestreId === usuarioId ? "(você)" : ""}</span></span><span className="block truncate font-[var(--font-mono)] tabular-nums text-xs text-muted-foreground">{mestreId.slice(0, 8)}</span></span>
            <Badge variante="destaque">Mestre</Badge>
          </li>
          {jogadores.map((membro) => (
            <li key={membro.usuarioId} className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground"><UserRound className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium">Jogador <span className="text-muted-foreground">{membro.usuarioId === usuarioId ? "(você)" : ""}</span></span><span className="block truncate font-mono text-xs text-muted-foreground">{membro.usuarioId.slice(0, 8)}</span></span>
              <Badge>Jogador</Badge>
              {ehMestre && membro.usuarioId !== mestreId ? <Botao variante="perigo" tamanho="sm" className="btn-tatil min-h-10" onClick={() => setRemover(membro)}><UserRoundX className="h-3.5 w-3.5" />Remover</Botao> : null}
            </li>
          ))}
          {jogadores.length === 0 ? <li className="py-3 text-center text-sm text-muted-foreground">Ainda não há jogadores nesta campanha.</li> : null}
        </ul>
      )}
      <ModalConfirmacao idBase={`remover-membro-${campanhaId}`} aberto={remover !== null}
        titulo="Remover jogador da campanha?"
        descricao={remover ? `O usuário ${remover.usuarioId.slice(0, 8)} perderá acesso a esta campanha.` : ""}
        rotuloConfirmar="Remover jogador" varianteConfirmar="perigo" carregando={removendo}
        onConfirmar={() => void confirmarRemocao()} onCancelar={() => setRemover(null)} />
    </Cartao>
  );
}
