"use client";

/**
 * Tela 7 de 7 — Revisão.
 *
 * Resumo de leitura, sem cara de formulário: cabeçalho com avatar/nome/classe,
 * linha de atributos, grade compacta dos valores calculados ao vivo pelo motor
 * e chips das perícias treinadas. Todos os números vêm de `src/lib/regras/`
 * (`calcularVitaisMaximos`, `calcularDefesa`, `calcularDtRitual`,
 * `calcularDeslocamento`, `calcularCargaMaxima`, `calcularProgressao`).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Loader2, Pencil, Sparkles } from "lucide-react";

import { AvisoEstado, cn } from "@/components/ui/controles";
import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import "@/lib/edicoes/op-1e"; // registra a edição antes de resolver
import { resolverEdicao } from "@/lib/edicoes/registro";
import { CLASSES_POR_CHAVE, DESLOCAMENTO_PADRAO } from "@/lib/dados/classes";
import { calcularDeslocamento, calcularDefesa, calcularDtRitual } from "@/lib/regras/defesa";
import { calcularCargaMaxima } from "@/lib/regras/inventario";
import {
  bonusDtRitualDaTrilha,
  bonusForcaCargaDaTrilha,
  bonusLimitePeDaTrilha,
} from "@/lib/regras/trilhas";
import { calcularProgressao } from "@/lib/regras/progressao";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { EDICAO_PADRAO_ID } from "@/schemas/ficha";
import { iniciaisDeNome } from "@/lib/utils/texto";

import { chavesPericiasEscolhidas } from "./estadoWizard";
import type { EtapaWizardId, PropsEtapaWizard } from "./tipos";

export interface PropsEtapaRevisao extends PropsEtapaWizard {
  /** Atalho "Editar" de cada bloco do resumo. */
  onEditar: (etapa: EtapaWizardId) => void;
  /** Confirma a criação (o orquestrador monta e grava a ficha). */
  onCriar: () => void;
  /** Desabilita o botão durante a gravação (evita duplo clique). */
  salvando?: boolean;
  /** Erros fatais de gravação, em PT-BR. */
  erros?: readonly string[];
}

interface ItemDerivado {
  rotulo: string;
  valor: string;
}

/** Botão discreto de edição usado em cada bloco do resumo. */
function BotaoEditar({
  rotulo,
  onClick,
}: {
  rotulo: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Editar ${rotulo}`}
      className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[11px] text-muted-foreground transicao-ui hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Pencil aria-hidden="true" className="h-3 w-3" />
      Editar
    </button>
  );
}

/** Tela 7 — resumo final e confirmação da criação. */
export function EtapaRevisao({
  rascunho,
  onEditar,
  onCriar,
  salvando = false,
  erros = [],
}: PropsEtapaRevisao) {
  const edicao = resolverEdicao(EDICAO_PADRAO_ID);
  const classe = CLASSES_POR_CHAVE[rascunho.classe];

  const progressao = calcularProgressao(rascunho.nex);
  const vitais = calcularVitaisMaximos({
    classe: rascunho.classe,
    atributos: rascunho.atributos,
    nex: rascunho.nex,
    niveisTranscender: rascunho.niveisTranscender,
    origemId: rascunho.origemId,
    trilhaId: rascunho.trilhaId,
  });
  const deslocamento = calcularDeslocamento(DESLOCAMENTO_PADRAO.metros);

  const derivados: ItemDerivado[] = [
    { rotulo: "PV", valor: String(vitais.pv.maxEfetivo) },
    { rotulo: "PE", valor: String(vitais.pe.maxEfetivo) },
    { rotulo: "SAN", valor: String(vitais.sanidade.maxEfetivo) },
    { rotulo: "Defesa", valor: String(calcularDefesa(rascunho.atributos.agi)) },
    {
      rotulo: "PE / turno",
      valor: String(
        progressao.limitePePorTurno +
          bonusLimitePeDaTrilha(
            rascunho.classe,
            rascunho.trilhaId,
            rascunho.nex,
            rascunho.atributos.pre
          )
      ),
    },
    {
      rotulo: "DT Rituais",
      // A DT usa o limite base (Presença Poderosa não entra nela).
      valor: String(
        calcularDtRitual(progressao.limitePePorTurno, rascunho.atributos.pre) +
          bonusDtRitualDaTrilha(rascunho.classe, rascunho.trilhaId, rascunho.nex)
      ),
    },
    { rotulo: "Deslocamento", valor: `${deslocamento.metros} m` },
    {
      rotulo: "Carga máx.",
      valor: String(
        calcularCargaMaxima(
          rascunho.atributos.for +
            bonusForcaCargaDaTrilha(
              rascunho.classe,
              rascunho.trilhaId,
              rascunho.nex,
              rascunho.atributos.int
            )
        )
      ),
    },
  ];

  const atributos = [
    { chave: "AGI", valor: rascunho.atributos.agi },
    { chave: "FOR", valor: rascunho.atributos.for },
    { chave: "INT", valor: rascunho.atributos.int },
    { chave: "PRE", valor: rascunho.atributos.pre },
    { chave: "VIG", valor: rascunho.atributos.vig },
  ];

  const pericias = chavesPericiasEscolhidas(rascunho).map(
    (chave) => edicao.pericias.porChave(chave)?.nome ?? chave
  );

  const temAvatar = rascunho.avatarUrl.trim().length > 0;
  const nome = rascunho.nome.trim();
  const origem = rascunho.origem.trim();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex items-center gap-4">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-border bg-gradient-to-br from-accent/15 via-muted/40 to-background">
          {temAvatar ? (
            <img
              src={rascunho.avatarUrl}
              alt={`Avatar de ${nome || "agente"}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <EmblemaElemento
                elemento="padrao"
                className="absolute inset-0 h-full w-full text-accent/10"
              />
              <span className="relative flex h-full w-full items-center justify-center font-[var(--font-titulo)] text-sm font-semibold tracking-widest text-accent/80">
                {iniciaisDeNome(nome)}
              </span>
            </>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="min-w-0 truncate font-[var(--font-titulo)] text-xl font-semibold text-foreground">
              {nome || "Agente sem nome"}
            </h2>
            <BotaoEditar rotulo="identidade" onClick={() => onEditar("identidade")} />
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {classe.rotulo}
            {rascunho.subclasse.trim().length > 0 ? ` · ${rascunho.subclasse.trim()}` : ""} · NEX{" "}
            {rascunho.nex}%
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <span className="truncate">Origem: {origem || "—"}</span>
            <BotaoEditar rotulo="origem" onClick={() => onEditar("origem")} />
          </p>
        </div>
      </header>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Atributos
          </h3>
          <BotaoEditar rotulo="atributos" onClick={() => onEditar("atributos")} />
        </div>
        <dl className="flex flex-wrap gap-2">
          {atributos.map((atributo) => (
            <div
              key={atributo.chave}
              className="flex min-w-16 flex-col items-center rounded-lg border border-border bg-card/60 px-3 py-2"
            >
              <dt className="text-[9px] uppercase tracking-wide text-muted-foreground">
                {atributo.chave}
              </dt>
              <dd
                className={cn(
                  "font-[var(--font-mono)] text-lg font-semibold leading-none tabular-nums",
                  atributo.valor === 0 ? "text-estado-sobrecarga" : "text-foreground"
                )}
              >
                {atributo.valor}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Classe
          </h3>
          <BotaoEditar rotulo="classe" onClick={() => onEditar("classe")} />
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {derivados.map((item) => (
            <div
              key={item.rotulo}
              className="rounded-lg border border-border/70 bg-background/60 px-2.5 py-2"
            >
              <dt className="truncate text-[9px] uppercase tracking-wide text-muted-foreground">
                {item.rotulo}
              </dt>
              <dd className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-foreground">
                {item.valor}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Perícias treinadas ({pericias.length})
          </h3>
          <BotaoEditar rotulo="perícias da classe" onClick={() => onEditar("pericias-classe")} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {pericias.map((nomePericia) => (
            <span
              key={nomePericia}
              className="rounded-full border border-pericia-treinada/40 bg-pericia-treinada/10 px-2.5 py-1 text-[11px] text-pericia-treinada"
            >
              {nomePericia}
            </span>
          ))}
        </div>
      </section>

      {erros.length > 0 ? (
        <AvisoEstado variante="erro" titulo="Não foi possível criar a ficha">
          <ul className="list-disc space-y-1 pl-4">
            {erros.map((erro) => (
              <li key={erro}>{erro}</li>
            ))}
          </ul>
        </AvisoEstado>
      ) : null}

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onCriar}
          disabled={salvando}
          className={cn(
            "btn-tatil inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-8",
            "text-sm font-semibold text-accent-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
        >
          {salvando ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles aria-hidden="true" className="h-4 w-4" />
          )}
          {salvando ? "Criando…" : "Criar Agente"}
        </button>
      </div>
    </div>
  );
}
