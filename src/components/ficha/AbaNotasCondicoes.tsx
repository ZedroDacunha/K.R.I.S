"use client";

/**
 * Aba de Condições & Notas — `ficha.condicoes` e `ficha.notas`.
 *
 * Condições são textos livres do usuário (nome, descrição e duração opcional),
 * sem qualquer tabela oficial embutida. As notas usam uma área ampla, confortável
 * no celular e no desktop.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { Pencil, Plus, StickyNote, Trash2, X } from "lucide-react";

import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import type { Condicao, Ficha } from "@/schemas/ficha";

export interface PropsAbaNotasCondicoes {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
}

interface RascunhoCondicao {
  id: string | null;
  nome: string;
  descricao: string;
  /** Duração vazia = `null` no schema. */
  duracao: string;
}

function rascunhoVazio(): RascunhoCondicao {
  return { id: null, nome: "", descricao: "", duracao: "" };
}

/** Condições ativas e o caderno da ficha. */
export function AbaNotasCondicoes({ ficha, onAtualizar }: PropsAbaNotasCondicoes) {
  const idBase = useId();

  const [rascunho, setRascunho] = useState<RascunhoCondicao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Condicao | null>(null);

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErro(null);
  };

  const abrirEdicao = (condicao: Condicao) => {
    setRascunho({
      id: condicao.id,
      nome: condicao.nome,
      descricao: condicao.descricao,
      duracao: condicao.duracao ?? "",
    });
    setErro(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome da condição.");
      return;
    }

    const duracao = rascunho.duracao.trim();
    const condicao: Condicao = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      descricao: rascunho.descricao,
      duracao: duracao.length > 0 ? duracao : null,
    };

    onAtualizar((atual) => {
      const existe = atual.condicoes.some((item) => item.id === condicao.id);
      return {
        ...atual,
        condicoes: existe
          ? atual.condicoes.map((item) => (item.id === condicao.id ? condicao : item))
          : [...atual.condicoes, condicao],
      };
    });

    setRascunho(null);
    setErro(null);
  };

  const excluir = (condicao: Condicao) => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: atual.condicoes.filter((item) => item.id !== condicao.id),
    }));
  };

  return (
    <div className="space-y-3">
      <Cartao
        titulo={`Condições ativas (${ficha.condicoes.length})`}
        descricao="Texto livre seu — marque o que está valendo na cena e por quanto tempo."
        espacamento="compacto"
        acoes={
          rascunho ? (
            <Botao variante="fantasma" tamanho="sm" onClick={() => setRascunho(null)}>
              <X aria-hidden="true" className="h-3.5 w-3.5" />
              Fechar formulário
            </Botao>
          ) : (
            <Botao tamanho="sm" onClick={abrirNovo}>
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              Nova condição
            </Botao>
          )
        }
      >
        <div className="space-y-3">
          {erro ? (
            <AvisoEstado variante="erro" titulo="Verifique os dados">
              {erro}
            </AvisoEstado>
          ) : null}

          {rascunho ? (
            <form
              onSubmit={(evento) => {
                evento.preventDefault();
                salvar();
              }}
              className="space-y-3 rounded-lg border border-border bg-background p-3"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {rascunho.id ? "Editar condição" : "Nova condição"}
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CampoTexto
                  id={`${idBase}-nome`}
                  rotulo="Nome da condição"
                  obrigatorio
                  placeholder="Ex.: cambaleando"
                  value={rascunho.nome}
                  onChange={(evento) =>
                    setRascunho((atual) =>
                      atual ? { ...atual, nome: evento.target.value } : atual
                    )
                  }
                />
                <CampoTexto
                  id={`${idBase}-duracao`}
                  rotulo="Duração (opcional)"
                  placeholder="Ex.: 3 turnos, até o fim da cena"
                  value={rascunho.duracao}
                  onChange={(evento) =>
                    setRascunho((atual) =>
                      atual ? { ...atual, duracao: evento.target.value } : atual
                    )
                  }
                />
                <div className="sm:col-span-2">
                  <AreaTexto
                    id={`${idBase}-descricao`}
                    rotulo="Descrição / efeito"
                    linhas={3}
                    placeholder="O que muda na prática…"
                    value={rascunho.descricao}
                    onChange={(evento) =>
                      setRascunho((atual) =>
                        atual ? { ...atual, descricao: evento.target.value } : atual
                      )
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Botao variante="contorno" tamanho="sm" onClick={() => setRascunho(null)}>
                  Cancelar
                </Botao>
                <Botao type="submit" tamanho="sm">
                  {rascunho.id ? "Salvar alterações" : "Adicionar condição"}
                </Botao>
              </div>
            </form>
          ) : null}

          {ficha.condicoes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhuma condição ativa. Crie uma quando algo estiver afetando o agente.
              </p>
              <Botao tamanho="sm" className="mt-3" onClick={abrirNovo}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Nova condição
              </Botao>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {ficha.condicoes.map((condicao) => (
                <li
                  key={condicao.id}
                  className="space-y-1 rounded-lg border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{condicao.nome}</p>
                      {condicao.duracao ? (
                        <Badge variante="alerta" className="mt-1">
                          {condicao.duracao}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => abrirEdicao(condicao)}
                        aria-label={`Editar ${condicao.nome}`}
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => setExcluindo(condicao)}
                        aria-label={`Excluir ${condicao.nome}`}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                    </div>
                  </div>
                  {condicao.descricao.trim().length > 0 ? (
                    <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                      {condicao.descricao}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Cartao>

      <Cartao
        titulo={
          <span className="inline-flex items-center gap-1.5">
            <StickyNote aria-hidden="true" className="h-4 w-4 text-accent" />
            Notas do agente
          </span>
        }
        descricao="Caderno livre: pistas, contatos, teorias. Tudo fica só neste dispositivo."
        espacamento="compacto"
      >
        <AreaTexto
          id={`${idBase}-notas`}
          rotulo="Notas do agente"
          linhas={16}
          placeholder="Escreva à vontade…"
          value={ficha.notas}
          onChange={(evento) =>
            onAtualizar((atual) => ({ ...atual, notas: evento.target.value }))
          }
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-muted-foreground">
          {ficha.notas.length} caracteres
        </p>
      </Cartao>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-condicao`}
        aberto={excluindo !== null}
        titulo="Excluir condição"
        descricao={excluindo ? `A condição "${excluindo.nome}" será removida da ficha.` : ""}
        rotuloConfirmar="Excluir"
        varianteConfirmar="perigo"
        onConfirmar={() => {
          if (excluindo) excluir(excluindo);
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
