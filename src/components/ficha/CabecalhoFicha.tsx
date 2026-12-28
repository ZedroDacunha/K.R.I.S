"use client";

/**
 * Cabeçalho da ficha (`/agentes/[id]`).
 *
 * - Identidade compacta com avatar (URL `http(s)` ou upload local e remoção) e
 *   formulário "Editar identidade" (nome, jogador, trilha, origem, referência,
 *   patente e prestígio), aberto a partir do menu `Opções`.
 * - Três barras vitais (PV, PE e Sanidade) com atual/máximo, controles rápidos,
 *   `temporario` separado e override de máximo (`sobrescreverMax`).
 * - Faixa de derivados somente leitura vinda do motor (`calcularResumoDerivados`
 *   e `calcularVitaisMaximos`) — nenhuma fórmula é reimplementada aqui.
 *
 * O topo da ficha guarda apenas o retorno para a lista e o botão `Opções`
 * (recebido em `menuOpcoes`): nada de faixa de salvamento nem de ações soltas.
 *
 * Apenas tokens CSS (`--vital-*`, `--estado-sobrecarga`, `bg-card`,
 * `border-border`, `ring-ring`…), sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Brain, Clock, Dices, HeartPulse, ShieldAlert, Skull, Upload } from "lucide-react";

import { BarraVital } from "@/components/ficha/BarraVital";
import { SeletorTrilha } from "@/components/ficha/SeletorTrilha";
import type { VarianteVital } from "@/components/ficha/BarraVital";
import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  cn,
} from "@/components/ui/controles";
import type { VarianteBadge } from "@/components/ui/controles";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import { trilhasDaClasse } from "@/lib/dados/habilidades/trilhas";
import { rotuloDaTrilha, sincronizarHabilidadesDaTrilha, trilhaDaFicha } from "@/lib/regras/trilhas";
import { ehCondicaoSistema } from "@/lib/regras/condicoesSistema";
import {
  ajustarPvDireto,
  DT_MEDICINA_ESTABILIZAR,
  encerrarMorrendo,
  lerEstadoFerimentos,
  LIMITE_TURNOS_MORRENDO,
  limiarMachucado,
  registrarInicioTurnoMorrendo,
  sincronizarCondicoesFerimentos,
  type TipoAlteracaoPv,
} from "@/lib/regras/ferimentos";
import {
  lerEfeitosInsanidade,
  promoverEfeitosParaMissao,
  rotuloDuracaoEscopo,
} from "@/lib/regras/insanidade";
import {
  ajustarSanidadeDireto,
  estabilizarEnlouquecendo,
  lerEstadoSanidade,
  LIMITE_RODADAS_ENLOUQUECENDO,
  limiarPerturbado,
  registrarRodadaEnlouquecendo,
  sincronizarCondicoesSanidade,
  type TipoAlteracaoSanidade,
} from "@/lib/regras/sanidade";
import type { ResumoDerivados } from "@/lib/regras/motor";
import type { VitalMaximo, VitaisMaximos } from "@/lib/regras/vitais";
import { ehDataUrlImagem, validarArquivoAvatar, validarAvatarUrl } from "@/lib/utils/avatar";
import { formatarDataHora } from "@/lib/utils/data";
import { iniciaisDeNome } from "@/lib/utils/texto";
import type { EstadoVital, Ficha, Vitais } from "@/schemas/ficha";

/** Chaves dos recursos vitais. */
type ChaveVital = keyof Vitais;

export interface PropsCabecalhoFicha {
  ficha: Ficha;
  /** Derivados calculados por `calcularResumoDerivados`. */
  resumoDerivados: ResumoDerivados;
  /** Máximos (calculado + override) por `calcularVitaisMaximos`. */
  vitaisCalculados: VitaisMaximos;
  /** Aplica um patch na ficha (o store recalcula os derivados). */
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  /** Botão `Opções` com salvamento, nuvem e ações secundárias. */
  menuOpcoes?: ReactNode;
  /** `true` enquanto o formulário de identidade está aberto. */
  identidadeAberta: boolean;
  /** Abre/fecha o formulário de identidade (vem do menu `Opções`). */
  aoAlternarIdentidade: () => void;
  modoReservaAlternativa?: boolean;
  /** Ajusta o PV atual passando pelo motor de ferimentos (botões rápidos). */
  onAlterarPvAtual?: (novoPvAtual: number) => void;
  /** Abre o modal de Dano/Perda de Vida/Cura na aba pedida. */
  aoAbrirModalPv?: (tipo?: TipoAlteracaoPv) => void;
  /** Ajusta a SAN atual passando pelo motor de Sanidade (botões rápidos). */
  onAlterarSanidadeAtual?: (novaSanAtual: number) => void;
  /** Abre o modal de Dano Mental/Cura na aba pedida. */
  aoAbrirModalSanidade?: (tipo?: TipoAlteracaoSanidade) => void;
  /** Avança um turno morrendo na cena (fornecido pela página). */
  aoRegistrarTurnoMorrendo?: () => void;
  /** Estabiliza o estado Morrendo sem curar nem zerar o contador. */
  aoEstabilizarMorrendo?: () => void;
  /** Avança uma rodada enlouquecendo na cena. */
  aoRegistrarRodadaEnlouquecendo?: () => void;
  /** Estabiliza Enlouquecendo sem curar SAN. */
  aoEstabilizarEnlouquecendo?: () => void;
  /** Abre a Tabela 5.1 de Efeitos de Insanidade. */
  aoAbrirModalInsanidade?: () => void;
  /** Ficha somente leitura: mostra badges, mas esconde as ações. */
  somenteLeitura?: boolean;
}

interface RascunhoIdentidade {
  nome: string;
  jogador: string;
  /** Slug da trilha oficial (`autoral` = texto livre em `subclasse`). */
  trilhaId: string;
  subclasse: string;
  origem: string;
  referenciaPagina: string;
  patente: string;
  /** Mantido como texto para aceitar digitação parcial ("", "-"). */
  prestigio: string;
  avatarUrl: string;
}

const ROTULO_CARGA: Record<
  ResumoDerivados["carga"]["estado"],
  { texto: string; variante: VarianteBadge }
> = {
  normal: { texto: "Normal", variante: "neutro" },
  sobrecarga: { texto: "Sobrecarga", variante: "alerta" },
  excedido: { texto: "Excedido", variante: "erro" },
};

const FORMATADOR_NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

/** Números derivados em PT-BR (ex.: 9 → "9", 10.5 → "10,5"). */
function formatarNumero(valor: number): string {
  return FORMATADOR_NUMERO.format(valor);
}

/** Cria o rascunho do painel de identidade a partir da ficha atual. */
function criarRascunho(ficha: Ficha): RascunhoIdentidade {
  return {
    nome: ficha.nome,
    jogador: ficha.jogador,
    trilhaId: ficha.trilhaId ?? (ficha.subclasse ? "autoral" : ""),
    subclasse: ficha.subclasse ?? "",
    origem: ficha.origem,
    referenciaPagina: ficha.referenciaPagina ?? "",
    patente: ficha.patente,
    prestigio: String(ficha.prestigio),
    avatarUrl: ficha.avatarUrl ?? "",
  };
}

/** Devolve uma cópia dos vitais com o patch aplicado só na chave pedida. */
function alterarVital(vitais: Vitais, chave: ChaveVital, parcial: Partial<EstadoVital>): Vitais {
  if (chave === "pv") return { ...vitais, pv: { ...vitais.pv, ...parcial } };
  if (chave === "pe") return { ...vitais, pe: { ...vitais.pe, ...parcial } };
  return { ...vitais, sanidade: { ...vitais.sanidade, ...parcial } };
}

/** Cabeçalho completo da ficha em edição. */
export function CabecalhoFicha({
  ficha,
  resumoDerivados,
  vitaisCalculados,
  onAtualizar,
  menuOpcoes,
  identidadeAberta,
  aoAlternarIdentidade,
  modoReservaAlternativa = false,
  onAlterarPvAtual,
  aoAbrirModalPv,
  onAlterarSanidadeAtual,
  aoAbrirModalSanidade,
  aoRegistrarTurnoMorrendo,
  aoEstabilizarMorrendo,
  aoRegistrarRodadaEnlouquecendo,
  aoEstabilizarEnlouquecendo,
  aoAbrirModalInsanidade,
  somenteLeitura = false,
}: PropsCabecalhoFicha) {
  const idBase = useId();
  const idPainelIdentidade = `${idBase}-identidade`;

  // Impacto automático da Origem pronta (vem do motor, nunca recalculado aqui).
  const origemNosVitais = vitaisCalculados.origem;
  const dicaOrigem = resumoDerivados.origem?.bonus.join(" · ");
  // Defesa: bônus da Origem + proteções vestidas, na mesma dica.
  const dicaDefesa = [
    dicaOrigem,
    ...resumoDerivados.protecao.equipadas.map(
      (entrada) => `${entrada.nome}: +${entrada.derivada.defesa} Defesa`
    ),
  ]
    .filter((linha): linha is string => Boolean(linha))
    .join(" · ");
  // Bônus de trilha nos vitais (hoje só Casca Grossa, em PV).
  const trilhaNosVitais = vitaisCalculados.trilha;
  const dicaVital = (valor: number | undefined, bonusTrilha?: number): string | undefined => {
    const linhas = [
      origemNosVitais && valor
        ? `${origemNosVitais.nome}: ${valor > 0 ? "+" : "−"}${Math.abs(valor)} no máximo`
        : null,
      trilhaNosVitais && bonusTrilha
        ? `${trilhaNosVitais.poder}: +${bonusTrilha} no máximo`
        : null,
    ].filter((linha): linha is string => Boolean(linha));
    return linhas.length > 0 ? linhas.join(" · ") : undefined;
  };

  // Ferimentos & Morte: o estado vem do motor puro, nunca é recalculado aqui.
  const pvMaxEfetivo = Math.max(0, vitaisCalculados.pv.maxEfetivo);
  const estadoFerimentos = lerEstadoFerimentos(
    ficha.condicoes,
    ficha.vitais.pv.atual,
    pvMaxEfetivo
  );
  const limiar = limiarMachucado(pvMaxEfetivo);
  const condicoesLivres = ficha.condicoes.filter((condicao) => !ehCondicaoSistema(condicao.id));

  // Sanidade & Insanidade: o estado também vem do motor puro.
  const sanMaxEfetivo = Math.max(0, vitaisCalculados.sanidade.maxEfetivo);
  const estadoSanidade = lerEstadoSanidade(
    ficha.condicoes,
    ficha.vitais.sanidade.atual,
    sanMaxEfetivo
  );
  const limiarSan = limiarPerturbado(sanMaxEfetivo);
  const efeitosInsanidade = lerEfeitosInsanidade(ficha.condicoes);
  const efeitosInsanidadeCena = efeitosInsanidade.filter(
    (efeito) => efeito.escopo === "cena"
  );
  const tituloEfeitosInsanidade = efeitosInsanidade
    .map(
      (efeito) =>
        `#${efeito.numero} ${efeito.tituloCurto} (${rotuloDuracaoEscopo(efeito.escopo)})`
    )
    .join(" · ");
  const temEstadoSanidade =
    estadoSanidade.perturbado ||
    estadoSanidade.enlouquecendo ||
    estadoSanidade.estabilizado ||
    estadoSanidade.insano ||
    estadoSanidade.rodadasEnlouquecendo > 0 ||
    efeitosInsanidade.length > 0;

  const temEstadoFerimentos =
    estadoFerimentos.machucado ||
    estadoFerimentos.inconsciente ||
    estadoFerimentos.morrendo ||
    estadoFerimentos.morto ||
    estadoFerimentos.turnosMorrendo > 0;

  const promoverEfeitosInsanidade = () => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: promoverEfeitosParaMissao(atual.condicoes).condicoes,
    }));
  };

  const ajustarPvAtual = (novoPvAtual: number) => {
    if (onAlterarPvAtual) {
      onAlterarPvAtual(novoPvAtual);
      return;
    }
    // Fallback para usos isolados do cabeçalho: mantém a mesma matemática.
    const resultado = ajustarPvDireto(
      ficha.vitais.pv.atual,
      novoPvAtual,
      pvMaxEfetivo,
      ficha.condicoes
    );
    onAtualizar({
      vitais: alterarVital(ficha.vitais, "pv", { atual: resultado.pvAtual }),
      condicoes: resultado.condicoes,
    });
  };

  const registrarTurnoMorrendo = () => {
    if (aoRegistrarTurnoMorrendo) {
      aoRegistrarTurnoMorrendo();
      return;
    }
    const proximo = registrarInicioTurnoMorrendo(estadoFerimentos);
    onAtualizar({
      condicoes: sincronizarCondicoesFerimentos(ficha.condicoes, proximo),
    });
  };

  const ajustarSanidadeAtual = (novaSanAtual: number) => {
    if (onAlterarSanidadeAtual) {
      onAlterarSanidadeAtual(novaSanAtual);
      return;
    }
    const resultado = ajustarSanidadeDireto(
      ficha.vitais.sanidade.atual,
      novaSanAtual,
      sanMaxEfetivo,
      ficha.condicoes
    );
    onAtualizar({
      vitais: alterarVital(ficha.vitais, "sanidade", { atual: resultado.sanAtual }),
      condicoes: resultado.condicoes,
    });
  };

  const registrarRodadaSanidade = () => {
    if (aoRegistrarRodadaEnlouquecendo) {
      aoRegistrarRodadaEnlouquecendo();
      return;
    }
    const proximo = registrarRodadaEnlouquecendo(estadoSanidade);
    onAtualizar({
      condicoes: sincronizarCondicoesSanidade(ficha.condicoes, proximo),
    });
  };

  const estabilizarSanidade = () => {
    if (aoEstabilizarEnlouquecendo) {
      aoEstabilizarEnlouquecendo();
      return;
    }
    const proximo = estabilizarEnlouquecendo(estadoSanidade);
    onAtualizar({
      condicoes: sincronizarCondicoesSanidade(ficha.condicoes, proximo),
    });
  };

  const estabilizarMorrendo = () => {
    if (aoEstabilizarMorrendo) {
      aoEstabilizarMorrendo();
      return;
    }
    const proximo = encerrarMorrendo(estadoFerimentos);
    onAtualizar({
      condicoes: sincronizarCondicoesFerimentos(ficha.condicoes, proximo),
    });
  };

  const [rascunho, setRascunho] = useState<RascunhoIdentidade | null>(null);
  const [erroIdentidade, setErroIdentidade] = useState<string | null>(null);
  const [erroAvatar, setErroAvatar] = useState<string | null>(null);
  const entradaAvatarRef = useRef<HTMLInputElement | null>(null);

  // O formulário é controlado pelo menu `Opções`: ao abrir, parte da ficha atual.
  const fichaRef = useRef(ficha);
  fichaRef.current = ficha;

  useEffect(() => {
    setErroIdentidade(null);
    setErroAvatar(null);
    if (!identidadeAberta) {
      setRascunho(null);
      return;
    }
    setRascunho(criarRascunho(fichaRef.current));
  }, [identidadeAberta]);

  const fecharEdicao = () => {
    setErroIdentidade(null);
    setErroAvatar(null);
    aoAlternarIdentidade();
  };

  const alterarRascunho = (parcial: Partial<RascunhoIdentidade>) => {
    setRascunho((atual) => (atual ? { ...atual, ...parcial } : atual));
  };

  const alterarAvatar = (valor: string) => {
    alterarRascunho({ avatarUrl: valor });
    setErroAvatar(valor.trim().length > 0 ? validarAvatarUrl(valor) : null);
  };

  const selecionarArquivoAvatar = (arquivo: File | undefined) => {
    if (!arquivo) return;

    const problemaArquivo = validarArquivoAvatar(arquivo);
    if (problemaArquivo) {
      setErroAvatar(problemaArquivo);
      return;
    }

    const leitor = new FileReader();
    leitor.onload = () => {
      const resultado = typeof leitor.result === "string" ? leitor.result : "";
      const problema = validarAvatarUrl(resultado);
      if (problema) {
        setErroAvatar(problema);
        return;
      }
      setErroAvatar(null);
      alterarRascunho({ avatarUrl: resultado });
    };
    leitor.onerror = () =>
      setErroAvatar("Não foi possível ler a imagem escolhida. Tente outro arquivo.");
    leitor.readAsDataURL(arquivo);
  };

  const aplicarIdentidade = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErroIdentidade("O nome do agente é obrigatório.");
      return;
    }

    const prestigio = Number(rascunho.prestigio);
    if (rascunho.prestigio.trim().length === 0 || !Number.isInteger(prestigio) || prestigio < 0) {
      setErroIdentidade("Prestígio deve ser um número inteiro maior ou igual a 0.");
      return;
    }

    const problemaAvatar = validarAvatarUrl(rascunho.avatarUrl);
    if (problemaAvatar) {
      setErroAvatar(problemaAvatar);
      return;
    }

    const subclasse = rascunho.subclasse.trim();
    const referencia = rascunho.referenciaPagina.trim();
    const patente = rascunho.patente.trim();
    const avatarUrl = rascunho.avatarUrl.trim();

    // Trilha oficial = slug; autoral = texto livre em `subclasse`; vazio = sem
    // trilha. Os poderes acompanham a escolha e o NEX na hora de salvar.
    const trilhaOficial = trilhaDaFicha(ficha.classe, rascunho.trilhaId);
    const trilhaId = trilhaOficial?.chave ?? null;
    const subclasseFinal = trilhaOficial ? null : subclasse.length > 0 ? subclasse : null;

    onAtualizar((atual) => ({
      ...atual,
      nome,
      jogador: rascunho.jogador,
      trilhaId,
      subclasse: subclasseFinal,
      origem: rascunho.origem,
      referenciaPagina: referencia.length > 0 ? referencia : null,
      patente: patente.length > 0 ? patente : atual.patente,
      prestigio,
      avatarUrl: avatarUrl.length > 0 ? avatarUrl : null,
      habilidades: sincronizarHabilidadesDaTrilha(
        atual.habilidades,
        atual.classe,
        trilhaId,
        atual.progressao.nex
      ),
    }));
    fecharEdicao();
  };

  const atualizarVital = (chave: ChaveVital, parcial: Partial<EstadoVital>) => {
    onAtualizar((atual) => ({
      ...atual,
      vitais: alterarVital(atual.vitais, chave, parcial),
    }));
  };

  const classe = CLASSES_POR_CHAVE[ficha.classe];

  return (
    <div className="space-y-4">
      {/* Topo: retorno + menu Opções (nada mais) */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/agentes"
          title="Voltar para a lista de agentes"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Voltar
        </Link>
        {menuOpcoes}
      </div>

      {/* Identidade */}
      <header className="border-b border-border bg-transparent pb-4 pt-1">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {ficha.avatarUrl ? (
            <img
              src={ficha.avatarUrl}
              alt={`Avatar de ${ficha.nome}`}
              width={72}
              height={72}
              className={cn(
                "h-16 w-16 shrink-0 rounded-md border border-border object-cover sm:h-[72px] sm:w-[72px]",
                ficha.vitais.pv.atual <= 0
                  ? "shadow-[0_0_22px_hsl(var(--vital-pv)/.28)]"
                  : ficha.vitais.sanidade.atual <= 0
                    ? "shadow-[0_0_22px_hsl(var(--vital-sanidade)/.28)]"
                    : "shadow-[0_0_18px_hsl(var(--accent)/.12)]"
              )}
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                "flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-base font-semibold text-muted-foreground sm:h-[72px] sm:w-[72px]",
                ficha.vitais.pv.atual <= 0
                  ? "shadow-[0_0_22px_hsl(var(--vital-pv)/.28)]"
                  : ficha.vitais.sanidade.atual <= 0
                    ? "shadow-[0_0_22px_hsl(var(--vital-sanidade)/.28)]"
                    : "shadow-[0_0_18px_hsl(var(--accent)/.12)]"
              )}
            >
              {iniciaisDeNome(ficha.nome)}
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <h1
              className="truncate text-[1.75rem] font-bold leading-[1.15] tracking-[0.01em] text-foreground"
              title={`Atualizada em ${formatarDataHora(ficha.atualizadoEm)}`}
            >
              {ficha.nome}
            </h1>
            <p className="text-sm text-muted-foreground">
              {classe.rotulo}
              {rotuloDaTrilha(ficha) ? ` · ${rotuloDaTrilha(ficha)}` : ""}
              {ficha.origem.trim().length > 0 ? ` · Origem: ${ficha.origem}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variante="destaque">NEX {ficha.progressao.nex}%</Badge>
              <Badge variante="neutro">{ficha.patente}</Badge>
              <Badge variante="neutro" title="Prestígio">
                Prestígio {ficha.prestigio}
              </Badge>
              {ficha.jogador.trim().length > 0 ? (
                <Badge variante="neutro" title="Jogador">
                  {ficha.jogador}
                </Badge>
              ) : null}
              {ficha.referenciaPagina ? (
                <Badge variante="neutro" title="Referência de página do seu material">
                  p. {ficha.referenciaPagina}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {identidadeAberta && rascunho ? (
          <form
            id={idPainelIdentidade}
            aria-label="Editar identidade do agente"
            onSubmit={(evento) => {
              evento.preventDefault();
              aplicarIdentidade();
            }}
            className="anim-entrada mt-4 space-y-3 border-t border-border pt-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoTexto
                id={`${idBase}-nome`}
                rotulo="Nome do agente"
                obrigatorio
                value={rascunho.nome}
                onChange={(evento) => alterarRascunho({ nome: evento.target.value })}
              />
              <CampoTexto
                id={`${idBase}-jogador`}
                rotulo="Jogador"
                value={rascunho.jogador}
                onChange={(evento) => alterarRascunho({ jogador: evento.target.value })}
              />
              {trilhasDaClasse(ficha.classe).length > 0 ? (
                <SeletorTrilha
                  classe={ficha.classe}
                  nex={ficha.progressao.nex}
                  valor={
                    trilhaDaFicha(ficha.classe, rascunho.trilhaId)?.chave ??
                    (rascunho.trilhaId === "autoral" || rascunho.subclasse.length > 0
                      ? "autoral"
                      : "")
                  }
                  nomeAutoral={rascunho.subclasse}
                  onChange={(valor) => {
                    // Autoral mantém o nome já digitado; as demais limpam.
                    alterarRascunho({
                      trilhaId: valor,
                      ...(valor === "autoral" ? {} : { subclasse: "" }),
                    });
                  }}
                  rotulo="Trilha"
                />
              ) : null}
              {trilhasDaClasse(ficha.classe).length === 0 ||
              rascunho.trilhaId === "autoral" ||
              (rascunho.trilhaId !== "" && trilhaDaFicha(ficha.classe, rascunho.trilhaId) === null) ? (
                <CampoTexto
                  id={`${idBase}-subclasse`}
                  rotulo="Nome da trilha"
                  placeholder="Texto livre"
                  value={rascunho.subclasse}
                  onChange={(evento) => alterarRascunho({ subclasse: evento.target.value })}
                />
              ) : null}
              <CampoTexto
                id={`${idBase}-origem`}
                rotulo="Origem"
                value={rascunho.origem}
                onChange={(evento) => alterarRascunho({ origem: evento.target.value })}
              />
              <CampoTexto
                id={`${idBase}-referencia`}
                rotulo="Referência de página (opcional)"
                placeholder="Só material do próprio usuário"
                value={rascunho.referenciaPagina}
                onChange={(evento) => alterarRascunho({ referenciaPagina: evento.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <CampoTexto
                  id={`${idBase}-patente`}
                  rotulo="Patente"
                  value={rascunho.patente}
                  onChange={(evento) => alterarRascunho({ patente: evento.target.value })}
                />
                <CampoNumeroFicha
                  id={`${idBase}-prestigio`}
                  rotulo="Prestígio"
                  valor={Number(rascunho.prestigio) || 0}
                  minimo={0}
                  onValor={(valor) => alterarRascunho({ prestigio: String(valor) })}
                />
              </div>
            </div>

            <div className="card-interativo rounded-md border border-border bg-background/70 p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {rascunho.avatarUrl.trim().length > 0 ? (
                  <img
                    src={rascunho.avatarUrl}
                    alt="Prévia do avatar"
                    width={56}
                    height={56}
                    className="h-14 w-14 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-sm font-semibold text-muted-foreground"
                  >
                    {iniciaisDeNome(rascunho.nome)}
                  </span>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  {ehDataUrlImagem(rascunho.avatarUrl) ? (
                    <p className="text-xs text-muted-foreground">
                      Imagem embutida · {Math.ceil(rascunho.avatarUrl.length / 1024)} KB
                    </p>
                  ) : (
                    <CampoTexto
                      id={`${idBase}-avatar-url`}
                      rotulo="URL do avatar (http ou https)"
                      placeholder="https://exemplo.local/avatar.png"
                      value={rascunho.avatarUrl}
                      onChange={(evento) => alterarAvatar(evento.target.value)}
                      erro={erroAvatar}
                    />
                  )}

                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={entradaAvatarRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      aria-label="Selecionar imagem de avatar (PNG, JPEG ou WebP até 500 KB)"
                      onChange={(evento) => {
                        selecionarArquivoAvatar(evento.target.files?.[0]);
                        evento.target.value = "";
                      }}
                    />
                    <Botao
                      variante="contorno"
                      tamanho="sm"
                      onClick={() => entradaAvatarRef.current?.click()}
                    >
                      <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                      Enviar imagem
                    </Botao>
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() => {
                        alterarRascunho({ avatarUrl: "" });
                        setErroAvatar(null);
                      }}
                      disabled={rascunho.avatarUrl.trim().length === 0}
                    >
                      Remover avatar
                    </Botao>
                  </div>

                  {ehDataUrlImagem(rascunho.avatarUrl) && erroAvatar ? (
                    <p className="text-[11px] text-vital-pv">{erroAvatar}</p>
                  ) : null}
                </div>
              </div>
            </div>

            {erroIdentidade ? (
              <AvisoEstado variante="erro" titulo="Verifique os dados">
                {erroIdentidade}
              </AvisoEstado>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Botao variante="contorno" tamanho="sm" onClick={fecharEdicao}>
                Cancelar
              </Botao>
              <Botao type="submit" tamanho="sm">
                Salvar identidade
              </Botao>
            </div>
          </form>
        ) : null}
      </header>

      {/* Recursos vitais */}
      <section aria-label="Recursos vitais" className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <BlocoVital
          chave="pv"
          rotulo="PV"
          variante="pv"
          estado={ficha.vitais.pv}
          vital={vitaisCalculados.pv}
          dicaOrigem={dicaVital(origemNosVitais?.pv, trilhaNosVitais?.pv)}
          onPatch={(parcial) => atualizarVital("pv", parcial)}
          onAlterarAtual={ajustarPvAtual}
          desabilitarEdicaoAtual={estadoFerimentos.morto}
        />
        <BlocoVital
          chave="pe"
          rotulo="PE"
          variante="pe"
          estado={ficha.vitais.pe}
          vital={vitaisCalculados.pe}
          dicaOrigem={dicaVital(origemNosVitais?.pe)}
          onPatch={(parcial) => atualizarVital("pe", parcial)}
        />
        <BlocoVital
          chave="sanidade"
          rotulo="Sanidade"
          variante="sanidade"
          estado={ficha.vitais.sanidade}
          vital={vitaisCalculados.sanidade}
          dicaOrigem={dicaVital(origemNosVitais?.sanidade)}
          onPatch={(parcial) => atualizarVital("sanidade", parcial)}
          onAlterarAtual={ajustarSanidadeAtual}
          desabilitarEdicaoAtual={estadoSanidade.insano}
        />
      </section>

      {/* Ferimentos & Morte: badges e micro-ações sempre à mão. */}
      <section
        aria-label="Ferimentos e morte"
        className="flex flex-wrap items-center gap-1.5 rounded-md border border-border/60 bg-card/40 px-3 py-2 print:border-0 print:bg-transparent print:px-0"
      >
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Ferimentos &amp; Morte
        </h2>

        {estadoFerimentos.machucado ? (
          <Badge
            variante="alerta"
            title={`PV atual menor ou igual a ${limiar} (metade do PV máximo, arredondada para baixo). Sem penalidades automáticas.`}
          >
            Machucado
          </Badge>
        ) : null}
        {estadoFerimentos.inconsciente ? (
          <Badge
            variante="alerta"
            title="Fica inconsciente ao chegar a 0 PV. Qualquer cura de pelo menos 1 PV encerra apenas este estado."
          >
            Inconsciente
          </Badge>
        ) : null}
        {estadoFerimentos.morrendo ? (
          <Badge
            variante="erro"
            title={`Está morrendo: ${estadoFerimentos.turnosMorrendo}/${LIMITE_TURNOS_MORRENDO} turnos nesta cena. Estabilizar encerra o estado, mas não zera o contador.`}
          >
            <Clock aria-hidden="true" className="h-3 w-3" />
            Morrendo {estadoFerimentos.turnosMorrendo}/{LIMITE_TURNOS_MORRENDO}
          </Badge>
        ) : estadoFerimentos.turnosMorrendo > 0 && !estadoFerimentos.morto ? (
          <Badge
            variante="alerta"
            title={`Risco de morte: ${estadoFerimentos.turnosMorrendo}/${LIMITE_TURNOS_MORRENDO} turnos morrendo nesta cena. O contador só zera em Nova cena ou ao reverter a morte.`}
          >
            Risco de morte {estadoFerimentos.turnosMorrendo}/{LIMITE_TURNOS_MORRENDO}
          </Badge>
        ) : null}
        {estadoFerimentos.morto ? (
          <Badge
            variante="erro"
            title="Personagem morto. Reverta a morte apenas para corrigir um engano."
          >
            <Skull aria-hidden="true" className="h-3 w-3" />
            Morto
          </Badge>
        ) : null}

        {!temEstadoFerimentos ? (
          <span className="text-[11px] text-muted-foreground">Sem ferimentos ativos.</span>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 print:hidden">
          {!somenteLeitura && aoAbrirModalPv ? (
            <Botao
              variante="contorno"
              tamanho="sm"
              className="min-h-11"
              disabled={estadoFerimentos.morto}
              title={
                estadoFerimentos.morto
                  ? "Reverta a morte na aba Descrição antes de alterar o PV"
                  : "Dano, Perda de Vida ou Cura"
              }
              onClick={() => aoAbrirModalPv("dano")}
            >
              <HeartPulse aria-hidden="true" className="h-3.5 w-3.5" />
              Dano / Cura
            </Botao>
          ) : null}

          {!somenteLeitura && estadoFerimentos.morrendo && !estadoFerimentos.morto ? (
            <>
              <Botao
                variante="contorno"
                tamanho="sm"
                className="min-h-11"
                title="Avança a contagem de turnos morrendo nesta cena. No terceiro turno, o personagem morre."
                onClick={registrarTurnoMorrendo}
              >
                <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                +1 Turno morrendo
              </Botao>
              <Botao
                variante="contorno"
                tamanho="sm"
                className="min-h-11"
                title={`Encerra o estado Morrendo (teste de Medicina DT ${DT_MEDICINA_ESTABILIZAR} na mesa). Não cura e não zera o contador da cena.`}
                onClick={estabilizarMorrendo}
              >
                <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
                Estabilizar (Med. DT {DT_MEDICINA_ESTABILIZAR})
              </Botao>
            </>
          ) : null}
        </div>
      </section>

      {/* Sanidade & Insanidade: badges e micro-ações sempre à mão. */}
      <section
        aria-label="Sanidade e insanidade"
        className="flex flex-wrap items-center gap-1.5 rounded-md border border-border/60 bg-card/40 px-3 py-2 print:border-0 print:bg-transparent print:px-0"
      >
        <h2 className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <Brain aria-hidden="true" className="h-3 w-3" />
          Sanidade &amp; Insanidade
        </h2>

        {estadoSanidade.perturbado ? (
          <Badge
            variante="alerta"
            title={`SAN atual abaixo da metade (${limiarSan} ou menos). Sem penalidades automáticas.`}
          >
            Perturbado
          </Badge>
        ) : null}
        {estadoSanidade.enlouquecendo ? (
          <Badge
            variante="erro"
            title={`Chegou a 0 SAN: ${estadoSanidade.rodadasEnlouquecendo}/${LIMITE_RODADAS_ENLOUQUECENDO} rodadas nesta cena. Sem estabilizar, fica Insano na terceira.`}
          >
            <Clock aria-hidden="true" className="h-3 w-3" />
            Enlouquecendo {estadoSanidade.rodadasEnlouquecendo}/{LIMITE_RODADAS_ENLOUQUECENDO}
          </Badge>
        ) : null}
        {estadoSanidade.estabilizado ? (
          <Badge
            variante="alerta"
            title="Sanidade 0, estabilizado antes da terceira rodada. Cura de pelo menos 1 SAN encerra este estado."
          >
            Estabilizado
          </Badge>
        ) : null}
        {estadoSanidade.insano ? (
          <Badge
            variante="erro"
            title="Personagem injogável: a ficha é entregue ao mestre. Reverta apenas para corrigir um engano."
          >
            <Skull aria-hidden="true" className="h-3 w-3" />
            Insano
          </Badge>
        ) : null}

        {efeitosInsanidade.length > 0 ? (
          !somenteLeitura && aoAbrirModalInsanidade ? (
            <button
              type="button"
              onClick={aoAbrirModalInsanidade}
              title={`Efeitos ativos: ${tituloEfeitosInsanidade}`}
              aria-label={`Abrir Tabela de Insanidade: ${efeitosInsanidade.length} efeito(s) ativo(s)`}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-vital-sanidade/40 bg-vital-sanidade/10 px-2.5 py-1 text-[10px] font-semibold text-vital-sanidade transicao-ui hover:bg-vital-sanidade/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none sm:min-h-0 print:hidden"
            >
              <Dices aria-hidden="true" className="h-3 w-3" />
              Insanidade ({efeitosInsanidade.length})
            </button>
          ) : (
            <span
              title={`Efeitos ativos: ${tituloEfeitosInsanidade}`}
              className="inline-flex items-center gap-1 rounded-full border border-vital-sanidade/40 bg-vital-sanidade/10 px-2.5 py-1 text-[10px] font-semibold text-vital-sanidade"
            >
              <Dices aria-hidden="true" className="h-3 w-3" />
              Insanidade ({efeitosInsanidade.length})
            </span>
          )
        ) : null}

        {!somenteLeitura && ficha.vitais.sanidade.atual === 0 && efeitosInsanidadeCena.length > 0 ? (
          <Botao
            variante="contorno"
            tamanho="sm"
            className="min-h-11 print:hidden"
            onClick={promoverEfeitosInsanidade}
            title="Com SAN 0, os efeitos de cena passam a durar até o fim da missão."
          >
            Travá-los até o fim da missão
          </Botao>
        ) : null}

        {!temEstadoSanidade ? (
          <span className="text-[11px] text-muted-foreground">Sem estados de insanidade ativos.</span>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 print:hidden">
          {!somenteLeitura && aoAbrirModalSanidade ? (
            <Botao
              variante="contorno"
              tamanho="sm"
              className="min-h-11"
              disabled={estadoSanidade.insano}
              title={
                estadoSanidade.insano
                  ? "Reverta a insanidade na aba Descrição antes de alterar a SAN"
                  : "Dano Mental ou Cura de Sanidade"
              }
              onClick={() => aoAbrirModalSanidade("danoMental")}
            >
              <Brain aria-hidden="true" className="h-3.5 w-3.5" />
              Dano / Cura
            </Botao>
          ) : null}

          {!somenteLeitura && estadoSanidade.enlouquecendo && !estadoSanidade.insano ? (
            <>
              <Botao
                variante="contorno"
                tamanho="sm"
                className="min-h-11"
                title="Avança uma rodada enlouquecendo. Na terceira, o personagem fica Insano."
                onClick={registrarRodadaSanidade}
              >
                <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                +1 Rodada
              </Botao>
              <Botao
                variante="contorno"
                tamanho="sm"
                className="min-h-11"
                title="Encerra Enlouquecendo sem curar SAN e sem zerar o contador."
                onClick={estabilizarSanidade}
              >
                <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
                Estabilizar
              </Botao>
            </>
          ) : null}
        </div>
      </section>

      {modoReservaAlternativa ? (
        <p className="text-[10px] text-muted-foreground" title="Regra opcional ativa nesta ficha">
          Reserva alternativa ativa
        </p>
      ) : null}

      {/* Derivados */}
      <section
        aria-label="Derivados calculados pelo motor"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border/60 bg-border/50 sm:grid-cols-3 lg:grid-cols-5"
      >
        <ItemDerivado
          rotulo="Defesa"
          valor={String(resumoDerivados.defesa)}
          title={dicaDefesa.length > 0 ? dicaDefesa : undefined}
        />
        <ItemDerivado
          rotulo="Deslocamento"
          valor={`${formatarNumero(resumoDerivados.deslocamento.metros)} m · ${formatarNumero(
            resumoDerivados.deslocamento.quadrados
          )} q`}
        />
        <ItemDerivado
          rotulo="Limite PE/turno"
          valor={String(ficha.progressao.limitePePorTurno)}
          title={dicaOrigem}
        />
        <ItemDerivado
          rotulo="DT de Rituais"
          valor={String(resumoDerivados.dtRitual)}
          title={
            resumoDerivados.origem?.bonus.length
              ? "A DT usa o limite de PE por turno base, sem o bônus de Origem"
              : undefined
          }
        />
        <ItemDerivado
          rotulo="Carga"
          valor={`${formatarNumero(resumoDerivados.carga.usado)} / ${formatarNumero(
            resumoDerivados.carga.espacosMax
          )}`}
          extra={
            <Badge variante={ROTULO_CARGA[resumoDerivados.carga.estado].variante}>
              {ROTULO_CARGA[resumoDerivados.carga.estado].texto}
            </Badge>
          }
        />
      </section>

      {/* Condições ativas */}
      {condicoesLivres.length > 0 ? (
        <section aria-label="Condições ativas" className="flex flex-wrap items-center gap-1.5">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Condições ativas
          </h2>
          {condicoesLivres.map((condicao) => (
            <Badge key={condicao.id} variante="alerta" title={condicao.descricao || undefined}>
              {condicao.nome}
              {condicao.duracao ? ` · ${condicao.duracao}` : ""}
            </Badge>
          ))}
        </section>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bloco de recurso vital
// ---------------------------------------------------------------------------

interface PropsBlocoVital {
  chave: ChaveVital;
  rotulo: string;
  variante: VarianteVital;
  estado: EstadoVital;
  vital: VitalMaximo;
  /** Impacto automático da Origem neste recurso (tooltip). */
  dicaOrigem?: string;
  onPatch: (parcial: Partial<EstadoVital>) => void;
  /** Ajuste do valor atual com a regra própria do recurso (PV). */
  onAlterarAtual?: (valor: number) => void;
  /** Esconde os controles de atual (ex.: personagem morto). */
  desabilitarEdicaoAtual?: boolean;
}

/** Barra vital com controles rápidos, temporário e override de máximo. */
function BlocoVital({
  rotulo,
  variante,
  estado,
  vital,
  dicaOrigem,
  onPatch,
  onAlterarAtual,
  desabilitarEdicaoAtual = false,
}: PropsBlocoVital) {
  const maximoCalculado = vital.calculado;
  const detalhe = [
    vital.sobrescrito
      ? `Máximo do motor: ${maximoCalculado} · em uso: ${vital.maxEfetivo}`
      : `Máximo do motor: ${maximoCalculado}`,
    dicaOrigem,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="card-interativo min-w-0 rounded-md border border-border/50 bg-card/40 p-3"
      title={detalhe}
    >
      <BarraVital
        rotulo={rotulo}
        atual={estado.atual}
        maximo={vital.maxEfetivo}
        temporario={estado.temporario}
        variante={variante}
        sobrescreverMax={estado.sobrescreverMax}
        onAlterarAtual={
          desabilitarEdicaoAtual
            ? undefined
            : (valor) => (onAlterarAtual ? onAlterarAtual(valor) : onPatch({ atual: valor }))
        }
        onAlterarTemporario={(valor) => onPatch({ temporario: valor })}
        onAlterarMaximo={(valor) => onPatch({ sobrescreverMax: valor })}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Item de derivado
// ---------------------------------------------------------------------------

function ItemDerivado({
  rotulo,
  valor,
  extra,
  title,
}: {
  rotulo: string;
  valor: string;
  extra?: ReactNode;
  title?: string;
}) {
  return (
    <div className="min-w-0 bg-card px-3 py-2" title={title}>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{rotulo}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-base font-semibold tabular-nums text-foreground">
        {valor}
        {extra}
      </p>
    </div>
  );
}
