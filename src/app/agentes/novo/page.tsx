"use client";

/**
 * Wizard de criação de agente em 4 etapas.
 *
 * Orquestra apenas: guarda o rascunho, valida cada etapa pelas funções do
 * motor (`validarCriacaoAtributos`, `validarEtapa*`), monta a `Ficha`,
 * recalcula com `recalcularFicha`, valida com `fichaSchema` e grava no
 * IndexedDB via `salvarFicha`. Nenhum cálculo de regra acontece aqui.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";

import { AvisoEstado, Botao, Cartao, cn } from "@/components/ui/controles";
import { EtapaAtributos } from "@/components/wizard/EtapaAtributos";
import { EtapaClasse } from "@/components/wizard/EtapaClasse";
import { EtapaIdentidade } from "@/components/wizard/EtapaIdentidade";
import { EtapaOrigem } from "@/components/wizard/EtapaOrigem";
import type { RascunhoAgente, ValidacaoEtapa } from "@/components/wizard/estadoWizard";
import {
  criarRascunhoInicial,
  montarFicha,
  reconciliarRascunho,
  validarEtapaClasse,
  validarEtapaIdentidade,
  validarEtapaOrigem,
} from "@/components/wizard/estadoWizard";
import { descreverProblemasZod, salvarFicha } from "@/lib/db/fichas";
import { validarCriacaoAtributos } from "@/lib/regras/atributos";
import { recalcularFicha } from "@/lib/regras/motor";
import { fichaSchema } from "@/schemas/ficha";

interface DefinicaoEtapa {
  id: string;
  titulo: string;
  descricao: string;
}

const ETAPAS: readonly DefinicaoEtapa[] = [
  { id: "atributos", titulo: "Atributos", descricao: "Distribua os 5 atributos" },
  { id: "origem", titulo: "Origem", descricao: "2 perícias e habilidade" },
  { id: "classe", titulo: "Classe e NEX", descricao: "Trilha, Transcender e perícias" },
  { id: "identidade", titulo: "Identidade", descricao: "Nome, avatar e revisão" },
];

/** Valida a etapa atual usando as funções do motor. */
function validarEtapa(indice: number, rascunho: RascunhoAgente): ValidacaoEtapa {
  switch (indice) {
    case 0: {
      const resultado = validarCriacaoAtributos(rascunho.atributos);
      return { valido: resultado.valido, erros: resultado.erros };
    }
    case 1:
      return validarEtapaOrigem(rascunho);
    case 2:
      return validarEtapaClasse(rascunho);
    default:
      return validarEtapaIdentidade(rascunho);
  }
}

export default function PaginaNovoAgente() {
  const router = useRouter();
  const [etapa, setEtapa] = useState(0);
  const [rascunho, setRascunho] = useState<RascunhoAgente>(() => criarRascunhoInicial());
  const [tentouAvancar, setTentouAvancar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState<string[]>([]);

  const atualizar = (parcial: Partial<RascunhoAgente>) => {
    setRascunho((anterior) => reconciliarRascunho({ ...anterior, ...parcial }));
    setErros([]);
  };

  const validacaoAtual = validarEtapa(etapa, rascunho);
  const ultimaEtapa = etapa === ETAPAS.length - 1;

  const avancar = () => {
    if (!validacaoAtual.valido) {
      setTentouAvancar(true);
      return;
    }
    setTentouAvancar(false);
    setErros([]);
    setEtapa((anterior) => Math.min(anterior + 1, ETAPAS.length - 1));
  };

  const voltar = () => {
    setTentouAvancar(false);
    setErros([]);
    setEtapa((anterior) => Math.max(anterior - 1, 0));
  };

  const criarAgente = async () => {
    const validacaoFinal = validarEtapaIdentidade(rascunho);
    if (!validacaoFinal.valido) {
      setTentouAvancar(true);
      setErros(validacaoFinal.erros);
      return;
    }

    setSalvando(true);
    setErros([]);
    try {
      const candidata = recalcularFicha(montarFicha(rascunho));
      const validada = fichaSchema.safeParse(candidata);
      if (!validada.success) {
        setErros(descreverProblemasZod(validada.error));
        return;
      }

      const salva = await salvarFicha(validada.data);
      router.push(`/agentes/${salva.id}`);
    } catch (causa) {
      setErros([causa instanceof Error ? causa.message : String(causa)]);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Novo agente · Fase 1
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Criar agente em 4 etapas</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Tudo é salvo apenas neste navegador (IndexedDB). Nenhum dado é enviado para servidores.
          Campos de Origem, trilha e habilidades são livres: o aplicativo não traz conteúdo de
          livros.
        </p>
      </header>

      <nav aria-label="Progresso da criação" className="mb-6 space-y-3">
        <div className="relative h-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${((etapa + 1) / ETAPAS.length) * 100}%` }} /></div>
        <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {ETAPAS.map((definicao, indice) => {
            const atual = indice === etapa;
            const concluida = indice < etapa;

            return (
              <li key={definicao.id}>
                <div
                  aria-current={atual ? "step" : undefined}
                  className={cn(
                    "flex h-full flex-col gap-1 rounded-lg border p-3",
                    atual
                      ? "border-accent/60 bg-accent/10"
                      : concluida
                        ? "border-border bg-card"
                        : "border-border bg-background"
                  )}
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border text-[10px]",
                        atual
                          ? "border-accent text-accent"
                          : concluida
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border text-muted-foreground"
                      )}
                    >
                      {concluida ? <Check className="h-3 w-3" /> : String(indice + 1).padStart(2, "0")}
                    </span>
                    <span className={atual ? "text-accent" : "text-muted-foreground"}>
                      {definicao.titulo}
                    </span>
                  </span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    {definicao.descricao}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>

      {etapa === 0 ? <EtapaAtributos rascunho={rascunho} atualizar={atualizar} /> : null}
      {etapa === 1 ? <EtapaOrigem rascunho={rascunho} atualizar={atualizar} /> : null}
      {etapa === 2 ? <EtapaClasse rascunho={rascunho} atualizar={atualizar} /> : null}
      {etapa === 3 ? <EtapaIdentidade rascunho={rascunho} atualizar={atualizar} /> : null}

      {tentouAvancar && !validacaoAtual.valido ? (
        <div className="mt-5">
          <AvisoEstado variante="alerta" titulo="Não é possível avançar ainda">
            <ul className="list-disc space-y-1 pl-4">
              {validacaoAtual.erros.map((erro) => (
                <li key={erro}>{erro}</li>
              ))}
            </ul>
          </AvisoEstado>
        </div>
      ) : null}

      {erros.length > 0 ? (
        <div className="mt-5">
          <AvisoEstado variante="erro" titulo="Não foi possível salvar a ficha">
            <ul className="list-disc space-y-1 pl-4">
              {erros.map((erro) => (
                <li key={erro}>{erro}</li>
              ))}
            </ul>
          </AvisoEstado>
        </div>
      ) : null}

      <Cartao espacamento="compacto" className="mt-6">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Botao variante="fantasma" tamanho="md" onClick={voltar} disabled={etapa === 0 || salvando}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Voltar
          </Botao>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link
              href="/agentes"
              className="rounded-lg px-3 py-2 text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancelar e voltar para a lista
            </Link>

            {ultimaEtapa ? (
              <Botao variante="primario" tamanho="md" carregando={salvando} onClick={criarAgente}>
                <Save aria-hidden="true" className="h-4 w-4" />
                Criar Agente
              </Botao>
            ) : (
              <Botao variante="primario" tamanho="md" onClick={avancar}>
                Próximo
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Botao>
            )}
          </div>
        </div>
      </Cartao>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
        Etapa {etapa + 1} de {ETAPAS.length}. Patente, Prestígio e categoria permanecem livres e
        editáveis, sem bloqueio automático.
      </p>
    </div>
  );
}
