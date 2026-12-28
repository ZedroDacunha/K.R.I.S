"use client";

/**
 * Painel de atributos, progressão e modificadores da ficha.
 *
 * - Atributos com `-`/`+` (inteiros `>= 0`, já fora da trava de criação) e
 *   botão "Rolar" que usa `calcularResultadoTeste` com grau Destreinado.
 * - Classe e NEX (passo/G lidos do adaptador da edição).
 * - Atalho de uma linha para o modal `Progressão & NEX`, que concentra as
 *   concessões do NEX, os 19 passos de Transcender e os marcos da classe —
 *   antes esses três blocos empilhavam na coluna esquerda.
 * - Alerta com as perícias cujo grau ficou acima do liberado quando o NEX cai,
 *   com reajuste automático (`grauPermitidoParaNex`).
 * - Modificadores manuais de Defesa, DT, carga e deslocamento.
 *
 * Nenhuma fórmula mora aqui: tudo vem de `src/lib/regras/`.
 * Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { ChevronDown, ChevronRight, Shield, TrendingUp } from "lucide-react";

import { MandalaAtributos } from "@/components/atributos/MandalaAtributos";
import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { ModalProgressaoNex } from "@/components/ficha/ModalProgressaoNex";
import {
  AvisoEstado,
  Botao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ATRIBUTOS } from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { CLASSES, CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import { sincronizarHabilidadesDaTrilha, trilhaDaFicha } from "@/lib/regras/trilhas";
import type { ChaveClasse } from "@/lib/dados/classes";
import { PASSOS_NEX } from "@/lib/dados/nex";
import { resolverEdicao } from "@/lib/edicoes/registro";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";
import { definirAfinidade, type ElementoAfinidade } from "@/lib/regras/afinidade";
import { resumoConcessoesNex } from "@/lib/regras/concessoesNex";
import { bonusGrauTreinamento, calcularResultadoTeste, grauLiberadoParaNex, grauPermitidoParaNex } from "@/lib/regras/teste";
import type { ResumoDerivados } from "@/lib/regras/motor";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Atributos, Ficha, Modificadores } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

type ChaveModificador = keyof Modificadores;

/** Nome completo do atributo (usado no título da rolagem). */
function rotuloDoAtributo(chave: ChaveAtributo): string {
  return ATRIBUTOS.find((atributo) => atributo.chave === chave)?.rotulo ?? chave;
}

export interface PropsPainelAtributosProgressao {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  regrasOpcionais?: RegrasOpcionais;
  resumoDerivados: ResumoDerivados;
  /**
   * Visualização sem edição (link compartilhado): o modal de Progressão & NEX
   * continua abrindo, mas os passos de Transcender ficam desabilitados.
   */
  somenteLeitura?: boolean;
}

const MODIFICADORES: readonly { chave: ChaveModificador; rotulo: string }[] = [
  { chave: "defesa", rotulo: "Defesa" },
  { chave: "dtRitual", rotulo: "DT de Rituais" },
  { chave: "cargaBonus", rotulo: "Bônus de carga" },
  { chave: "deslocamento", rotulo: "Deslocamento" },
];

/** Troca o valor de um atributo sem escrever fórmula nenhuma. */
function alterarAtributo(atributos: Atributos, chave: ChaveAtributo, valor: number): Atributos {
  if (chave === "agi") return { ...atributos, agi: valor };
  if (chave === "for") return { ...atributos, for: valor };
  if (chave === "int") return { ...atributos, int: valor };
  if (chave === "pre") return { ...atributos, pre: valor };
  return { ...atributos, vig: valor };
}

/** Troca o valor de um modificador manual. */
function alterarModificador(
  modificadores: Modificadores,
  chave: ChaveModificador,
  valor: number
): Modificadores {
  if (chave === "defesa") return { ...modificadores, defesa: valor };
  if (chave === "dtRitual") return { ...modificadores, dtRitual: valor };
  if (chave === "cargaBonus") return { ...modificadores, cargaBonus: valor };
  return { ...modificadores, deslocamento: valor };
}

/** Atributos, NEX/Transcender e modificadores manuais. */
export function PainelAtributosProgressao({
  ficha,
  onAtualizar,
  regrasOpcionais,
  resumoDerivados,
  somenteLeitura = false,
}: PropsPainelAtributosProgressao) {
  const idBase = useId();
  const idConteudo = `${idBase}-conteudo`;

  const [aberto, setAberto] = useState(true);
  /** Modal de Progressão & NEX (concessões, Transcender e marcos da classe). */
  const [progressaoAberto, setProgressaoAberto] = useState(false);
  const [erroRolagem, setErroRolagem] = useState<string | null>(null);

  /** O que o NEX já concedeu (aumentos, graus, Versatilidade) e o que está em uso. */
  const concessoes = resumoConcessoesNex(ficha);

  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);

  const edicao = resolverEdicao(ficha.edicaoId);
  const classe = CLASSES_POR_CHAVE[ficha.classe];
  const transcender = calcularPenalidadeTranscender(
    ficha.classe,
    ficha.progressao.nex,
    ficha.progressao.niveisTranscender,
    { desabilitarDesconto: regrasOpcionais?.desabilitarDescontoTranscender }
  );

  // Perícias que ficaram com grau acima do liberado pelo NEX atual.
  const periciasAcimaDoNex = edicao.pericias
    .listar()
    .map((pericia) => ({ pericia, dados: ficha.pericias[pericia.chave] }))
    .filter(
      (item) =>
        item.dados !== undefined && !grauLiberadoParaNex(item.dados.grau, ficha.progressao.nex, { liberarGrausSemNex: regrasOpcionais?.liberarGrausTreinamentoSemNex })
    );

  /** Edição livre pós-criação: inteiros `>= 0`, sem o teto de criação. */
  const definirAtributo = (chave: ChaveAtributo, valor: number) => {
    const proximo = Math.max(0, Math.trunc(valor));
    if (proximo === ficha.atributos[chave]) return;

    onAtualizar((atual) => ({
      ...atual,
      atributos: alterarAtributo(atual.atributos, chave, proximo),
    }));
  };

  const rolarAtributo = (chave: ChaveAtributo, rotulo: string) => {
    const atributo = ficha.atributos[chave];
    const titulo = `Teste de ${rotulo} (${chave.toUpperCase()})`;

    try {
      const resultado = calcularResultadoTeste({
        atributo,
        grau: "destreinado",
        nex: ficha.progressao.nex,
        bonusExtras: 0,
      });

      registrarRolagem({
        tipo: "teste",
        titulo,
        notacao: resultado.notacao,
        atributoValor: resultado.atributo,
        rolados: resultado.rolados,
        mantido: resultado.mantido,
        descartados: resultado.descartados,
        grau: resultado.grau,
        bonusGrau: resultado.bonusGrau,
        bonusExtras: resultado.bonusExtras,
        total: resultado.total,
        parametrosRepeticao: {
          titulo,
          atributo,
          grau: "destreinado",
          nex: ficha.progressao.nex,
          bonusExtras: 0,
          somenteTreinada: false,
        },
      });
      setErroRolagem(null);
    } catch (causa) {
      setErroRolagem(causa instanceof Error ? causa.message : String(causa));
    }
  };

  /** A Afinidade é definida uma única vez pelo motor puro. */
  const escolherAfinidade = (elemento: ElementoAfinidade) => {
    onAtualizar((atual) => ({
      ...atual,
      progressao: definirAfinidade(atual.progressao, elemento),
    }));
  };

  const alternarTranscender = (passo: number) => {
    const selecionados = ficha.progressao.niveisTranscender;
    const niveis = selecionados.includes(passo)
      ? selecionados.filter((nivel) => nivel !== passo)
      : [...selecionados, passo].sort((a, b) => a - b);

    onAtualizar((atual) => ({
      ...atual,
      progressao: { ...atual.progressao, niveisTranscender: niveis },
    }));
  };

  const reajustarPericias = () => {
    const permitido = grauPermitidoParaNex(ficha.progressao.nex);

    onAtualizar((atual) => {
      const pericias: Ficha["pericias"] = { ...atual.pericias };
      for (const pericia of edicao.pericias.listar()) {
        const dados = pericias[pericia.chave];
        if (dados && !grauLiberadoParaNex(dados.grau, atual.progressao.nex, { liberarGrausSemNex: regrasOpcionais?.liberarGrausTreinamentoSemNex })) {
          pericias[pericia.chave] = { ...dados, grau: permitido };
        }
      }
      return { ...atual, pericias };
    });
  };

  return (
    <section className="rounded-xl border border-border bg-card" aria-labelledby={`${idBase}-titulo`}>
      <div className="flex items-center justify-between gap-2 p-4">
        <div className="min-w-0">
          <h2 id={`${idBase}-titulo`} className="text-sm font-semibold text-foreground">
            Atributos, progressão e modificadores
          </h2>
          <p className="min-w-0 whitespace-normal text-[11px] leading-snug text-muted-foreground">
            {classe.rotulo} · NEX {ficha.progressao.nex}% · passo {ficha.progressao.passo} · G{" "}
            {ficha.progressao.g}
            {transcender.penalidadeAplicada > 0
              ? ` · −${transcender.penalidadeAplicada} SAN`
              : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAberto((valor) => !valor)}
          aria-expanded={aberto}
          aria-controls={idConteudo}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs",
            "text-foreground transicao-ui hover:bg-muted focus-visible:outline-none",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "focus-visible:ring-offset-background"
          )}
        >
          {aberto ? (
            <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          {aberto ? "Recolher" : "Expandir"}
        </button>
      </div>

      {aberto ? (
        <div id={idConteudo} className="space-y-5 border-t border-border p-4">
          {/* Atributos */}
          <div>
            <h3
              className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              title="Modo jogo: clique no número para rolar o atributo. O lápis libera a edição livre (inteiros maiores ou iguais a 0). Cada teste usa Nd20kh1; atributo 0 usa 2d20kl1."
            >
              Atributos
            </h3>
            <MandalaAtributos
              modo="ficha"
              atributos={ficha.atributos}
              onAlterar={definirAtributo}
              onRolar={(chave) => rolarAtributo(chave, rotuloDoAtributo(chave))}
              className="mx-auto mt-3 max-w-[320px]"
            />
          </div>

          {erroRolagem ? (
            <AvisoEstado variante="erro" titulo="Rolagem não realizada">
              {erroRolagem}
            </AvisoEstado>
          ) : null}

          {/* Classe e NEX */}
          <div className="grid min-w-0 grid-cols-1 gap-3">
            <SelectCampo
              id={`${idBase}-classe`}
              rotulo="Classe"
              value={ficha.classe}
              onChange={(evento) => {
                const classe = evento.target.value as ChaveClasse;
                onAtualizar((atual) => {
                  // A trilha só vale para a classe dela: trocar de classe
                  // descarta a escolha (e os poderes) quando não serve mais.
                  const trilhaId =
                    trilhaDaFicha(classe, atual.trilhaId) !== null
                      ? (atual.trilhaId ?? null)
                      : null;

                  return {
                    ...atual,
                    classe,
                    trilhaId,
                    // Troca de classe troca as habilidades prontas: sai o que
                    // era da classe antiga e entra o que a nova já libera.
                    habilidades: sincronizarHabilidadesDaTrilha(
                      sincronizarHabilidadesDeClasse(
                        atual.habilidades,
                        classe,
                        atual.progressao.nex
                      ),
                      classe,
                      trilhaId,
                      atual.progressao.nex
                    ),
                  };
                });
              }}
              opcoes={CLASSES.map((item) => ({ valor: item.chave, rotulo: item.rotulo }))}
              title="Define as fórmulas de PV/PE/Sanidade aplicadas pelo motor"
              className="min-w-0"
            />
            <SelectCampo
              id={`${idBase}-nex`}
              rotulo="NEX"
              value={String(ficha.progressao.nex)}
              onChange={(evento) => {
                const nex = Number(evento.target.value);
                onAtualizar((atual) => ({
                  ...atual,
                  progressao: { ...atual.progressao, nex },
                  // Subir de NEX libera o próximo poder da trilha; descer tira.
                  habilidades: sincronizarHabilidadesDaTrilha(
                    atual.habilidades,
                    atual.classe,
                    atual.trilhaId,
                    nex
                  ),
                }));
              }}
              opcoes={PASSOS_NEX.map((passo) => ({
                valor: String(passo),
                rotulo: `${passo}%`,
                // A Afinidade é permanente: o NEX não pode voltar abaixo de 50%.
                desabilitada: Boolean(ficha.progressao.afinidadeElemento) && passo < 50,
              }))}
              title="Passos de 5 em 5, mais 99%"
              className="min-w-0"
            />
          </div>

          {/*
            Atalho único: concessões do NEX, Transcender e os marcos da classe
            vivem no modal `Progressão & NEX` — a coluna esquerda não empilha
            mais 19 chips + 21 linhas de progressão.
          */}
          <button
            type="button"
            onClick={() => setProgressaoAberto(true)}
            aria-haspopup="dialog"
            aria-expanded={progressaoAberto}
            className={cn(
              "flex min-h-[44px] w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2.5",
              "transicao-ui hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2",
              "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "motion-reduce:transition-none"
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <TrendingUp aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
              <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-foreground">
                Progressão &amp; NEX
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {transcender.penalidadeAplicada > 0 ? (
                <span
                  className="whitespace-nowrap rounded-full border border-estado-sobrecarga/40 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-estado-sobrecarga"
                  title="Sanidade já descontada pelos níveis de Transcender"
                >
                  −{transcender.penalidadeAplicada} SAN
                </span>
              ) : (
                <span className="whitespace-nowrap rounded-full border border-border px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                  NEX {ficha.progressao.nex}%
                </span>
              )}
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </span>
          </button>

          <section className="space-y-3 rounded-xl border border-border/70 bg-background/50 p-3" aria-label="Defesa e valores derivados do motor">
            <div className="flex items-center gap-3">
              <div
                className="relative flex h-20 w-16 shrink-0 items-center justify-center"
                title={
                  resumoDerivados.origem?.bonusDefesa
                    ? `${resumoDerivados.origem.nome}: +${resumoDerivados.origem.bonusDefesa} Defesa`
                    : undefined
                }
              >
                <Shield aria-hidden="true" className="absolute h-20 w-16 text-accent/45" strokeWidth={1.2} />
                <span className="relative mt-1 font-[var(--font-mono)] text-2xl font-bold tabular-nums">{resumoDerivados.defesa}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Defesa</p>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(["fortitude", "reflexos"] as const).map((chave) => {
                    const dados = ficha.pericias[chave];
                    const treinada = Boolean(dados && dados.grau !== "destreinado");
                    const bonus = treinada && dados ? bonusGrauTreinamento(dados.grau) + dados.bonus : 0;
                    const valor = chave === "fortitude" ? bonus : treinada ? resumoDerivados.defesa + bonus : null;
                    return (
                      <div key={chave} className="min-w-0 rounded-lg border border-border bg-card/70 px-2 py-1.5" title={chave === "fortitude" ? "Referência: bônus de Fortitude treinada" : "Referência: Defesa + Reflexos treinado"}>
                        <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-muted-foreground">{chave === "fortitude" ? "Bloqueio" : "Esquiva"}</p>
                        <p className="truncate whitespace-nowrap font-[var(--font-mono)] text-sm font-semibold tabular-nums">{valor === null ? "—" : chave === "fortitude" && valor >= 0 ? "+" + valor : valor}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-2">
              <div className="flex min-w-0 flex-col justify-between rounded-lg border border-border bg-card/70 px-2 py-1.5">
                <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-muted-foreground">DT Rituais</p>
                <p className="whitespace-nowrap font-[var(--font-mono)] text-sm font-semibold tabular-nums">{resumoDerivados.dtRitual}</p>
              </div>
              <div
                className="flex min-w-0 flex-col justify-between rounded-lg border border-border bg-card/70 px-2 py-1.5"
                title={
                  resumoDerivados.origem?.bonus.length
                    ? resumoDerivados.origem.bonus.join(" · ")
                    : undefined
                }
              >
                <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-muted-foreground">PE / turno</p>
                <p className="whitespace-nowrap font-[var(--font-mono)] text-sm font-semibold tabular-nums">{ficha.progressao.limitePePorTurno}</p>
              </div>
              <div className="col-span-2 flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-card/70 px-3 py-2.5">
                <span className="whitespace-nowrap text-[9px] uppercase tracking-wide text-muted-foreground">Deslocamento</span>
                <span className="whitespace-nowrap font-[var(--font-mono)] text-sm font-semibold tabular-nums">
                  {resumoDerivados.deslocamento.metros} m / {resumoDerivados.deslocamento.quadrados} q
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card/70 px-2.5 py-2">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="uppercase tracking-wide text-muted-foreground">Carga</span>
                <span className={cn("font-[var(--font-mono)] tabular-nums", resumoDerivados.carga.estado === "normal" ? "text-foreground" : "text-estado-sobrecarga")}>{resumoDerivados.carga.usado} / {resumoDerivados.carga.espacosMax}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className={cn("vital-barra-fill h-full rounded-full", resumoDerivados.carga.estado === "normal" ? "bg-accent" : "bg-estado-sobrecarga")} style={{ width: String(resumoDerivados.carga.espacosMax > 0 ? Math.min(100, (resumoDerivados.carga.usado / resumoDerivados.carga.espacosMax) * 100) : 0) + "%" }} />
              </div>
              {resumoDerivados.carga.estado !== "normal" ? <p className="mt-1 text-[10px] font-medium text-estado-sobrecarga">{resumoDerivados.carga.estado === "excedido" ? "Carga excedida" : "Sobrecarga"}</p> : null}
            </div>
          </section>

          {/* Perícias acima do NEX */}
          {periciasAcimaDoNex.length > 0 ? (
            <AvisoEstado
              variante="alerta"
              titulo={`${periciasAcimaDoNex.length} perícia(s) com grau acima do liberado por NEX ${ficha.progressao.nex}%`}
            >
              <p>
                {periciasAcimaDoNex
                  .map((item) => `${item.pericia.nome} (${item.dados?.grau ?? "—"})`)
                  .join(", ")}
                . O motor valida o grau em cada teste, então esses valores precisam ser ajustados.
              </p>
              <Botao variante="contorno" tamanho="sm" className="mt-2" onClick={reajustarPericias}>
                Reajustar automaticamente para o grau permitido
              </Botao>
            </AvisoEstado>
          ) : null}

          {/* Modificadores manuais */}
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Modificadores manuais
            </h3>
            <div className="mt-2 grid grid-cols-2 items-end gap-3">
              {MODIFICADORES.map((modificador) => (
                <CampoNumeroFicha
                  key={modificador.chave}
                  id={`${idBase}-mod-${modificador.chave}`}
                  rotulo={modificador.rotulo}
                  valor={ficha.modificadores[modificador.chave]}
                  minimo={-999}
                  maximo={999}
                  espacamento="nenhum"
                  className="flex h-full min-w-0 flex-col justify-end gap-1.5"
                  classNameRotulo="truncate whitespace-nowrap leading-tight"
                  classNameInput="text-center"
                  tituloRotulo={modificador.rotulo}
                  onValor={(valor) =>
                    onAtualizar((atual) => ({
                      ...atual,
                      modificadores: alterarModificador(
                        atual.modificadores,
                        modificador.chave,
                        valor
                      ),
                    }))
                  }
                />
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <ModalProgressaoNex
        aberto={progressaoAberto}
        onFechar={() => setProgressaoAberto(false)}
        rotuloClasse={classe.rotulo}
        ficha={ficha}
        concessoes={concessoes}
        transcender={transcender}
        penalidadePorNivel={classe.penalidadeTranscender}
        onAlternarTranscender={alternarTranscender}
        onDefinirAfinidade={escolherAfinidade}
        somenteLeitura={somenteLeitura}
      />
    </section>
  );
}
