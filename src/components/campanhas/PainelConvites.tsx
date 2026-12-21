"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Plus, RefreshCw, X } from "lucide-react";

import { AvisoEstado, Badge, Botao, Cartao } from "@/components/ui/controles";
import {
  criarConviteCampanha,
  listarConvitesCampanha,
  revogarConviteCampanha,
} from "@/lib/supabase/campanhas";
import type { ConviteCampanha } from "@/schemas/campanha";

interface PropsPainelConvites {
  campanhaId: string;
  campanhaNome: string;
  ehMestre: boolean;
}

export function PainelConvites({ campanhaId, campanhaNome, ehMestre }: PropsPainelConvites) {
  const [convites, setConvites] = useState<ConviteCampanha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [criando, setCriando] = useState(false);
  const [revogandoId, setRevogandoId] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const resultado = await listarConvitesCampanha(campanhaId);
    if (resultado.ok) {
      setConvites(resultado.dados);
      setErro(null);
    } else {
      setErro(resultado.erro);
    }
    setCarregando(false);
  }, [campanhaId]);

  useEffect(() => {
    if (ehMestre) void carregar();
    else setCarregando(false);
  }, [ehMestre, carregar]);

  if (!ehMestre) {
    return <p className="text-xs text-muted-foreground">Somente o mestre pode gerenciar os convites desta campanha.</p>;
  }

  async function gerar() {
    setCriando(true);
    setErro(null);
    setSucesso(null);
    const resultado = await criarConviteCampanha(campanhaId);
    if (resultado.ok) {
      setConvites((atuais) => [resultado.dados, ...atuais]);
      setSucesso("Novo código de convite criado.");
    } else {
      setErro(resultado.erro);
    }
    setCriando(false);
  }

  async function copiar(convite: ConviteCampanha) {
    setErro(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(convite.codigo);
      } else {
        const campo = document.createElement("textarea");
        campo.value = convite.codigo;
        campo.setAttribute("readonly", "");
        campo.style.position = "fixed";
        campo.style.opacity = "0";
        document.body.appendChild(campo);
        campo.select();
        const copiou = document.execCommand("copy");
        document.body.removeChild(campo);
        if (!copiou) throw new Error("O navegador não permitiu copiar o código.");
      }
      setCopiadoId(convite.id);
      setSucesso("Código copiado para a área de transferência.");
      window.setTimeout(() => setCopiadoId((atual) => atual === convite.id ? null : atual), 1800);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível copiar o código.");
    }
  }

  async function revogar(convite: ConviteCampanha) {
    setRevogandoId(convite.id);
    setErro(null);
    setSucesso(null);
    const resultado = await revogarConviteCampanha(convite.id);
    if (resultado.ok) {
      setConvites((atuais) => atuais.map((item) => item.id === convite.id ? { ...item, ativo: false } : item));
      setSucesso("Convite revogado.");
    } else {
      setErro(resultado.erro);
    }
    setRevogandoId(null);
  }

  const ativos = convites.filter((convite) => convite.ativo);
  const revogados = convites.filter((convite) => !convite.ativo);

  return (
    <Cartao espacamento="compacto" titulo="Convites" descricao={`Compartilhe um código para convidar pessoas para ${campanhaNome}.`}
      acoes={<Botao variante="contorno" tamanho="sm" onClick={() => void carregar()} disabled={carregando}><RefreshCw className="h-3.5 w-3.5" />Atualizar</Botao>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Códigos ativos podem ser usados por novos jogadores.</p>
        <Botao tamanho="sm" carregando={criando} onClick={() => void gerar()}><Plus className="h-4 w-4" />Gerar novo código</Botao>
      </div>
      {erro ? <div className="mb-3"><AvisoEstado variante="erro" titulo="Não foi possível concluir">{erro}</AvisoEstado></div> : null}
      {sucesso ? <div className="mb-3"><AvisoEstado variante="sucesso">{sucesso}</AvisoEstado></div> : null}
      {carregando ? <p className="py-4 text-sm text-muted-foreground">Carregando convites…</p> : (
        <div className="divide-y divide-border">
          <section className="space-y-2 py-3 first:pt-0">
            <div className="flex items-center gap-2"><h3 className="text-sm font-semibold">Ativos</h3><Badge variante="sucesso">{ativos.length}</Badge></div>
            {ativos.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum convite ativo. Gere um código para começar.</p> : ativos.map((convite) => (
              <div key={convite.id} className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center">
                <code className="min-w-0 flex-1 break-all font-[var(--font-mono)] tabular-nums text-sm tracking-wide">{convite.codigo}</code>
                <div className="flex shrink-0 gap-2">
                  <Botao variante="contorno" tamanho="sm" onClick={() => void copiar(convite)}>{copiadoId === convite.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copiadoId === convite.id ? "Copiado" : "Copiar"}</Botao>
                  <Botao variante="perigo" tamanho="sm" carregando={revogandoId === convite.id} onClick={() => void revogar(convite)}><X className="h-3.5 w-3.5" />Revogar</Botao>
                </div>
              </div>
            ))}
          </section>
          {revogados.length > 0 ? <section className="space-y-2">
            <div className="flex items-center gap-2"><h3 className="text-sm font-semibold">Revogados</h3><Badge>{revogados.length}</Badge></div>
            {revogados.map((convite) => <div key={convite.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground"><code className="break-all font-mono">{convite.codigo}</code><span className="inline-flex items-center gap-1"><X className="h-3 w-3" />Revogado</span></div>)}
          </section> : null}
        </div>
      )}
    </Cartao>
  );
}
