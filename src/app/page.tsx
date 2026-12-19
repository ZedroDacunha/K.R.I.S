"use client";

/**
 * Painel inicial do K.R.I.S.
 *
 * Client Component porque lê a contagem real de fichas no IndexedDB local
 * (`listarFichas`). Nenhum dado sai do dispositivo na Fase 1.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Download, FileJson, Plus, ScrollText, Users } from "lucide-react";

import { ImportarFichaJson } from "@/components/ficha/ImportarFichaJson";
import { AvisoEstado, Badge, Cartao } from "@/components/ui/controles";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { listarFichas } from "@/lib/db/fichas";
import type { Ficha } from "@/schemas/ficha";

const FORMATADOR_DATA = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

export default function PaginaInicial() {
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      const lista = await listarFichas();
      setFichas(lista);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const recentes = useMemo(() => fichas.slice(0, 3), [fichas]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 md:py-14">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Projeto de fã não oficial · gratuito e sem monetização
        </p>
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">K.R.I.S</h1>
        <p className="max-w-2xl text-muted-foreground">
          Fichas digitais e gestão de mesas para RPG investigativo paranormal. Nome de trabalho
          temporário; foco em legibilidade durante as sessões.
        </p>
      </header>

      {erro ? (
        <AvisoEstado variante="erro" titulo="Não foi possível ler o banco local">
          {erro}
        </AvisoEstado>
      ) : null}

      <Cartao
        titulo="Fase 1 — dados salvos neste navegador"
        descricao="As fichas vivem no IndexedDB do seu dispositivo. Não há conta, servidor nem sincronização nesta fase."
        acoes={<Badge variante="destaque">offline-first</Badge>}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Fichas salvas
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
              {carregando ? "—" : fichas.length}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {carregando ? "Lendo o banco local…" : "somente neste navegador"}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-4 sm:col-span-2">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Últimos agentes editados
            </p>
            {carregando ? (
              <p className="mt-1 text-sm text-muted-foreground">Carregando…</p>
            ) : recentes.length === 0 ? (
              <p className="mt-1 text-sm text-muted-foreground">
                Nenhuma ficha ainda — crie a primeira ou importe um arquivo JSON.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {recentes.map((ficha) => (
                  <li key={ficha.id}>
                    <Link
                      href={`/agentes/${ficha.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-medium text-foreground">{ficha.nome}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {CLASSES_POR_CHAVE[ficha.classe].rotulo} · NEX {ficha.progressao.nex}%
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {FORMATADOR_DATA.format(new Date(ficha.atualizadoEm))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Cartao>

      <section aria-labelledby="acoes-rapidas" className="space-y-3">
        <h2 id="acoes-rapidas" className="text-lg font-semibold">
          Ações rápidas
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            href="/agentes"
            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Users aria-hidden="true" className="h-5 w-5 text-accent" />
            <h3 className="mt-2 font-semibold group-hover:text-accent">Meus Agentes</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Lista, busca por classe e ações de duplicar, exportar e excluir.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent">
              Abrir /agentes <ArrowRight aria-hidden="true" className="h-3 w-3" />
            </span>
          </Link>

          <Link
            href="/agentes/novo"
            className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus aria-hidden="true" className="h-5 w-5 text-accent" />
            <h3 className="mt-2 font-semibold group-hover:text-accent">Novo Agente</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Wizard em 4 etapas: atributos, origem, classe/NEX e identidade.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent">
              Abrir /agentes/novo <ArrowRight aria-hidden="true" className="h-3 w-3" />
            </span>
          </Link>

          <div className="rounded-xl border border-border bg-card p-5">
            <FileJson aria-hidden="true" className="h-5 w-5 text-accent" />
            <h3 className="mt-2 font-semibold">Importar JSON</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Valida versão, edição e campos; o motor recalcula os derivados.
            </p>
            <div className="mt-3">
              <ImportarFichaJson aoImportar={() => void recarregar()} tamanho="sm" />
            </div>
          </div>
        </div>
      </section>

      <Cartao espacamento="compacto" className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <ScrollText aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="space-y-1 text-xs leading-relaxed text-muted-foreground">
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            Nenhum dado sai do dispositivo na Fase 1
          </p>
          <p>
            Limpar os dados do navegador apaga as fichas. Exporte um backup <code>.json</code> em{" "}
            <Link href="/agentes" className="text-accent underline-offset-4 hover:underline">
              Meus Agentes
            </Link>{" "}
            sempre que terminar uma sessão.
          </p>
          <p>
            Projeto de fã não oficial, gratuito e sem monetização; contém material gerado/assistido
            por inteligência artificial.
          </p>
        </div>
      </Cartao>
    </div>
  );
}
