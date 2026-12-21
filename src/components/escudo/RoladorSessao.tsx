"use client";

import { useState, type FormEvent } from "react";
import { Dices, Send } from "lucide-react";

import { AvisoEstado, Botao } from "@/components/ui/controles";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import type { RegistroRolagem } from "@/store/rolagemStore";

interface PropsRoladorSessao {
  ehMestre: boolean;
  enviando?: boolean;
  onEnviar: (registro: RegistroRolagem, ocultaMestre: boolean) => Promise<void>;
}

export function RoladorSessao({ ehMestre, enviando = false, onEnviar }: PropsRoladorSessao) {
  const [expressao, setExpressao] = useState("1d20");
  const [titulo, setTitulo] = useState("");
  const [ocultaMestre, setOcultaMestre] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviada, setEnviada] = useState(false);

  async function rolar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviada(false);
    try {
      const avaliada = avaliarExpressao(expressao);
      const agora = new Date().toISOString();
      const nome = titulo.trim() || expressao.trim();
      const registro: RegistroRolagem = {
        tipo: "expressao",
        id: globalThis.crypto.randomUUID(),
        criadoEm: agora,
        titulo: nome,
        expressaoOriginal: avaliada.expressaoOriginal,
        expressaoAvaliada: avaliada.expressaoAvaliada,
        multiplicadorCritico: 1,
        termos: avaliada.detalhes.map((termo) => ({
          rotulo: termo.rotulo,
          sinal: termo.sinal === -1 ? -1 : 1,
          rolados: [...termo.rolados],
          subtotal: termo.subtotal,
        })),
        total: avaliada.total,
        parametrosRepeticao: { titulo: nome, expressao: expressao.trim(), multiplicadorCritico: 1 },
      };
      await onEnviar(registro, ehMestre && ocultaMestre);
      setEnviada(true);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : "Não foi possível enviar a rolagem.");
    }
  }

  return (
    <section className="card-interativo space-y-3 rounded-xl border border-border/70 bg-card/70 p-3" aria-labelledby="titulo-rolador-sessao">
      <header><h2 id="titulo-rolador-sessao" className="text-sm font-semibold">Rolagem da sessão</h2><p className="text-xs text-muted-foreground">Resultado salvo na sessão compartilhada.</p></header>
      <form onSubmit={rolar} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="space-y-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Expressão
          <input value={expressao} onChange={(evento) => setExpressao(evento.target.value)} required maxLength={120} placeholder="1d20+5" className="input-linha min-h-10 w-full border-b border-border bg-transparent px-1 py-2 font-[var(--font-mono)] text-sm text-foreground" />
        </label>
        <label className="space-y-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Descrição
          <input value={titulo} onChange={(evento) => setTitulo(evento.target.value)} maxLength={100} placeholder="Teste de investigação" className="input-linha min-h-10 w-full border-b border-border bg-transparent px-1 py-2 text-sm text-foreground" />
        </label>
        <Botao type="submit" carregando={enviando} disabled={enviando || !expressao.trim()}><Dices className="dado-icone h-4 w-4" /><Send className="h-3.5 w-3.5" />Rolar e enviar</Botao>
      </form>
      {ehMestre ? <label className="inline-flex min-h-10 items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={ocultaMestre} onChange={(evento) => setOcultaMestre(evento.target.checked)} />Rolagem oculta para jogadores</label> : null}
      {erro ? <AvisoEstado variante="erro">{erro}</AvisoEstado> : null}
      {enviada ? <p role="status" className="text-xs text-pericia-treinada">Rolagem enviada à sessão.</p> : null}
    </section>
  );
}
