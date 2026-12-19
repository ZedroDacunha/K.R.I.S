"use client";

/**
 * Aba de Habilidades & Poderes — CRUD de `ficha.habilidades`.
 *
 * Nada é pré-cadastrado: nome, descrição, custo e referência de página são
 * preenchidos pelo próprio usuário (a referência aponta para o material que
 * ele possui, nunca para texto do livro).
 *
 * O botão "Gastar PE" usa `BotaoGastoPe`, que confirma quando o custo passa do
 * PE atual e nunca deixa o valor negativo.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";

import { BotaoGastoPe } from "@/components/ficha/BotaoGastoPe";
import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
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
import { normalizarTexto } from "@/lib/utils/texto";
import type { Ficha, Habilidade } from "@/schemas/ficha";

export interface PropsAbaHabilidades {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
}

interface RascunhoHabilidade {
  id: string | null;
  nome: string;
  descricao: string;
  /** Texto para aceitar campo vazio (custo opcional). */
  custo: string;
  referenciaPagina: string;
}

function rascunhoVazio(): RascunhoHabilidade {
  return { id: null, nome: "", descricao: "", custo: "", referenciaPagina: "" };
}

/** Habilidades e poderes com busca e gasto de PE. */
export function AbaHabilidades({ ficha, onAtualizar }: PropsAbaHabilidades) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [rascunho, setRascunho] = useState<RascunhoHabilidade | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Habilidade | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const termo = normalizarTexto(busca);
  const habilidades = ficha.habilidades.filter((habilidade) => {
    if (termo.length === 0) return true;
    return (
      normalizarTexto(habilidade.nome).includes(termo) ||
      normalizarTexto(habilidade.descricao).includes(termo)
    );
  });

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErro(null);
    setFeedback(null);
  };

  const abrirEdicao = (habilidade: Habilidade) => {
    setRascunho({
      id: habilidade.id,
      nome: habilidade.nome,
      descricao: habilidade.descricao,
      custo: habilidade.custo === null ? "" : String(habilidade.custo),
      referenciaPagina: habilidade.referenciaPagina ?? "",
    });
    setErro(null);
    setFeedback(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome da habilidade.");
      return;
    }

    const custoTexto = rascunho.custo.trim();
    let custo: number | null = null;
    if (custoTexto.length > 0) {
      const numero = Number(custoTexto);
      if (!Number.isInteger(numero) || numero < 0) {
        setErro("O custo em PE deve ser um número inteiro maior ou igual a 0 (ou ficar vazio).");
        return;
      }
      custo = numero;
    }

    const referencia = rascunho.referenciaPagina.trim();
    const habilidade: Habilidade = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      descricao: rascunho.descricao,
      custo,
      referenciaPagina: referencia.length > 0 ? referencia : null,
    };

    onAtualizar((atual) => {
      const existe = atual.habilidades.some((item) => item.id === habilidade.id);
      return {
        ...atual,
        habilidades: existe
          ? atual.habilidades.map((item) => (item.id === habilidade.id ? habilidade : item))
          : [...atual.habilidades, habilidade],
      };
    });

    setRascunho(null);
    setErro(null);
  };

  const excluir = (habilidade: Habilidade) => {
    onAtualizar((atual) => ({
      ...atual,
      habilidades: atual.habilidades.filter((item) => item.id !== habilidade.id),
    }));
    setFeedback(null);
  };

  const gastarPe = (habilidade: Habilidade, custo: number, novoPe: number) => {
    const antes = ficha.vitais.pe.atual;
    onAtualizar((atual) => ({
      ...atual,
      vitais: { ...atual.vitais, pe: { ...atual.vitais.pe, atual: novoPe } },
    }));
    setFeedback(
      `Gasto de ${Math.max(0, antes - novoPe)} PE em "${habilidade.nome}". PE: ${antes} → ${novoPe}${
        antes < custo ? " (o valor não fica negativo)" : ""
      }.`
    );
  };

  return (
    <Cartao
      titulo={`Habilidades & Poderes (${ficha.habilidades.length})`}
      descricao="Conteúdo preenchido por você. Use a referência de página para apontar ao material que possui."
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
            Nova habilidade
          </Botao>
        )
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <CampoTexto
            id={`${idBase}-busca`}
            rotulo="Buscar habilidade"
            placeholder="Nome ou descrição"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            autoComplete="off"
            className="max-w-sm"
          />
          <Badge variante="neutro">PE atual: {ficha.vitais.pe.atual}</Badge>
        </div>

        {erro ? (
          <AvisoEstado variante="erro" titulo="Verifique os dados">
            {erro}
          </AvisoEstado>
        ) : null}

        {feedback ? (
          <AvisoEstado variante="sucesso" titulo="PE atualizado">
            {feedback}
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
              {rascunho.id ? "Editar habilidade" : "Nova habilidade"}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoTexto
                id={`${idBase}-nome`}
                rotulo="Nome"
                obrigatorio
                placeholder="Texto livre"
                value={rascunho.nome}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, nome: evento.target.value } : atual
                  )
                }
              />
              <CampoNumeroFicha
                id={`${idBase}-custo`}
                rotulo="Custo em PE (opcional)"
                valor={rascunho.custo.trim().length > 0 ? Number(rascunho.custo) || 0 : 0}
                minimo={0}
                maximo={999}
                dica="Deixe em 0 para habilidades sem custo de PE."
                onValor={(valor) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, custo: valor === 0 ? "" : String(valor) } : atual
                  )
                }
              />
              <CampoTexto
                id={`${idBase}-referencia`}
                rotulo="Referência de página (opcional)"
                placeholder="Ex.: p. 42 do meu material"
                value={rascunho.referenciaPagina}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, referenciaPagina: evento.target.value } : atual
                  )
                }
              />
              <div className="sm:col-span-2">
                <AreaTexto
                  id={`${idBase}-descricao`}
                  rotulo="Descrição"
                  linhas={4}
                  placeholder="Como funciona, pré-requisitos, limitações…"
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
                {rascunho.id ? "Salvar alterações" : "Adicionar habilidade"}
              </Botao>
            </div>
          </form>
        ) : null}

        {ficha.habilidades.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhuma habilidade registrada. Adicione as suas para acompanhar custos de PE em
              sessão.
            </p>
            <Botao tamanho="sm" className="mt-3" onClick={abrirNovo}>
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              Nova habilidade
            </Botao>
          </div>
        ) : habilidades.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nenhuma habilidade corresponde à busca.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {habilidades.map((habilidade) => (
              <li
                key={habilidade.id}
                className="space-y-2 rounded-xl border border-border bg-background p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                      <span className="truncate">{habilidade.nome}</span>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {habilidade.custo !== null ? (
                        <Badge variante={habilidade.custo > 0 ? "destaque" : "neutro"}>
                          {habilidade.custo} PE
                        </Badge>
                      ) : (
                        <Badge variante="neutro">sem custo</Badge>
                      )}
                      {habilidade.referenciaPagina ? (
                        <Badge variante="neutro">ref. {habilidade.referenciaPagina}</Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() => abrirEdicao(habilidade)}
                      aria-label={`Editar ${habilidade.nome}`}
                    >
                      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    </Botao>
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() => setExcluindo(habilidade)}
                      aria-label={`Excluir ${habilidade.nome}`}
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </Botao>
                  </div>
                </div>

                {habilidade.descricao.trim().length > 0 ? (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                    {habilidade.descricao}
                  </p>
                ) : null}

                {habilidade.custo !== null && habilidade.custo > 0 ? (
                  <BotaoGastoPe
                    custo={habilidade.custo}
                    rotulo={habilidade.nome}
                    peAtual={ficha.vitais.pe.atual}
                    onGastar={(novoPe) => gastarPe(habilidade, habilidade.custo ?? 0, novoPe)}
                    larguraTotal
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          As habilidades são textos seus: nada de conteúdo oficial é embutido pelo app. A
          referência de página serve para localizar o trecho no material que você já possui.
        </p>
      </div>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-habilidade`}
        aberto={excluindo !== null}
        titulo="Excluir habilidade"
        descricao={excluindo ? `A habilidade "${excluindo.nome}" será removida desta ficha.` : ""}
        rotuloConfirmar="Excluir"
        varianteConfirmar="perigo"
        onConfirmar={() => {
          if (excluindo) excluir(excluindo);
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />
    </Cartao>
  );
}
