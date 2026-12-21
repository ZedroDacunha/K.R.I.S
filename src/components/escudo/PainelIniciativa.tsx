"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";

import { AvisoEstado, Botao, CampoTexto, SelectCampo } from "@/components/ui/controles";
import { ordenarIniciativa } from "@/lib/escudo/logica";
import type { ItemIniciativa, TipoParticipanteIniciativa } from "@/schemas/escudo";

interface PropsPainelIniciativa {
  itens: ItemIniciativa[];
  turnoAtual: number;
  rodadaAtual?: number;
  somenteLeitura: boolean;
  salvando: boolean;
  onSalvar: (itens: ItemIniciativa[]) => Promise<void>;
}

const OPCOES_TIPO = [
  { valor: "agente", rotulo: "Agente" },
  { valor: "ameaca", rotulo: "Ameaça" },
  { valor: "outro", rotulo: "Outro" },
] as const;

function novoId(): string {
  return globalThis.crypto.randomUUID();
}

export function PainelIniciativa({
  itens,
  turnoAtual,
  rodadaAtual = 1,
  somenteLeitura,
  salvando,
  onSalvar,
}: PropsPainelIniciativa) {
  const [rascunho, setRascunho] = useState<ItemIniciativa[]>(itens);
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoParticipanteIniciativa>("agente");
  const [valor, setValor] = useState("0");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => setRascunho(itens), [itens]);

  const ordenados = useMemo(() => ordenarIniciativa(rascunho), [rascunho]);
  const alterado = JSON.stringify(ordenados) !== JSON.stringify(itens);

  function adicionar() {
    const nomeLimpo = nome.trim();
    const iniciativa = Number(valor);
    if (!nomeLimpo) {
      setErro("Informe o nome do participante.");
      return;
    }
    if (!Number.isSafeInteger(iniciativa)) {
      setErro("A iniciativa deve ser um número inteiro.");
      return;
    }
    setRascunho((atuais) => ordenarIniciativa([
      ...atuais,
      {
        id: novoId(),
        nome: nomeLimpo,
        tipo,
        referenciaId: null,
        valor: iniciativa,
        observacao: "",
      },
    ]));
    setNome("");
    setValor("0");
    setErro(null);
  }

  function atualizar(id: string, parcial: Partial<ItemIniciativa>) {
    setRascunho((atuais) => atuais.map((item) => item.id === id ? { ...item, ...parcial } : item));
  }

  function remover(id: string) {
    setRascunho((atuais) => atuais.filter((item) => item.id !== id));
  }

  return (
    <section className="space-y-4" aria-labelledby="titulo-iniciativa">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div><h2 id="titulo-iniciativa" className="text-lg font-semibold">Ordem de iniciativa</h2><p className="mt-1 font-[var(--font-mono)] text-xs font-semibold uppercase tracking-[0.16em] text-accent tabular-nums">Rodada {rodadaAtual}</p></div>
          <p className="text-xs text-muted-foreground">Maior valor age primeiro. Empates são organizados pelo nome.</p>
        </div>
        <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
          {ordenados.length} participante(s)
        </span>
      </header>

      {!somenteLeitura ? (
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_7rem_auto]">
          <CampoTexto id="iniciativa-nome" rotulo="Participante" placeholder="Nome do agente, ameaça ou outro" value={nome}
            onChange={(evento) => setNome(evento.target.value)} maxLength={100} />
          <SelectCampo id="iniciativa-tipo" rotulo="Tipo" value={tipo}
            onChange={(evento) => setTipo(evento.target.value as TipoParticipanteIniciativa)} opcoes={OPCOES_TIPO} />
          <CampoTexto id="iniciativa-valor" rotulo="Iniciativa" inputMode="numeric" value={valor}
            onChange={(evento) => setValor(evento.target.value)} />
          <Botao onClick={adicionar}><Plus className="h-4 w-4" />Adicionar</Botao>
        </div>
      ) : null}

      {erro ? <AvisoEstado variante="erro">{erro}</AvisoEstado> : null}

      {ordenados.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <p className="font-medium">A iniciativa ainda está vazia.</p>
          <p className="mt-1 text-sm text-muted-foreground">Adicione participantes para organizar os turnos desta sessão.</p>
        </div>
      ) : (
        <ol className="space-y-0 divide-y divide-border/70">
          {ordenados.map((item, indice) => {
            const ativo = indice === turnoAtual;
            return (
              <li key={item.id} className={`rounded-r-xl border-y border-r p-3 ${ativo ? "anim-entrada border-l-2 border-l-accent border-y-accent/30 border-r-accent/30 bg-accent/5" : "border-l border-border/70 border-y-border/70 border-r-border/70 bg-transparent"}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold tabular-nums">{indice + 1}</span>
                  <div className="min-w-0 flex-1">
                    {somenteLeitura ? (
                      <p className="truncate font-medium">{item.nome}</p>
                    ) : (
                      <input aria-label={`Nome de ${item.nome}`} className="input-linha w-full border-b border-border bg-transparent px-1 py-1 text-sm font-medium"
                        value={item.nome} onChange={(evento) => atualizar(item.id, { nome: evento.target.value })} maxLength={100} />
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">{item.tipo === "agente" ? "Agente" : item.tipo === "ameaca" ? "Ameaça" : "Outro"}{ativo ? " · Turno atual" : ""}</p>
                  </div>
                  {somenteLeitura ? (
                    <span className="min-w-12 text-right text-lg font-bold tabular-nums">{item.valor}</span>
                  ) : (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      Iniciativa
                      <input aria-label={`Iniciativa de ${item.nome}`} className="input-linha w-16 border-b border-border bg-transparent px-1 py-1 text-right text-sm tabular-nums"
                        type="number" step="1" value={item.valor}
                        onChange={(evento) => atualizar(item.id, { valor: Number(evento.target.value) })} />
                    </label>
                  )}
                  {!somenteLeitura ? (
                    <Botao variante="fantasma" tamanho="sm" aria-label={`Remover ${item.nome}`} onClick={() => remover(item.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Botao>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {!somenteLeitura ? (
        <div className="flex justify-end">
          <Botao onClick={() => void onSalvar(ordenados)} carregando={salvando} disabled={!alterado || salvando}>
            <Save className="h-4 w-4" />Salvar iniciativa
          </Botao>
        </div>
      ) : null}
    </section>
  );
}
