"use client";

/**
 * Gaveta lateral de rolagens (Roll Drawer).
 *
 * - Rolador rápido de expressões (`2d6+4`, `1d8-1`, `3d6+1d4+2`) com
 *   multiplicador crítico (`1x`…`4x`), usando `avaliarExpressao` — o crítico
 *   multiplica só os dados `N`, nunca os bônus fixos.
 * - Histórico da sessão (`rolagemStore`), com cada d20 rolado destacando o
 *   `mantido` e esmaecendo os `descartados`, a decomposição
 *   `mantido + grau + extras = total` e o detalhe termo a termo das expressões.
 * - "Rolar novamente" reexecuta o motor real (RNG criptográfico) a partir dos
 *   metadados salvos; "Limpar histórico" esvazia a sessão.
 *
 * Sem radix/shadcn: `role="dialog"`, `aria-modal={false}`, fecha com `Escape`,
 * gaveta sobreposta no mobile e painel lateral no desktop.
 * Apenas tokens CSS (`bg-card`, `border-border`, `text-accent`, `ring-ring`…).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useRef, useState } from "react";
import { Dices, RotateCcw, Trash2, X } from "lucide-react";

import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import { notificarRolagemPortraitLocal } from "@/lib/portrait/config";
import { LIMITE_HISTORICO_ROLAGENS, useRolagemStore } from "@/store/rolagemStore";
import type {
  RegistroRolagem,
  RegistroRolagemExpressao,
  RegistroRolagemTeste,
  TermoRoladoExpressao,
} from "@/store/rolagemStore";

const FORMATADOR_HORA = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
});

/** Hora curta da rolagem (a data inteira fica no `title`). */
function formatarHora(iso: string): string {
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? "—" : FORMATADOR_HORA.format(data);
}

const OPCOES_MULTIPLICADOR = [
  { valor: "1", rotulo: "1x Normal" },
  { valor: "2", rotulo: "2x Crítico" },
  { valor: "3", rotulo: "3x Crítico" },
  { valor: "4", rotulo: "4x Crítico" },
] as const;

export interface PropsRollDrawer {
  className?: string;
  agenteId?: string;
}

/** Botão flutuante + gaveta com rolador rápido e histórico da sessão. */
export function RollDrawer({ className, agenteId }: PropsRollDrawer) {
  const idBase = useId();
  const idPainel = `${idBase}-painel`;
  const idTitulo = `${idBase}-titulo`;

  const aberto = useRolagemStore((estado) => estado.aberto);
  const historico = useRolagemStore((estado) => estado.historico);
  const abrirGaveta = useRolagemStore((estado) => estado.abrirGaveta);
  const fecharGaveta = useRolagemStore((estado) => estado.fecharGaveta);
  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);
  const repetirRolagem = useRolagemStore((estado) => estado.repetirRolagem);
  const limparHistorico = useRolagemStore((estado) => estado.limparHistorico);

  const painelRef = useRef<HTMLDivElement | null>(null);
  const [saindo, setSaindo] = useState(false);
  const temporizadorFechamentoRef = useRef<number | null>(null);

  const fecharComAnimacao = () => {
    if (temporizadorFechamentoRef.current) window.clearTimeout(temporizadorFechamentoRef.current);
    setSaindo(true);
    temporizadorFechamentoRef.current = window.setTimeout(() => {
      fecharGaveta();
      setSaindo(false);
      temporizadorFechamentoRef.current = null;
    }, 240);
  };

  const notificarPortrait = (registro: RegistroRolagem) => {
    if (!agenteId) return;
    const rolados = registro.tipo === "teste"
      ? registro.rolados
      : registro.termos.flatMap((termo) => termo.rolados);
    notificarRolagemPortraitLocal(agenteId, {
      id: registro.id,
      titulo: registro.titulo,
      notacao: registro.tipo === "teste" ? registro.notacao : registro.expressaoAvaliada,
      total: registro.total,
      rolados,
      mantido: registro.tipo === "teste" ? registro.mantido : undefined,
      criadoEm: registro.criadoEm,
    });
  };

  const [expressao, setExpressao] = useState("");
  const [titulo, setTitulo] = useState("");
  const [multiplicador, setMultiplicador] = useState("1");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (aberto) setSaindo(false);
  }, [aberto]);

  useEffect(() => () => {
    if (temporizadorFechamentoRef.current) window.clearTimeout(temporizadorFechamentoRef.current);
  }, []);

  // Fecha com Escape e devolve o foco ao fechar.
  useEffect(() => {
    if (!aberto || typeof document === "undefined") return;

    const elementoAnterior = document.activeElement as HTMLElement | null;
    painelRef.current?.focus();

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.preventDefault();
      fecharComAnimacao();
    };

    document.addEventListener("keydown", aoPressionarTecla);
    return () => {
      document.removeEventListener("keydown", aoPressionarTecla);
      elementoAnterior?.focus();
    };
  }, [aberto, fecharGaveta]);

  const rolarExpressao = () => {
    const alvo = expressao.trim();
    if (alvo.length === 0) {
      setErro('Informe uma expressão como "2d6+4" antes de rolar.');
      return;
    }

    try {
      const resultado = avaliarExpressao(alvo, {
        multiplicadorCritico: Number(multiplicador),
      });
      const termos: TermoRoladoExpressao[] = resultado.detalhes.map((detalhe) => ({
        rotulo: detalhe.rotulo,
        sinal: detalhe.sinal,
        rolados: [...detalhe.rolados],
        subtotal: detalhe.subtotal,
      }));
      const tituloFinal = titulo.trim().length > 0 ? titulo.trim() : `Rolagem ${alvo}`;

      const registro = registrarRolagem({
        tipo: "expressao",
        titulo: tituloFinal,
        expressaoOriginal: resultado.expressaoOriginal,
        expressaoAvaliada: resultado.expressaoAvaliada,
        multiplicadorCritico: Number(multiplicador),
        termos,
        total: resultado.total,
        parametrosRepeticao: {
          titulo: tituloFinal,
          expressao: alvo,
          multiplicadorCritico: Number(multiplicador),
        },
      });
      notificarPortrait(registro);
      setErro(null);
      setTitulo("");
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const repetir = (id: string) => {
    const resultado = repetirRolagem(id);
    if (resultado.ok) {
      const registro = useRolagemStore.getState().historico[0];
      if (registro) notificarPortrait(registro);
    }
    setErro(resultado.ok ? null : (resultado.erro ?? "Não foi possível repetir a rolagem."));
  };

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={abrirGaveta}
        aria-expanded={false}
        aria-controls={idPainel}
        className={cn(
          "fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full border border-border",
          "btn-tatil bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-lg",
          "transition-[background-color,border-color,color] duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)]",
          "hover:border-accent/50 hover:text-accent focus-visible:outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "focus-visible:ring-offset-background",
          className
        )}
      >
        <Dices aria-hidden="true" className="dado-icone h-4 w-4" />
        Rolagens
        {historico.length > 0 ? (
          <span
            aria-label={`${historico.length} rolagens na sessão`}
            className="inline-flex min-w-6 items-center justify-center rounded-full border border-accent/40 bg-accent/15 px-1.5 text-[11px] font-semibold tabular-nums text-accent"
          >
            {historico.length}
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <>
      {/* Overlay apenas no mobile (no desktop a página continua utilizável). */}
      <div
        aria-hidden="true"
        onClick={fecharComAnimacao}
        className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm transition-opacity duration-[var(--dur-drawer)] ease-[var(--ease-drawer)] motion-reduce:transition-none md:hidden"
      />

      <aside
        id={idPainel}
        ref={painelRef}
        role="dialog"
        aria-modal={false}
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-card",
          "shadow-2xl backdrop-blur-md transition-[transform,opacity] duration-[var(--dur-drawer)] ease-[var(--ease-drawer)]",
          "motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          saindo ? "translate-x-full opacity-0" : "translate-x-0 opacity-100",
          "sm:max-w-sm"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2 id={idTitulo} className="flex items-center gap-2 text-base font-semibold">
              <Dices aria-hidden="true" className="dado-icone h-4 w-4 text-accent" />
              Rolagens da sessão
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {historico.length} de {LIMITE_HISTORICO_ROLAGENS} entradas · nada é gravado no banco
            </p>
          </div>
          <Botao variante="fantasma" tamanho="sm" className="btn-tatil min-h-10 min-w-10" onClick={fecharComAnimacao} aria-label="Fechar rolagens">
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <section aria-labelledby={`${idBase}-rolador`} className="space-y-3">
            <h3
              id={`${idBase}-rolador`}
              className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Rolador rápido
            </h3>

            <CampoTexto
              id={`${idBase}-expressao`}
              rotulo="Expressão"
              placeholder="2d6+4"
              value={expressao}
              onChange={(evento) => setExpressao(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter") {
                  evento.preventDefault();
                  rolarExpressao();
                }
              }}
              dica="Aceita vários termos: 1d8-1, 3d6+1d4+2."
              autoComplete="off"
            />

            <CampoTexto
              id={`${idBase}-titulo`}
              rotulo="Título (opcional)"
              placeholder="Dano da arma"
              value={titulo}
              onChange={(evento) => setTitulo(evento.target.value)}
              autoComplete="off"
            />

            <SelectCampo
              id={`${idBase}-multiplicador`}
              rotulo="Multiplicador crítico"
              value={multiplicador}
              onChange={(evento) => setMultiplicador(evento.target.value)}
              opcoes={[...OPCOES_MULTIPLICADOR]}
              dica="Só a quantidade de dados é multiplicada; bônus fixos não."
            />

            <Botao larguraTotal onClick={rolarExpressao}>
              <Dices aria-hidden="true" className="h-4 w-4" />
              Rolar
            </Botao>

            {erro ? (
              <AvisoEstado variante="erro" titulo="Rolagem não realizada">
                {erro}
              </AvisoEstado>
            ) : null}
          </section>

          {historico[0] ? (
            <section aria-label="Último resultado" className={cn("anim-valor-pop rounded-2xl border border-accent/30 bg-background/80 p-4", historico[0].tipo === "teste" && (historico[0].mantido === 20 || historico[0].mantido === 1) && "sangue-faixa-brush sangue-furia-critico morte-faixa-lodo conhecimento-faixa-sigilo energia-faixa-glitch medo-faixa-censura medo-censura-critico") }>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Último resultado</p>
              <div className="mt-1 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs text-muted-foreground">{historico[0].titulo}</p>
                  <p className="font-[var(--font-titulo)] text-4xl font-bold tabular-nums tracking-tight">{historico[0].total}</p>
                </div>
                {historico[0].tipo === "teste" ? (
                  <span className={cn("font-[var(--font-mono)] text-2xl font-bold tabular-nums", historico[0].mantido === 20 ? "fx-d20-critico text-pericia-treinada" : historico[0].mantido === 1 ? "fx-d20-desastre text-vital-pv" : "text-accent")}>{historico[0].mantido}</span>
                ) : <Dices aria-hidden="true" className="dado-icone h-7 w-7 text-accent" />}
              </div>
            </section>
          ) : null}

          <section aria-labelledby={`${idBase}-historico`} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3
                id={`${idBase}-historico`}
                className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Histórico ({historico.length})
              </h3>
              <Botao
                variante="fantasma"
                tamanho="sm"
                onClick={limparHistorico}
                disabled={historico.length === 0}
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Limpar histórico
              </Botao>
            </div>

            {historico.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
                Nenhuma rolagem nesta sessão. Os testes das perícias e dos atributos aparecem
                aqui automaticamente.
              </p>
            ) : (
              <ol className="space-y-2" aria-label="Rolagens da sessão, mais recente primeiro">
                {historico.map((registro) => (
                  <li
                    key={registro.id}
                    className="card-interativo rounded-xl border border-border bg-background p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 text-xs font-semibold text-foreground">
                        {registro.titulo}
                      </p>
                      <time
                        dateTime={registro.criadoEm}
                        title={registro.criadoEm}
                        className="shrink-0 text-[10px] tabular-nums text-muted-foreground"
                      >
                        {formatarHora(registro.criadoEm)}
                      </time>
                    </div>

                    {registro.tipo === "teste" ? (
                      <DetalheTeste registro={registro} />
                    ) : (
                      <DetalheExpressao registro={registro} />
                    )}

                    <div className="mt-2 flex justify-end">
                      <Botao
                        variante="contorno"
                        tamanho="sm"
                        onClick={() => repetir(registro.id)}
                        aria-label={`Rolar novamente: ${registro.titulo}`}
                      >
                        <RotateCcw aria-hidden="true" className="h-3 w-3" />
                        Rolar novamente
                      </Botao>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </aside>
    </>
  );
}

// ---------------------------------------------------------------------------
// Detalhes do histórico
// ---------------------------------------------------------------------------

function DetalheTeste({ registro }: { registro: RegistroRolagemTeste }) {
  // Marca cada posição como mantida ou descartada, preservando as repetições.
  const descartadosRestantes = [...registro.descartados];
  const marcados = registro.rolados.map((valor) => {
    const indice = descartadosRestantes.indexOf(valor);
    const mantido = valor === registro.mantido && indice === -1;
    if (!mantido && indice >= 0) descartadosRestantes.splice(indice, 1);
    return { valor, mantido, chave: `${valor}-${indice}` };
  });

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variante="destaque">{registro.notacao}</Badge>
        <span className="text-[11px] text-muted-foreground">
          atributo {registro.atributoValor}
        </span>
      </div>

      <ul className="flex flex-wrap gap-1" aria-label="Dados rolados">
        {marcados.map((item) => (
          <li
            key={item.chave}
            className={cn(
              "inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-1.5 text-xs font-semibold tabular-nums",
              item.mantido
                ? "border-accent bg-accent/15 text-accent"
                : "border-border text-muted-foreground line-through opacity-60"
            )}
            aria-label={
              item.mantido ? `d20 = ${item.valor} (mantido)` : `d20 = ${item.valor} (descartado)`
            }
          >
            {item.valor}
          </li>
        ))}
      </ul>

      <p className="text-[11px] tabular-nums text-muted-foreground">
        mantido {registro.mantido} + grau {registro.bonusGrau} + extras {registro.bonusExtras} ={" "}
        <span className="text-sm font-semibold text-foreground">{registro.total}</span>
      </p>
    </div>
  );
}

function DetalheExpressao({ registro }: { registro: RegistroRolagemExpressao }) {
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variante="destaque">{registro.expressaoAvaliada}</Badge>
        {registro.multiplicadorCritico > 1 ? (
          <Badge variante="alerta">crítico {registro.multiplicadorCritico}x</Badge>
        ) : null}
        {registro.expressaoOriginal !== registro.expressaoAvaliada ? (
          <span className="text-[11px] text-muted-foreground">
            original {registro.expressaoOriginal}
          </span>
        ) : null}
      </div>

      <ul className="space-y-1" aria-label="Termos rolados">
        {registro.termos.map((termo, indice) => (
          <li
            key={`${termo.rotulo}-${indice}`}
            className="flex flex-wrap items-baseline gap-1.5 text-[11px] text-muted-foreground"
          >
            <span className="font-mono text-foreground">
              {termo.sinal === -1 ? "-" : "+"}
              {termo.rotulo}
            </span>
            <span className="tabular-nums">
              {termo.rolados.length > 0
                ? `[${termo.rolados.join(", ")}] = ${termo.subtotal}`
                : `fixo ${termo.subtotal}`}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-[11px] tabular-nums text-muted-foreground">
        total{" "}
        <span className="text-sm font-semibold text-foreground">{registro.total}</span>
      </p>
    </div>
  );
}
