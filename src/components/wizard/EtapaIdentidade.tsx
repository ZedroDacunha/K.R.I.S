"use client";

/**
 * Tela 6 de 7 — Identidade.
 *
 * Foco único: dar nome e imagem ao agente. Nome é obrigatório; jogador,
 * patente, prestígio e notas ficam em um acordeão fechado, sem poluir a tela.
 *
 * O avatar aceita URL `http(s)` ou upload local (PNG/JPEG/WebP até 500 KB)
 * convertido em Data URL — o arquivo nunca sai do dispositivo.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useRef, useState } from "react";
import { ImagePlus, Link2, Plus, Trash2 } from "lucide-react";

import { EmblemaElemento } from "@/components/tema/EmblemaElemento";
import { CLASSES_CAMPO, cn } from "@/components/ui/controles";
import {
  TAMANHO_MAXIMO_AVATAR,
  TIPOS_AVATAR_ACEITOS,
  validarArquivoAvatar,
  validarAvatarUrl,
} from "@/lib/utils/avatar";
import { iniciaisDeNome } from "@/lib/utils/texto";

import { PATENTE_PADRAO } from "./estadoWizard";
import type { PropsEtapaWizard } from "./tipos";

/** Rótulo de campo em linha (`.input-linha`). */
const CLASSES_ROTULO = "text-[11px] font-medium uppercase tracking-wide text-muted-foreground";

/** Classe padrão dos campos em linha do Wizard. */
const CLASSES_LINHA =
  "input-linha w-full px-0 py-2 text-foreground placeholder:text-muted-foreground/60";

/** Tela 6 — nome, imagem e detalhes opcionais do agente. */
export function EtapaIdentidade({ rascunho, atualizar }: PropsEtapaWizard) {
  const [erroAvatar, setErroAvatar] = useState<string | null>(null);
  const [urlVisivel, setUrlVisivel] = useState(false);
  const [detalhesAberto, setDetalhesAberto] = useState(false);
  const [previaInvalida, setPreviaInvalida] = useState(false);
  const entradaArquivoRef = useRef<HTMLInputElement | null>(null);

  const temAvatar = rascunho.avatarUrl.trim().length > 0;
  const avatarEhDataUrl = rascunho.avatarUrl.startsWith("data:");
  const iniciais = iniciaisDeNome(rascunho.nome);

  const aoEscolherArquivo = (arquivo: File | undefined) => {
    if (!arquivo) return;

    const problema = validarArquivoAvatar(arquivo);
    if (problema) {
      setErroAvatar(problema);
      return;
    }

    const leitor = new FileReader();
    leitor.onload = () => {
      if (typeof leitor.result === "string") {
        setErroAvatar(null);
        setPreviaInvalida(false);
        atualizar({ avatarUrl: leitor.result });
      } else {
        setErroAvatar("Não foi possível converter a imagem em Data URL.");
      }
    };
    leitor.onerror = () => setErroAvatar("Falha ao ler o arquivo de imagem selecionado.");
    leitor.readAsDataURL(arquivo);
  };

  const removerAvatar = () => {
    setErroAvatar(null);
    setPreviaInvalida(false);
    atualizar({ avatarUrl: "" });
  };

  return (
    <div className="mx-auto grid max-w-3xl grid-cols-1 items-start gap-8 md:grid-cols-[200px_1fr]">
      <div className="space-y-3">
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-card">
          {temAvatar && !previaInvalida ? (
            <img
              src={rascunho.avatarUrl}
              alt={`Prévia do avatar de ${rascunho.nome.trim() || "agente"}`}
              onError={() => setPreviaInvalida(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-accent/15 via-muted/40 to-background">
              <EmblemaElemento
                elemento="padrao"
                className="absolute h-24 w-24 text-accent/10"
              />
              <span className="relative font-[var(--font-titulo)] text-3xl font-semibold tracking-widest text-accent/80">
                {iniciais}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <input
            ref={entradaArquivoRef}
            type="file"
            accept={TIPOS_AVATAR_ACEITOS.join(",")}
            className="sr-only"
            aria-label="Enviar imagem de avatar"
            onChange={(evento) => {
              aoEscolherArquivo(evento.target.files?.[0]);
              evento.target.value = "";
            }}
          />

          <button
            type="button"
            onClick={() => entradaArquivoRef.current?.click()}
            className="btn-tatil flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border text-xs text-foreground transicao-ui hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ImagePlus aria-hidden="true" className="h-3.5 w-3.5" />
            Enviar imagem
          </button>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-expanded={urlVisivel}
              aria-controls="identidade-avatar-url"
              onClick={() => setUrlVisivel((valor) => !valor)}
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transicao-ui hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Link2 aria-hidden="true" className="h-3 w-3" />
              Usar URL
            </button>

            {temAvatar ? (
              <button
                type="button"
                onClick={removerAvatar}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transicao-ui hover:text-vital-pv focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Trash2 aria-hidden="true" className="h-3 w-3" />
                Remover
              </button>
            ) : null}
          </div>

          {urlVisivel ? (
            <div className="space-y-1">
              <label htmlFor="identidade-avatar-url" className="sr-only">
                URL do avatar
              </label>
              <input
                id="identidade-avatar-url"
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://…"
                value={avatarEhDataUrl ? "" : rascunho.avatarUrl}
                onChange={(evento) => {
                  setErroAvatar(null);
                  setPreviaInvalida(false);
                  atualizar({ avatarUrl: evento.target.value });
                }}
                onBlur={() => setErroAvatar(validarAvatarUrl(rascunho.avatarUrl))}
                className="input-linha w-full px-0 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/60"
              />
            </div>
          ) : null}

          <p className="text-center text-[10px] leading-snug text-muted-foreground">
            PNG, JPEG ou WebP · até {Math.round(TAMANHO_MAXIMO_AVATAR / 1024)} KB
          </p>

          {erroAvatar ? (
            <p role="alert" className="text-[11px] leading-snug text-vital-pv">
              {erroAvatar}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-1.5">
          <label htmlFor="identidade-nome" className={CLASSES_ROTULO}>
            Nome do personagem <span className="text-vital-pv">*</span>
          </label>
          <input
            id="identidade-nome"
            type="text"
            autoComplete="off"
            aria-required
            placeholder="Como este agente é chamado?"
            value={rascunho.nome}
            onChange={(evento) => atualizar({ nome: evento.target.value })}
            className={cn(CLASSES_LINHA, "font-[var(--font-titulo)] text-lg font-semibold")}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="identidade-jogador" className={CLASSES_ROTULO}>
            Jogador (opcional)
          </label>
          <input
            id="identidade-jogador"
            type="text"
            autoComplete="off"
            placeholder="Quem interpreta este agente"
            value={rascunho.jogador}
            onChange={(evento) => atualizar({ jogador: evento.target.value })}
            className={CLASSES_LINHA}
          />
        </div>

        <div>
          <button
            type="button"
            aria-expanded={detalhesAberto}
            aria-controls="identidade-detalhes"
            onClick={() => setDetalhesAberto((valor) => !valor)}
            className="flex items-center gap-2 text-sm text-muted-foreground transicao-ui hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus
              aria-hidden="true"
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-clean)]",
                detalhesAberto && "rotate-45"
              )}
            />
            Detalhes opcionais (patente, prestígio e notas)
          </button>

          <div className="acordeao" data-aberto={detalhesAberto}>
            <div className="acordeao-conteudo">
              <div id="identidade-detalhes" className="space-y-5 pt-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="identidade-patente" className={CLASSES_ROTULO}>
                      Patente
                    </label>
                    <input
                      id="identidade-patente"
                      type="text"
                      autoComplete="off"
                      placeholder={PATENTE_PADRAO}
                      value={rascunho.patente}
                      onChange={(evento) => atualizar({ patente: evento.target.value })}
                      className={CLASSES_LINHA}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="identidade-prestigio" className={CLASSES_ROTULO}>
                      Prestígio
                    </label>
                    <input
                      id="identidade-prestigio"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={String(rascunho.prestigio)}
                      onChange={(evento) => {
                        const valor = Number.parseInt(evento.target.value, 10);
                        atualizar({
                          prestigio: Number.isNaN(valor) ? 0 : Math.max(0, valor),
                        });
                      }}
                      className={cn(CLASSES_LINHA, "tabular-nums")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="identidade-notas" className={CLASSES_ROTULO}>
                    Notas (opcional)
                  </label>
                  <textarea
                    id="identidade-notas"
                    rows={3}
                    placeholder="Aparência, personalidade, objetivo…"
                    value={rascunho.notas}
                    onChange={(evento) => atualizar({ notas: evento.target.value })}
                    className={cn(CLASSES_CAMPO, "resize-y")}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
