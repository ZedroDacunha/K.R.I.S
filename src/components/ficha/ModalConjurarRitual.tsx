"use client";

/**
 * Modal de conjuração de ritual em três etapas.
 *
 * 1. Forma + pré-requisitos (componentes, mão livre, Marcado e limite de PE).
 * 2. Concentração (Vontade) quando a mesa declara condição ruim/terrível/dano.
 * 3. Custo do Paranormal (Ocultismo) e confirmação atômica de PE, Sanidade,
 *    Sanidade permanente e sustentação.
 *
 * Toda a matemática vem de `src/lib/regras/rituais.ts` e
 * `src/lib/regras/teste.ts`; o modal só coleta decisões e registra as rolagens
 * no histórico (`useRolagemStore`) com os formatos `"teste"` já existentes.
 *
 * Portal no `body`, fundo opaco (`bg-popover`), `z-[120]`, `print:hidden`,
 * Escape/clique no fundo e `modal-entrada` (respeita `prefers-reduced-motion`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dices, ShieldAlert, Sparkles, X } from "lucide-react";

import { usarModalFixo } from "@/components/ficha/modalFixo";
import {
  AvisoEstado,
  Badge,
  Botao,
  cn,
} from "@/components/ui/controles";
import {
  PERICIAS_RESISTENCIA,
  DURACOES_RITUAL,
  ELEMENTOS_RITUAL,
  EXECUCOES_RITUAL,
  FORMAS_RITUAL,
  rotuloElementoRitual,
} from "@/lib/dados/rituais";
import type { FormaRitual } from "@/lib/dados/rituais";
import type { GrauTreinamento } from "@/lib/dados/nex";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import type { ChavePericia } from "@/lib/dados/pericias";
import type { ResumoDerivados } from "@/lib/regras/motor";
import {
  avaliarCustoParanormal,
  calcularCustoConjuracao,
  calcularDtConcentracao,
  calcularDtCustoParanormal,
  circuloDoRitual,
  formasDisponiveisDoRitual,
  obterCirculoMaximoOcultista,
  obterRegrasSustentacao,
  rotuloFormaRitual,
  validarPreRequisitosConjuracao,
  type CustoConjuracao,
  type DtConcentracao,
  type ResultadoCustoParanormal,
} from "@/lib/regras/rituais";
import type { GeradorAleatorio } from "@/lib/regras/rng";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import { resolverImpactoDescarnar } from "@/lib/regras/condicoesContinuas";
import { calcularResultadoTeste } from "@/lib/regras/teste";
import type { ResultadoTesteCompleto } from "@/lib/regras/teste";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Ficha, Ritual } from "@/schemas/ficha";

/** Dados que o modal devolve para a ficha aplicar em uma única atualização. */
export interface SolicitacaoConjuracao {
  ritualId: string;
  forma: FormaRitual;
  custoTotalPe: number;
  /** PE atual já com o gasto (piso 0). */
  novoPe: number;
  /** Sanidade atual já com a perda do Custo do Paranormal (piso 0). */
  novaSanidadeAtual: number;
  /** Sanidade permanente total depois desta conjuração. */
  novaPerdaPermanente: number;
  /** `true` quando o ritual passa a ficar sustentado. */
  sustentar: boolean;
}

export interface PropsModalConjurarRitual {
  aberto: boolean;
  ritual: Ritual | null;
  ficha: Ficha;
  resumoDerivados: ResumoDerivados;
  onFechar: () => void;
  onConjurar: (solicitacao: SolicitacaoConjuracao) => void;
  /** RNG injetável para testes visuais; padrão criptográfico. */
  rng?: GeradorAleatorio;
}

interface DadosPericia {
  atributo: number;
  grau: GrauTreinamento;
  bonus: number;
  somenteTreinada: boolean;
  treinada: boolean;
}

function dadosPericia(ficha: Ficha, chave: ChavePericia): DadosPericia {
  const definicao = PERICIAS_POR_CHAVE[chave];
  const estado = ficha.pericias[chave];
  const grau = estado?.grau ?? "destreinado";
  const atributo = ficha.atributos[estado?.atributo ?? definicao.atributoPadrao];
  return {
    atributo,
    grau,
    bonus: estado?.bonus ?? 0,
    somenteTreinada: definicao.somenteTreinada,
    treinada: grau !== "destreinado",
  };
}

interface ResultadoRolagemModal {
  teste: ResultadoTesteCompleto;
  passou: boolean;
  aviso?: string;
}

export function ModalConjurarRitual({
  aberto,
  ritual,
  ficha,
  resumoDerivados,
  onFechar,
  onConjurar,
  rng,
}: PropsModalConjurarRitual) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado, fechar } = usarModalFixo({ aberto, onFechar, caixaRef });
  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);

  const [etapa, setEtapa] = useState<1 | 2 | 3>(1);
  const [forma, setForma] = useState<FormaRitual>("basica");
  const [temComponentes, setTemComponentes] = useState(true);
  const [maoLivre, setMaoLivre] = useState(true);
  const [ehMarcado, setEhMarcado] = useState(false);
  const [condicaoConcentracao, setCondicaoConcentracao] =
    useState<"nenhuma" | "ruim" | "terrivel" | "dano">("nenhuma");
  const [rolagemConcentracao, setRolagemConcentracao] =
    useState<ResultadoRolagemModal | null>(null);
  const [rolagemCusto, setRolagemCusto] = useState<ResultadoTesteCompleto | null>(null);
  const [rolagemDescarnar, setRolagemDescarnar] = useState<{
    total: number;
    expressao: string;
    divisao: string;
    impostaCondicao: boolean;
    expressaoContingente: string;
    bonusCorpoACorpo: string | null;
  } | null>(null);
  const [descarnarPassouResistencia, setDescarnarPassouResistencia] = useState(false);
  const [erroRolagem, setErroRolagem] = useState<string | null>(null);
  const [sustentar, setSustentar] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const circulo = ritual ? circuloDoRitual(ritual) : 1;
  const circuloMaximo = obterCirculoMaximoOcultista(ficha.progressao.nex);
  const formaDisponiveis = ritual ? formasDisponiveisDoRitual(ritual) : ["basica"];

  const custo: CustoConjuracao | null = useMemo(() => {
    if (!ritual) return null;
    try {
      return calcularCustoConjuracao({
        circulo,
        forma,
        discente: ritual.discente,
        verdadeira: ritual.verdadeira,
      });
    } catch {
      return null;
    }
  }, [ritual, circulo, forma]);

  const validacao = useMemo(() => {
    if (!ritual || !custo) return null;
    return validarPreRequisitosConjuracao({
      ritual,
      forma,
      custoTotalPe: custo.custoTotal,
      circuloMaximoDisponivel: circuloMaximo,
      limitePePorTurno: ficha.progressao.limitePePorTurno,
      afinidadeElemento: ficha.progressao.afinidadeElemento ?? null,
      temComponentes,
      maoLivre,
      ehMarcado,
    });
  }, [
    ritual,
    custo,
    forma,
    circuloMaximo,
    ficha.progressao.limitePePorTurno,
    ficha.progressao.afinidadeElemento,
    temComponentes,
    maoLivre,
    ehMarcado,
  ]);

  const dtConcentracao: DtConcentracao = useMemo(
    () => calcularDtConcentracao(custo?.custoTotal ?? 0, condicaoConcentracao),
    [custo?.custoTotal, condicaoConcentracao]
  );

  const custoParanormal: ResultadoCustoParanormal | null = useMemo(() => {
    if (!ritual || !custo) return null;
    return avaliarCustoParanormal({
      elemento: ritual.elemento,
      forma,
      custoTotalPe: custo.custoTotal,
      resultadoTeste: rolagemCusto?.total ?? null,
    });
  }, [ritual, custo, forma, rolagemCusto?.total]);

  const sustentacao = useMemo(
    () => obterRegrasSustentacao(ficha.rituais, ritual?.id ?? null),
    [ficha.rituais, ritual?.id]
  );

  // Reinicia o fluxo ao abrir/trocar de ritual.
  useEffect(() => {
    if (!aberto) return;
    setEtapa(1);
    setForma("basica");
    setTemComponentes(
      ritual?.exigeComponentes ?? (ritual ? ritual.elemento !== "medo" : true)
    );
    setMaoLivre(true);
    setEhMarcado(false);
    setCondicaoConcentracao("nenhuma");
    setRolagemConcentracao(null);
    setRolagemCusto(null);
    setErroRolagem(null);
    setSustentar(false);
    setConfirmando(false);
  }, [aberto, ritual]);

  // Trocar forma invalida testes já feitos para outra configuração de custo.
  useEffect(() => {
    setRolagemConcentracao(null);
    setRolagemCusto(null);
    setErroRolagem(null);
  }, [forma, condicaoConcentracao]);

  const peAtual = ficha.vitais.pe.atual;
  const sanidadeAtual = ficha.vitais.sanidade.atual;
  const perdaPermanenteAtual = ficha.vitais.sanidade.perdaPermanente;
  const custoTotal = custo?.custoTotal ?? 0;
  const peInsuficiente = custoTotal > peAtual;
  const concentracaoExigeTeste = dtConcentracao.exigeTeste;
  const concentracaoPerdida =
    dtConcentracao.perdeAutomaticamente ||
    (rolagemConcentracao !== null && !rolagemConcentracao.passou);
  const concentracaoPendente = concentracaoExigeTeste && rolagemConcentracao === null;
  const custoPendente =
    Boolean(ritual) &&
    ritual?.elemento !== "medo" &&
    custoParanormal?.exigeTeste === true &&
    rolagemCusto === null;
  const podeAvancarEtapa1 = Boolean(validacao?.valido) && !peInsuficiente;
  const podeAvancarEtapa2 = !concentracaoPendente && !concentracaoPerdida;
  const podeConfirmar =
    Boolean(validacao?.valido) &&
    !peInsuficiente &&
    podeAvancarEtapa2 &&
    !custoPendente &&
    !confirmando;

  const rolarTeste = (
    chave: ChavePericia,
    titulo: string
  ): ResultadoRolagemModal => {
    const dados = dadosPericia(ficha, chave);
    const teste = calcularResultadoTeste({
      chavePericia: chave,
      atributo: dados.atributo,
      grau: dados.grau,
      nex: ficha.progressao.nex,
      bonusExtras: dados.bonus,
      rng,
      // Se a perícia é somente treinada e a ficha ainda não a treinou, a mesa
      // precisa ver o aviso; não travamos a rolagem no meio do modal.
      permitirSomenteTreinadaSemTreino: true,
      somenteTreinada: dados.somenteTreinada,
    });

    registrarRolagem({
      tipo: "teste",
      titulo,
      notacao: teste.notacao,
      atributoValor: teste.atributo,
      rolados: teste.rolados,
      mantido: teste.mantido,
      descartados: teste.descartados,
      grau: teste.grau,
      bonusGrau: teste.bonusGrau,
      bonusExtras: teste.bonusExtras,
      total: teste.total,
      parametrosRepeticao: {
        titulo,
        atributo: teste.atributo,
        grau: teste.grau,
        nex: teste.nex,
        bonusExtras: teste.bonusExtras,
        somenteTreinada: teste.somenteTreinada,
        chavePericia: chave,
      },
    });

    return {
      teste,
      passou: false,
      aviso:
        dados.somenteTreinada && !dados.treinada
          ? `${PERICIAS_POR_CHAVE[chave].nome} é somente treinada; o grau Destreinado foi aceito para registrar a rolagem.`
          : undefined,
    };
  };

  const rolarConcentracao = () => {
    if (!ritual || !dtConcentracao.exigeTeste || dtConcentracao.dt === null) return;
    try {
      const resultado = rolarTeste("vontade", `Concentração — ${ritual.nome}`);
      const passou = resultado.teste.total >= dtConcentracao.dt;
      setRolagemConcentracao({ ...resultado, passou });
      setErroRolagem(null);
    } catch (causa) {
      setErroRolagem(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const rolarCustoParanormal = () => {
    if (!ritual) return;
    try {
      const resultado = rolarTeste("ocultismo", `Custo do Paranormal — ${ritual.nome}`);
      setRolagemCusto(resultado.teste);
      setErroRolagem(null);
    } catch (causa) {
      setErroRolagem(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const rolarDescarnar = () => {
    if (!ritual || ritual.id !== "descarnar") return;
    try {
      const expressaoBase =
        forma === "discente" ? "10d8" : forma === "verdadeira" ? "4d8" : "6d8";
      const avaliacao = avaliarExpressao(expressaoBase);
      const formaDescarnar =
        forma === "discente" ? "discente" : forma === "verdadeira" ? "verdadeira" : "basica";
      const impacto = resolverImpactoDescarnar({
        forma: formaDescarnar,
        totalDano: avaliacao.total,
        passouResistenciaInicial: descarnarPassouResistencia,
      });
      registrarRolagem({
        tipo: "expressao",
        titulo: `Descarnar (${formaDescarnar}) — ${ritual.nome}`,
        expressaoOriginal: avaliacao.expressaoOriginal,
        expressaoAvaliada: avaliacao.expressaoAvaliada,
        multiplicadorCritico: 1,
        termos: avaliacao.detalhes.map((detalhe) => ({
          rotulo: detalhe.rotulo,
          sinal: detalhe.sinal,
          rolados: [...detalhe.rolados],
          subtotal: detalhe.subtotal,
        })),
        total: impacto.danoAplicado,
        parametrosRepeticao: {
          titulo: `Descarnar (${formaDescarnar}) — ${ritual.nome}`,
          expressao: expressaoBase,
          multiplicadorCritico: 1,
        },
      });
      setRolagemDescarnar({
        total: impacto.danoAplicado,
        expressao: avaliacao.expressaoOriginal,
        divisao: `${impacto.divisao.corte} corte / ${impacto.divisao.sangue} Sangue`,
        impostaCondicao: impacto.aplicouCondicaoContinua,
        expressaoContingente: impacto.expressaoDanoContingente,
        bonusCorpoACorpo: impacto.bonusAtaqueCorpoACorpo,
      });
      setErroRolagem(null);
    } catch (causa) {
      setErroRolagem(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const confirmar = () => {
    if (!ritual || !custo || !custoParanormal || !podeConfirmar) return;
    setConfirmando(true);

    const perdaAtual = custoParanormal.perdaSanidadeAtual;
    const perdaPermanente = custoParanormal.perdaSanidadePermanente;

    onConjurar({
      ritualId: ritual.id,
      forma,
      custoTotalPe: custo.custoTotal,
      novoPe: Math.max(0, peAtual - custo.custoTotal),
      novaSanidadeAtual: Math.max(0, sanidadeAtual - perdaAtual),
      novaPerdaPermanente: perdaPermanenteAtual + perdaPermanente,
      sustentar: sustentar && sustentacao.podeSustentar,
    });
    fechar();
  };

  if (!montado || !aberto || !ritual || !custo || !validacao || !custoParanormal) {
    return null;
  }

  const definicaoElemento = ELEMENTOS_RITUAL.find((item) => item.chave === ritual.elemento);
  const nomeForma = rotuloFormaRitual(forma);
  const descricaoExecucao =
    EXECUCOES_RITUAL.find((item) => item.chave === ritual.execucao)?.rotulo ??
    "Execução não informada";
  const descricaoDuracao =
    DURACOES_RITUAL.find((item) => item.chave === ritual.duracaoTipo)?.rotulo ??
    "Duração não informada";
  const descricaoResistencia = ritual.periciaResistencia
    ? PERICIAS_RESISTENCIA.find((item) => item.chave === ritual.periciaResistencia)?.rotulo ??
      ritual.periciaResistencia
    : null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center print:hidden sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar conjuração"
        onClick={fechar}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        tabIndex={-1}
        className={cn(
          "modal-entrada relative flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-popover text-foreground shadow-2xl shadow-black/80 sm:rounded-2xl",
          "motion-reduce:animate-none"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p id={`${idBase}-titulo`} className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles aria-hidden="true" className="h-4 w-4 text-accent" />
              Conjurar: {ritual.nome}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {rotuloElementoRitual(ritual.elemento)} · {circulo}º círculo · {nomeForma} ·{" "}
              {custo.custoTotal} PE
            </p>
          </div>
          <Botao variante="fantasma" tamanho="sm" onClick={fechar} aria-label="Fechar">
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <ol className="flex gap-1 border-b border-border px-4 py-2 text-[10px] uppercase tracking-wide">
          {[1, 2, 3].map((numero) => (
            <li
              key={numero}
              aria-current={etapa === numero ? "step" : undefined}
              className={cn(
                "flex-1 rounded-md border px-2 py-1 text-center",
                etapa === numero
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-border text-muted-foreground"
              )}
            >
              {numero}. {numero === 1 ? "Forma" : numero === 2 ? "Concentração" : "Custo"}
            </li>
          ))}
        </ol>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {etapa === 1 ? (
            <>
              <section aria-label="Resumo do ritual" className="rounded-lg border border-border bg-background/45 p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variante="destaque">{custo.custoBase} PE base</Badge>
                  {custo.custoExtra > 0 ? (
                    <Badge variante="neutro">+{custo.custoExtra} PE da forma</Badge>
                  ) : null}
                  <Badge variante="neutro">{descricaoExecucao}</Badge>
                  <Badge variante="neutro">{descricaoDuracao}</Badge>
                  {descricaoResistencia ? (
                    <Badge variante="neutro">Resiste com {descricaoResistencia}</Badge>
                  ) : null}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  Limite da ficha: {ficha.progressao.limitePePorTurno} PE/turno · Círculo máximo no
                  NEX {ficha.progressao.nex}%: {circuloMaximo}º · DT de Rituais{" "}
                  {resumoDerivados.dtRitual}.
                </p>
              </section>

              <section aria-label="Forma de conjuração" className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Forma
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {FORMAS_RITUAL.map((item) => {
                    const disponivel = formaDisponiveis.includes(item.chave);
                    const ativa = forma === item.chave;
                    return (
                      <button
                        key={item.chave}
                        type="button"
                        disabled={!disponivel}
                        onClick={() => setForma(item.chave)}
                        aria-pressed={ativa}
                        className={cn(
                          "rounded-lg border p-2.5 text-left transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
                          ativa
                            ? "border-accent/60 bg-accent/10"
                            : "border-border bg-background/40 hover:border-accent/35"
                        )}
                      >
                        <span className="block text-xs font-semibold text-foreground">
                          {item.rotulo}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-snug text-muted-foreground">
                          {item.chave === "basica"
                            ? `${custo.custoBase} PE`
                            : `+${
                                item.chave === "discente"
                                  ? ritual.discente?.custoExtraPe ?? 0
                                  : ritual.verdadeira?.custoExtraPe ?? 0
                              } PE`}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {forma !== "basica" ? (
                  <p className="rounded-md border border-border bg-background/40 p-2 text-[11px] text-muted-foreground">
                    {forma === "discente" ? ritual.discente?.descricao : ritual.verdadeira?.descricao}
                  </p>
                ) : null}
              </section>

              <section aria-label="Pré-requisitos" className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Pré-requisitos
                </p>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                  <label className="flex items-start gap-2 rounded-md border border-border bg-background/40 p-2">
                    <input
                      type="checkbox"
                      checked={ritual.elemento === "medo" ? false : temComponentes}
                      disabled={ritual.elemento === "medo"}
                      onChange={(evento) => setTemComponentes(evento.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[hsl(var(--accent))]"
                    />
                    <span>
                      Componentes
                      <span className="block text-[10px] text-muted-foreground">
                        {definicaoElemento?.exigeComponentes
                          ? "Afinidade correspondente dispensa."
                          : "Elemento não usa componentes."}
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2 rounded-md border border-border bg-background/40 p-2">
                    <input
                      type="checkbox"
                      checked={maoLivre}
                      disabled={ritual.elemento === "medo"}
                      onChange={(evento) => setMaoLivre(evento.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[hsl(var(--accent))]"
                    />
                    <span>
                      Mão livre
                      <span className="block text-[10px] text-muted-foreground">
                        Medo não exige componentes.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2 rounded-md border border-border bg-background/40 p-2">
                    <input
                      type="checkbox"
                      checked={ehMarcado}
                      disabled={ritual.elemento !== "medo"}
                      onChange={(evento) => setEhMarcado(evento.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[hsl(var(--accent))]"
                    />
                    <span>
                      Marcado pelo Outro Lado
                      <span className="block text-[10px] text-muted-foreground">
                        Obrigatório apenas para Medo.
                      </span>
                    </span>
                  </label>
                </div>

                {validacao.avisos.length > 0 ? (
                  <AvisoEstado variante="info" titulo="Observações">
                    <ul className="list-disc space-y-1 pl-4">
                      {validacao.avisos.map((aviso) => (
                        <li key={aviso}>{aviso}</li>
                      ))}
                    </ul>
                  </AvisoEstado>
                ) : null}

                {validacao.erros.length > 0 ? (
                  <AvisoEstado variante="erro" titulo="Conjuração bloqueada">
                    <ul className="list-disc space-y-1 pl-4">
                      {validacao.erros.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </AvisoEstado>
                ) : null}

                {peInsuficiente ? (
                  <AvisoEstado variante="alerta" titulo="PE insuficiente">
                    O custo é {custo.custoTotal} PE e a ficha tem {peAtual} PE. Ajuste o PE ou use
                    uma forma mais barata.
                  </AvisoEstado>
                ) : null}
              </section>
            </>
          ) : null}

          {etapa === 2 ? (
            <>
              <section aria-label="Condição de concentração" className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Condição durante a conjuração
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["nenhuma", "ruim", "terrivel", "dano"] as const).map((condicao) => (
                    <button
                      key={condicao}
                      type="button"
                      onClick={() => setCondicaoConcentracao(condicao)}
                      aria-pressed={condicaoConcentracao === condicao}
                      className={cn(
                        "rounded-md border px-2 py-2 text-xs transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        condicaoConcentracao === condicao
                          ? "border-accent/60 bg-accent/10 text-foreground"
                          : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {condicao === "nenhuma"
                        ? "Sem pressão"
                        : condicao === "ruim"
                          ? "Ruim"
                          : condicao === "terrivel"
                            ? "Terrível"
                            : "Sofreu dano"}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">{dtConcentracao.descricao}</p>
              </section>

              {dtConcentracao.perdeAutomaticamente ? (
                <AvisoEstado variante="erro" titulo="Concentração perdida">
                  Sofrer dano durante a execução perde o ritual automaticamente. Nenhum PE é gasto.
                </AvisoEstado>
              ) : null}

              {dtConcentracao.exigeTeste ? (
                <section className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-foreground">
                      Teste de Vontade · <strong>DT {dtConcentracao.dt}</strong>
                    </p>
                    <Botao tamanho="sm" variante="contorno" onClick={rolarConcentracao}>
                      <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                      Rolar concentração
                    </Botao>
                  </div>
                  {rolagemConcentracao ? (
                    <div
                      className={cn(
                        "rounded-md border p-2 text-xs",
                        rolagemConcentracao.passou
                          ? "border-accent/40 bg-accent/10 text-accent"
                          : "border-vital-pv/40 bg-vital-pv/10 text-vital-pv"
                      )}
                    >
                      Total {rolagemConcentracao.teste.total} ({rolagemConcentracao.teste.notacao}:{" "}
                      {rolagemConcentracao.teste.rolados.join(", ")} +{" "}
                      {rolagemConcentracao.teste.bonusGrau +
                        rolagemConcentracao.teste.bonusExtras}
                      ).{" "}
                      {rolagemConcentracao.passou
                        ? "Concentração mantida."
                        : "Concentração perdida; nenhum PE é gasto."}
                      {rolagemConcentracao.aviso ? (
                        <span className="mt-1 block text-[10px] text-muted-foreground">
                          {rolagemConcentracao.aviso}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      A rolagem entra no histórico da sessão.
                    </p>
                  )}
                </section>
              ) : dtConcentracao.condicao === "nenhuma" ? (
                <AvisoEstado variante="sucesso" titulo="Sem teste">
                  Sem pressão: pode seguir para o Custo do Paranormal.
                </AvisoEstado>
              ) : null}

              {erroRolagem ? (
                <AvisoEstado variante="erro" titulo="Não foi possível rolar">
                  {erroRolagem}
                </AvisoEstado>
              ) : null}
            </>
          ) : null}

          {etapa === 3 ? (
            <>
              <section className="space-y-2" aria-label="Custo do Paranormal">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Custo do Paranormal
                </p>

                {ritual.elemento === "medo" ? (
                  <AvisoEstado variante="alerta" titulo="Ritual de Medo">
                    Sem teste: você perde <strong>{custoParanormal.perdaSanidadeAtual}</strong> de
                    Sanidade atual e{" "}
                    <strong>{custoParanormal.perdaSanidadePermanente}</strong> de Sanidade
                    permanente na forma {nomeForma.toLowerCase()}.
                  </AvisoEstado>
                ) : (
                  <div className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-foreground">
                        Teste de Ocultismo ·{" "}
                        <strong>DT {calcularDtCustoParanormal(custo.custoTotal)}</strong>
                      </p>
                      <Botao tamanho="sm" variante="contorno" onClick={rolarCustoParanormal}>
                        <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
                        Rolar Custo do Paranormal
                      </Botao>
                    </div>
                    {rolagemCusto ? (
                      <div
                        className={cn(
                          "rounded-md border p-2 text-xs",
                          custoParanormal.passou
                            ? "border-accent/40 bg-accent/10 text-accent"
                            : "border-vital-pv/40 bg-vital-pv/10 text-vital-pv"
                        )}
                      >
                        Total {rolagemCusto.total} ({rolagemCusto.notacao}:{" "}
                        {rolagemCusto.rolados.join(", ")}). {custoParanormal.explicacao}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        O teste é obrigatório antes de confirmar. A rolagem entra no histórico.
                      </p>
                    )}
                  </div>
                )}
              </section>

              {ritual.id === "descarnar" ? (
                <section
                  className="space-y-2 rounded-lg border border-border bg-background/40 p-3"
                  aria-label="Rolagem do dano do Descarnar"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Dano do Descarnar
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={descarnarPassouResistencia}
                        onChange={(evento) => setDescarnarPassouResistencia(evento.target.checked)}
                        className="h-4 w-4 accent-[hsl(var(--accent))]"
                      />
                      Resistência inicial (Fortitude parcial) passou
                    </label>
                    <Botao tamanho="sm" variante="contorno" onClick={rolarDescarnar}>
                      <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                      Rolar dano
                    </Botao>
                  </div>
                  {rolagemDescarnar ? (
                    <div
                      className={cn(
                        "rounded-md border p-2 text-xs",
                        rolagemDescarnar.impostaCondicao
                          ? "border-accent/40 bg-accent/10 text-accent"
                          : "border-border bg-background/40 text-foreground"
                      )}
                    >
                      <p>
                        {rolagemDescarnar.expressao}:{" "}
                        <strong>{rolagemDescarnar.total}</strong> de dano (
                        {rolagemDescarnar.divisao})
                      </p>
                      {rolagemDescarnar.impostaCondicao ? (
                        <p className="mt-1">
                          Condição contínua Hemorragia imposta:{" "}
                          {rolagemDescarnar.expressaoContingente} de Sangue por turno.
                        </p>
                      ) : (
                        <p className="mt-1 text-muted-foreground">
                          Resistência passou: condição contínua não imposta.
                        </p>
                      )}
                      {rolagemDescarnar.bonusCorpoACorpo ? (
                        <p className="mt-1 text-muted-foreground">
                          Modo sustentado: ataques corpo a corpo recebem +
                          {rolagemDescarnar.bonusCorpoACorpo} de Sangue e aplicam a condição
                          contínua nos acertos.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Role o dano para registrar a rolagem no histórico da sessão.
                    </p>
                  )}
                </section>
              ) : null}

              <section className="space-y-2" aria-label="Confirmação">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Confirmação atômica
                </p>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md border border-border bg-background/40 p-2">
                    <dt className="text-[10px] uppercase text-muted-foreground">PE</dt>
                    <dd className="font-[var(--font-mono)] text-foreground">
                      {peAtual} → {Math.max(0, peAtual - custo.custoTotal)}
                    </dd>
                  </div>
                  <div className="rounded-md border border-border bg-background/40 p-2">
                    <dt className="text-[10px] uppercase text-muted-foreground">Sanidade</dt>
                    <dd className="font-[var(--font-mono)] text-foreground">
                      {sanidadeAtual} → {Math.max(0, sanidadeAtual - custoParanormal.perdaSanidadeAtual)}
                    </dd>
                  </div>
                  <div className="rounded-md border border-border bg-background/40 p-2">
                    <dt className="text-[10px] uppercase text-muted-foreground">
                      Perda permanente
                    </dt>
                    <dd className="font-[var(--font-mono)] text-foreground">
                      {perdaPermanenteAtual} →{" "}
                      {perdaPermanenteAtual + custoParanormal.perdaSanidadePermanente}
                    </dd>
                  </div>
                  <div className="rounded-md border border-border bg-background/40 p-2">
                    <dt className="text-[10px] uppercase text-muted-foreground">Sustentação</dt>
                    <dd className="text-foreground">
                      {ritual.duracaoTipo === "sustentada"
                        ? sustentar
                          ? "Ativa (1 PE/turno)"
                          : "Não sustentar"
                        : "Não se aplica"}
                    </dd>
                  </div>
                </dl>

                {ritual.duracaoTipo === "sustentada" ? (
                  <label className="flex items-start gap-2 rounded-md border border-border bg-background/40 p-2 text-xs">
                    <input
                      type="checkbox"
                      checked={sustentar}
                      disabled={!sustentacao.podeSustentar}
                      onChange={(evento) => setSustentar(evento.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[hsl(var(--accent))]"
                    />
                    <span>
                      Manter sustentado (-1 PE por turno)
                      <span className="block text-[10px] text-muted-foreground">
                        {sustentacao.podeSustentar
                          ? "Apenas um ritual sustentado por ficha."
                          : sustentacao.motivoBloqueio}
                      </span>
                    </span>
                  </label>
                ) : null}

                {custoPendente ? (
                  <AvisoEstado variante="alerta" titulo="Teste pendente">
                    Role o Custo do Paranormal antes de confirmar.
                  </AvisoEstado>
                ) : null}

                {concentracaoPerdida ? (
                  <AvisoEstado variante="erro" titulo="Concentração perdida">
                    Volte à etapa 2, ajuste a condição ou aguarde uma nova conjuração.
                  </AvisoEstado>
                ) : null}
              </section>
            </>
          ) : null}

          {erroRolagem && etapa !== 2 ? (
            <AvisoEstado variante="erro" titulo="Não foi possível rolar">
              {erroRolagem}
            </AvisoEstado>
          ) : null}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-between">
          <Botao
            variante="fantasma"
            tamanho="sm"
            onClick={() => (etapa === 1 ? fechar() : setEtapa((valor) => (valor - 1) as 1 | 2))}
          >
            {etapa === 1 ? "Cancelar" : "Voltar"}
          </Botao>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {etapa < 3 ? (
              <Botao
                tamanho="sm"
                disabled={etapa === 1 ? !podeAvancarEtapa1 : !podeAvancarEtapa2}
                onClick={() => setEtapa((valor) => (valor + 1) as 2 | 3)}
              >
                Continuar
              </Botao>
            ) : (
              <Botao tamanho="sm" onClick={confirmar} disabled={!podeConfirmar} carregando={confirmando}>
                Conjurar ({custo.custoTotal} PE)
              </Botao>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
