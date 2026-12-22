"use client";

/**
 * Painel de atributos, progressão e modificadores da ficha.
 *
 * - Atributos com `-`/`+` (inteiros `>= 0`, já fora da trava de criação) e
 *   botão "Rolar" que usa `calcularResultadoTeste` com grau Destreinado.
 * - Classe, NEX (passo/G lidos do adaptador da edição) e chips de Transcender,
 *   marcando níveis acima do NEX como "Pendente" (sem desconto de Sanidade).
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
import { ChevronDown, ChevronRight, Pencil, Shield } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AvisoEstado,
  Badge,
  Botao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ATRIBUTOS } from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { CLASSES, CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { PASSOS_NEX, PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { resolverEdicao } from "@/lib/edicoes/registro";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";
import { bonusGrauTreinamento, calcularResultadoTeste, grauLiberadoParaNex, grauPermitidoParaNex } from "@/lib/regras/teste";
import type { ResumoDerivados } from "@/lib/regras/motor";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Atributos, Ficha, Modificadores } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

type ChaveModificador = keyof Modificadores;

export interface PropsPainelAtributosProgressao {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  regrasOpcionais?: RegrasOpcionais;
  resumoDerivados: ResumoDerivados;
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
export function PainelAtributosProgressao({ ficha, onAtualizar, regrasOpcionais, resumoDerivados }: PropsPainelAtributosProgressao) {
  const idBase = useId();
  const idConteudo = `${idBase}-conteudo`;

  const [aberto, setAberto] = useState(true);
  const [editarAtributos, setEditarAtributos] = useState(false);
  const [erroRolagem, setErroRolagem] = useState<string | null>(null);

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
            "text-foreground transition-colors hover:bg-muted focus-visible:outline-none",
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
              title="Edição livre pós-criação (inteiros ≥ 0). Cada teste usa Nd20kh1; atributo 0 usa 2d20kl1."
            >
              Atributos
            </h3>
            <div className="relative mx-auto mt-3 aspect-[240/210] w-full max-w-[280px]">
              <svg viewBox="0 0 240 210" role="img" aria-label="Pentágono dos cinco atributos" className="absolute inset-0 h-full w-full overflow-visible">
                <g className="anel-sigilo-horario" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.2">
                  <circle cx="120" cy="105" r="96" strokeDasharray="2 7" />
                  <circle cx="120" cy="105" r="88" strokeDasharray="20 8 3 8" />
                  <path d="M120 4 V18 M120 192 V206 M19 105 H33 M207 105 H221 M49 34 L59 44 M181 166 L191 176 M49 176 L59 166 M181 44 L191 34" />
                </g>
                <g className="anel-sigilo-antihorario" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.16">
                  <circle cx="120" cy="105" r="76" strokeDasharray="42 9 5 9" />
                  <path d="M120 29 L126 42 L120 48 L114 42 Z M196 105 L183 111 L177 105 L183 99 Z M120 181 L114 168 L120 162 L126 168 Z M44 105 L57 99 L63 105 L57 111 Z" />
                </g>
                <path d="M120 18 L205 78 L175 178 L65 178 L35 78 Z" fill="none" stroke="hsl(var(--accent) / .6)" strokeWidth="1.5" />
                <path d="M120 18 L175 178 L35 78 L205 78 L65 178 Z" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.24" />
                <circle cx="120" cy="105" r="30" fill="hsl(var(--card))" stroke="hsl(var(--accent) / .35)" />
                <text x="120" y="102" textAnchor="middle" fill="currentColor" fontSize="9" letterSpacing="1.5">K.R.I.S</text>
                <text x="120" y="114" textAnchor="middle" fill="currentColor" opacity=".55" fontSize="6">ATRIBUTOS</text>
              </svg>
              <button type="button" onClick={() => setEditarAtributos((valor) => !valor)} aria-label={editarAtributos ? "Concluir edição dos atributos" : "Editar atributos"} aria-pressed={editarAtributos} className="btn-tatil absolute right-0 top-0 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-accent">
                <Pencil aria-hidden="true" className="h-4 w-4" />
              </button>
              {([
                { chave: "agi", rotulo: "AGI", x: 50, y: 9 },
                { chave: "int", rotulo: "INT", x: 85, y: 37 },
                { chave: "vig", rotulo: "VIG", x: 73, y: 85 },
                { chave: "pre", rotulo: "PRE", x: 27, y: 85 },
                { chave: "for", rotulo: "FOR", x: 15, y: 37 },
              ] as const).map(({ chave, rotulo, x, y }) => (
                <div key={chave} className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}>
                  <button type="button" onClick={() => rolarAtributo(chave, rotulo)} aria-label={`Rolar atributo ${rotulo}, valor ${ficha.atributos[chave]}`} className="card-interativo flex min-h-14 min-w-14 flex-col items-center justify-center rounded-xl border border-accent/35 bg-card/95 px-2 shadow-lg">
                    <span className="font-[var(--font-mono)] text-2xl font-bold leading-none tabular-nums">{ficha.atributos[chave]}</span>
                    <span className="mt-1 text-[9px] font-semibold tracking-widest text-muted-foreground">{rotulo}</span>
                  </button>
                  {editarAtributos ? (
                    <div className="mt-1 flex items-center gap-1">
                      <button type="button" disabled={ficha.atributos[chave] <= 0} aria-label={`Diminuir ${rotulo}`} onClick={() => onAtualizar((atual) => ({ ...atual, atributos: alterarAtributo(atual.atributos, chave, Math.max(0, atual.atributos[chave] - 1)) }))} className="btn-tatil min-h-8 min-w-8 rounded-md border border-border bg-card text-sm disabled:opacity-40">−</button>
                      <button type="button" aria-label={`Aumentar ${rotulo}`} onClick={() => onAtualizar((atual) => ({ ...atual, atributos: alterarAtributo(atual.atributos, chave, atual.atributos[chave] + 1) }))} className="btn-tatil min-h-8 min-w-8 rounded-md border border-border bg-card text-sm">+</button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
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
              onChange={(evento) =>
                onAtualizar({ classe: evento.target.value as ChaveClasse })
              }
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
                }));
              }}
              opcoes={PASSOS_NEX.map((passo) => ({
                valor: String(passo),
                rotulo: `${passo}%`,
              }))}
              title="Passos de 5 em 5, mais 99%"
              className="min-w-0"
            />
          </div>

          <section className="space-y-3 rounded-xl border border-border/70 bg-background/50 p-3" aria-label="Defesa e valores derivados do motor">
            <div className="flex items-center gap-3">
              <div className="relative flex h-20 w-16 shrink-0 items-center justify-center">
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
              <div className="flex min-w-0 flex-col justify-between rounded-lg border border-border bg-card/70 px-2 py-1.5">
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

          {/* Transcender */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                title={
                  regrasOpcionais?.desabilitarDescontoTranscender
                    ? "Desconto de Sanidade desativado por regra opcional"
                    : `Níveis acima do NEX atual ficam pendentes e não descontam Sanidade até serem alcançados. Penalidade de ${classe.penalidadeTranscender} por nível em ${classe.rotulo}.`
                }
              >
                Transcender
              </h3>
              <Badge variante={transcender.penalidadeAplicada > 0 ? "alerta" : "neutro"}>
                −{transcender.penalidadeAplicada} SAN aplicados
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Níveis de Transcender">
              {PASSOS_TRANSCENDER.map((passo) => {
                const marcado = ficha.progressao.niveisTranscender.includes(passo);
                const pendente = passo > ficha.progressao.nex;
                return (
                  <button
                    key={passo}
                    type="button"
                    aria-pressed={marcado}
                    onClick={() => alternarTranscender(passo)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      marcado
                        ? "border-accent/60 bg-accent/10 text-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted",
                      pendente && !marcado && "opacity-60"
                    )}
                    title={
                      pendente
                        ? `Pendente: só tem efeito quando o NEX chegar a ${passo}%`
                        : `Desconta ${classe.penalidadeTranscender} de Sanidade`
                    }
                  >
                    NEX {passo}%
                    <span className="text-[10px] opacity-80">−{classe.penalidadeTranscender}</span>
                    {pendente ? (
                      <span className="rounded-full border border-border px-1 text-[9px] uppercase">
                        Pendente
                      </span>
                    ) : marcado ? (
                      <span className="rounded-full border border-accent/40 px-1 text-[9px] uppercase text-accent">
                        Ativo
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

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
    </section>
  );
}
