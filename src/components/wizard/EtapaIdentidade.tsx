"use client";

/**
 * Etapa 4 do Wizard — identidade, avatar e revisão final.
 *
 * Patente, Prestígio e categoria são campos livres (sem bloqueio automático).
 * O avatar aceita URL http(s) ou upload local (PNG/JPEG/WebP até 500 KB)
 * convertido em Data URL — nada é enviado para fora do dispositivo.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useRef, useState } from "react";
import { Trash2, Upload } from "lucide-react";

import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
} from "@/components/ui/controles";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import {
  TAMANHO_MAXIMO_AVATAR,
  TIPOS_AVATAR_ACEITOS,
  validarArquivoAvatar,
} from "@/lib/utils/avatar";
import { iniciaisDeNome } from "@/lib/utils/texto";

import { CartaoDerivados } from "./CartaoDerivados";
import {
  chavesPericiasEscolhidas,
  PATENTE_PADRAO,
  rotuloDaClasse,
  validarEtapaIdentidade,
} from "./estadoWizard";
import type { PropsEtapaWizard } from "./estadoWizard";

/** Etapa 4 — identidade, avatar opcional e revisão completa. */
export function EtapaIdentidade({ rascunho, atualizar }: PropsEtapaWizard) {
  const [erroAvatar, setErroAvatar] = useState<string | null>(null);
  const entradaArquivoRef = useRef<HTMLInputElement | null>(null);

  const validacao = validarEtapaIdentidade(rascunho);
  const pericias = chavesPericiasEscolhidas(rascunho);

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
        atualizar({ avatarUrl: leitor.result });
      } else {
        setErroAvatar("Não foi possível converter a imagem em Data URL.");
      }
    };
    leitor.onerror = () => setErroAvatar("Falha ao ler o arquivo de imagem selecionado.");
    leitor.readAsDataURL(arquivo);
  };

  const iniciais = iniciaisDeNome(rascunho.nome);

  return (
    <div className="space-y-5">
      <Cartao
        className="card-interativo"
        titulo="Etapa 4 — Identidade"
        descricao="Nome é obrigatório; os demais campos são livres e podem ser ajustados depois na ficha."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoTexto
            id="identidade-nome"
            rotulo="Nome do agente"
            obrigatorio
            placeholder="Ex.: Exemplo Fictício"
            value={rascunho.nome}
            onChange={(evento) => atualizar({ nome: evento.target.value })}
            erro={
              validacao.valido || rascunho.nome.trim().length > 0
                ? null
                : "Informe o nome do agente."
            }
          />
          <CampoTexto
            id="identidade-jogador"
            rotulo="Jogador"
            placeholder="Quem interpreta este agente"
            value={rascunho.jogador}
            onChange={(evento) => atualizar({ jogador: evento.target.value })}
          />
          <CampoTexto
            id="identidade-patente"
            rotulo="Patente"
            placeholder={PATENTE_PADRAO}
            dica="Texto livre — não há bloqueio automático."
            value={rascunho.patente}
            onChange={(evento) => atualizar({ patente: evento.target.value })}
          />
          <CampoTexto
            id="identidade-prestigio"
            rotulo="Prestígio"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            dica="Inteiro maior ou igual a 0."
            value={String(rascunho.prestigio)}
            onChange={(evento) => {
              const valor = Number.parseInt(evento.target.value, 10);
              atualizar({ prestigio: Number.isNaN(valor) ? 0 : Math.max(0, valor) });
            }}
          />
          <div className="sm:col-span-2">
            <AreaTexto
              id="identidade-notas"
              rotulo="Notas iniciais (opcional)"
              linhas={3}
              placeholder="Anotações de mesa, pistas, objetivos…"
              value={rascunho.notas}
              onChange={(evento) => atualizar({ notas: evento.target.value })}
            />
          </div>
        </div>
      </Cartao>

      <Cartao
        className="card-interativo"
        titulo="Avatar (opcional)"
        descricao="Use uma URL http(s) ou envie uma imagem local. O arquivo fica apenas neste navegador."
        espacamento="compacto"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex items-center gap-3">
            {rascunho.avatarUrl.trim().length > 0 ? (
              <img
                src={rascunho.avatarUrl}
                alt={`Prévia do avatar de ${rascunho.nome.trim() || "agente"}`}
                width={64}
                height={64}
                className="h-16 w-16 rounded-full border border-border object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold text-muted-foreground"
              >
                {iniciais}
              </div>
            )}
            {rascunho.avatarUrl.trim().length > 0 ? (
              <Botao
                variante="fantasma"
                tamanho="sm"
                onClick={() => {
                  setErroAvatar(null);
                  atualizar({ avatarUrl: "" });
                }}
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Remover
              </Botao>
            ) : null}
          </div>

          <div className="flex-1 space-y-3">
            <CampoTexto
              id="identidade-avatar-url"
              rotulo="URL do avatar"
              placeholder="https://exemplo.local/avatar.png"
              dica="Aceita http:// ou https://."
              value={rascunho.avatarUrl.startsWith("data:") ? "" : rascunho.avatarUrl}
              onChange={(evento) => {
                setErroAvatar(null);
                atualizar({ avatarUrl: evento.target.value });
              }}
              erro={erroAvatar}
            />

            <div className="flex flex-wrap items-center gap-2">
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
              <Botao
                variante="contorno"
                tamanho="sm"
                onClick={() => entradaArquivoRef.current?.click()}
              >
                <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                Enviar imagem
              </Botao>
              <Badge variante="neutro">
                PNG, JPEG ou WebP · até {Math.round(TAMANHO_MAXIMO_AVATAR / 1024)} KB
              </Badge>
            </div>

            {rascunho.avatarUrl.startsWith("data:") ? (
              <p className="text-[11px] text-muted-foreground">
                Imagem local carregada como Data URL (nenhum upload para servidor).
              </p>
            ) : null}
          </div>
        </div>
      </Cartao>

      <Cartao className="card-interativo" titulo="Revisão final" descricao="Confira os dados antes de criar o agente.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <LinhaResumo rotulo="Nome" valor={rascunho.nome.trim() || "—"} />
            <LinhaResumo rotulo="Jogador" valor={rascunho.jogador.trim() || "—"} />
            <LinhaResumo
              rotulo="Classe"
              valor={`${rotuloDaClasse(rascunho.classe)}${
                rascunho.subclasse.trim().length > 0 ? ` · ${rascunho.subclasse.trim()}` : ""
              }`}
            />
            <LinhaResumo rotulo="NEX" valor={`${rascunho.nex}%`} />
            <LinhaResumo rotulo="Origem" valor={rascunho.origem.trim() || "—"} />
            <LinhaResumo
              rotulo="Patente / Prestígio"
              valor={`${rascunho.patente.trim() || PATENTE_PADRAO} · ${rascunho.prestigio}`}
            />
            <LinhaResumo
              rotulo="Atributos"
              valor={`AGI ${rascunho.atributos.agi} · FOR ${rascunho.atributos.for} · INT ${rascunho.atributos.int} · PRE ${rascunho.atributos.pre} · VIG ${rascunho.atributos.vig}`}
            />
            <LinhaResumo
              rotulo="Transcender"
              valor={
                rascunho.niveisTranscender.length > 0
                  ? rascunho.niveisTranscender.map((nivel) => `${nivel}%`).join(", ")
                  : "Nenhum nível"
              }
            />
            <div className="sm:col-span-2">
              <LinhaResumo
                rotulo={`Perícias treinadas (${pericias.length})`}
                valor={
                  pericias.length > 0
                    ? pericias.map((chave) => PERICIAS_POR_CHAVE[chave].nome).join(", ")
                    : "—"
                }
              />
            </div>
            {rascunho.habilidadeOrigem.nome.trim().length > 0 ? (
              <div className="sm:col-span-2">
                <LinhaResumo
                  rotulo="Habilidade da Origem"
                  valor={rascunho.habilidadeOrigem.nome.trim()}
                />
              </div>
            ) : null}
            {rascunho.notas.trim().length > 0 ? (
              <div className="sm:col-span-2">
                <LinhaResumo rotulo="Notas" valor={rascunho.notas.trim()} />
              </div>
            ) : null}
          </dl>

          <CartaoDerivados rascunho={rascunho} titulo="Resumo dos derivados" />
        </div>
      </Cartao>

      {validacao.valido ? (
        <AvisoEstado variante="sucesso" titulo="Pronto para criar">
          Ao confirmar, a ficha será validada, recalculada pelo motor e salva apenas neste
          navegador.
        </AvisoEstado>
      ) : (
        <AvisoEstado variante="alerta" titulo="Revise antes de criar">
          <ul className="list-disc space-y-1 pl-4">
            {validacao.erros.map((erro) => (
              <li key={erro}>{erro}</li>
            ))}
          </ul>
        </AvisoEstado>
      )}
    </div>
  );
}

/** Linha rótulo/valor do resumo final. */
function LinhaResumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-2.5">
      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{rotulo}</dt>
      <dd className="mt-0.5 break-words text-sm text-foreground">{valor}</dd>
    </div>
  );
}
