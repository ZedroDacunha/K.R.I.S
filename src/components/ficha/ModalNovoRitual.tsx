"use client";

/**
 * Modal de criação/edição de ritual.
 *
 * Só coleta os dados mecânicos do capítulo 5 e devolve um `Ritual` completo
 * para a aba salvar. Nenhuma regra é decidida aqui: o custo base vem de
 * `CUSTO_PE_POR_CIRCULO` e as validações de conjuração ficam em
 * `src/lib/regras/rituais.ts`.
 *
 * O diálogo é desenhado em portal para o `body`, com fundo opaco (`bg-popover`
 * = `--popover`), `z-[120]`, `print:hidden`, fechamento por Escape/clique no
 * fundo e animação que respeita `prefers-reduced-motion` (classe
 * `modal-entrada`, neutralizada no CSS global).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ScrollText, X } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { usarModalFixo } from "@/components/ficha/modalFixo";
import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Interruptor,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  ALCANCES_RITUAL,
  CIRCULOS_RITUAL,
  CUSTO_PE_POR_CIRCULO,
  DURACOES_RITUAL,
  EFEITOS_RESISTENCIA,
  ELEMENTOS_RITUAL,
  EXECUCOES_RITUAL,
  FORMATOS_AREA,
  ORIGENS_APRENDIZADO_RITUAL,
  PERICIAS_RESISTENCIA,
  ROTULO_ELEMENTO_GENERICO,
  TIPOS_EFEITO_RITUAL,
  rotuloElementoRitual,
} from "@/lib/dados/rituais";
import type {
  AlcanceRitual,
  CirculoRitual,
  DuracaoRitual,
  EfeitoResistencia,
  ElementoRitualFicha,
  ExecucaoRitual,
  FormatoArea,
  OrigemAprendizadoRitual,
  PericiaResistencia,
  TipoEfeitoRitual,
} from "@/lib/dados/rituais";
import type { Ritual, VarianteRitual } from "@/schemas/ficha";

export interface PropsModalNovoRitual {
  aberto: boolean;
  /** Ritual existente para editar; `null`/ausente = criação. */
  ritual?: Ritual | null;
  onFechar: () => void;
  onSalvar: (ritual: Ritual) => void;
}

interface RascunhoVariante {
  ativa: boolean;
  custoExtraPe: number;
  descricao: string;
  circuloMinimo: string;
  exigeAfinidade: boolean;
}

interface RascunhoRitual {
  id: string | null;
  nome: string;
  elemento: ElementoRitualFicha;
  circulo: CirculoRitual;
  origemAprendizado: OrigemAprendizadoRitual;
  execucao: ExecucaoRitual;
  execucaoDetalhe: string;
  alcance: AlcanceRitual;
  alcanceDetalhe: string;
  tipoEfeito: TipoEfeitoRitual;
  alvo: string;
  areaDetalhe: string;
  formatoArea: FormatoArea;
  duracaoTipo: DuracaoRitual;
  duracaoDetalhe: string;
  periciaResistencia: PericiaResistencia;
  efeitoResistencia: EfeitoResistencia;
  exigeComponentes: boolean;
  componentes: string;
  permiteRedirecionar: boolean;
  expressaoDano: string;
  descricao: string;
  referenciaPagina: string;
  sustentadoAtivo: boolean;
  discente: RascunhoVariante;
  verdadeira: RascunhoVariante;
}

const VARIANTE_VAZIA: RascunhoVariante = {
  ativa: false,
  custoExtraPe: 0,
  descricao: "",
  circuloMinimo: "",
  exigeAfinidade: false,
};

function rascunhoVazio(): RascunhoRitual {
  return {
    id: null,
    nome: "",
    elemento: "sangue",
    circulo: 1,
    origemAprendizado: "classe",
    execucao: "padrao",
    execucaoDetalhe: "",
    alcance: "curto",
    alcanceDetalhe: "",
    tipoEfeito: "alvo",
    alvo: "",
    areaDetalhe: "",
    formatoArea: "esfera",
    duracaoTipo: "instantanea",
    duracaoDetalhe: "",
    periciaResistencia: "vontade",
    efeitoResistencia: "anula",
    exigeComponentes: true,
    componentes: "",
    permiteRedirecionar: false,
    expressaoDano: "",
    descricao: "",
    referenciaPagina: "",
    sustentadoAtivo: false,
    discente: { ...VARIANTE_VAZIA },
    verdadeira: { ...VARIANTE_VAZIA },
  };
}

function rascunhoDeRitual(ritual: Ritual): RascunhoRitual {
  const varianteParaRascunho = (variante?: VarianteRitual): RascunhoVariante =>
    variante
      ? {
          ativa: true,
          custoExtraPe: variante.custoExtraPe,
          descricao: variante.descricao,
          circuloMinimo: variante.circuloMinimo === undefined ? "" : String(variante.circuloMinimo),
          exigeAfinidade: variante.exigeAfinidade === true,
        }
      : { ...VARIANTE_VAZIA };

  return {
    id: ritual.id,
    nome: ritual.nome,
    elemento: ritual.elemento,
    circulo: ritual.circulo ?? 1,
    origemAprendizado: ritual.origemAprendizado ?? "outro",
    execucao: ritual.execucao ?? "padrao",
    execucaoDetalhe: ritual.execucaoDetalhe ?? "",
    alcance: ritual.alcance ?? "curto",
    alcanceDetalhe: ritual.alcanceDetalhe ?? "",
    tipoEfeito: ritual.tipoEfeito ?? "alvo",
    alvo: ritual.alvo ?? "",
    areaDetalhe: ritual.areaDetalhe ?? "",
    formatoArea: ritual.formatoArea ?? "esfera",
    duracaoTipo: ritual.duracaoTipo ?? "instantanea",
    duracaoDetalhe: ritual.duracaoDetalhe ?? "",
    periciaResistencia: ritual.periciaResistencia ?? "vontade",
    efeitoResistencia: ritual.efeitoResistencia ?? "anula",
    exigeComponentes:
      ritual.exigeComponentes ?? (ritual.elemento !== "medo" && ritual.elemento !== "generico"),
    componentes: ritual.componentes ?? "",
    permiteRedirecionar: ritual.permiteRedirecionar === true,
    expressaoDano: ritual.expressaoDano ?? "",
    descricao: ritual.descricao,
    referenciaPagina: ritual.referenciaPagina ?? "",
    sustentadoAtivo: ritual.sustentadoAtivo === true,
    discente: varianteParaRascunho(ritual.discente),
    verdadeira: varianteParaRascunho(ritual.verdadeira),
  };
}

function numeroInteiro(texto: string): number | null {
  const limpo = texto.trim();
  if (limpo.length === 0) return null;
  const numero = Number(limpo);
  return Number.isInteger(numero) ? numero : null;
}

function montarVariante(rascunho: RascunhoVariante): VarianteRitual | undefined {
  if (!rascunho.ativa) return undefined;
  const circulo = numeroInteiro(rascunho.circuloMinimo);
  return {
    custoExtraPe: Math.max(0, Math.trunc(rascunho.custoExtraPe)),
    descricao: rascunho.descricao.trim(),
    ...(circulo !== null && circulo >= 1 && circulo <= 4
      ? { circuloMinimo: circulo as CirculoRitual }
      : {}),
    ...(rascunho.exigeAfinidade ? { exigeAfinidade: true } : {}),
  };
}

/** Linha de interruptor com rótulo e descrição visíveis (acessível). */
function LinhaInterruptor({
  rotulo,
  descricao,
  ligado,
  desabilitado = false,
  onAlternar,
}: {
  rotulo: string;
  descricao?: string;
  ligado: boolean;
  desabilitado?: boolean;
  onAlternar: (valor: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">{rotulo}</p>
        {descricao ? (
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{descricao}</p>
        ) : null}
      </div>
      <Interruptor
        ativado={ligado}
        onAlternar={onAlternar}
        rotulo={rotulo}
        disabled={desabilitado}
      />
    </div>
  );
}

/** Modal de criação/edição de ritual em portal. */
export function ModalNovoRitual({
  aberto,
  ritual = null,
  onFechar,
  onSalvar,
}: PropsModalNovoRitual) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado, fechar } = usarModalFixo({ aberto, onFechar, caixaRef });
  const [rascunho, setRascunho] = useState<RascunhoRitual>(rascunhoVazio);
  const [erro, setErro] = useState<string | null>(null);
  const [guiasAbertos, setGuiasAbertos] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setRascunho(ritual ? rascunhoDeRitual(ritual) : rascunhoVazio());
    setErro(null);
    setGuiasAbertos(false);
  }, [aberto, ritual]);

  const custoBase = CUSTO_PE_POR_CIRCULO[rascunho.circulo];
  const custoDiscente = rascunho.discente.ativa ? rascunho.discente.custoExtraPe : 0;
  const custoVerdadeira = rascunho.verdadeira.ativa ? rascunho.verdadeira.custoExtraPe : 0;

  const opcoesElemento = useMemo(
    () => [
      ...ELEMENTOS_RITUAL.map((elemento) => ({
        valor: elemento.chave,
        rotulo: elemento.rotulo,
      })),
      ...(rascunho.elemento === "generico" || ritual?.elemento === "generico"
        ? [{ valor: "generico", rotulo: ROTULO_ELEMENTO_GENERICO }]
        : []),
    ],
    [rascunho.elemento, ritual?.elemento]
  );

  const alterar = <C extends keyof RascunhoRitual>(campo: C, valor: RascunhoRitual[C]) => {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
    setErro(null);
  };

  const alterarVariante = (
    forma: "discente" | "verdadeira",
    parcial: Partial<RascunhoVariante>
  ) => {
    setRascunho((atual) => ({
      ...atual,
      [forma]: { ...atual[forma], ...parcial },
    }));
    setErro(null);
  };

  const salvar = () => {
    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome do ritual.");
      return;
    }
    if (rascunho.discente.ativa && rascunho.discente.descricao.trim().length === 0) {
      setErro("Descreva o efeito da forma Discente ou desmarque a forma.");
      return;
    }
    if (rascunho.verdadeira.ativa && rascunho.verdadeira.descricao.trim().length === 0) {
      setErro("Descreva o efeito da forma Verdadeira ou desmarque a forma.");
      return;
    }
    const circuloMinimoDiscente = numeroInteiro(rascunho.discente.circuloMinimo);
    if (
      rascunho.discente.ativa &&
      rascunho.discente.circuloMinimo.trim().length > 0 &&
      (circuloMinimoDiscente === null || circuloMinimoDiscente < 1 || circuloMinimoDiscente > 4)
    ) {
      setErro("O círculo mínimo da forma Discente deve ser de 1 a 4.");
      return;
    }
    const circuloMinimoVerdadeira = numeroInteiro(rascunho.verdadeira.circuloMinimo);
    if (
      rascunho.verdadeira.ativa &&
      rascunho.verdadeira.circuloMinimo.trim().length > 0 &&
      (circuloMinimoVerdadeira === null ||
        circuloMinimoVerdadeira < 1 ||
        circuloMinimoVerdadeira > 4)
    ) {
      setErro("O círculo mínimo da forma Verdadeira deve ser de 1 a 4.");
      return;
    }
    if (rascunho.exigeComponentes && rascunho.elemento === "medo") {
      setErro("Rituais de Medo não usam componentes ritualísticos.");
      return;
    }

    const referencia = rascunho.referenciaPagina.trim();
    const textoOpcional = (valor: string) => {
      const limpo = valor.trim();
      return limpo.length > 0 ? limpo : undefined;
    };

    const ritualMontado: Ritual = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      elemento: rascunho.elemento,
      circulo: rascunho.circulo,
      custoPe: custoBase,
      origemAprendizado: rascunho.origemAprendizado,
      execucao: rascunho.execucao,
      ...(textoOpcional(rascunho.execucaoDetalhe)
        ? { execucaoDetalhe: textoOpcional(rascunho.execucaoDetalhe) }
        : {}),
      alcance: rascunho.alcance,
      ...(textoOpcional(rascunho.alcanceDetalhe)
        ? { alcanceDetalhe: textoOpcional(rascunho.alcanceDetalhe) }
        : {}),
      tipoEfeito: rascunho.tipoEfeito,
      ...(textoOpcional(rascunho.alvo) ? { alvo: textoOpcional(rascunho.alvo) } : {}),
      ...(textoOpcional(rascunho.areaDetalhe)
        ? { areaDetalhe: textoOpcional(rascunho.areaDetalhe) }
        : {}),
      ...(rascunho.tipoEfeito === "area" ? { formatoArea: rascunho.formatoArea } : {}),
      duracaoTipo: rascunho.duracaoTipo,
      ...(textoOpcional(rascunho.duracaoDetalhe)
        ? { duracaoDetalhe: textoOpcional(rascunho.duracaoDetalhe) }
        : {}),
      periciaResistencia: rascunho.periciaResistencia,
      efeitoResistencia: rascunho.efeitoResistencia,
      exigeComponentes: rascunho.elemento === "medo" ? false : rascunho.exigeComponentes,
      ...(textoOpcional(rascunho.componentes)
        ? { componentes: textoOpcional(rascunho.componentes) }
        : {}),
      ...(rascunho.permiteRedirecionar ? { permiteRedirecionar: true } : {}),
      ...(textoOpcional(rascunho.expressaoDano)
        ? { expressaoDano: textoOpcional(rascunho.expressaoDano) }
        : {}),
      descricao: rascunho.descricao,
      referenciaPagina: referencia.length > 0 ? referencia : null,
      // Editar um ritual vindo do catálogo não pode perder o vínculo nem o símbolo.
      ...(ritual?.catalogoId ? { catalogoId: ritual.catalogoId } : {}),
      ...(ritual?.simbolo ? { simbolo: ritual.simbolo } : {}),
      sustentadoAtivo: rascunho.sustentadoAtivo,
      ...(montarVariante(rascunho.discente)
        ? { discente: montarVariante(rascunho.discente) }
        : {}),
      ...(montarVariante(rascunho.verdadeira)
        ? { verdadeira: montarVariante(rascunho.verdadeira) }
        : {}),
    };

    onSalvar(ritualMontado);
    fechar();
  };

  if (!montado || !aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center print:hidden sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar formulário de ritual"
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
          "modal-entrada relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-popover text-foreground shadow-2xl shadow-black/80 sm:rounded-2xl",
          "motion-reduce:animate-none"
        )}
      >
        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            salvar();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ScrollText aria-hidden="true" className="h-4 w-4 text-accent" />
                {rascunho.id ? "Editar ritual" : "Novo ritual"}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                Estrutura mecânica do capítulo 5. O texto do efeito é livre e nunca vem do livro.
              </p>
            </div>
            <Botao variante="fantasma" tamanho="sm" onClick={fechar} aria-label="Fechar">
              <X aria-hidden="true" className="h-4 w-4" />
            </Botao>
          </header>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {erro ? (
              <AvisoEstado variante="erro" titulo="Verifique os dados">
                {erro}
              </AvisoEstado>
            ) : null}

            <section className="space-y-3" aria-label="Identidade e custo">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CampoTexto
                  id={`${idBase}-nome`}
                  rotulo="Nome"
                  obrigatorio
                  placeholder="Nome fictício ou do seu material"
                  value={rascunho.nome}
                  onChange={(evento) => alterar("nome", evento.target.value)}
                />
                <SelectCampo
                  id={`${idBase}-elemento`}
                  rotulo="Elemento"
                  value={rascunho.elemento}
                  onChange={(evento) => {
                    const elemento = evento.target.value as ElementoRitualFicha;
                    setRascunho((atual) => ({
                      ...atual,
                      elemento,
                      exigeComponentes: elemento === "medo" ? false : atual.exigeComponentes,
                    }));
                    setErro(null);
                  }}
                  opcoes={opcoesElemento}
                  dica={ajudaElemento(rascunho.elemento)}
                />
                <SelectCampo
                  id={`${idBase}-circulo`}
                  rotulo="Círculo"
                  value={String(rascunho.circulo)}
                  onChange={(evento) =>
                    alterar("circulo", Number(evento.target.value) as CirculoRitual)
                  }
                  opcoes={CIRCULOS_RITUAL.map((circulo) => ({
                    valor: String(circulo),
                    rotulo: `${circulo}º círculo · ${CUSTO_PE_POR_CIRCULO[circulo]} PE`,
                  }))}
                />
                <SelectCampo
                  id={`${idBase}-origem`}
                  rotulo="Origem do aprendizado"
                  value={rascunho.origemAprendizado}
                  onChange={(evento) =>
                    alterar("origemAprendizado", evento.target.value as OrigemAprendizadoRitual)
                  }
                  opcoes={ORIGENS_APRENDIZADO_RITUAL.map((origem) => ({
                    valor: origem.chave,
                    rotulo: origem.rotulo,
                  }))}
                  dica="Aprender Ritual consome uma vaga igual ao Intelecto."
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background/45 p-2.5">
                <Badge variante="destaque">Custo base: {custoBase} PE</Badge>
                {rascunho.discente.ativa ? (
                  <Badge variante="neutro">Discente: +{custoDiscente} PE</Badge>
                ) : null}
                {rascunho.verdadeira.ativa ? (
                  <Badge variante="neutro">Verdadeira: +{custoVerdadeira} PE</Badge>
                ) : null}
                <span className="text-[11px] text-muted-foreground">
                  O limite de PE por turno é conferido na conjuração.
                </span>
              </div>
            </section>

            <section className="space-y-3" aria-label="Ficha técnica">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Ficha técnica
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectCampo
                  id={`${idBase}-execucao`}
                  rotulo="Execução"
                  value={rascunho.execucao}
                  onChange={(evento) =>
                    alterar("execucao", evento.target.value as ExecucaoRitual)
                  }
                  opcoes={EXECUCOES_RITUAL.map((item) => ({
                    valor: item.chave,
                    rotulo: item.rotulo,
                  }))}
                />
                {rascunho.execucao === "outro" ? (
                  <CampoTexto
                    id={`${idBase}-execucao-detalhe`}
                    rotulo="Detalhe da execução"
                    placeholder="Ex.: 10 minutos"
                    value={rascunho.execucaoDetalhe}
                    onChange={(evento) => alterar("execucaoDetalhe", evento.target.value)}
                  />
                ) : null}
                <SelectCampo
                  id={`${idBase}-alcance`}
                  rotulo="Alcance"
                  value={rascunho.alcance}
                  onChange={(evento) => alterar("alcance", evento.target.value as AlcanceRitual)}
                  opcoes={ALCANCES_RITUAL.map((item) => ({
                    valor: item.chave,
                    rotulo:
                      item.metros === null
                        ? item.rotulo
                        : `${item.rotulo}${item.metros > 0 ? ` (${item.metros} m)` : ""}`,
                  }))}
                />
                <SelectCampo
                  id={`${idBase}-tipo-efeito`}
                  rotulo="Tipo de efeito"
                  value={rascunho.tipoEfeito}
                  onChange={(evento) =>
                    alterar("tipoEfeito", evento.target.value as TipoEfeitoRitual)
                  }
                  opcoes={TIPOS_EFEITO_RITUAL.map((item) => ({
                    valor: item.chave,
                    rotulo: item.rotulo,
                  }))}
                />
                {rascunho.tipoEfeito === "alvo" ? (
                  <CampoTexto
                    id={`${idBase}-alvo`}
                    rotulo="Alvo"
                    placeholder="Ex.: uma criatura"
                    value={rascunho.alvo}
                    onChange={(evento) => alterar("alvo", evento.target.value)}
                  />
                ) : null}
                {rascunho.tipoEfeito === "area" ? (
                  <>
                    <SelectCampo
                      id={`${idBase}-formato-area`}
                      rotulo="Formato da área"
                      value={rascunho.formatoArea}
                      onChange={(evento) =>
                        alterar("formatoArea", evento.target.value as FormatoArea)
                      }
                      opcoes={FORMATOS_AREA.map((item) => ({
                        valor: item.chave,
                        rotulo: item.rotulo,
                      }))}
                    />
                    <CampoTexto
                      id={`${idBase}-area-detalhe`}
                      rotulo="Medidas da área"
                      placeholder="Ex.: esfera de 6 m"
                      value={rascunho.areaDetalhe}
                      onChange={(evento) => alterar("areaDetalhe", evento.target.value)}
                    />
                  </>
                ) : null}
                <SelectCampo
                  id={`${idBase}-duracao`}
                  rotulo="Duração"
                  value={rascunho.duracaoTipo}
                  onChange={(evento) =>
                    alterar("duracaoTipo", evento.target.value as DuracaoRitual)
                  }
                  opcoes={DURACOES_RITUAL.map((item) => ({
                    valor: item.chave,
                    rotulo: item.rotulo,
                  }))}
                  dica={
                    DURACOES_RITUAL.find((item) => item.chave === rascunho.duracaoTipo)
                      ?.descricao
                  }
                />
                <CampoTexto
                  id={`${idBase}-duracao-detalhe`}
                  rotulo="Detalhe da duração (opcional)"
                  placeholder="Ex.: 3 rodadas"
                  value={rascunho.duracaoDetalhe}
                  onChange={(evento) => alterar("duracaoDetalhe", evento.target.value)}
                />
                <SelectCampo
                  id={`${idBase}-pericia-resistencia`}
                  rotulo="Perícia de resistência"
                  value={rascunho.periciaResistencia}
                  onChange={(evento) =>
                    alterar("periciaResistencia", evento.target.value as PericiaResistencia)
                  }
                  opcoes={PERICIAS_RESISTENCIA.map((item) => ({
                    valor: item.chave,
                    rotulo: item.rotulo,
                  }))}
                />
                <SelectCampo
                  id={`${idBase}-efeito-resistencia`}
                  rotulo="Se o alvo passar"
                  value={rascunho.efeitoResistencia}
                  onChange={(evento) =>
                    alterar("efeitoResistencia", evento.target.value as EfeitoResistencia)
                  }
                  opcoes={EFEITOS_RESISTENCIA.map((item) => ({
                    valor: item.chave,
                    rotulo: item.rotulo,
                  }))}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-background/45 p-3">
                  <LinhaInterruptor
                    rotulo="Exige componentes ritualísticos"
                    descricao={
                      rascunho.elemento === "medo"
                        ? "Medo nunca exige componentes."
                        : "Afinidade elemental dispensa os componentes."
                    }
                    ligado={rascunho.elemento !== "medo" && rascunho.exigeComponentes}
                    desabilitado={rascunho.elemento === "medo"}
                    onAlternar={(ligado) => alterar("exigeComponentes", ligado)}
                  />
                  {rascunho.exigeComponentes && rascunho.elemento !== "medo" ? (
                    <CampoTexto
                      id={`${idBase}-componentes`}
                      rotulo="Componentes (opcional)"
                      placeholder="Descrição livre"
                      value={rascunho.componentes}
                      onChange={(evento) => alterar("componentes", evento.target.value)}
                      className="mt-2"
                    />
                  ) : null}
                </div>
                <div className="space-y-2 rounded-lg border border-border bg-background/45 p-3">
                  <LinhaInterruptor
                    rotulo="Permite redirecionar"
                    descricao="Homebrew: o efeito pode mudar de alvo depois de conjurado."
                    ligado={rascunho.permiteRedirecionar}
                    onAlternar={(ligado) => alterar("permiteRedirecionar", ligado)}
                  />
                  <CampoTexto
                    id={`${idBase}-expressao-dano`}
                    rotulo="Expressão de efeito (opcional)"
                    placeholder="Ex.: 2d6+2"
                    value={rascunho.expressaoDano}
                    onChange={(evento) => alterar("expressaoDano", evento.target.value)}
                    dica="Usada pelo botão Rolar efeito quando o ritual causa dano."
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3" aria-label="Formas aprimoradas">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Formas aprimoradas
              </h3>
              {(["discente", "verdadeira"] as const).map((forma) => {
                const dados = rascunho[forma];
                const rotulo = forma === "discente" ? "Discente" : "Verdadeira";
                return (
                  <div
                    key={forma}
                    className={cn(
                      "rounded-lg border p-3",
                      dados.ativa ? "border-accent/45 bg-accent/5" : "border-border bg-background/40"
                    )}
                  >
                    <LinhaInterruptor
                      rotulo={`Forma ${rotulo}`}
                      descricao="Ative se o ritual tiver este aprimoramento."
                      ligado={dados.ativa}
                      onAlternar={(ligado) => alterarVariante(forma, { ativa: ligado })}
                    />
                    {dados.ativa ? (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <CampoNumeroFicha
                          id={`${idBase}-${forma}-custo`}
                          rotulo="Custo extra (PE)"
                          valor={dados.custoExtraPe}
                          minimo={0}
                          maximo={999}
                          onValor={(valor) => alterarVariante(forma, { custoExtraPe: valor })}
                        />
                        <SelectCampo
                          id={`${idBase}-${forma}-circulo`}
                          rotulo="Círculo mínimo (opcional)"
                          value={dados.circuloMinimo}
                          onChange={(evento) =>
                            alterarVariante(forma, { circuloMinimo: evento.target.value })
                          }
                          opcoes={[
                            { valor: "", rotulo: "Sem exigência extra" },
                            ...CIRCULOS_RITUAL.map((circulo) => ({
                              valor: String(circulo),
                              rotulo: `${circulo}º círculo`,
                            })),
                          ]}
                        />
                        <div className="sm:col-span-2">
                          <AreaTexto
                            id={`${idBase}-${forma}-descricao`}
                            rotulo="Descrição da forma"
                            linhas={2}
                            placeholder="O que muda nesta forma?"
                            value={dados.descricao}
                            onChange={(evento) =>
                              alterarVariante(forma, { descricao: evento.target.value })
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <LinhaInterruptor
                            rotulo="Exige Afinidade"
                            descricao="Só vale para elementos que aceitam Afinidade (nunca Medo)."
                            ligado={dados.exigeAfinidade}
                            onAlternar={(ligado) =>
                              alterarVariante(forma, { exigeAfinidade: ligado })
                            }
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </section>

            <section className="space-y-3" aria-label="Descrição e sustentação">
              <AreaTexto
                id={`${idBase}-descricao`}
                rotulo="Descrição do efeito"
                linhas={4}
                placeholder="Efeito, alvo, resistência e detalhes da sua mesa."
                value={rascunho.descricao}
                onChange={(evento) => alterar("descricao", evento.target.value)}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CampoTexto
                  id={`${idBase}-referencia`}
                  rotulo="Referência de página (opcional)"
                  placeholder="Ex.: p. 88 do meu material"
                  value={rascunho.referenciaPagina}
                  onChange={(evento) => alterar("referenciaPagina", evento.target.value)}
                />
                <div className="rounded-lg border border-border bg-background/45 p-3">
                  <LinhaInterruptor
                    rotulo="Começa sustentado"
                    descricao="Só um ritual pode ficar sustentado por vez."
                    ligado={rascunho.sustentadoAtivo}
                    onAlternar={(ligado) => alterar("sustentadoAtivo", ligado)}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-border bg-background/40 p-3">
              <button
                type="button"
                onClick={() => setGuiasAbertos((valor) => !valor)}
                aria-expanded={guiasAbertos}
                className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Guia rápido do capítulo 5
                <span aria-hidden="true">{guiasAbertos ? "−" : "+"}</span>
              </button>
              <div className="acordeao" data-aberto={guiasAbertos}>
                <div className="acordeao-conteudo">
                  <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
                    <li>· Custo base: 1º = 1 PE, 2º = 3 PE, 3º = 6 PE, 4º = 10 PE.</li>
                    <li>· Uma forma por conjuração; Discente/Verdadeira somam o custo extra.</li>
                    <li>· Concentração ruim = 15 + PE; terrível = 20 + PE; dano perde a concentração.</li>
                    <li>· Custo do Paranormal = 20 + PE; falha por 5+ perde 1 de Sanidade permanente.</li>
                    <li>· Medo não usa componentes nem afinidade: paga Sanidade permanente (1/2/3).</li>
                    <li>· Sustentado custa 1 PE por turno e só um fica ativo por ficha.</li>
                  </ul>
                </div>
              </div>
            </section>
          </div>

          <footer className="flex flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end">
            <Botao variante="contorno" tamanho="sm" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao type="submit" tamanho="sm">
              {rascunho.id ? "Salvar alterações" : "Adicionar ritual"}
            </Botao>
          </footer>
        </form>
      </div>
    </div>,
    document.body
  );
}

/** Texto de ajuda do elemento selecionado. */
function ajudaElemento(elemento: ElementoRitualFicha): string {
  if (elemento === "generico") {
    return `${ROTULO_ELEMENTO_GENERICO}: campo legado, sem afinidade nem componentes.`;
  }
  const definicao = ELEMENTOS_RITUAL.find((item) => item.chave === elemento);
  if (!definicao) return rotuloElementoRitual(elemento);
  return definicao.exigeComponentes
    ? "Exige componentes ritualísticos; Afinidade correspondente dispensa."
    : "Medo: sem componentes, sem Afinidade e sem teste de resistência.";
}
