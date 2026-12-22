"use client";

/**
 * Editor de um pacote Compêndio/Homebrew.
 *
 * Edita os metadados do pacote (nome/autor) e as quatro seções de entradas
 * (origens, habilidades, rituais e itens). Tudo é texto do próprio usuário —
 * nenhum conteúdo oficial é embutido pelo app.
 *
 * O rascunho vive aqui; só ao clicar em "Salvar pacote" o pacote validado sobe
 * para a página (`onSalvar`), que grava no IndexedDB.
 *
 * Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";

import { FormularioEntradaHomebrew, rotuloNovaEntrada } from "@/components/homebrew/FormularioEntradaHomebrew";
import { CampoTexto, AvisoEstado, Badge, Botao, Cartao, cn } from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import {
  aplicarEntrada,
  contarEntradas,
  obterEntradas,
  removerEntrada,
  ROTULO_TIPO_ENTRADA,
  rotuloElemento,
  TIPOS_ENTRADA,
  validarPacote,
} from "@/lib/homebrew/pacotes";
import type { EntradaHomebrew, TipoEntrada } from "@/lib/homebrew/pacotes";
import type {
  HabilidadeHomebrew,
  ItemHomebrew,
  PacoteHomebrew,
  RitualHomebrew,
} from "@/schemas/homebrew";

export interface PropsEditorPacote {
  /** Pacote em edição (novo ou existente). */
  pacote: PacoteHomebrew;
  /** `true` quando o pacote ainda não existe no dispositivo ("Novo pacote"). */
  novo?: boolean;
  /** `true` enquanto a gravação acontece. */
  salvando?: boolean;
  onSalvar: (pacote: PacoteHomebrew) => void;
  onCancelar: () => void;
}

/** Seção aberta em edição (`null` = formulário fechado). */
interface EdicaoEntrada {
  tipo: TipoEntrada;
  entrada: EntradaHomebrew | null;
}

/** Entrada marcada para remoção. */
interface EntradaParaRemover {
  tipo: TipoEntrada;
  id: string;
  nome: string;
}

/** Etiquetas curtas de uma entrada (só resumo, sem texto longo). */
function etiquetasEntrada(
  tipo: TipoEntrada,
  entrada: EntradaHomebrew
): Array<{ texto: string; variante: "neutro" | "destaque" }> {
  if (tipo === "habilidades") {
    const habilidade = entrada as HabilidadeHomebrew;
    if (habilidade.custo === null) return [{ texto: "sem custo", variante: "neutro" }];
    return [
      { texto: `${habilidade.custo} PE`, variante: habilidade.custo > 0 ? "destaque" : "neutro" },
    ];
  }
  if (tipo === "rituais") {
    const ritual = entrada as RitualHomebrew;
    return [
      { texto: rotuloElemento(ritual.elemento), variante: "neutro" },
      { texto: `${ritual.custoPe} PE`, variante: "destaque" },
    ];
  }
  if (tipo === "itens") {
    const item = entrada as ItemHomebrew;
    const etiquetas: Array<{ texto: string; variante: "neutro" | "destaque" }> = [
      { texto: `${item.espacos} esp.`, variante: "neutro" },
    ];
    if (item.categoria.trim().length > 0) {
      etiquetas.push({ texto: item.categoria.trim(), variante: "destaque" });
    }
    return etiquetas;
  }
  return [];
}

/** Editor completo de um pacote. */
export function EditorPacote({ pacote, novo = false, salvando = false, onSalvar, onCancelar }: PropsEditorPacote) {
  const idBase = useId();

  const [rascunho, setRascunho] = useState<PacoteHomebrew>(pacote);
  const [edicao, setEdicao] = useState<EdicaoEntrada | null>(null);
  const [removendo, setRemovendo] = useState<EntradaParaRemover | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const resumo = contarEntradas(rascunho);

  const salvarPacote = () => {
    const nomeLimpo = rascunho.nome.trim();
    if (nomeLimpo.length === 0) {
      setErro("Informe o nome do pacote.");
      return;
    }

    const validacao = validarPacote({ ...rascunho, nome: nomeLimpo, autor: rascunho.autor.trim() });
    if (!validacao.ok) {
      setErro([validacao.erro, ...validacao.detalhes].join(" "));
      return;
    }

    setErro(null);
    onSalvar(validacao.pacote);
  };

  const aoSalvarEntrada = (entrada: EntradaHomebrew) => {
    if (!edicao) return;
    setRascunho((atual) => aplicarEntrada(atual, edicao.tipo, entrada));
    setEdicao(null);
  };

  const confirmarRemocao = () => {
    if (!removendo) return;
    setRascunho((atual) => removerEntrada(atual, removendo.tipo, removendo.id));
    setRemovendo(null);
  };

  return (
    <div className="space-y-4">
      <Cartao
        titulo={novo ? "Novo pacote" : "Editar pacote"}
        acoes={
          <Botao variante="fantasma" tamanho="sm" onClick={onCancelar}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Fechar
          </Botao>
        }
        espacamento="compacto"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CampoTexto
              id={`${idBase}-nome-pacote`}
              rotulo="Nome do pacote"
              obrigatorio
              value={rascunho.nome}
              onChange={(evento) => setRascunho((atual) => ({ ...atual, nome: evento.target.value }))}
            />
            <CampoTexto
              id={`${idBase}-autor`}
              rotulo="Autor (opcional)"
              value={rascunho.autor}
              onChange={(evento) => setRascunho((atual) => ({ ...atual, autor: evento.target.value }))}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variante="neutro">Edição {rascunho.edicaoId}</Badge>
            <Badge variante="neutro">Schema {rascunho.versaoSchema}</Badge>
            <Badge variante="destaque">{resumo.total} entrada(s)</Badge>
          </div>

          {erro ? (
            <AvisoEstado variante="erro" titulo="Pacote não salvo">
              {erro}
            </AvisoEstado>
          ) : null}
        </div>
      </Cartao>

      {TIPOS_ENTRADA.map((tipo) => {
        const entradas = obterEntradas(rascunho, tipo);
        const editandoAqui = edicao?.tipo === tipo;

        return (
          <Cartao
            key={tipo}
            titulo={`${ROTULO_TIPO_ENTRADA[tipo]} (${entradas.length})`}
            espacamento="compacto"
            acoes={
              <Botao
                tamanho="sm"
                variante={editandoAqui ? "fantasma" : "primario"}
                onClick={() =>
                  setEdicao((atual) =>
                    atual && atual.tipo === tipo ? null : { tipo, entrada: null }
                  )
                }
              >
                {editandoAqui ? (
                  <>
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                    Fechar formulário
                  </>
                ) : (
                  <>
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    {rotuloNovaEntrada(tipo)}
                  </>
                )}
              </Botao>
            }
          >
            <div className="space-y-3">
              {editandoAqui && edicao ? (
                <FormularioEntradaHomebrew
                  tipo={tipo}
                  inicial={edicao.entrada}
                  onSalvar={aoSalvarEntrada}
                  onCancelar={() => setEdicao(null)}
                />
              ) : null}

              {entradas.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  {editandoAqui ? "Preencha o formulário acima." : "Nenhuma entrada."}
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {entradas.map((entrada) => (
                    <li
                      key={entrada.id}
                      className={cn(
                        "flex flex-wrap items-start gap-2 p-2.5",
                        edicao?.entrada?.id === entrada.id && "bg-muted/40"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
                          <span className="truncate">{entrada.nome}</span>
                          {etiquetasEntrada(tipo, entrada).map((etiqueta) => (
                            <Badge key={etiqueta.texto} variante={etiqueta.variante}>
                              {etiqueta.texto}
                            </Badge>
                          ))}
                          {"referenciaPagina" in entrada && entrada.referenciaPagina ? (
                            <Badge variante="neutro">ref. {entrada.referenciaPagina}</Badge>
                          ) : null}
                        </p>
                        {"descricao" in entrada && entrada.descricao.trim().length > 0 ? (
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                            {entrada.descricao}
                          </p>
                        ) : null}
                        {"observacao" in entrada && entrada.observacao.trim().length > 0 ? (
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                            {entrada.observacao}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Botao
                          variante="fantasma"
                          tamanho="sm"
                          onClick={() => setEdicao({ tipo, entrada })}
                          aria-label={`Editar ${entrada.nome}`}
                        >
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        </Botao>
                        <Botao
                          variante="fantasma"
                          tamanho="sm"
                          onClick={() => setRemovendo({ tipo, id: entrada.id, nome: entrada.nome })}
                          aria-label={`Excluir ${entrada.nome}`}
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </Botao>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Cartao>
        );
      })}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Botao variante="contorno" tamanho="sm" onClick={onCancelar}>
          Cancelar
        </Botao>
        <Botao tamanho="sm" onClick={salvarPacote} carregando={salvando}>
          Salvar pacote
        </Botao>
      </div>

      <ModalConfirmacao
        idBase={`${idBase}-remover-entrada`}
        aberto={removendo !== null}
        titulo="Remover entrada"
        descricao={
          removendo
            ? `A entrada "${removendo.nome}" será removida deste pacote. A alteração só é gravada ao salvar o pacote.`
            : ""
        }
        rotuloConfirmar="Remover"
        varianteConfirmar="perigo"
        onConfirmar={confirmarRemocao}
        onCancelar={() => setRemovendo(null)}
      />
    </div>
  );
}
