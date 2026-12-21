"use client";

/**
 * Painel de Agentes — lista as fichas salvas no IndexedDB local.
 *
 * Busca, filtro por classe, importação JSON (com tratamento de conflito),
 * duplicação, exportação e exclusão confirmada. Os vitais exibidos são os
 * gravados pelo motor na última gravação.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Download, Eye, Plus, Settings2, Trash2, UserRound } from "lucide-react";

import { BarraVital } from "@/components/ficha/BarraVital";
import { ImportarFichaJson } from "@/components/ficha/ImportarFichaJson";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { baixarFichaJson } from "@/lib/db/exportar";
import { duplicarFicha, excluirFicha, listarFichas } from "@/lib/db/fichas";
import { formatarDataHora } from "@/lib/utils/data";
import { iniciaisDeNome, normalizarTexto } from "@/lib/utils/texto";
import type { Ficha } from "@/schemas/ficha";
import { PainelRegrasOpcionais } from "@/components/config/PainelRegrasOpcionais";
import { contarRegrasOpcionaisAtivas, REGRAS_OPCIONAIS_PADRAO } from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";
import { lerRegrasGlobais, salvarRegrasGlobais } from "@/lib/config/regrasOpcionaisStorage";

type FiltroClasse = "todas" | ChaveClasse;

interface OpcaoFiltro {
  valor: FiltroClasse;
  rotulo: string;
}

const OPCOES_CLASSE: readonly OpcaoFiltro[] = [
  { valor: "todas", rotulo: "Todas as classes" },
  { valor: "combatente", rotulo: "Combatente" },
  { valor: "especialista", rotulo: "Especialista" },
  { valor: "ocultista", rotulo: "Ocultista" },
];

export default function PaginaAgentes() {
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [filtroClasse, setFiltroClasse] = useState<FiltroClasse>("todas");
  const [paraExcluir, setParaExcluir] = useState<Ficha | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [duplicandoId, setDuplicandoId] = useState<string | null>(null);
  const [painelRegrasAberto, setPainelRegrasAberto] = useState(false);
  const [regrasGlobais, setRegrasGlobais] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });

  useEffect(() => { setRegrasGlobais(lerRegrasGlobais()); }, []);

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

  const filtradas = useMemo(() => {
    const termo = normalizarTexto(busca);

    return fichas.filter((ficha) => {
      if (filtroClasse !== "todas" && ficha.classe !== filtroClasse) return false;
      if (termo.length === 0) return true;

      const campos = [
        ficha.nome,
        ficha.jogador,
        ficha.origem,
        ficha.subclasse ?? "",
        CLASSES_POR_CHAVE[ficha.classe].rotulo,
      ];
      return campos.some((campo) => normalizarTexto(campo).includes(termo));
    });
  }, [fichas, busca, filtroClasse]);

  const duplicar = async (ficha: Ficha) => {
    setDuplicandoId(ficha.id);
    setErro(null);
    try {
      await duplicarFicha(ficha.id);
      await recarregar();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setDuplicandoId(null);
    }
  };

  const exportar = (ficha: Ficha) => {
    try {
      baixarFichaJson(ficha);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;

    setExcluindo(true);
    try {
      await excluirFicha(paraExcluir.id);
      setParaExcluir(null);
      await recarregar();
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">Fase 1</p>
          <h1 className="text-3xl font-bold tracking-tight">Meus Agentes</h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {carregando
              ? "Lendo fichas salvas neste navegador…"
              : `${fichas.length} ficha(s) salva(s) localmente. Nada é enviado para servidores na Fase 1.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Botao variante="contorno" tamanho="sm" onClick={() => setPainelRegrasAberto(true)}>
            <Settings2 aria-hidden="true" className="h-3.5 w-3.5" />
            Regras
            {contarRegrasOpcionaisAtivas(regrasGlobais) > 0 ? <Badge variante="destaque">{contarRegrasOpcionaisAtivas(regrasGlobais)}</Badge> : null}
          </Botao>
          <ImportarFichaJson aoImportar={() => void recarregar()} />
          <Link
            href="/agentes/novo"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Novo Agente
          </Link>
        </div>
      </header>

      {erro ? (
        <div className="mb-4">
          <AvisoEstado variante="erro" titulo="Algo deu errado">
            {erro}
          </AvisoEstado>
        </div>
      ) : null}

      <Cartao espacamento="compacto" className="mb-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <CampoTexto
            id="agentes-busca"
            rotulo="Buscar"
            placeholder="Nome, jogador, origem, trilha ou classe"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
          <SelectCampo
            id="agentes-filtro-classe"
            rotulo="Classe"
            value={filtroClasse}
            onChange={(evento) => setFiltroClasse(evento.target.value as FiltroClasse)}
            opcoes={OPCOES_CLASSE.map((opcao) => ({
              valor: opcao.valor,
              rotulo: opcao.rotulo,
            }))}
          />
        </div>
      </Cartao>

      {carregando ? (
        <p role="status" className="py-12 text-center text-sm text-muted-foreground">
          Carregando fichas…
        </p>
      ) : fichas.length === 0 ? (
        <Cartao className="py-12 text-center">
          <div className="mx-auto flex max-w-md flex-col items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
            >
              <UserRound className="h-6 w-6" />
            </span>
            <h2 className="text-lg font-semibold">Nenhum agente salvo ainda</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Crie o primeiro agente em quatro etapas ou importe um arquivo <code>.json</code>{" "}
              exportado anteriormente. As fichas ficam apenas neste navegador.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/agentes/novo"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Criar primeiro agente
              </Link>
              <ImportarFichaJson aoImportar={() => void recarregar()} variante="contorno" />
            </div>
          </div>
        </Cartao>
      ) : filtradas.length === 0 ? (
        <AvisoEstado variante="info" titulo="Nenhum resultado">
          Nenhuma ficha corresponde à busca “{busca}”
          {filtroClasse !== "todas"
            ? ` e ao filtro de classe ${CLASSES_POR_CHAVE[filtroClasse].rotulo}`
            : ""}
          . Ajuste os filtros ou crie um novo agente.
        </AvisoEstado>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtradas.map((ficha) => {
            const classe = CLASSES_POR_CHAVE[ficha.classe];
            const editadoEm = formatarDataHora(ficha.atualizadoEm);

            return (
              <li key={ficha.id}>
                <Cartao espacamento="compacto" className="flex h-full flex-col gap-3">
                  <div className="flex items-start gap-3">
                    {ficha.avatarUrl ? (
                      <img
                        src={ficha.avatarUrl}
                        alt={`Avatar de ${ficha.nome}`}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                          "border border-border bg-muted text-sm font-semibold text-muted-foreground"
                        )}
                      >
                        {iniciaisDeNome(ficha.nome)}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-semibold text-foreground">
                        {ficha.nome}
                      </h2>
                      <p className="truncate text-xs text-muted-foreground">
                        {classe.rotulo}
                        {ficha.subclasse ? ` · ${ficha.subclasse}` : ""}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Origem: {ficha.origem.trim().length > 0 ? ficha.origem : "—"}
                      </p>
                    </div>

                    <Badge variante="destaque">NEX {ficha.progressao.nex}%</Badge>
                  </div>

                  <div className="space-y-1.5">
                    <BarraVital
                      rotulo="PV"
                      atual={ficha.vitais.pv.atual}
                      maximo={ficha.vitais.pv.max}
                      temporario={ficha.vitais.pv.temporario}
                      variante="pv"
                      compacta
                    />
                    <BarraVital
                      rotulo="PE"
                      atual={ficha.vitais.pe.atual}
                      maximo={ficha.vitais.pe.max}
                      temporario={ficha.vitais.pe.temporario}
                      variante="pe"
                      compacta
                    />
                    <BarraVital
                      rotulo="Sanidade"
                      atual={ficha.vitais.sanidade.atual}
                      maximo={ficha.vitais.sanidade.max}
                      temporario={ficha.vitais.sanidade.temporario}
                      variante="sanidade"
                      compacta
                    />
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    Jogador: {ficha.jogador.trim().length > 0 ? ficha.jogador : "—"} · editado em{" "}
                    {editadoEm}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                    <Link
                      href={`/agentes/${ficha.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                      Abrir
                    </Link>
                    <Botao
                      variante="contorno"
                      tamanho="sm"
                      carregando={duplicandoId === ficha.id}
                      onClick={() => {
                        void duplicar(ficha);
                      }}
                    >
                      <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                      Duplicar
                    </Botao>
                    <Botao variante="contorno" tamanho="sm" onClick={() => exportar(ficha)}>
                      <Download aria-hidden="true" className="h-3.5 w-3.5" />
                      Exportar
                    </Botao>
                    <Botao
                      variante="perigo"
                      tamanho="sm"
                      className="ml-auto"
                      onClick={() => setParaExcluir(ficha)}
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Excluir
                    </Botao>
                  </div>
                </Cartao>
              </li>
            );
          })}
        </ul>
      )}

      <PainelRegrasOpcionais
        aberto={painelRegrasAberto}
        modo="global"
        aoFechar={() => setPainelRegrasAberto(false)}
        aoAplicar={(regras) => { salvarRegrasGlobais(regras); setRegrasGlobais(regras); }}
      />

      <ModalConfirmacao
        idBase="excluir-agente"
        aberto={paraExcluir !== null}
        titulo="Excluir este agente?"
        descricao={
          paraExcluir
            ? `A ficha "${paraExcluir.nome}" será removida deste navegador. Exporte um JSON antes se quiser manter uma cópia.`
            : ""
        }
        rotuloConfirmar="Excluir definitivamente"
        rotuloCancelar="Manter ficha"
        varianteConfirmar="perigo"
        carregando={excluindo}
        onConfirmar={() => {
          void confirmarExclusao();
        }}
        onCancelar={() => setParaExcluir(null)}
      />
    </div>
  );
}
