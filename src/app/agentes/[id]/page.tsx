"use client";

/**
 * Ficha interativa (`/agentes/[id]`).
 *
 * Carrega a ficha do IndexedDB pelo `id` (`fichaStore.carregarFicha`), aplica
 * autosave com debounce de 500 ms e monta as abas da Fase 1:
 * Perícias, Combate, Habilidades, Rituais, Inventário e Condições & Notas.
 *
 * Regras deste arquivo:
 *  - nenhuma fórmula de regra: derivados vêm de `calcularResumoDerivados` e os
 *    máximos vitais de `calcularVitaisMaximos` (motor puro);
 *  - o estado em memória nunca é descartado por falha de validação/gravação —
 *    o erro aparece em PT-BR e o usuário pode salvar de novo;
 *  - abas acessíveis (`role="tablist"`/`tab`/`tabpanel`, setas do teclado);
 *  - apenas tokens CSS, sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Activity,
  Backpack,
  ScrollText,
  Sparkles,
  StickyNote,
  Swords,
  Target,
} from "lucide-react";

import { AbaCombate } from "@/components/ficha/AbaCombate";
import { PainelRegrasOpcionais } from "@/components/config/PainelRegrasOpcionais";
import { AbaHabilidades } from "@/components/ficha/AbaHabilidades";
import { AbaInventario } from "@/components/ficha/AbaInventario";
import { AbaNotasCondicoes } from "@/components/ficha/AbaNotasCondicoes";
import { AbaPericias } from "@/components/ficha/AbaPericias";
import { AbaRituais } from "@/components/ficha/AbaRituais";
import { CabecalhoFicha } from "@/components/ficha/CabecalhoFicha";
import { FichaImpressao } from "@/components/ficha/FichaImpressao";
import type { StatusSalvamento } from "@/components/ficha/CabecalhoFicha";
import { PainelAtributosProgressao } from "@/components/ficha/PainelAtributosProgressao";
import { RollDrawer } from "@/components/roll/RollDrawer";
import { AvisoEstado, Botao, Cartao, cn } from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { baixarFichaJson } from "@/lib/db/exportar";
import { excluirFicha } from "@/lib/db/fichas";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import { contarRegrasOpcionaisAtivas, REGRAS_OPCIONAIS_PADRAO, resolverRegrasOpcionaisEfetivas } from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";
import { carregarRegrasEfetivasFicha } from "@/lib/config/regrasOpcionaisStorage";
import { notificarRolagemPortraitLocal } from "@/lib/portrait/config";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { useFichaStore } from "@/store/fichaStore";
import { useRolagemStore } from "@/store/rolagemStore";

type Situacao = "carregando" | "pronta" | "ausente";

const ABAS = [
  { id: "atributos", rotulo: "Atributos", Icone: Activity },
  { id: "pericias", rotulo: "Perícias", Icone: Target },
  { id: "combate", rotulo: "Combate", Icone: Swords },
  { id: "habilidades", rotulo: "Habilidades", Icone: Sparkles },
  { id: "rituais", rotulo: "Rituais", Icone: ScrollText },
  { id: "inventario", rotulo: "Inventário", Icone: Backpack },
  { id: "notas", rotulo: "Condições & Notas", Icone: StickyNote },
] as const;

type IdAba = (typeof ABAS)[number]["id"];

/** Espera do autosave (ms). */
const ESPERA_AUTOSAVE = 500;

/** Ficha interativa completa. */
export default function PaginaAgentePorId() {
  const parametros = useParams<{ id: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const router = useRouter();

  const idBase = useId();
  const botoesAbaRef = useRef<Array<HTMLButtonElement | null>>([]);

  const ficha = useFichaStore((estado) => estado.ficha);
  const salva = useFichaStore((estado) => estado.salva);
  const salvando = useFichaStore((estado) => estado.salvando);
  const erro = useFichaStore((estado) => estado.erro);
  const carregarFicha = useFichaStore((estado) => estado.carregarFicha);
  const atualizarFicha = useFichaStore((estado) => estado.atualizarFicha);
  const salvarFichaAtual = useFichaStore((estado) => estado.salvarFichaAtual);
  const limparFicha = useFichaStore((estado) => estado.limparFicha);

  const abrirGaveta = useRolagemStore((estado) => estado.abrirGaveta);

  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [abaAtiva, setAbaAtiva] = useState<IdAba>("combate");
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [painelRegrasAberto, setPainelRegrasAberto] = useState(false);
  const [regrasGlobais, setRegrasGlobais] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });
  const [overrideRegrasFicha, setOverrideRegrasFicha] = useState<RegrasOpcionais | null>(null);
  const [regrasEfetivas, setRegrasEfetivas] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });

  useEffect(() => {
    const carregadas = carregarRegrasEfetivasFicha(id);
    setRegrasGlobais(carregadas.globais);
    setOverrideRegrasFicha(carregadas.overrideFicha);
    setRegrasEfetivas(carregadas.efetivas);
  }, [id]);

  // Carrega a ficha do banco local.
  useEffect(() => {
    let ativo = true;
    setSituacao("carregando");

    void carregarFicha(id).then((resultado) => {
      if (!ativo) return;
      setSituacao(resultado ? "pronta" : "ausente");
    });

    return () => {
      ativo = false;
    };
  }, [id, carregarFicha]);

  // Autosave com debounce: qualquer alteração pendente grava sozinha.
  useEffect(() => {
    if (!ficha || salva) return;
    const temporizador = setTimeout(() => {
      void salvarFichaAtual();
    }, ESPERA_AUTOSAVE);

    return () => clearTimeout(temporizador);
  }, [ficha, salva, salvarFichaAtual]);

  // Grava alterações pendentes ao sair da página (navegação/unmount).
  useEffect(() => {
    return () => {
      const estado = useFichaStore.getState();
      if (estado.ficha && !estado.salva) {
        void estado.salvarFichaAtual();
      }
    };
  }, []);

  // Repassa ao Portrait as rolagens originadas em qualquer aba/componente da ficha.
  useEffect(() => {
    let ultimoId = useRolagemStore.getState().historico[0]?.id ?? null;
    const cancelar = useRolagemStore.subscribe((estado) => {
      const registro = estado.historico[0];
      if (!registro || registro.id === ultimoId) return;
      ultimoId = registro.id;
      const rolados = registro.tipo === "teste"
        ? registro.rolados
        : registro.termos.flatMap((termo) => termo.rolados);
      notificarRolagemPortraitLocal(id, {
        id: registro.id,
        titulo: registro.titulo,
        notacao: registro.tipo === "teste" ? registro.notacao : registro.expressaoAvaliada,
        total: registro.total,
        rolados,
        mantido: registro.tipo === "teste" ? registro.mantido : undefined,
        criadoEm: registro.criadoEm,
      });
    });
    return cancelar;
  }, [id]);

  // Aviso nativo só quando existe alteração pendente.
  useEffect(() => {
    const aoSair = (evento: BeforeUnloadEvent) => {
      if (useFichaStore.getState().salva) return;
      evento.preventDefault();
      evento.returnValue = "";
    };

    window.addEventListener("beforeunload", aoSair);
    return () => window.removeEventListener("beforeunload", aoSair);
  }, []);

  const fichaExibida = useMemo(() => (ficha ? recalcularFicha(ficha, regrasEfetivas) : null), [ficha, regrasEfetivas]);

  const derivados = useMemo(
    () => (fichaExibida ? calcularResumoDerivados(fichaExibida, regrasEfetivas) : null),
    [fichaExibida, regrasEfetivas]
  );

  const vitaisCalculados = useMemo(() => {
    if (!fichaExibida) return null;
    return calcularVitaisMaximos({
      classe: fichaExibida.classe,
      atributos: fichaExibida.atributos,
      nex: fichaExibida.progressao.nex,
      niveisTranscender: fichaExibida.progressao.niveisTranscender,
      desabilitarDescontoTranscender: regrasEfetivas.desabilitarDescontoTranscender,
      overrides: {
        pv: fichaExibida.vitais.pv.sobrescreverMax,
        pe: fichaExibida.vitais.pe.sobrescreverMax,
        sanidade: fichaExibida.vitais.sanidade.sobrescreverMax,
      },
    });
  }, [fichaExibida, regrasEfetivas]);

  const statusSalvamento: StatusSalvamento = salvando
    ? "salvando"
    : erro
      ? "erro"
      : salva
        ? "salvo"
        : "pendente";

  const exportar = () => {
    if (!ficha) return;
    try {
      baixarFichaJson(ficha);
      setErroAcao(null);
    } catch (causa) {
      setErroAcao(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const confirmarExclusao = async () => {
    if (!ficha) return;
    setExcluindo(true);
    try {
      await excluirFicha(ficha.id);
      limparFicha();
      setConfirmandoExclusao(false);
      router.push("/agentes");
    } catch (causa) {
      setConfirmandoExclusao(false);
      setErroAcao(
        `Não foi possível excluir a ficha: ${
          causa instanceof Error ? causa.message : String(causa)
        }`
      );
    } finally {
      setExcluindo(false);
    }
  };

  const navegarAbas = (evento: React.KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const total = ABAS.length;
    let destino: number | null = null;

    if (evento.key === "ArrowRight") destino = (indice + 1) % total;
    if (evento.key === "ArrowLeft") destino = (indice - 1 + total) % total;
    if (evento.key === "Home") destino = 0;
    if (evento.key === "End") destino = total - 1;
    if (destino === null) return;

    evento.preventDefault();
    setAbaAtiva(ABAS[destino].id);
    botoesAbaRef.current[destino]?.focus();
  };

  if (situacao === "carregando") {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <p role="status" className="text-sm text-muted-foreground">
          Carregando ficha do banco local…
        </p>
      </div>
    );
  }

  if (situacao === "ausente" || !ficha || !fichaExibida || !derivados || !vitaisCalculados) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16">
        <Cartao titulo="Ficha não encontrada" descricao={`Nenhuma ficha local com o id "${id}".`}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ela pode ter sido excluída ou o link pertence a outro navegador. As fichas da Fase 1
            ficam apenas no IndexedDB deste dispositivo.
          </p>
          {erro ? <p className="mt-3 text-xs text-muted-foreground">Detalhe: {erro}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/agentes"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Voltar para Agentes
            </Link>
            <Link
              href="/agentes/novo"
              className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Criar novo agente
            </Link>
          </div>
        </Cartao>
      </div>
    );
  }

  return (
    <>
    <div className="print:hidden mx-auto w-full max-w-5xl px-4 py-6 pb-24">
      {erroAcao ? (
        <div className="mb-3">
          <AvisoEstado variante="erro" titulo="Ação não concluída">
            {erroAcao}
          </AvisoEstado>
        </div>
      ) : null}

      <div className="space-y-4">
        <CabecalhoFicha
          ficha={fichaExibida}
          resumoDerivados={derivados}
          vitaisCalculados={vitaisCalculados}
          statusSalvamento={statusSalvamento}
          erroSalvamento={erro}
          onAtualizar={atualizarFicha}
          onSalvarManual={() => void salvarFichaAtual()}
          onExportarJson={exportar}
          onAbrirExclusao={() => setConfirmandoExclusao(true)}
          onAbrirRolagens={abrirGaveta}
          regrasAtivasCount={contarRegrasOpcionaisAtivas(regrasEfetivas)}
          aoAbrirRegras={() => setPainelRegrasAberto(true)}
          modoReservaAlternativa={regrasEfetivas.exibirModoReservaAlternativa}
        />

        <div className="lg:hidden">
          <div role="tablist" aria-label="Seções da ficha" className="flex gap-4 overflow-x-auto border-b border-border pb-2">
            {ABAS.map((aba, indice) => {
              const selecionada = abaAtiva === aba.id;
              return (
                <button
                  key={aba.id}
                  ref={(elemento) => { botoesAbaRef.current[indice] = elemento; }}
                  type="button"
                  role="tab"
                  id={`${idBase}-aba-${aba.id}`}
                  aria-selected={selecionada}
                  aria-controls={`${idBase}-painel-${aba.id}`}
                  tabIndex={selecionada ? 0 : -1}
                  onClick={() => setAbaAtiva(aba.id)}
                  onKeyDown={(evento) => navegarAbas(evento, indice)}
                  className={cn("tab-link min-h-11 shrink-0 whitespace-nowrap px-1 text-sm", selecionada && "tab-ativa text-accent")}
                >
                  <aba.Icone aria-hidden="true" className="mr-1 inline h-4 w-4" />
                  {aba.rotulo}
                </button>
              );
            })}
          </div>
          <div role="tabpanel" id={`${idBase}-painel-${abaAtiva}`} aria-labelledby={`${idBase}-aba-${abaAtiva}`} tabIndex={0} className="anim-entrada min-w-0 pt-4">
            {abaAtiva === "atributos" ? <PainelAtributosProgressao ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} resumoDerivados={derivados} /> : null}
            {abaAtiva === "pericias" ? <AbaPericias ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} /> : null}
            {abaAtiva === "combate" ? <AbaCombate ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} /> : null}
            {abaAtiva === "habilidades" ? <AbaHabilidades ficha={fichaExibida} onAtualizar={atualizarFicha} /> : null}
            {abaAtiva === "rituais" ? <AbaRituais ficha={fichaExibida} onAtualizar={atualizarFicha} resumoDerivados={derivados} /> : null}
            {abaAtiva === "inventario" ? <AbaInventario ficha={fichaExibida} onAtualizar={atualizarFicha} resumoDerivados={derivados} regrasOpcionais={regrasEfetivas} /> : null}
            {abaAtiva === "notas" ? <AbaNotasCondicoes ficha={ficha} onAtualizar={atualizarFicha} /> : null}
          </div>
        </div>

        <div className="hidden items-start gap-4 lg:grid lg:grid-cols-[minmax(300px,340px)_minmax(340px,1fr)_minmax(320px,1.05fr)] xl:gap-5">
          <aside className="min-w-0 space-y-4">
            <PainelAtributosProgressao ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} resumoDerivados={derivados} />
          </aside>
          <section className="min-w-0" aria-label="Perícias sempre visíveis">
            <AbaPericias ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} />
          </section>
          <section className="min-w-0">
            <div role="tablist" aria-label="Ações da ficha" className="flex gap-4 overflow-x-auto border-b border-border pb-2">
              {ABAS.filter((aba) => aba.id !== "atributos" && aba.id !== "pericias").map((aba) => {
                const indice = ABAS.indexOf(aba);
                const selecionada = abaAtiva === aba.id;
                return (
                  <button
                    key={aba.id}
                    ref={(elemento) => { botoesAbaRef.current[indice] = elemento; }}
                    type="button"
                    role="tab"
                    id={`${idBase}-desktop-aba-${aba.id}`}
                    aria-selected={selecionada}
                    aria-controls={`${idBase}-desktop-painel-${aba.id}`}
                    tabIndex={selecionada ? 0 : -1}
                    onClick={() => setAbaAtiva(aba.id)}
                    onKeyDown={(evento) => navegarAbas(evento, indice)}
                    className={cn("tab-link min-h-11 shrink-0 whitespace-nowrap px-1 text-sm", selecionada && "tab-ativa text-accent")}
                  >
                    <aba.Icone aria-hidden="true" className="mr-1 inline h-4 w-4" />
                    {aba.rotulo}
                  </button>
                );
              })}
            </div>
            <div role="tabpanel" id={`${idBase}-desktop-painel-${abaAtiva}`} aria-labelledby={`${idBase}-desktop-aba-${abaAtiva}`} tabIndex={0} className="anim-entrada min-w-0 pt-4">
              {abaAtiva === "combate" ? <AbaCombate ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} /> : null}
              {abaAtiva === "habilidades" ? <AbaHabilidades ficha={fichaExibida} onAtualizar={atualizarFicha} /> : null}
              {abaAtiva === "rituais" ? <AbaRituais ficha={fichaExibida} onAtualizar={atualizarFicha} resumoDerivados={derivados} /> : null}
              {abaAtiva === "inventario" ? <AbaInventario ficha={fichaExibida} onAtualizar={atualizarFicha} resumoDerivados={derivados} regrasOpcionais={regrasEfetivas} /> : null}
              {abaAtiva === "notas" ? <AbaNotasCondicoes ficha={ficha} onAtualizar={atualizarFicha} /> : null}
            </div>
          </section>
        </div>
      </div>

      <PainelRegrasOpcionais
        aberto={painelRegrasAberto}
        modo="ficha"
        fichaId={id}
        globais={regrasGlobais}
        overrideFicha={overrideRegrasFicha}
        aoFechar={() => setPainelRegrasAberto(false)}
        aoAplicar={(globais, override) => {
          const efetivas = resolverRegrasOpcionaisEfetivas(globais, override);
          setRegrasGlobais(globais);
          setOverrideRegrasFicha(override);
          setRegrasEfetivas(efetivas);
        }}
      />

      <RollDrawer agenteId={ficha.id} />

      <ModalConfirmacao
        idBase={`${idBase}-excluir-ficha`}
        aberto={confirmandoExclusao}
        titulo="Excluir esta ficha"
        descricao={`A ficha "${ficha.nome}" será removida deste dispositivo. Esta ação não pode ser desfeita — exporte o JSON antes se quiser guardar uma cópia.`}
        rotuloConfirmar="Excluir ficha"
        rotuloCancelar="Manter ficha"
        varianteConfirmar="perigo"
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setConfirmandoExclusao(false)}
      >
        Dica: o botão <strong className="text-foreground">Exportar JSON</strong> no cabeçalho baixa
        uma cópia completa antes da exclusão.
      </ModalConfirmacao>
    </div>
    <FichaImpressao ficha={ficha} />
    </>
  );
}
