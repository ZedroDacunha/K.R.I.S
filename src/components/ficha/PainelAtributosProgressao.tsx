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
import { ChevronDown, ChevronRight, Dices } from "lucide-react";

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
import { calcularResultadoTeste, grauLiberadoParaNex, grauPermitidoParaNex } from "@/lib/regras/teste";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Atributos, Ficha, Modificadores } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

type ChaveModificador = keyof Modificadores;

export interface PropsPainelAtributosProgressao {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  regrasOpcionais?: RegrasOpcionais;
}

const MODIFICADORES: readonly { chave: ChaveModificador; rotulo: string; dica: string }[] = [
  { chave: "defesa", rotulo: "Defesa", dica: "Somado a 10 + AGI." },
  { chave: "dtRitual", rotulo: "DT de Rituais", dica: "Somado a 10 + limite + PRE." },
  { chave: "cargaBonus", rotulo: "Bônus de carga", dica: "Espaços extras de inventário." },
  { chave: "deslocamento", rotulo: "Deslocamento", dica: "Metros somados ao base." },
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
export function PainelAtributosProgressao({ ficha, onAtualizar, regrasOpcionais }: PropsPainelAtributosProgressao) {
  const idBase = useId();
  const idConteudo = `${idBase}-conteudo`;

  const [aberto, setAberto] = useState(true);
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
          <p className="text-[11px] text-muted-foreground">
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
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Atributos
            </h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Edição livre pós-criação (inteiros ≥ 0). Cada teste usa{" "}
              <code className="rounded bg-muted px-1">Nd20kh1</code> e atributo 0 usa{" "}
              <code className="rounded bg-muted px-1">2d20kl1</code>.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-5">
              {ATRIBUTOS.map(({ chave, rotulo }) => {
                const valor = ficha.atributos[chave];
                return (
                  <div key={chave} className="rounded-lg border border-border bg-background p-2">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {rotulo}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <Botao
                        variante="contorno"
                        tamanho="sm"
                        aria-label={`Diminuir ${rotulo}`}
                        disabled={valor <= 0}
                        onClick={() =>
                          onAtualizar((atual) => ({
                            ...atual,
                            atributos: alterarAtributo(
                              atual.atributos,
                              chave,
                              Math.max(0, valor - 1)
                            ),
                          }))
                        }
                      >
                        −
                      </Botao>
                      <span className="text-lg font-semibold tabular-nums">{valor}</span>
                      <Botao
                        variante="contorno"
                        tamanho="sm"
                        aria-label={`Aumentar ${rotulo}`}
                        onClick={() =>
                          onAtualizar((atual) => ({
                            ...atual,
                            atributos: alterarAtributo(atual.atributos, chave, valor + 1),
                          }))
                        }
                      >
                        +
                      </Botao>
                    </div>
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      larguraTotal
                      className="mt-1"
                      onClick={() => rolarAtributo(chave, rotulo)}
                    >
                      <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                      Rolar
                    </Botao>
                  </div>
                );
              })}
            </div>
          </div>

          {erroRolagem ? (
            <AvisoEstado variante="erro" titulo="Rolagem não realizada">
              {erroRolagem}
            </AvisoEstado>
          ) : null}

          {/* Classe e NEX */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectCampo
              id={`${idBase}-classe`}
              rotulo="Classe"
              value={ficha.classe}
              onChange={(evento) =>
                onAtualizar({ classe: evento.target.value as ChaveClasse })
              }
              opcoes={CLASSES.map((item) => ({ valor: item.chave, rotulo: item.rotulo }))}
              dica="Muda as fórmulas de PV/PE/Sanidade aplicadas pelo motor."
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
              opcoes={PASSOS_NEX.map((passo) => {
                const progressao = edicao.progressao.calcular(passo);
                return {
                  valor: String(passo),
                  rotulo: `${passo}% · passo ${progressao.passo} · G ${progressao.g}`,
                };
              })}
              dica="Passos de 5 em 5, mais 99%."
            />
          </div>

          {/* Transcender */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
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
            {regrasOpcionais?.desabilitarDescontoTranscender ? <p className="mt-1 text-[11px] text-muted-foreground">Desconto de Sanidade desativado por regra opcional.</p> : null}
            <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
              Níveis acima do NEX atual ficam pendentes e não descontam Sanidade até serem
              alcançados. A penalidade é {classe.penalidadeTranscender} por nível para{" "}
              {classe.rotulo}.
            </p>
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
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {MODIFICADORES.map((modificador) => (
                <CampoNumeroFicha
                  key={modificador.chave}
                  id={`${idBase}-mod-${modificador.chave}`}
                  rotulo={modificador.rotulo}
                  dica={modificador.dica}
                  valor={ficha.modificadores[modificador.chave]}
                  minimo={-999}
                  maximo={999}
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
