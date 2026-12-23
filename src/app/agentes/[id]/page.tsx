"use client";

/**
 * Ficha interativa (`/agentes/[id]`).
 *
 * Carrega a ficha do IndexedDB pelo `id` (`fichaStore.carregarFicha`), aplica
 * autosave com debounce de 500 ms e monta as abas da Fase 1:
 * Perícias, Combate, Habilidades, Rituais, Inventário e Descrição.
 *
 * Regras deste arquivo:
 *  - nenhuma fórmula de regra: derivados vêm de `calcularResumoDerivados` e os
 *    máximos vitais de `calcularVitaisMaximos` (motor puro);
 *  - o estado em memória nunca é descartado por falha de validação/gravação —
 *    o erro aparece em PT-BR e o usuário pode salvar de novo;
 *  - salvamento, nuvem e ações secundárias vivem no menu `Opções`
 *    (`MenuOpcoesFicha`), então o topo da ficha fica limpo;
 *  - auto-envio na nuvem é preferência do usuário: padrão **ligado** quando o
 *    Supabase está configurado e há sessão, sempre respeitando um "false"
 *    salvo; o envio só é agendado depois de uma edição real (nunca ao abrir) e
 *    jamais reverte/atrapalha o salvamento local no IndexedDB;
 *  - link direto em um navegador novo: se a ficha não existe no Dexie e há
 *    sessão, ela é buscada em `public.agentes` (`buscarFichaNaNuvem`) e gravada
 *    localmente preservando o `atualizadoEm` remoto, antes de mostrar
 *    "Ficha não encontrada";
 *  - `?nuvem=pendente` (vindo do Wizard, quando o envio automático falhou)
 *    vira um aviso discreto com botão para tentar de novo;
 *  - layout responsivo em três degraus, sem sobreposição horizontal:
 *    `< lg` uma coluna com abas; `lg` duas colunas (atributos + abas com
 *    perícias); `xl`/`2xl` três colunas (atributos, perícias e abas);
 *  - abas acessíveis (`role="tablist"`/`tab`/`tabpanel`, setas do teclado),
 *    cada faixa com a sua própria lista de refs;
 *  - apenas tokens CSS, sem radix/shadcn.
 *
 * A impressão (`FichaImpressao`) fica fora do bloco `print:hidden`, então o
 * fluxo vertical branco continua intacto.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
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
import { MenuOpcoesFicha } from "@/components/ficha/MenuOpcoesFicha";
import type { StatusNuvem, StatusSalvamento } from "@/components/ficha/MenuOpcoesFicha";
import { PainelAtributosProgressao } from "@/components/ficha/PainelAtributosProgressao";
import { RollDrawer } from "@/components/roll/RollDrawer";
import { AvisoEstado, Cartao, cn } from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { baixarFichaJson } from "@/lib/db/exportar";
import { excluirFicha, gravarFichaDaNuvem } from "@/lib/db/fichas";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import {
  contarRegrasOpcionaisAtivas,
  REGRAS_OPCIONAIS_PADRAO,
  resolverRegrasOpcionaisEfetivas,
} from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";
import { carregarRegrasEfetivasFicha } from "@/lib/config/regrasOpcionaisStorage";
import { notificarRolagemPortraitLocal } from "@/lib/portrait/config";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { buscarFichaNaNuvem, enviarFichaParaNuvem } from "@/lib/supabase/sincronizacao";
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
  { id: "notas", rotulo: "Descrição", Icone: StickyNote },
] as const;

type IdAba = (typeof ABAS)[number]["id"];

/** Abas usadas nas faixas do desktop (sem `Atributos`, que tem painel fixo). */
const ABAS_PAINEL: readonly IdAba[] = ABAS.filter((aba) => aba.id !== "atributos").map(
  (aba) => aba.id
);

/** Faixa do mobile: todas as abas, inclusive Atributos. */
const ABAS_MOBILE: readonly IdAba[] = ABAS.map((aba) => aba.id);

/** Faixa `lg` (2 colunas): inclui Perícias no painel de abas. */
const ABAS_LG: readonly IdAba[] = ABAS_PAINEL;

/** Faixa `xl` (3 colunas): Perícias tem coluna própria. */
const ABAS_XL: readonly IdAba[] = ABAS_PAINEL.filter((id) => id !== "pericias");

/** Espera do autosave (ms). */
const ESPERA_AUTOSAVE = 500;

/** Espera do envio automático para a nuvem depois da gravação local (ms). */
const ESPERA_AUTOSYNC = 1500;

/** Chave da preferência de auto-envio por ficha. */
function chaveAutoSync(idFicha: string): string {
  return `kris:auto-sync:${idFicha}`;
}

/** Ficha interativa completa. */
export default function PaginaAgentePorId() {
  const parametros = useParams<{ id: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const router = useRouter();

  const idBase = useId();
  const refsMobile = useRef<Array<HTMLButtonElement | null>>([]);
  const refsLg = useRef<Array<HTMLButtonElement | null>>([]);
  const refsXl = useRef<Array<HTMLButtonElement | null>>([]);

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
  const [identidadeAberta, setIdentidadeAberta] = useState(false);
  const [regrasGlobais, setRegrasGlobais] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });
  const [overrideRegrasFicha, setOverrideRegrasFicha] = useState<RegrasOpcionais | null>(null);
  const [regrasEfetivas, setRegrasEfetivas] = useState<RegrasOpcionais>({ ...REGRAS_OPCIONAIS_PADRAO });

  // Nuvem: sessão, preferência de auto-envio e último resultado do envio.
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [statusNuvem, setStatusNuvem] = useState<StatusNuvem>("oculto");
  const [erroNuvem, setErroNuvem] = useState<string | null>(null);
  const [autoEnviarNuvem, setAutoEnviarNuvem] = useState(false);
  const [avisoNuvemPendente, setAvisoNuvemPendente] = useState(false);

  const houveEdicaoRef = useRef(false);
  const fichaAtualRef = useRef(ficha);
  fichaAtualRef.current = ficha;

  useEffect(() => {
    const carregadas = carregarRegrasEfetivasFicha(id);
    setRegrasGlobais(carregadas.globais);
    setOverrideRegrasFicha(carregadas.overrideFicha);
    setRegrasEfetivas(carregadas.efetivas);
  }, [id]);

  // Carrega a ficha do banco local; se não existir aqui, tenta a nuvem.
  useEffect(() => {
    let ativo = true;
    setSituacao("carregando");

    void (async () => {
      const local = await carregarFicha(id);
      if (!ativo) return;
      if (local) {
        setSituacao("pronta");
        return;
      }

      // Navegador novo, link direto: a ficha pode estar só em public.agentes.
      if (supabaseEstaConfigurado()) {
        try {
          const remota = await buscarFichaNaNuvem(id);
          if (!ativo) return;

          if (remota.ok && remota.dados) {
            await gravarFichaDaNuvem(remota.dados);
            const recarregada = await carregarFicha(id);
            if (!ativo) return;
            if (recarregada) {
              setSituacao("pronta");
              return;
            }
          }
        } catch {
          // Sem rede/RLS: a tela de "não encontrada" abaixo já explica o caso.
        }
      }

      if (ativo) setSituacao("ausente");
    })();

    return () => {
      ativo = false;
    };
  }, [id, carregarFicha]);

  // Aviso de envio pendente vindo do Wizard (`/agentes/novo`).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const parametros = new URLSearchParams(window.location.search);
    setAvisoNuvemPendente(parametros.get("nuvem") === "pendente");
  }, [id]);

  // Autosave com debounce: qualquer alteração pendente grava sozinha.
  useEffect(() => {
    if (!ficha || salva) return;
    const temporizador = setTimeout(() => {
      void salvarFichaAtual();
    }, ESPERA_AUTOSAVE);

    return () => clearTimeout(temporizador);
  }, [ficha, salva, salvarFichaAtual]);

  // Sessão + preferência de auto-envio (padrão ligado quando há sessão).
  useEffect(() => {
    setUsuarioId(null);
    setStatusNuvem("oculto");
    setErroNuvem(null);
    setAutoEnviarNuvem(false);
    houveEdicaoRef.current = false;

    if (!supabaseEstaConfigurado()) return;

    let ativo = true;
    void criarClienteSupabaseNavegador()
      .auth.getUser()
      .then(({ data, error }) => {
        if (!ativo) return;
        const autenticado = !error && Boolean(data.user);
        if (!autenticado || !data.user) {
          setStatusNuvem("oculto");
          return;
        }
        setUsuarioId(data.user.id);
        setStatusNuvem("pronto");

        // Sem chave salva = padrão ligado; "false" explícito é respeitado.
        let preferencia = true;
        try {
          const salvo = window.localStorage.getItem(chaveAutoSync(id));
          if (salvo !== null) preferencia = salvo !== "false";
        } catch {
          /* localStorage indisponível: mantém o padrão desta sessão. */
        }
        setAutoEnviarNuvem(preferencia);
      })
      .catch(() => {
        if (!ativo) return;
        setUsuarioId(null);
        setStatusNuvem("oculto");
      });

    return () => {
      ativo = false;
    };
  }, [id]);

  // Marca que existiu edição real do usuário (o envio nunca parte da abertura).
  useEffect(() => {
    if (!salva) houveEdicaoRef.current = true;
  }, [salva]);

  /** Envia a ficha atual para a nuvem sem nunca mexer no estado local. */
  const enviarParaNuvem = useCallback(async (): Promise<{ ok: boolean; erro?: string }> => {
    const atual = fichaAtualRef.current;
    if (!atual) return { ok: false, erro: "Nenhuma ficha aberta para enviar." };
    if (!usuarioId) return { ok: false, erro: "Entre na sua conta para enviar para a nuvem." };

    setStatusNuvem("enviando");
    setErroNuvem(null);

    try {
      const resultado = await enviarFichaParaNuvem(atual);
      if (resultado.ok) {
        houveEdicaoRef.current = false;
        setStatusNuvem("sincronizado");
        return { ok: true };
      }
      setStatusNuvem("erro");
      setErroNuvem(resultado.erro);
      return { ok: false, erro: resultado.erro };
    } catch (causa) {
      const mensagem =
        causa instanceof Error
          ? causa.message
          : "Não foi possível enviar a ficha para a nuvem.";
      setStatusNuvem("erro");
      setErroNuvem(mensagem);
      return { ok: false, erro: mensagem };
    }
  }, [usuarioId]);

  // Auto-envio: só depois de uma edição real e da gravação local concluir.
  useEffect(() => {
    if (!usuarioId || !autoEnviarNuvem) return;
    if (!salva || salvando) return;
    if (!houveEdicaoRef.current) return;

    const temporizador = window.setTimeout(() => {
      void enviarParaNuvem();
    }, ESPERA_AUTOSYNC);

    return () => window.clearTimeout(temporizador);
  }, [salva, salvando, autoEnviarNuvem, usuarioId, ficha, enviarParaNuvem]);

  const alternarAutoEnviar = useCallback(
    (ativado: boolean) => {
      setAutoEnviarNuvem(ativado);
      try {
        window.localStorage.setItem(chaveAutoSync(id), ativado ? "true" : "false");
      } catch {
        /* Preferência permanece apenas nesta sessão. */
      }
      if (!ativado) setStatusNuvem("pronto");
    },
    [id]
  );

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
      origemId: fichaExibida.progressao.origemId,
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

  /** Navegação por teclado dentro de uma faixa de abas. */
  const navegarAbas = (
    evento: React.KeyboardEvent<HTMLButtonElement>,
    indice: number,
    lista: readonly IdAba[],
    refs: RefObject<Array<HTMLButtonElement | null>>
  ) => {
    const total = lista.length;
    let destino: number | null = null;

    if (evento.key === "ArrowRight") destino = (indice + 1) % total;
    if (evento.key === "ArrowLeft") destino = (indice - 1 + total) % total;
    if (evento.key === "Home") destino = 0;
    if (evento.key === "End") destino = total - 1;
    if (destino === null) return;

    evento.preventDefault();
    setAbaAtiva(lista[destino]);
    refs.current?.[destino]?.focus();
  };

  /** Conteúdo do painel da aba pedida (reaproveitado pelas três faixas). */
  const renderizarPainel = (aba: IdAba) => {
    if (!ficha || !fichaExibida || !derivados) return null;

    if (aba === "atributos") {
      return (
        <PainelAtributosProgressao
          ficha={fichaExibida}
          onAtualizar={atualizarFicha}
          regrasOpcionais={regrasEfetivas}
          resumoDerivados={derivados}
        />
      );
    }
    if (aba === "pericias") {
      return <AbaPericias ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} />;
    }
    if (aba === "combate") {
      return <AbaCombate ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} />;
    }
    if (aba === "habilidades") {
      return <AbaHabilidades ficha={fichaExibida} onAtualizar={atualizarFicha} />;
    }
    if (aba === "rituais") {
      return <AbaRituais ficha={fichaExibida} onAtualizar={atualizarFicha} resumoDerivados={derivados} />;
    }
    if (aba === "inventario") {
      return (
        <AbaInventario
          ficha={fichaExibida}
          onAtualizar={atualizarFicha}
          resumoDerivados={derivados}
          regrasOpcionais={regrasEfetivas}
        />
      );
    }
    return <AbaNotasCondicoes ficha={ficha} onAtualizar={atualizarFicha} />;
  };

  /** Faixa de abas; cada chamada tem o seu próprio conjunto de refs. */
  const renderizarAbas = (
    lista: readonly IdAba[],
    sufixo: string,
    refs: RefObject<Array<HTMLButtonElement | null>>,
    compacta: boolean
  ) => (
    <div
      role="tablist"
      aria-label={compacta ? "Ações da ficha" : "Seções da ficha"}
      className={cn(
        "flex min-w-0 gap-1 border-b border-border",
        compacta ? "flex-wrap items-center pb-1" : "gap-3 overflow-x-auto pb-2"
      )}
    >
      {lista.map((idAba, indice) => {
        const aba = ABAS.find((item) => item.id === idAba);
        if (!aba) return null;
        const selecionada = abaAtiva === idAba;

        return (
          <button
            key={idAba}
            ref={(elemento) => {
              refs.current![indice] = elemento;
            }}
            type="button"
            role="tab"
            id={`${idBase}-${sufixo}-aba-${idAba}`}
            aria-selected={selecionada}
            aria-controls={`${idBase}-${sufixo}-painel-${idAba}`}
            tabIndex={selecionada ? 0 : -1}
            onClick={() => setAbaAtiva(idAba)}
            onKeyDown={(evento) => navegarAbas(evento, indice, lista, refs)}
            className={cn(
              "tab-link shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              compacta ? "min-h-9 px-2 py-2 text-xs font-medium" : "min-h-11 px-1 text-sm",
              selecionada && "tab-ativa text-accent"
            )}
          >
            <aba.Icone
              aria-hidden="true"
              className={cn("mr-1 inline", compacta ? "hidden h-3.5 w-3.5 2xl:inline" : "h-4 w-4")}
            />
            {aba.rotulo}
          </button>
        );
      })}
    </div>
  );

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
        <Cartao titulo="Ficha não encontrada" descricao={`Nenhuma ficha com o id "${id}" neste navegador nem na sua conta.`}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ela pode ter sido excluída, o link pode pertencer a outra conta ou a sincronização
            ainda não chegou. Com sessão ativa, abrir{" "}
            <strong className="font-medium text-foreground">Agentes</strong> busca as fichas da
            nuvem automaticamente.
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
    <div className="print:hidden print:pb-0 mx-auto w-full max-w-[1600px] px-3 py-4 pb-24 sm:px-4 lg:pb-20 xl:px-6">
      {erroAcao ? (
        <div className="mb-3">
          <AvisoEstado variante="erro" titulo="Ação não concluída">
            {erroAcao}
          </AvisoEstado>
        </div>
      ) : null}

      {avisoNuvemPendente ? (
        <div className="mb-3">
          <AvisoEstado variante="alerta" titulo="Ficha salva neste navegador">
            O envio automático para a nuvem não foi concluído. A ficha está segura
            no IndexedDB local e será sincronizada quando a conexão (ou a sessão) voltar.
            {usuarioId ? (
              <span className="ml-1">
                <button
                  type="button"
                  onClick={() => {
                    setAvisoNuvemPendente(false);
                    void enviarParaNuvem();
                  }}
                  className="underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Tentar enviar agora
                </button>
              </span>
            ) : null}
          </AvisoEstado>
        </div>
      ) : null}

      <div className="space-y-4">
        <CabecalhoFicha
          ficha={fichaExibida}
          resumoDerivados={derivados}
          vitaisCalculados={vitaisCalculados}
          onAtualizar={atualizarFicha}
          identidadeAberta={identidadeAberta}
          aoAlternarIdentidade={() => setIdentidadeAberta((valor) => !valor)}
          modoReservaAlternativa={regrasEfetivas.exibirModoReservaAlternativa}
          menuOpcoes={
            <MenuOpcoesFicha
              ficha={fichaExibida}
              statusSalvamento={statusSalvamento}
              erroSalvamento={erro}
              nuvemDisponivel={Boolean(usuarioId)}
              usuarioId={usuarioId}
              statusNuvem={statusNuvem}
              erroNuvem={erroNuvem}
              autoEnviarNuvem={autoEnviarNuvem}
              onAlternarAutoEnviar={alternarAutoEnviar}
              onSalvarAgora={() => void salvarFichaAtual()}
              onEnviarNuvem={enviarParaNuvem}
              onEditarIdentidade={() => setIdentidadeAberta(true)}
              onAbrirRegras={() => setPainelRegrasAberto(true)}
              onExportarJson={exportar}
              onAbrirRolagens={abrirGaveta}
              onAbrirExclusao={() => setConfirmandoExclusao(true)}
              regrasAtivasCount={contarRegrasOpcionaisAtivas(regrasEfetivas)}
            />
          }
        />

        {/* Mobile e tablet: uma coluna com abas */}
        <div className="lg:hidden">
          {renderizarAbas(ABAS_MOBILE, "mob", refsMobile, false)}
          <div
            role="tabpanel"
            id={`${idBase}-mob-painel-${abaAtiva}`}
            aria-labelledby={`${idBase}-mob-aba-${abaAtiva}`}
            tabIndex={0}
            className="anim-entrada min-w-0 overflow-hidden pt-4"
          >
            {renderizarPainel(abaAtiva)}
          </div>
        </div>

        {/* lg (1024–1279): duas colunas amplas — atributos + abas com perícias */}
        <div className="hidden min-w-0 items-start gap-4 lg:grid lg:grid-cols-[310px_minmax(0,1fr)] xl:hidden">
          <aside className="min-w-0 overflow-hidden" aria-label="Atributos e progressão">
            <PainelAtributosProgressao
              ficha={fichaExibida}
              onAtualizar={atualizarFicha}
              regrasOpcionais={regrasEfetivas}
              resumoDerivados={derivados}
            />
          </aside>
          <section className="min-w-0 overflow-hidden" aria-label="Seções da ficha">
            {renderizarAbas(ABAS_LG, "lg", refsLg, false)}
            <div
              role="tabpanel"
              id={`${idBase}-lg-painel-${abaAtiva}`}
              aria-labelledby={`${idBase}-lg-aba-${abaAtiva}`}
              tabIndex={0}
              className="anim-entrada min-w-0 overflow-hidden pt-3"
            >
              {ABAS_LG.includes(abaAtiva) ? renderizarPainel(abaAtiva) : null}
            </div>
          </section>
        </div>

        {/* xl/2xl: três colunas — atributos, perícias e abas */}
        <div className="hidden min-w-0 items-start gap-4 xl:grid xl:grid-cols-[296px_minmax(480px,1fr)_minmax(340px,0.95fr)] 2xl:grid-cols-[320px_minmax(540px,1fr)_minmax(390px,1.05fr)]">
          <aside className="min-w-0 overflow-hidden" aria-label="Atributos e progressão">
            <PainelAtributosProgressao
              ficha={fichaExibida}
              onAtualizar={atualizarFicha}
              regrasOpcionais={regrasEfetivas}
              resumoDerivados={derivados}
            />
          </aside>
          <section className="min-w-0 overflow-hidden" aria-label="Perícias sempre visíveis">
            <AbaPericias ficha={fichaExibida} onAtualizar={atualizarFicha} regrasOpcionais={regrasEfetivas} />
          </section>
          <section className="min-w-0 overflow-hidden" aria-label="Ações da ficha">
            {renderizarAbas(ABAS_XL, "xl", refsXl, true)}
            <div
              role="tabpanel"
              id={`${idBase}-xl-painel-${abaAtiva}`}
              aria-labelledby={`${idBase}-xl-aba-${abaAtiva}`}
              tabIndex={0}
              className="anim-entrada min-w-0 overflow-hidden pt-3"
            >
              {ABAS_XL.includes(abaAtiva) ? renderizarPainel(abaAtiva) : null}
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
        descricao={`A ficha "${ficha.nome}" será removida deste dispositivo e da sua conta na nuvem. Esta ação não pode ser desfeita — exporte o JSON antes se quiser guardar uma cópia.`}
        rotuloConfirmar="Excluir ficha"
        rotuloCancelar="Manter ficha"
        varianteConfirmar="perigo"
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setConfirmandoExclusao(false)}
      >
        Dica: o botão <strong className="text-foreground">Exportar JSON</strong> em{" "}
        <strong className="text-foreground">Opções</strong> baixa uma cópia completa antes da
        exclusão.
      </ModalConfirmacao>
    </div>
    <FichaImpressao ficha={ficha} />
    </>
  );
}
