"use client";

/**
 * Tela 4 de 7 — Classe e NEX, no mesmo palco cinematográfico da Origem.
 *
 * Diferença central em relação a `EtapaOrigem`: **as três classes ficam sempre
 * visíveis lado a lado**. Nada de carrossel: comparação à vista.
 *
 * A composição é a mesma do palco de Origem, só que em três cartões: **o
 * cenário da classe fica atrás do recorte**, dentro do próprio cartão, e o
 * palco inteiro repete o cenário da classe em evidência desfocado, como
 * moldura. Clicar em um cartão troca a evidência (acento, moldura e cenário
 * full-bleed).
 *
 * Regras de arquitetura (as mesmas da etapa de Origem):
 * - **zero fórmula aqui**: PV/PE/Sanidade vêm de `calcularBasesClasse`, o
 *   desconto de Transcender de `calcularPenalidadeTranscender`, o catálogo de
 *   `CLASSES` e as artes de `./artesClasse`;
 * - fundo e `blur` isolados por `isolation: isolate` + `overflow-hidden` — só
 *   no palco, para não quebrar `z-index` de menus/modais do resto do app;
 * - apenas `opacity`/`transform` animam, e `prefers-reduced-motion: reduce`
 *   desliga tudo (o bloco global em `globals.css` cobre as classes daqui);
 * - nenhuma arte é obrigatória: com `onError` (ou sem caminho no manifesto) a
 *   classe cai na silhueta, sem ícone de imagem quebrada e sem 404.
 *
 * Revelação progressiva: trilha e Transcender só aparecem a partir de NEX 10%,
 * para não amontoar campos em NEX 5%.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Check, Eye, Plus, Swords, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";

import { SelectCampo, cn } from "@/components/ui/controles";
import { CLASSES } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { PASSOS_NEX, PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { calcularBasesClasse } from "@/lib/regras/classes";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";
import { trilhaPorChave, trilhasDaClasse } from "@/lib/dados/habilidades/trilhas";

import { obterArteClasse } from "./artesClasse";
import { posicaoComoCss } from "./artesOrigem";
import { ETAPAS_WIZARD, obterIndiceEtapa } from "./tipos";
import type { PropsEtapaWizard } from "./tipos";

/** Frase curta e neutra de cada classe (sem conteúdo de livro). */
const DESCRICOES_CLASSE: Readonly<Record<ChaveClasse, string>> = {
  combatente: "Foco em combate e resistência.",
  especialista: "Versátil e focado em perícias.",
  ocultista: "Rituais e resistência mental.",
};

/** Ícone que acompanha a silhueta quando a arte da classe ainda não existe. */
const ICONE_CLASSE: Readonly<Record<ChaveClasse, LucideIcon>> = {
  combatente: Swords,
  especialista: Target,
  ocultista: Eye,
};

/** Acento de reserva — o mesmo do palco de Origem sem arte no manifesto. */
const ACENTO_RESERVA = "176, 196, 214";

/** Posição desta tela no fluxo (1-based), para a linha de contexto do palco. */
const POSICAO_DA_ETAPA = obterIndiceEtapa("classe") + 1;

/** Total de telas do Wizard. */
const TOTAL_ETAPAS = ETAPAS_WIZARD.length;

/** NEX mínimo que libera trilha e Transcender. */
const NEX_MINIMO_AVANCADO = 10;

/** Rótulo de campo em linha (`.input-linha`). */
const CLASSES_ROTULO = "text-[11px] font-medium uppercase tracking-wide text-muted-foreground";

/** Vinheta que garante contraste do texto sobre qualquer arte. */
const VINHETA =
  "linear-gradient(90deg, rgba(4,4,8,0.90) 0%, rgba(4,4,8,0.66) 46%, rgba(4,4,8,0.30) 74%, rgba(4,4,8,0.16) 100%)," +
  "linear-gradient(180deg, rgba(4,4,8,0.74) 0%, rgba(4,4,8,0.12) 38%, rgba(4,4,8,0.22) 66%, rgba(4,4,8,0.88) 100%)";

/** Textura discreta do fallback (linhas finíssimas, sem imagem). */
const TEXTURA =
  "repeating-linear-gradient(115deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 7px)";

/** Acento RGB da classe, com reserva neutra para id desconhecido. */
function acentoDaClasse(classeId: string): string {
  return obterArteClasse(classeId)?.acentoRgb ?? ACENTO_RESERVA;
}

/** Fundo atmosférico do fallback, matizado pelo acento da classe. */
function gradienteFallback(acentoRgb: string): string {
  return (
    `radial-gradient(115% 85% at 22% 14%, rgba(${acentoRgb}, 0.34) 0%, transparent 58%),` +
    `radial-gradient(90% 70% at 78% 86%, rgba(${acentoRgb}, 0.18) 0%, transparent 62%),` +
    "linear-gradient(155deg, hsl(240 10% 10%) 0%, hsl(240 12% 6%) 55%, hsl(240 14% 3%) 100%)"
  );
}

/** `"Combatente"` → `"CO"` (silhueta de fallback). */
function iniciaisClasse(rotulo: string): string {
  return rotulo.trim().slice(0, 2).toUpperCase();
}

/**
 * Camada de fundo da classe (arte opcional + fallback em CSS).
 *
 * Montada com `key` do id: ao trocar de classe, uma camada nova entra por cima
 * (fade) e a anterior sai. O `blur` fica contido no palco.
 */
function CamadaFundoClasse({ classeId, saindo = false }: { classeId: string; saindo?: boolean }) {
  const arte = obterArteClasse(classeId);
  const acentoRgb = acentoDaClasse(classeId);
  const [falhou, setFalhou] = useState(false);

  // Sem caminho no manifesto nada é requisitado: zero 404 no console.
  const fundo = falhou ? undefined : arte?.fundo;

  return (
    <div
      aria-hidden="true"
      className={cn("absolute inset-0", saindo ? "palco-fundo-sai" : "palco-fundo-entra")}
    >
      <div className="absolute inset-0" style={{ backgroundImage: gradienteFallback(acentoRgb) }} />
      <div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: TEXTURA }} />
      {fundo ? (
        <img
          src={fundo}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          data-camada="palco"
          onError={() => setFalhou(true)}
          style={{ objectPosition: posicaoComoCss(arte?.posicaoFundo) }}
          className="h-full w-full scale-105 object-cover blur-[6px] brightness-[0.6] saturate-[0.85]"
        />
      ) : null}
    </div>
  );
}

/** Silhueta da classe quando a arte do personagem ainda não existe. */
function SilhuetaClasse({ chave, rotulo, acento }: { chave: ChaveClasse; rotulo: string; acento: string }) {
  const Icone = ICONE_CLASSE[chave];

  return (
    <span
      aria-hidden="true"
      className="relative flex h-full w-full max-w-[7.5rem] flex-col items-center justify-end rounded-t-[4.5rem] rounded-b-lg border border-white/10 bg-gradient-to-b from-white/[0.07] via-white/[0.02] to-transparent"
      style={{ boxShadow: `inset 0 -52px 62px -46px rgba(${acento}, 0.65)` }}
    >
      <span className="absolute inset-x-0 top-6 text-center font-[var(--font-mono)] text-4xl font-bold tracking-tight text-white/10 sm:text-5xl">
        {iniciaisClasse(rotulo)}
      </span>
      <Icone className="mb-4 h-7 w-7 text-white/15 sm:h-8 sm:w-8" />
    </span>
  );
}

/** Recorte do personagem da classe (PNG transparente) ou a silhueta. */
function ArteClasse({ chave, rotulo, acento }: { chave: ChaveClasse; rotulo: string; acento: string }) {
  const arte = obterArteClasse(chave);
  const [falhou, setFalhou] = useState(false);

  if (!arte?.personagem || falhou) {
    return <SilhuetaClasse chave={chave} rotulo={rotulo} acento={acento} />;
  }

  return (
    <img
      src={arte.personagem}
      alt={arte.altPersonagem ?? `Ilustração da classe ${rotulo}`}
      draggable={false}
      decoding="async"
      onError={() => setFalhou(true)}
      style={{
        objectPosition: posicaoComoCss(arte.posicaoPersonagem),
        maskImage: "linear-gradient(to bottom, #000 78%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent 100%)",
      }}
      className="h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_16px_34px_rgba(0,0,0,0.7)]"
    />
  );
}

/** Tela 4 — palco de escolha da Classe, NEX, trilha e Transcender. */
export function EtapaClasse({ rascunho, atualizar }: PropsEtapaWizard) {
  const [transcenderAberto, setTranscenderAberto] = useState(false);
  const [anuncio, setAnuncio] = useState<string | null>(null);

  const classeAtual = CLASSES.find((classe) => classe.chave === rascunho.classe);
  const penalidadePorNivel = classeAtual?.penalidadeTranscender ?? 0;
  const transcender = calcularPenalidadeTranscender(
    rascunho.classe,
    rascunho.nex,
    rascunho.niveisTranscender
  );

  const revelarAvancado = rascunho.nex >= NEX_MINIMO_AVANCADO;

  // Trilhas oficiais da classe (Combatente tem as cinco do material).
  const trilhasDisponiveis = trilhasDaClasse(rascunho.classe);
  const trilhaEscolhida = trilhaPorChave(rascunho.trilhaId);
  const trilhaOficial =
    trilhaEscolhida && trilhaEscolhida.classe === rascunho.classe ? trilhaEscolhida : null;
  const trilhaAutoral = rascunho.trilhaId === "autoral";
  const passosDisponiveis = PASSOS_TRANSCENDER.filter(
    (passo) => passo >= NEX_MINIMO_AVANCADO && passo <= rascunho.nex
  );

  /** Grava a classe e anuncia a troca (leitores de tela). */
  const escolherClasse = (chave: ChaveClasse, rotulo: string) => {
    if (rascunho.classe === chave) return;
    // Trilha só existe na classe dela: trocar de classe limpa a escolha.
    const trilhaAtual = trilhaPorChave(rascunho.trilhaId);
    const manterTrilha = trilhaAtual !== null && trilhaAtual.classe === chave;
    atualizar({ classe: chave, ...(manterTrilha ? {} : { trilhaId: "" }) });
    setAnuncio(`Classe ${rotulo} selecionada.`);
  };

  /** Setas movem a escolha entre as três classes visíveis. */
  const navegarPorTeclado = (evento: KeyboardEvent<HTMLDivElement>) => {
    const passo =
      evento.key === "ArrowRight" || evento.key === "ArrowDown"
        ? 1
        : evento.key === "ArrowLeft" || evento.key === "ArrowUp"
          ? -1
          : 0;
    if (passo === 0) return;

    evento.preventDefault();
    const indice = CLASSES.findIndex((classe) => classe.chave === rascunho.classe);
    const alvo = CLASSES[(indice + passo + CLASSES.length) % CLASSES.length];
    escolherClasse(alvo.chave, alvo.rotulo);
  };

  const alternarTranscender = (passo: number) => {
    const selecionados = rascunho.niveisTranscender;
    atualizar({
      niveisTranscender: selecionados.includes(passo)
        ? selecionados.filter((item) => item !== passo)
        : [...selecionados, passo].sort((a, b) => a - b),
    });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="font-[var(--font-titulo)] text-xl font-semibold text-foreground">Classe</h2>
      </header>

      <div className="palco-classe relative isolate overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-black/50">
        {/* Camada 0 — fundo dinâmico da classe em evidência */}
        <div className="absolute inset-0 -z-20">
          <CamadaFundoClasse key={`fundo-${rascunho.classe}`} classeId={rascunho.classe} />
        </div>
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: VINHETA }} />

        <div className="relative flex flex-col">
          {/* Linha de contexto do palco */}
          <div className="flex flex-wrap items-center gap-2 px-3 pt-3 font-[var(--font-mono)] text-[11px] uppercase tracking-wide text-white/70 sm:px-5">
            <span className="tabular-nums text-white">
              {String(POSICAO_DA_ETAPA).padStart(2, "0")} / {String(TOTAL_ETAPAS).padStart(2, "0")}
            </span>
            <span aria-hidden="true">·</span>
            <span className="rounded-full border border-white/15 bg-black/40 px-2 py-0.5">
              {classeAtual?.rotulo ?? "Classe"}
            </span>
            <span className="text-white/50">NEX {rascunho.nex}%</span>
          </div>

          {/* As três classes, sempre visíveis */}
          <div
            role="radiogroup"
            aria-label="Classe do agente"
            onKeyDown={navegarPorTeclado}
            className="grid grid-cols-3 items-end gap-2 px-2 py-3 sm:gap-4 sm:px-5 sm:py-5"
          >
            {CLASSES.map((classe) => {
              const ativa = rascunho.classe === classe.chave;
              const acento = acentoDaClasse(classe.chave);
              const arteDaClasse = obterArteClasse(classe.chave);
              const bases = calcularBasesClasse(classe.chave, rascunho.atributos, rascunho.nex);
              const estilo: CSSProperties = ativa
                ? {
                    borderColor: `rgba(${acento}, 0.66)`,
                    backgroundImage: `linear-gradient(180deg, rgba(${acento}, 0.16) 0%, rgba(8,8,12,0.55) 62%, rgba(4,4,8,0.72) 100%)`,
                    boxShadow: `0 18px 44px -22px rgba(${acento}, 0.55), inset 0 1px 0 rgba(${acento}, 0.22)`,
                  }
                : {
                    borderColor: "rgba(255,255,255,0.10)",
                    backgroundImage:
                      "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(4,4,8,0.55) 100%)",
                  };

              return (
                <button
                  key={classe.chave}
                  type="button"
                  role="radio"
                  aria-checked={ativa}
                  aria-label={`${classe.rotulo}: ${DESCRICOES_CLASSE[classe.chave]} PV ${bases.pvBase}, PE ${bases.peBase}, Sanidade ${bases.sanidadeBase}.`}
                  onClick={() => escolherClasse(classe.chave, classe.rotulo)}
                  data-ativa={ativa ? "true" : "false"}
                  style={estilo}
                  className={cn(
                    "palco-classe-cartao group relative flex min-w-0 flex-col overflow-hidden rounded-xl border text-left backdrop-blur-sm",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black",
                    ativa ? "opacity-100" : "opacity-80 hover:opacity-95"
                  )}
                >
                  {/* Área da arte — cenário da classe atrás, recorte na frente */}
                  <span className="relative flex h-28 items-end justify-center overflow-hidden pt-2 sm:h-44 md:h-52">
                    {arteDaClasse?.fundo ? (
                      <img
                        src={arteDaClasse.fundo}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        decoding="async"
                        data-camada="cartao"
                        style={{ objectPosition: posicaoComoCss(arteDaClasse.posicaoFundo) }}
                        className={cn(
                          "absolute inset-0 h-full w-full object-cover transition-[filter,opacity] duration-[var(--dur-modal)] ease-[var(--ease-out-clean)] motion-reduce:transition-none",
                          ativa
                            ? "opacity-95 grayscale-0"
                            : "opacity-55 grayscale-[0.35] group-hover:opacity-75 group-hover:grayscale-0"
                        )}
                      />
                    ) : null}
                    {/* Costura do cenário com o corpo do cartão (o recorte some no escuro) */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(4,4,8,0.10) 0%, rgba(5,5,9,0.42) 56%, rgba(5,5,9,0.94) 100%)",
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3"
                      style={{
                        background: `radial-gradient(62% 74% at 50% 100%, rgba(${acento}, ${
                          ativa ? 0.42 : 0.22
                        }) 0%, transparent 72%)`,
                      }}
                    />
                    <span
                      className={cn(
                        "relative flex h-full w-full items-end justify-center transition-[filter,opacity,transform] duration-[var(--dur-modal)] ease-[var(--ease-out-clean)] motion-reduce:transition-none",
                        ativa
                          ? "opacity-100 grayscale-0"
                          : "scale-[0.97] opacity-70 grayscale-[0.45] group-hover:opacity-90"
                      )}
                    >
                      <ArteClasse chave={classe.chave} rotulo={classe.rotulo} acento={acento} />
                    </span>
                  </span>

                  {/* Nome + frase curta */}
                  <span className="block px-2 pt-2 sm:px-3">
                    <span
                      className="block truncate font-[var(--font-titulo)] text-[13px] font-semibold leading-tight text-white sm:text-base"
                      title={classe.rotulo}
                    >
                      {classe.rotulo}
                    </span>
                    <span className="mt-1 hidden text-[11px] leading-snug text-white/60 sm:block">
                      {DESCRICOES_CLASSE[classe.chave]}
                    </span>
                  </span>

                  {/* Vitais — sempre visíveis, vindos do motor */}
                  <span className="mt-auto grid grid-cols-3 gap-1 px-2 pb-2 pt-2 font-[var(--font-mono)] text-[10px] tabular-nums text-white/45 sm:flex sm:items-baseline sm:gap-2.5 sm:px-3 sm:pb-3 sm:text-[11px]">
                    <span className="text-center sm:text-left">
                      <span className="block sm:inline">PV </span>
                      <strong className="block font-semibold text-white sm:inline">{bases.pvBase}</strong>
                    </span>
                    <span className="text-center sm:text-left">
                      <span className="block sm:inline">PE </span>
                      <strong className="block font-semibold text-white sm:inline">{bases.peBase}</strong>
                    </span>
                    <span className="text-center sm:text-left">
                      <span className="block sm:inline">SAN </span>
                      <strong className="block font-semibold text-white sm:inline">
                        {bases.sanidadeBase}
                      </strong>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Barra inferior do palco — NEX e status */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 border-t border-white/10 bg-black/45 px-3 py-3 backdrop-blur-sm sm:px-5">
            <div className="w-full max-w-[11rem]">
              <SelectCampo
                id="classe-nex"
                rotulo="NEX"
                value={String(rascunho.nex)}
                onChange={(evento) => {
                  atualizar({ nex: Number(evento.target.value) });
                  setAnuncio(null);
                }}
                opcoes={PASSOS_NEX.map((passo) => ({
                  valor: String(passo),
                  rotulo: `${passo}%`,
                }))}
              />
            </div>

            <p aria-live="polite" className="text-[11px] text-white/55">
              {anuncio ??
                `${classeAtual?.rotulo ?? "Classe"} · Transcender custa ${penalidadePorNivel} SAN por nível`}
            </p>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {`Classe ${classeAtual?.rotulo ?? ""} selecionada, NEX ${rascunho.nex} por cento.`}
        </p>
      </div>

      {revelarAvancado ? (
        <div className="space-y-6 rounded-xl border border-border bg-card/40 p-4">
          <div className="max-w-md space-y-2">
            {trilhasDisponiveis.length > 0 ? (
              <SelectCampo
                id="classe-trilha"
                rotulo="Trilha (escolhida em NEX 10%)"
                value={trilhaOficial ? trilhaOficial.chave : trilhaAutoral ? "autoral" : ""}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  if (valor === "autoral") {
                    atualizar({ trilhaId: "autoral" });
                    return;
                  }
                  atualizar({ trilhaId: valor, ...(valor === "autoral" ? {} : { subclasse: "" }) });
                }}
                opcoes={[
                  { valor: "", rotulo: "Sem trilha" },
                  ...trilhasDisponiveis.map((trilha) => ({
                    valor: trilha.chave,
                    rotulo: trilha.nome,
                  })),
                  { valor: "autoral", rotulo: "De minha autoria" },
                ]}
              />
            ) : null}

            {trilhasDisponiveis.length === 0 || trilhaAutoral ? (
              <div className="space-y-1.5">
                <label htmlFor="classe-trilha-livre" className={CLASSES_ROTULO}>
                  {trilhasDisponiveis.length === 0 ? "Trilha (opcional)" : "Nome da trilha"}
                </label>
                <input
                  id="classe-trilha-livre"
                  type="text"
                  autoComplete="off"
                  placeholder="Um nome de sua autoria"
                  value={rascunho.subclasse}
                  onChange={(evento) => atualizar({ subclasse: evento.target.value })}
                  className="input-linha w-full px-0 py-2 text-base text-foreground placeholder:text-muted-foreground/60"
                />
              </div>
            ) : null}

            {trilhaOficial ? (
              <div className="space-y-2 rounded-lg border border-border/60 bg-card/30 p-3">
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {trilhaOficial.descricao}
                </p>
                {trilhaOficial.requisitos ? (
                  <p className="rounded-md border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-2 py-1 text-[10px] leading-relaxed text-estado-sobrecarga">
                    {trilhaOficial.requisitos}
                  </p>
                ) : null}
                <ul className="space-y-1">
                  {trilhaOficial.poderes.map((poder) => {
                    const liberado = poder.nex <= rascunho.nex;
                    return (
                      <li
                        key={poder.nome}
                        className={cn(
                          "flex items-baseline gap-2 text-[11px] leading-snug",
                          liberado ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        <span className="w-14 shrink-0 tabular-nums text-muted-foreground">
                          NEX {poder.nex}%
                        </span>
                        <span className="min-w-0">
                          {poder.nome}
                          {liberado ? (
                            <span className="ml-1 text-[10px] text-accent">· liberado</span>
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-[10px] leading-snug text-muted-foreground">
                  Os poderes entram sozinhos em Habilidades conforme o NEX.
                </p>
              </div>
            ) : null}
          </div>

          <div>
            <button
              type="button"
              aria-expanded={transcenderAberto}
              aria-controls="classe-transcender-conteudo"
              onClick={() => setTranscenderAberto((valor) => !valor)}
              className="flex items-center gap-2 text-sm text-muted-foreground transicao-ui hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Plus
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-clean)]",
                  transcenderAberto && "rotate-45"
                )}
              />
              Marcar níveis com Transcender (opcional)
            </button>

            <div className="acordeao" data-aberto={transcenderAberto}>
              <div className="acordeao-conteudo">
                <div id="classe-transcender-conteudo" className="space-y-3 pt-4">
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Níveis de Transcender">
                    {passosDisponiveis.map((passo) => {
                      const marcado = rascunho.niveisTranscender.includes(passo);

                      return (
                        <button
                          key={passo}
                          type="button"
                          aria-pressed={marcado}
                          onClick={() => alternarTranscender(passo)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transicao-ui",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            marcado
                              ? "border-accent/60 bg-accent/10 text-foreground"
                              : "border-border bg-card/60 text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {marcado ? <Check aria-hidden="true" className="h-3 w-3 text-accent" /> : null}
                          NEX {passo}%
                          <span className="text-[10px] tabular-nums opacity-80">
                            −{penalidadePorNivel} SAN
                          </span>
                        </button>
                      );
                    })}

                    {passosDisponiveis.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Nenhum nível disponível no NEX atual.
                      </p>
                    ) : null}
                  </div>

                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Cada nível marcado reduz a Sanidade máxima em {penalidadePorNivel} (desconto da
                    sua classe). Aplicado agora: −{transcender.penalidadeAplicada} SAN.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
