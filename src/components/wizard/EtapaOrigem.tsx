"use client";

/**
 * Etapa 2 do Wizard — Origem do agente.
 *
 * Campos totalmente livres (nenhuma origem, trilha ou habilidade oficial é
 * pré-cadastrada). As 2 perícias da Origem já entram como `treinado`; a
 * conferência de quantidade vem de `validarEtapaOrigem`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useMemo, useState } from "react";
import { Check } from "lucide-react";

import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  cn,
} from "@/components/ui/controles";
import { ATRIBUTOS } from "@/lib/dados/atributos";
import { PERICIAS } from "@/lib/dados/pericias";
import type { ChavePericia } from "@/lib/dados/pericias";

import { PERICIAS_DA_ORIGEM, validarEtapaOrigem } from "./estadoWizard";
import type { PropsEtapaWizard } from "./estadoWizard";

/** Normaliza texto para busca sem acentos e sem caixa. */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Etapa 2 — origem livre, habilidade opcional e as 2 perícias da Origem. */
export function EtapaOrigem({ rascunho, atualizar }: PropsEtapaWizard) {
  const [busca, setBusca] = useState("");
  const validacao = validarEtapaOrigem(rascunho);

  const periciasFiltradas = useMemo(() => {
    const termo = normalizar(busca);
    if (termo.length === 0) return PERICIAS;
    return PERICIAS.filter((pericia) => {
      const atributo = ATRIBUTOS.find((item) => item.chave === pericia.atributoPadrao);
      return (
        normalizar(pericia.nome).includes(termo) ||
        normalizar(pericia.chave).includes(termo) ||
        normalizar(atributo?.rotulo ?? "").includes(termo)
      );
    });
  }, [busca]);

  const alternarPericia = (chave: ChavePericia) => {
    const selecionadas = rascunho.periciasOrigem;
    if (selecionadas.includes(chave)) {
      atualizar({ periciasOrigem: selecionadas.filter((item) => item !== chave) });
      return;
    }
    if (selecionadas.length >= PERICIAS_DA_ORIGEM) return;
    atualizar({ periciasOrigem: [...selecionadas, chave] });
  };

  return (
    <div className="space-y-5">
      <Cartao
        titulo="Etapa 2 — Origem"
        descricao="A Origem é descrita por você: nenhum nome, trilha ou texto de livro vem embutido no aplicativo."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoTexto
            id="origem-nome"
            rotulo="Nome da Origem"
            obrigatorio
            placeholder="Ex.: Investigador Independente"
            dica="Texto livre, de sua autoria."
            value={rascunho.origem}
            onChange={(evento) => atualizar({ origem: evento.target.value })}
          />
          <CampoTexto
            id="origem-referencia"
            rotulo="Página de referência (opcional)"
            placeholder="Ex.: pág. XX"
            dica="Apenas a página do seu próprio material, sem transcrever conteúdo."
            value={rascunho.referenciaPaginaOrigem}
            onChange={(evento) => atualizar({ referenciaPaginaOrigem: evento.target.value })}
          />
        </div>
      </Cartao>

      <Cartao
        titulo="Habilidade da Origem (opcional)"
        descricao="Se preencher o nome, a habilidade entra automaticamente na ficha."
        espacamento="compacto"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <CampoTexto
              id="origem-habilidade-nome"
              rotulo="Nome da habilidade"
              placeholder="Ex.: Habilidade Exemplo"
              value={rascunho.habilidadeOrigem.nome}
              onChange={(evento) =>
                atualizar({
                  habilidadeOrigem: { ...rascunho.habilidadeOrigem, nome: evento.target.value },
                })
              }
            />
          </div>
          <CampoTexto
            id="origem-habilidade-custo"
            rotulo="Custo (opcional)"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            dica="PE, se houver."
            value={rascunho.habilidadeOrigem.custo}
            onChange={(evento) =>
              atualizar({
                habilidadeOrigem: { ...rascunho.habilidadeOrigem, custo: evento.target.value },
              })
            }
          />
          <div className="sm:col-span-3">
            <AreaTexto
              id="origem-habilidade-descricao"
              rotulo="Descrição da habilidade"
              linhas={3}
              placeholder="Descreva com suas palavras."
              value={rascunho.habilidadeOrigem.descricao}
              onChange={(evento) =>
                atualizar({
                  habilidadeOrigem: {
                    ...rascunho.habilidadeOrigem,
                    descricao: evento.target.value,
                  },
                })
              }
            />
          </div>
        </div>
      </Cartao>

      <Cartao
        titulo={`Perícias da Origem (${rascunho.periciasOrigem.length}/${PERICIAS_DA_ORIGEM})`}
        descricao="As duas perícias escolhidas já contam como treinado (+5). Evite repeti-las nas escolhas da classe para não desperdiçar um slot."
        espacamento="compacto"
        acoes={
          rascunho.periciasOrigem.length > 0 ? (
            <Botao
              variante="fantasma"
              tamanho="sm"
              onClick={() => atualizar({ periciasOrigem: [] })}
            >
              Limpar seleção
            </Botao>
          ) : null
        }
      >
        <div className="space-y-3">
          <CampoTexto
            id="origem-busca-pericias"
            rotulo="Buscar perícia"
            placeholder="Nome, chave ou atributo (ex.: percepcao, Presença)"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />

          <ul className="grid max-h-80 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {periciasFiltradas.map((pericia) => {
              const selecionada = rascunho.periciasOrigem.includes(pericia.chave);
              const bloqueada = !selecionada && rascunho.periciasOrigem.length >= PERICIAS_DA_ORIGEM;

              return (
                <li key={pericia.chave}>
                  <button
                    type="button"
                    aria-pressed={selecionada}
                    aria-label={`${pericia.nome}${pericia.somenteTreinada ? " (somente treinada)" : ""}`}
                    disabled={bloqueada}
                    onClick={() => alternarPericia(pericia.chave)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "disabled:cursor-not-allowed disabled:opacity-50",
                      selecionada
                        ? "border-accent/60 bg-accent/10 text-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {selecionada ? (
                      <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
                    ) : null}
                    <span className="flex-1">{pericia.nome}</span>
                    {pericia.somenteTreinada ? (
                      <Badge variante="neutro">somente treinada</Badge>
                    ) : null}
                  </button>
                </li>
              );
            })}
            {periciasFiltradas.length === 0 ? (
              <li className="text-sm text-muted-foreground">
                Nenhuma perícia encontrada para “{busca}”.
              </li>
            ) : null}
          </ul>
        </div>
      </Cartao>

      {validacao.valido ? (
        <AvisoEstado variante="sucesso" titulo="Origem pronta">
          {rascunho.periciasOrigem.length} perícias da Origem já registradas como treinado.
        </AvisoEstado>
      ) : (
        <AvisoEstado variante="alerta" titulo="Complete a Origem para avançar">
          <ul className="list-disc space-y-1 pl-4">
            {validacao.erros.map((erro) => (
              <li key={erro}>{erro}</li>
            ))}
          </ul>
        </AvisoEstado>
      )}
    </div>
  );
}
