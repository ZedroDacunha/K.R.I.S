"use client";

/**
 * Wizard de criação de agente — 7 telas, 4 marcos.
 *
 * Orquestra apenas: guarda o rascunho, valida cada tela com as funções do
 * motor (`validarCriacaoAtributos`, `validarEtapa*`), monta a `Ficha`
 * (`montarFicha`), recalcula com `recalcularFicha`, valida com `fichaSchema` e
 * grava no IndexedDB via `salvarFicha`. Nenhuma fórmula vive aqui.
 *
 * Uma tela por vez, com `key={etapaAtual}` + `.anim-entrada` na transição e
 * rolagem suave para o topo (respeitando `prefers-reduced-motion`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { AvisoEstado, cn } from "@/components/ui/controles";
import { EtapaAtributos } from "@/components/wizard/EtapaAtributos";
import { EtapaClasse } from "@/components/wizard/EtapaClasse";
import { EtapaIdentidade } from "@/components/wizard/EtapaIdentidade";
import { EtapaOrigem } from "@/components/wizard/EtapaOrigem";
import { EtapaPericiasClasse } from "@/components/wizard/EtapaPericiasClasse";
import { EtapaPericiasOrigem } from "@/components/wizard/EtapaPericiasOrigem";
import { EtapaRevisao } from "@/components/wizard/EtapaRevisao";
import { StepperWizard } from "@/components/wizard/StepperWizard";
import {
  criarRascunhoInicial,
  combinarValidacoes,
  montarFicha,
  reconciliarRascunho,
  validarCustoHabilidadeOrigem,
  validarEtapaClasse,
  validarEtapaIdentidade,
  validarEtapaOrigem,
  validarNomeOrigem,
  validarNex,
  validarPericiasOrigem,
} from "@/components/wizard/estadoWizard";
import type { RascunhoAgente, ValidacaoEtapa } from "@/components/wizard/estadoWizard";
import { ETAPAS_WIZARD, obterIndiceEtapa } from "@/components/wizard/tipos";
import type { EtapaWizardId } from "@/components/wizard/tipos";
import { descreverProblemasZod, salvarFicha } from "@/lib/db/fichas";
import { criarClienteSupabaseNavegador, supabaseEstaConfigurado } from "@/lib/supabase/client";
import { enviarFichaParaNuvem } from "@/lib/supabase/sincronizacao";
import { validarCriacaoAtributos } from "@/lib/regras/atributos";
import { recalcularFicha } from "@/lib/regras/motor";
import { fichaSchema } from "@/schemas/ficha";

/** Tempo máximo que o envio automático pode atrasar a ida para a ficha (ms). */
const ESPERA_MAXIMA_ENVIO_NUVEM = 6000;

/**
 * Envia a ficha recém-criada para `public.agentes` **depois** do salvamento
 * local, sem nunca bloqueá-lo nem desfazê-lo.
 *
 * Devolve `true` quando o envio ficou pendente (sem sessão, sem rede, RLS),
 * para a ficha aberta em seguida avisar que a sincronização acontecerá depois.
 * Sem Supabase configurado ou sem usuário autenticado o modo offline continua
 * intacto: nada é tentado e nada é exibido.
 */
async function enviarFichaRecemCriada(ficha: Parameters<typeof enviarFichaParaNuvem>[0]): Promise<boolean> {
  if (!supabaseEstaConfigurado()) return false;

  try {
    const supabase = criarClienteSupabaseNavegador();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return false;

    const envio = enviarFichaParaNuvem(ficha);
    const limite = new Promise<{ ok: false; erro: string }>((resolver) => {
      setTimeout(() => resolver({ ok: false, erro: "tempo esgotado" }), ESPERA_MAXIMA_ENVIO_NUVEM);
    });

    const resultado = await Promise.race([envio, limite]);
    return !resultado.ok;
  } catch {
    // Falha de rede/RLS: a ficha já está no Dexie e será enviada na próxima
    // sincronização automática de `/agentes`.
    return true;
  }
}

/** Valida uma tela usando exclusivamente as funções do motor. */
function validarEtapaWizard(id: EtapaWizardId, rascunho: RascunhoAgente): ValidacaoEtapa {
  switch (id) {
    case "atributos": {
      const resultado = validarCriacaoAtributos(rascunho.atributos);
      return { valido: resultado.valido, erros: resultado.erros };
    }
    case "origem":
      // Nome e custo da habilidade vivem nesta tela.
      return combinarValidacoes(
        validarNomeOrigem(rascunho),
        validarCustoHabilidadeOrigem(rascunho)
      );
    case "pericias-origem":
      // As perícias desta tela + o custo (o jogador pode ter voltado e mexido).
      return combinarValidacoes(
        validarPericiasOrigem(rascunho),
        validarCustoHabilidadeOrigem(rascunho)
      );
    case "classe":
      return validarNex(rascunho);
    case "pericias-classe":
      return validarEtapaClasse(rascunho);
    case "identidade":
      return validarEtapaIdentidade(rascunho);
    case "revisao":
    default:
      // Tela final (e id desconhecido): confere tudo — o stepper permite pular
      // direto para cá, e nada pode chegar em `montarFicha` sem validação.
      return combinarValidacoes(
        validarCriacaoAtributos(rascunho.atributos),
        validarEtapaOrigem(rascunho),
        validarNex(rascunho),
        validarEtapaClasse(rascunho),
        validarEtapaIdentidade(rascunho)
      );
  }
}

export default function PaginaNovoAgente() {
  const router = useRouter();

  const [etapaAtual, setEtapaAtual] = useState<EtapaWizardId>("atributos");
  const [rascunho, setRascunho] = useState<RascunhoAgente>(() => criarRascunhoInicial());
  const [mostrarPendencias, setMostrarPendencias] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState<string[]>([]);

  const atualizar = useCallback((parcial: Partial<RascunhoAgente>) => {
    setRascunho((anterior) => reconciliarRascunho({ ...anterior, ...parcial }));
    setErros([]);
  }, []);

  const irPara = useCallback((id: EtapaWizardId) => {
    setEtapaAtual(id);
    setMostrarPendencias(false);
    setErros([]);

    if (typeof window === "undefined") return;
    const reduzirMovimento =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduzirMovimento ? "auto" : "smooth" });
  }, []);

  const etapasConcluidas = useMemo(
    () =>
      ETAPAS_WIZARD.filter((etapa) => validarEtapaWizard(etapa.id, rascunho).valido).map(
        (etapa) => etapa.id
      ),
    [rascunho]
  );

  const indiceAtual = obterIndiceEtapa(etapaAtual);
  const ultimaEtapa = indiceAtual === ETAPAS_WIZARD.length - 1;
  const validacaoAtual = validarEtapaWizard(etapaAtual, rascunho);
  const pendencia = validacaoAtual.erros[0] ?? "Complete esta etapa para continuar.";

  const avancar = () => {
    if (!validacaoAtual.valido) {
      setMostrarPendencias(true);
      return;
    }
    const proxima = ETAPAS_WIZARD[indiceAtual + 1];
    if (proxima) irPara(proxima.id);
  };

  const voltar = () => {
    const anterior = ETAPAS_WIZARD[indiceAtual - 1];
    if (anterior) irPara(anterior.id);
  };

  const criarAgente = async () => {
    const validacaoFinal = validarEtapaWizard("revisao", rascunho);
    if (!validacaoFinal.valido) {
      setMostrarPendencias(true);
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

      // 1) Local primeiro: o Dexie é a fonte da verdade e nunca depende da nuvem.
      const salva = await salvarFicha(validada.data);

      // 2) Nuvem em seguida, quando há sessão — sem bloquear a criação.
      const pendenteNuvem = await enviarFichaRecemCriada(salva);

      router.push(
        pendenteNuvem ? `/agentes/${salva.id}?nuvem=pendente` : `/agentes/${salva.id}`
      );
    } catch (causa) {
      setErros([causa instanceof Error ? causa.message : String(causa)]);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 pb-24 md:py-10">
      <header className="mb-8 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Novo agente</p>
        <h1 className="font-[var(--font-titulo)] text-2xl font-bold tracking-tight text-foreground">
          Criar agente
        </h1>
        <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
          Tudo fica apenas neste navegador (IndexedDB). Origem, trilha e poderes são campos livres.
        </p>
      </header>

      <StepperWizard
        etapaAtual={etapaAtual}
        etapasConcluidas={etapasConcluidas}
        aoSelecionarMarco={(etapa) => irPara(etapa)}
      />

      <div key={etapaAtual} className="anim-entrada mt-10">
        {etapaAtual === "atributos" ? (
          <EtapaAtributos rascunho={rascunho} atualizar={atualizar} />
        ) : null}

        {etapaAtual === "origem" ? (
          <EtapaOrigem
            rascunho={rascunho}
            atualizar={atualizar}
            aoAvancar={() => irPara("pericias-origem")}
          />
        ) : null}

        {etapaAtual === "pericias-origem" ? (
          <EtapaPericiasOrigem rascunho={rascunho} atualizar={atualizar} />
        ) : null}

        {etapaAtual === "classe" ? (
          <EtapaClasse rascunho={rascunho} atualizar={atualizar} />
        ) : null}

        {etapaAtual === "pericias-classe" ? (
          <EtapaPericiasClasse
            rascunho={rascunho}
            atualizar={atualizar}
            onAjustarOrigem={() => irPara("pericias-origem")}
          />
        ) : null}

        {etapaAtual === "identidade" ? (
          <EtapaIdentidade rascunho={rascunho} atualizar={atualizar} />
        ) : null}

        {etapaAtual === "revisao" ? (
          <EtapaRevisao
            rascunho={rascunho}
            atualizar={atualizar}
            onEditar={irPara}
            onCriar={() => void criarAgente()}
            salvando={salvando}
            erros={erros}
          />
        ) : null}
      </div>

      {mostrarPendencias && !validacaoAtual.valido ? (
        <div className="mt-8">
          <AvisoEstado variante="alerta" titulo="Falta pouco">
            <ul className="list-disc space-y-1 pl-4">
              {validacaoAtual.erros.map((erro) => (
                <li key={erro}>{erro}</li>
              ))}
            </ul>
          </AvisoEstado>
        </div>
      ) : null}

      {erros.length > 0 && etapaAtual !== "revisao" ? (
        <div className="mt-8">
          <AvisoEstado variante="erro" titulo="Não foi possível criar a ficha">
            <ul className="list-disc space-y-1 pl-4">
              {erros.map((erro) => (
                <li key={erro}>{erro}</li>
              ))}
            </ul>
          </AvisoEstado>
        </div>
      ) : null}

      <footer className="mt-10 flex items-center justify-between gap-3 border-t border-border/50 pt-8">
        {indiceAtual === 0 ? (
          <Link
            href="/agentes"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Cancelar
          </Link>
        ) : (
          <button
            type="button"
            onClick={voltar}
            disabled={salvando}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Voltar
          </button>
        )}

        {ultimaEtapa ? (
          <p className="text-xs text-muted-foreground">
            Revise o resumo e confirme em <span className="text-foreground">Criar Agente</span>.
          </p>
        ) : (
          <button
            type="button"
            onClick={avancar}
            disabled={!validacaoAtual.valido}
            title={validacaoAtual.valido ? undefined : pendencia}
            className={cn(
              "btn-tatil inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            Próximo
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </footer>

      {!validacaoAtual.valido && !mostrarPendencias ? (
        <p className="mt-3 text-right text-[11px] leading-relaxed text-muted-foreground">
          {pendencia}
        </p>
      ) : null}
    </main>
  );
}
