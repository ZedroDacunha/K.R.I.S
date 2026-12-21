"use client";

/**
 * Cabeçalho interativo da ficha (`/agentes/[id]`).
 *
 * - Identidade compacta com avatar (URL `http(s)` ou upload local e remoção) e
 *   painel "Editar identidade" com nome, jogador, trilha, origem, referência,
 *   patente e prestígio.
 * - Três barras vitais (PV, PE e Sanidade) com atual/máximo, controles rápidos,
 *   `temporario` separado e override de máximo (`sobrescreverMax`).
 * - Faixa de derivados somente leitura vinda do motor (`calcularResumoDerivados`)
 *   e `calcularVitaisMaximos` — nenhuma fórmula é reimplementada aqui.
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
import {
  ArrowLeft,
  Dices,
  Download,
  Pencil,
  Save,
  Trash2,
  Upload,
  X,
  SlidersHorizontal,
} from "lucide-react";

import { BarraVital } from "@/components/ficha/BarraVital";
import { BotaoImprimir } from "@/components/ficha/BotaoImprimir";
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
import type { ResumoDerivados } from "@/lib/regras/motor";
import type { VitalMaximo, VitaisMaximos } from "@/lib/regras/vitais";
import { ehDataUrlImagem, validarArquivoAvatar, validarAvatarUrl } from "@/lib/utils/avatar";
import { formatarDataHora } from "@/lib/utils/data";
import { iniciaisDeNome } from "@/lib/utils/texto";
import { supabaseEstaConfigurado, criarClienteSupabaseNavegador } from "@/lib/supabase/client";
import { enviarFichaParaNuvem } from "@/lib/supabase/sincronizacao";
import type { EstadoVital, Ficha, Vitais } from "@/schemas/ficha";

/** Situação do salvamento exibida no cabeçalho. */
export type StatusSalvamento = "salvo" | "salvando" | "pendente" | "erro";

/** Chaves dos recursos vitais. */
type ChaveVital = keyof Vitais;

export interface PropsCabecalhoFicha {
  ficha: Ficha;
  /** Derivados calculados por `calcularResumoDerivados`. */
  resumoDerivados: ResumoDerivados;
  /** Máximos (calculado + override) por `calcularVitaisMaximos`. */
  vitaisCalculados: VitaisMaximos;
  statusSalvamento: StatusSalvamento;
  erroSalvamento?: string | null;
  /** Aplica um patch na ficha (o store recalcula os derivados). */
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  onSalvarManual: () => void;
  onExportarJson: () => void;
  onAbrirExclusao: () => void;
  onAbrirRolagens: () => void;
  regrasAtivasCount?: number;
  aoAbrirRegras?: () => void;
  modoReservaAlternativa?: boolean;
}

interface RascunhoIdentidade {
  nome: string;
  jogador: string;
  subclasse: string;
  origem: string;
  referenciaPagina: string;
  patente: string;
  /** Mantido como texto para aceitar digitação parcial ("", "-"). */
  prestigio: string;
  avatarUrl: string;
}

const ROTULO_STATUS: Record<StatusSalvamento, { texto: string; variante: VarianteBadge }> = {
  salvo: { texto: "Salvo", variante: "sucesso" },
  salvando: { texto: "Salvando…", variante: "destaque" },
  pendente: { texto: "Alterações não salvas", variante: "alerta" },
  erro: { texto: "Erro ao salvar", variante: "erro" },
};

const ROTULO_CARGA: Record<ResumoDerivados["carga"]["estado"], { texto: string; variante: VarianteBadge }> =
  {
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
  statusSalvamento,
  erroSalvamento,
  onAtualizar,
  onSalvarManual,
  onExportarJson,
  onAbrirExclusao,
  onAbrirRolagens,
  regrasAtivasCount = 0,
  aoAbrirRegras,
  modoReservaAlternativa = false,
}: PropsCabecalhoFicha) {
  const idBase = useId();
  const idPainelIdentidade = `${idBase}-identidade`;

  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState<RascunhoIdentidade | null>(null);
  const [erroIdentidade, setErroIdentidade] = useState<string | null>(null);
  const [erroAvatar, setErroAvatar] = useState<string | null>(null);
  const entradaAvatarRef = useRef<HTMLInputElement | null>(null);
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(false);
  const [autoEnviarNuvem, setAutoEnviarNuvem] = useState(false);
  const [statusNuvem, setStatusNuvem] = useState<"oculto" | "pronto" | "enviando" | "sincronizado" | "erro">("oculto");
  const [erroNuvem, setErroNuvem] = useState<string | null>(null);
  const ultimoEnvioNuvemRef = useRef<string | null>(null);

  useEffect(() => {
    setUsuarioAutenticado(false);
    setAutoEnviarNuvem(false);
    ultimoEnvioNuvemRef.current = null;
    if (!supabaseEstaConfigurado()) { setStatusNuvem("oculto"); return; }
    let ativo = true;
    void criarClienteSupabaseNavegador().auth.getUser().then(({ data, error }) => {
      if (!ativo) return;
      const autenticado = !error && Boolean(data.user);
      setUsuarioAutenticado(autenticado);
      setStatusNuvem(autenticado ? "pronto" : "oculto");
      if (autenticado) {
        try { setAutoEnviarNuvem(window.localStorage.getItem(`kris:auto-sync:${ficha.id}`) === "true"); } catch { setAutoEnviarNuvem(false); }
      }
    }).catch(() => { if (ativo) setUsuarioAutenticado(false); });
    return () => { ativo = false; };
  }, [ficha.id]);

  useEffect(() => {
    if (!usuarioAutenticado || !autoEnviarNuvem || statusSalvamento !== "salvo") return;
    if (ultimoEnvioNuvemRef.current === ficha.atualizadoEm) return;
    const temporizador = window.setTimeout(() => {
      ultimoEnvioNuvemRef.current = ficha.atualizadoEm;
      setStatusNuvem("enviando");
      setErroNuvem(null);
      void enviarFichaParaNuvem(ficha).then((resultado) => {
        if (resultado.ok) setStatusNuvem("sincronizado");
        else { setStatusNuvem("erro"); setErroNuvem(resultado.erro); }
      }).catch((causa) => {
        setStatusNuvem("erro");
        setErroNuvem(causa instanceof Error ? causa.message : "Não foi possível enviar a ficha para a nuvem.");
      });
    }, 1500);
    return () => window.clearTimeout(temporizador);
  }, [autoEnviarNuvem, ficha, statusSalvamento, usuarioAutenticado]);

  const alternarAutoEnviar = (ativado: boolean) => {
    setAutoEnviarNuvem(ativado);
    try { window.localStorage.setItem(`kris:auto-sync:${ficha.id}`, String(ativado)); } catch { /* Preferência permanece apenas nesta sessão. */ }
    if (!ativado) setStatusNuvem("pronto");
  };

  const enviarManualmente = async () => {
    if (!usuarioAutenticado || !supabaseEstaConfigurado()) return;
    setStatusNuvem("enviando");
    setErroNuvem(null);
    const resultado = await enviarFichaParaNuvem(ficha);
    if (resultado.ok) {
      ultimoEnvioNuvemRef.current = ficha.atualizadoEm;
      setStatusNuvem("sincronizado");
    } else {
      setStatusNuvem("erro");
      setErroNuvem(resultado.erro);
    }
  };

  const classe = CLASSES_POR_CHAVE[ficha.classe];
  const status = ROTULO_STATUS[statusSalvamento];

  const abrirEdicao = () => {
    setRascunho(criarRascunho(ficha));
    setErroIdentidade(null);
    setErroAvatar(null);
    setEditando(true);
  };

  const fecharEdicao = () => {
    setEditando(false);
    setRascunho(null);
    setErroIdentidade(null);
    setErroAvatar(null);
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
    leitor.onerror = () => setErroAvatar("Não foi possível ler a imagem escolhida. Tente outro arquivo.");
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

    onAtualizar({
      nome,
      jogador: rascunho.jogador,
      subclasse: subclasse.length > 0 ? subclasse : null,
      origem: rascunho.origem,
      referenciaPagina: referencia.length > 0 ? referencia : null,
      patente: patente.length > 0 ? patente : ficha.patente,
      prestigio,
      avatarUrl: avatarUrl.length > 0 ? avatarUrl : null,
    });
    fecharEdicao();
  };

  const atualizarVital = (chave: ChaveVital, parcial: Partial<EstadoVital>) => {
    onAtualizar((atual) => ({
      ...atual,
      vitais: alterarVital(atual.vitais, chave, parcial),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Barra de ações */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/agentes"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Voltar para Agentes
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span role="status" aria-live="polite">
            <Badge variante={status.variante}>{status.texto}</Badge>
          </span>
          {usuarioAutenticado ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-2 py-1">
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <input type="checkbox" className="accent-accent" checked={autoEnviarNuvem} onChange={(evento) => alternarAutoEnviar(evento.target.checked)} />
                Auto-enviar na nuvem
              </label>
              <Botao variante="contorno" tamanho="sm" onClick={() => void enviarManualmente()} disabled={statusNuvem === "enviando"} carregando={statusNuvem === "enviando"}>Enviar para nuvem</Botao>
              <span role="status" aria-live="polite" className="text-[11px] text-muted-foreground">{statusNuvem === "enviando" ? "Enviando…" : statusNuvem === "sincronizado" ? "Sincronizado" : statusNuvem === "erro" ? "Falha no envio" : "Nuvem pronta"}</span>
              {erroNuvem ? <span role="alert" className="basis-full text-[11px] text-vital-pv">{erroNuvem}</span> : null}
            </div>
          ) : null}
          <Botao
            tamanho="sm"
            onClick={onSalvarManual}
            carregando={statusSalvamento === "salvando"}
            disabled={statusSalvamento === "salvando"}
          >
            <Save aria-hidden="true" className="h-3.5 w-3.5" />
            Salvar
          </Botao>
          <BotaoImprimir />
          <Botao variante="contorno" tamanho="sm" onClick={onExportarJson}>
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            Exportar JSON
          </Botao>
          <Link href={`/portrait/${encodeURIComponent(ficha.id)}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Portrait
          </Link>
          {aoAbrirRegras ? (
            <Botao variante="contorno" tamanho="sm" onClick={aoAbrirRegras}>
              <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
              Regras
              {regrasAtivasCount > 0 ? <Badge variante="destaque">{regrasAtivasCount}</Badge> : null}
            </Botao>
          ) : null}
          <Botao variante="contorno" tamanho="sm" onClick={onAbrirRolagens}>
            <Dices aria-hidden="true" className="h-3.5 w-3.5" />
            Rolagens
          </Botao>
          <Botao variante="perigo" tamanho="sm" onClick={onAbrirExclusao}>
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            Excluir
          </Botao>
        </div>
      </div>

      {statusSalvamento === "erro" && erroSalvamento ? (
        <AvisoEstado variante="erro" titulo="Não foi possível salvar">
          {erroSalvamento}
        </AvisoEstado>
      ) : null}

      {/* Identidade */}
      <header className="border-b border-border bg-transparent pb-4 pt-1">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {ficha.avatarUrl ? (
            <img
              src={ficha.avatarUrl}
              alt={`Avatar de ${ficha.nome}`}
              width={72}
              height={72}
              className={cn("h-16 w-16 shrink-0 rounded-xl border border-border object-cover sm:h-[72px] sm:w-[72px]", ficha.vitais.pv.atual <= 0 ? "shadow-[0_0_22px_hsl(var(--vital-pv)/.28)]" : ficha.vitais.sanidade.atual <= 0 ? "shadow-[0_0_22px_hsl(var(--vital-sanidade)/.28)]" : "shadow-[0_0_18px_hsl(var(--accent)/.12)]")}
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn("flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-base font-semibold text-muted-foreground sm:h-[72px] sm:w-[72px]", ficha.vitais.pv.atual <= 0 ? "shadow-[0_0_22px_hsl(var(--vital-pv)/.28)]" : ficha.vitais.sanidade.atual <= 0 ? "shadow-[0_0_22px_hsl(var(--vital-sanidade)/.28)]" : "shadow-[0_0_18px_hsl(var(--accent)/.12)]")}
            >
              {iniciaisDeNome(ficha.nome)}
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="truncate text-2xl font-bold tracking-tight text-foreground">
              {ficha.nome}
            </h1>
            <p className="text-sm text-muted-foreground">
              {classe.rotulo}
              {ficha.subclasse ? ` · ${ficha.subclasse}` : ""}
              {ficha.origem.trim().length > 0 ? ` · Origem: ${ficha.origem}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variante="destaque">NEX {ficha.progressao.nex}%</Badge>
              <Badge variante="neutro">Patente: {ficha.patente}</Badge>
              <Badge variante="neutro">Prestígio {ficha.prestigio}</Badge>
              {ficha.jogador.trim().length > 0 ? (
                <Badge variante="neutro">Jogador: {ficha.jogador}</Badge>
              ) : null}
              {ficha.referenciaPagina ? (
                <Badge variante="neutro">Ref. pág. {ficha.referenciaPagina}</Badge>
              ) : null}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Atualizada em {formatarDataHora(ficha.atualizadoEm)}
            </p>
          </div>

          <Botao
            variante="contorno"
            tamanho="sm"
            onClick={() => (editando ? fecharEdicao() : abrirEdicao())}
            aria-expanded={editando}
            aria-controls={idPainelIdentidade}
          >
            {editando ? (
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {editando ? "Fechar edição" : "Editar identidade"}
          </Botao>
        </div>

        {editando && rascunho ? (
          <form
            id={idPainelIdentidade}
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
              <CampoTexto
                id={`${idBase}-subclasse`}
                rotulo="Trilha / subclasse"
                placeholder="Texto livre"
                value={rascunho.subclasse}
                onChange={(evento) => alterarRascunho({ subclasse: evento.target.value })}
              />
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

            <div className="card-interativo rounded-xl border border-border bg-background/70 p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {rascunho.avatarUrl.trim().length > 0 ? (
                  <img
                    src={rascunho.avatarUrl}
                    alt="Prévia do avatar"
                    width={56}
                    height={56}
                    className="h-14 w-14 shrink-0 rounded-full border border-border object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold text-muted-foreground"
                  >
                    {iniciaisDeNome(rascunho.nome)}
                  </span>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  {ehDataUrlImagem(rascunho.avatarUrl) ? (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Imagem embutida ({Math.ceil(rascunho.avatarUrl.length / 1024)} KB). Use
                      &quot;Remover&quot; para voltar a informar uma URL.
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
          onPatch={(parcial) => atualizarVital("pv", parcial)}
        />
        <BlocoVital
          chave="pe"
          rotulo="PE"
          variante="pe"
          estado={ficha.vitais.pe}
          vital={vitaisCalculados.pe}
          onPatch={(parcial) => atualizarVital("pe", parcial)}
        />
        <BlocoVital
          chave="sanidade"
          rotulo="Sanidade"
          variante="sanidade"
          estado={ficha.vitais.sanidade}
          vital={vitaisCalculados.sanidade}
          onPatch={(parcial) => atualizarVital("sanidade", parcial)}
        />
      </section>
      {modoReservaAlternativa ? (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Modo reserva alternativa ativo (ajuste os máximos manualmente se necessário)
        </p>
      ) : null}

      {/* Derivados */}
      <section aria-label="Derivados calculados pelo motor" className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <ItemDerivado rotulo="Defesa" valor={String(resumoDerivados.defesa)} />
        <ItemDerivado
          rotulo="Deslocamento"
          valor={`${formatarNumero(resumoDerivados.deslocamento.metros)} m · ${formatarNumero(
            resumoDerivados.deslocamento.quadrados
          )} q`}
        />
        <ItemDerivado
          rotulo="Limite PE/turno"
          valor={String(ficha.progressao.limitePePorTurno)}
        />
        <ItemDerivado rotulo="DT de Rituais" valor={String(resumoDerivados.dtRitual)} />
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
      {ficha.condicoes.length > 0 ? (
        <section aria-label="Condições ativas" className="flex flex-wrap items-center gap-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Condições ativas
          </h2>
          {ficha.condicoes.map((condicao) => (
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
  onPatch: (parcial: Partial<EstadoVital>) => void;
}

const AJUSTES_RAPIDOS = [-5, -1, 1, 5] as const;

/** Barra vital com controles rápidos, temporário e override de máximo. */
function BlocoVital({ chave, rotulo, variante, estado, vital, onPatch }: PropsBlocoVital) {
  const idBase = useId();
  const idPainelMaximo = `${idBase}-maximo`;
  const [ajustandoMaximo, setAjustandoMaximo] = useState(false);

  const metadeDoMaximo = Math.floor(vital.maxEfetivo / 2);
  const critico = estado.atual === 0;
  const reduzido = estado.atual > 0 && estado.atual <= metadeDoMaximo;

  const rotuloCritico = chave === "sanidade" ? "0 SAN — Crítico" : `0 ${rotulo} — Crítico`;
  const rotuloReduzido = chave === "sanidade" ? "Baixa" : "Machucado";
  const mostrarBadges = chave === "pv" || chave === "sanidade";

  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {rotulo}
        </span>
        <span className="flex flex-wrap items-center gap-1">
          {vital.sobrescrito ? <Badge variante="destaque">Sobrescrito</Badge> : null}
          {mostrarBadges && critico ? <Badge variante="erro">{rotuloCritico}</Badge> : null}
          {mostrarBadges && reduzido ? <Badge variante="alerta">{rotuloReduzido}</Badge> : null}
        </span>
      </div>

      <BarraVital
        rotulo={rotulo}
        atual={estado.atual}
        maximo={vital.maxEfetivo}
        temporario={estado.temporario}
        variante={variante}
      />

      <div className="mt-2 flex flex-wrap items-end gap-2">
        <div className="flex gap-1" role="group" aria-label={`Ajustes rápidos de ${rotulo}`}>
          {AJUSTES_RAPIDOS.map((delta) => (
            <Botao
              key={delta}
              variante="contorno"
              tamanho="sm"
              aria-label={`${delta > 0 ? "Somar" : "Subtrair"} ${Math.abs(delta)} em ${rotulo}`}
              onClick={() => onPatch({ atual: Math.max(0, estado.atual + delta) })}
            >
              {delta > 0 ? `+${delta}` : delta}
            </Botao>
          ))}
        </div>

        <CampoNumeroFicha
          id={`${idBase}-atual`}
          rotulo="Atual"
          valor={estado.atual}
          minimo={0}
          onValor={(valor) => onPatch({ atual: valor })}
          rotuloOculto
          className="w-20"
        />

        <CampoNumeroFicha
          id={`${idBase}-temporario`}
          rotulo="Temporário"
          valor={estado.temporario}
          minimo={0}
          onValor={(valor) => onPatch({ temporario: valor })}
          rotuloOculto
          className="w-20"
        />
      </div>

      <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
        Máximo do motor: {vital.calculado}
        {vital.sobrescrito ? ` · em uso: ${vital.maxEfetivo}` : ""} · temporário não altera o máximo
      </p>

      <button
        type="button"
        onClick={() => setAjustandoMaximo((valor) => !valor)}
        aria-expanded={ajustandoMaximo}
        aria-controls={idPainelMaximo}
        className={cn(
          "mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground underline-offset-4",
          "hover:text-foreground hover:underline focus-visible:outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "focus-visible:ring-offset-background"
        )}
      >
        Ajustar máximo
        <span aria-hidden="true">{ajustandoMaximo ? "▾" : "▸"}</span>
      </button>

      {ajustandoMaximo ? (
        <div id={idPainelMaximo} className="mt-2 space-y-2 rounded-lg border border-border p-2">
          <p className="text-[11px] leading-snug text-muted-foreground">
            O motor calcula {vital.calculado}. Um valor manual (inclusive 0) substitui esse máximo;
            restaurar volta ao automático.
          </p>
          <CampoNumeroFicha
            id={`${idBase}-override`}
            rotulo="Máximo manual"
            valor={vital.sobrescreverMax ?? vital.calculado}
            minimo={0}
            onValor={(valor) => onPatch({ sobrescreverMax: valor })}
          />
          <Botao
            variante="contorno"
            tamanho="sm"
            larguraTotal
            onClick={() => onPatch({ sobrescreverMax: null })}
            disabled={!vital.sobrescrito}
          >
            Restaurar automático
          </Botao>
        </div>
      ) : null}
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
}: {
  rotulo: string;
  valor: string;
  extra?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-2.5 py-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{rotulo}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-base font-semibold tabular-nums text-foreground">
        {valor}
        {extra}
      </p>
    </div>
  );
}
