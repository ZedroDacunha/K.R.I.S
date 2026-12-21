"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";

import { AreaTexto, Botao, CampoTexto } from "@/components/ui/controles";
import { parseExpressao } from "@/lib/regras/expressoes";
import { dadosAmeacaSchema } from "@/schemas/escudo";
import type { DadosAmeaca } from "@/schemas/escudo";

interface PropsFormularioAmeaca {
  aberto: boolean;
  dados: DadosAmeaca;
  visivelInicial?: boolean;
  titulo?: string;
  salvando?: boolean;
  onSalvar: (dados: DadosAmeaca, visivelJogadores: boolean) => Promise<void> | void;
  onCancelar: () => void;
}

interface ErrosFormulario {
  nome?: string;
  geral?: string;
  ataques: Record<string, string>;
}

function novoIdentificador(): string {
  return globalThis.crypto.randomUUID();
}

function criarDadosVazios(): DadosAmeaca {
  return {
    nome: "",
    descricao: "",
    pvAtual: 0,
    pvMax: 0,
    defesa: 0,
    deslocamento: 0,
    notas: "",
    ataques: [],
    referenciaPagina: null,
  };
}

export function FormularioAmeaca({
  aberto,
  dados,
  visivelInicial = false,
  titulo = "Nova ameaça",
  salvando = false,
  onSalvar,
  onCancelar,
}: PropsFormularioAmeaca) {
  const [rascunho, setRascunho] = useState<DadosAmeaca>(dados);
  const [visivelJogadores, setVisivelJogadores] = useState(visivelInicial);
  const [erros, setErros] = useState<ErrosFormulario>({ ataques: {} });

  useEffect(() => {
    if (!aberto) return;
    setRascunho({ ...dados, ataques: dados.ataques.map((ataque) => ({ ...ataque })) });
    setVisivelJogadores(visivelInicial);
    setErros({ ataques: {} });
  }, [aberto, dados, visivelInicial]);

  useEffect(() => {
    if (!aberto) return;
    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape" && !salvando) {
        evento.preventDefault();
        onCancelar();
      }
    }
    document.addEventListener("keydown", aoPressionarTecla);
    return () => document.removeEventListener("keydown", aoPressionarTecla);
  }, [aberto, salvando, onCancelar]);

  const ataquesInvalidos = useMemo(() => {
    const resultado: Record<string, string> = {};
    for (const ataque of rascunho.ataques) {
      try {
        parseExpressao(ataque.dano);
      } catch (causa) {
        resultado[ataque.id] = causa instanceof Error
          ? causa.message
          : "Informe uma expressão de dano válida, como 1d8+2.";
      }
    }
    return resultado;
  }, [rascunho.ataques]);

  if (!aberto) return null;

  function atualizar<K extends keyof DadosAmeaca>(campo: K, valor: DadosAmeaca[K]) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  function atualizarAtaque(id: string, parcial: Partial<DadosAmeaca["ataques"][number]>) {
    setRascunho((atual) => ({
      ...atual,
      ataques: atual.ataques.map((ataque) => ataque.id === id ? { ...ataque, ...parcial } : ataque),
    }));
  }

  function adicionarAtaque() {
    setRascunho((atual) => ({
      ...atual,
      ataques: [...atual.ataques, { id: novoIdentificador(), nome: "", dano: "", observacao: "" }],
    }));
  }

  function removerAtaque(id: string) {
    setRascunho((atual) => ({
      ...atual,
      ataques: atual.ataques.filter((ataque) => ataque.id !== id),
    }));
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacao = dadosAmeacaSchema.safeParse({
      ...rascunho,
      nome: rascunho.nome.trim(),
      referenciaPagina: rascunho.referenciaPagina?.trim() || null,
    });
    const novosErros: ErrosFormulario = { ataques: { ...ataquesInvalidos } };
    if (!validacao.success) {
      for (const problema of validacao.error.issues) {
        if (problema.path[0] === "nome") novosErros.nome = problema.message;
        else novosErros.geral ??= problema.message;
      }
    }
    if (Object.keys(novosErros.ataques).length > 0) {
      novosErros.geral ??= "Corrija as expressões de dano inválidas antes de salvar.";
    }
    setErros(novosErros);
    if (!validacao.success || novosErros.geral || novosErros.nome) return;
    await onSalvar(validacao.data, visivelJogadores);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-3 backdrop-blur-sm" onMouseDown={(evento) => {
      if (evento.target === evento.currentTarget && !salvando) onCancelar();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="formulario-ameaca-titulo"
        className="anim-entrada max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl">
        <header className="mb-5 flex items-center justify-between gap-3">
          <h2 id="formulario-ameaca-titulo" className="text-lg font-semibold">{titulo}</h2>
          <Botao variante="fantasma" tamanho="sm" aria-label="Fechar formulário" onClick={onCancelar} disabled={salvando}>
            <X className="h-4 w-4" />
          </Botao>
        </header>

        <form className="space-y-5" onSubmit={(evento) => void enviar(evento)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto id="ameaca-nome" rotulo="Nome" obrigatorio value={rascunho.nome}
              onChange={(evento) => atualizar("nome", evento.target.value)} erro={erros.nome} maxLength={120} />
            <CampoTexto id="ameaca-referencia" rotulo="Referência / página" placeholder="Ex.: pág. XX"
              value={rascunho.referenciaPagina ?? ""} onChange={(evento) => atualizar("referenciaPagina", evento.target.value || null)} />
          </div>

          <AreaTexto id="ameaca-descricao" rotulo="Descrição" linhas={3} value={rascunho.descricao}
            onChange={(evento) => atualizar("descricao", evento.target.value)} />

          <div className="grid gap-4 sm:grid-cols-4">
            <CampoTexto id="ameaca-pv-atual" rotulo="PV atual" type="number" min={0} step={1} value={rascunho.pvAtual}
              onChange={(evento) => atualizar("pvAtual", Math.max(0, Number(evento.target.value) || 0))} />
            <CampoTexto id="ameaca-pv-max" rotulo="PV máximo" type="number" min={0} step={1} value={rascunho.pvMax}
              onChange={(evento) => atualizar("pvMax", Math.max(0, Number(evento.target.value) || 0))} />
            <CampoTexto id="ameaca-defesa" rotulo="Defesa" type="number" min={0} step={1} value={rascunho.defesa}
              onChange={(evento) => atualizar("defesa", Math.max(0, Number(evento.target.value) || 0))} />
            <CampoTexto id="ameaca-deslocamento" rotulo="Deslocamento" type="number" min={0} step="any" value={rascunho.deslocamento}
              onChange={(evento) => atualizar("deslocamento", Math.max(0, Number(evento.target.value) || 0))} />
          </div>

          <AreaTexto id="ameaca-notas" rotulo="Notas do mestre" linhas={3} value={rascunho.notas}
            onChange={(evento) => atualizar("notas", evento.target.value)} />

          <section className="acordeao space-y-3 rounded-xl border border-border bg-background/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold">Ataques livres</h3>
                <p className="text-xs text-muted-foreground">Use expressões como 1d8+2. O limite é de 100 dados por termo.</p>
              </div>
              <Botao variante="contorno" tamanho="sm" onClick={adicionarAtaque}><Plus className="h-4 w-4" />Adicionar ataque</Botao>
            </div>
            {rascunho.ataques.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">Nenhum ataque cadastrado.</p>
            ) : null}
            {rascunho.ataques.map((ataque, indice) => (
              <div key={ataque.id} className="space-y-3 rounded-lg border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Ataque {indice + 1}</p>
                  <Botao variante="fantasma" tamanho="sm" aria-label={`Remover ataque ${indice + 1}`} onClick={() => removerAtaque(ataque.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Botao>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <CampoTexto id={`ameaca-ataque-nome-${ataque.id}`} rotulo="Nome do ataque" value={ataque.nome}
                    onChange={(evento) => atualizarAtaque(ataque.id, { nome: evento.target.value })} />
                  <CampoTexto id={`ameaca-ataque-dano-${ataque.id}`} rotulo="Dano" placeholder="1d8+2" value={ataque.dano}
                    onChange={(evento) => atualizarAtaque(ataque.id, { dano: evento.target.value })}
                    erro={ataquesInvalidos[ataque.id]} />
                </div>
                <CampoTexto id={`ameaca-ataque-observacao-${ataque.id}`} rotulo="Observação" value={ataque.observacao}
                  onChange={(evento) => atualizarAtaque(ataque.id, { observacao: evento.target.value })} />
              </div>
            ))}
          </section>

          <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
            <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={visivelJogadores}
              onChange={(evento) => setVisivelJogadores(evento.target.checked)} />
            <span><span className="font-medium">Visível para jogadores</span>
              <span className="mt-1 block text-xs text-muted-foreground">Quando ativado, os jogadores poderão consultar a linha da ameaça.</span>
            </span>
          </label>
          <p className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground">Como o RLS libera a linha inteira quando a ameaça está visível, não coloque segredos da trama no campo de notas de uma ameaça marcada como visível.</p>

          {erros.geral ? <p role="alert" className="text-sm text-vital-pv">{erros.geral}</p> : null}
          <footer className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Botao variante="contorno" onClick={onCancelar} disabled={salvando}>Cancelar</Botao>
            <Botao type="submit" carregando={salvando} disabled={Object.keys(ataquesInvalidos).length > 0}>
              Salvar ameaça
            </Botao>
          </footer>
        </form>
      </section>
    </div>
  );
}

export const DADOS_AMEACA_VAZIOS = criarDadosVazios;
