"use client";

/**
 * Formulário de habilidade **homebrew** (criação/edição manual na ficha).
 *
 * Fluxo separado do catálogo de propósito: aqui a pessoa escreve a habilidade
 * que não existe em lugar nenhum — nome, custo em PE, referência de página,
 * descrição e, se quiser, uma imagem (arquivo local até 500 KB ou URL).
 *
 * Opcionalmente a mesma habilidade pode ir para a **biblioteca local**
 * (pacote Homebrew "Minhas habilidades"), para reaproveitar em outra ficha.
 * Quem grava no Dexie é a aba (`src/lib/db/homebrew.ts`); este componente só
 * informa a escolha em `salvarNaBiblioteca`.
 *
 * Validação em PT-BR e nenhuma dependência nova: tudo com `controles.tsx`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { ImagePlus, Save, Trash2, X } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { ImagemDaHabilidade } from "@/components/ficha/ImagemDaHabilidade";
import { resolverArteHabilidade } from "@/components/ficha/artesHabilidade";
import { AreaTexto, AvisoEstado, Botao, CampoTexto, cn } from "@/components/ui/controles";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  validarArquivoImagemHabilidade,
  validarImagemHabilidade,
} from "@/lib/utils/imagemHabilidade";
import type { Habilidade } from "@/schemas/ficha";

/** Rascunho em edição (texto para aceitar campo vazio). */
export interface RascunhoHabilidade {
  id: string | null;
  nome: string;
  descricao: string;
  /** Custo em PE como texto: vazio = sem custo. */
  custo: string;
  referenciaPagina: string;
  /** Imagem anexada (URL, caminho do site ou Data URL). Vazio = sem imagem. */
  imagemUrl: string;
  /** Chave de uma arte pronta do manifesto. Vazio = sem escolha explícita. */
  arteId: string;
}

/** Rascunho vazio para "Nova habilidade". */
export function rascunhoVazio(): RascunhoHabilidade {
  return {
    id: null,
    nome: "",
    descricao: "",
    custo: "",
    referenciaPagina: "",
    imagemUrl: "",
    arteId: "",
  };
}

/** Rascunho a partir de uma habilidade já existente (edição). */
export function rascunhoDaHabilidade(habilidade: Habilidade): RascunhoHabilidade {
  return {
    id: habilidade.id,
    nome: habilidade.nome,
    descricao: habilidade.descricao,
    custo: habilidade.custo === null ? "" : String(habilidade.custo),
    referenciaPagina: habilidade.referenciaPagina ?? "",
    imagemUrl: habilidade.imagemUrl ?? "",
    arteId: habilidade.arteId ?? "",
  };
}

export interface ResultadoFormularioHabilidade {
  habilidade: Habilidade;
  /** Guardar também no pacote Homebrew local ("Minhas habilidades"). */
  salvarNaBiblioteca: boolean;
}

export interface PropsFormularioHabilidade {
  rascunho: RascunhoHabilidade;
  /** Erro vindo da aba (ex.: falha ao gravar na biblioteca local). */
  erro: string | null;
  /** `true` enquanto a aba salva (biblioteca local é assíncrona). */
  salvando?: boolean;
  onSalvar: (resultado: ResultadoFormularioHabilidade) => void;
  onCancelar: () => void;
}

export function FormularioHabilidade({
  rascunho,
  erro,
  salvando = false,
  onSalvar,
  onCancelar,
}: PropsFormularioHabilidade) {
  const idBase = useId();
  const [dados, setDados] = useState<RascunhoHabilidade>(rascunho);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [erroImagem, setErroImagem] = useState<string | null>(null);
  const [salvarNaBiblioteca, setSalvarNaBiblioteca] = useState(false);

  const previa = resolverArteHabilidade({
    id: dados.id ?? undefined,
    nome: dados.nome,
    arteId: dados.arteId.length > 0 ? dados.arteId : undefined,
    imagemUrl: dados.imagemUrl,
  });

  const anexarImagem = (evento: ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0];
    // Limpa o input para permitir reanexar o mesmo arquivo depois.
    evento.target.value = "";
    if (!arquivo) return;

    const erroDoArquivo = validarArquivoImagemHabilidade(arquivo);
    if (erroDoArquivo) {
      setErroImagem(erroDoArquivo);
      return;
    }

    const leitor = new FileReader();
    leitor.onload = () => {
      const resultado = typeof leitor.result === "string" ? leitor.result : "";
      const erroDoDataUrl = validarImagemHabilidade(resultado);
      if (erroDoDataUrl) {
        setErroImagem(erroDoDataUrl);
        return;
      }
      setErroImagem(null);
      setDados((atual) => ({ ...atual, imagemUrl: resultado, arteId: "" }));
    };
    leitor.onerror = () => setErroImagem("Não foi possível ler a imagem escolhida.");
    leitor.readAsDataURL(arquivo);
  };

  const limparImagem = () => {
    setErroImagem(null);
    setDados((atual) => ({ ...atual, imagemUrl: "", arteId: "" }));
  };

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();

    const nome = dados.nome.trim();
    if (nome.length === 0) {
      setErroLocal("Informe o nome da habilidade.");
      return;
    }

    const custoTexto = dados.custo.trim();
    let custo: number | null = null;
    if (custoTexto.length > 0) {
      const numero = Number(custoTexto);
      if (!Number.isInteger(numero) || numero < 0) {
        setErroLocal("O custo em PE deve ser um número inteiro maior ou igual a 0 (ou ficar vazio).");
        return;
      }
      custo = numero;
    }

    const imagemUrl = dados.imagemUrl.trim();
    const erroDaImagem = validarImagemHabilidade(imagemUrl);
    if (erroDaImagem) {
      setErroImagem(erroDaImagem);
      return;
    }

    const referencia = dados.referenciaPagina.trim();
    const habilidade: Habilidade = {
      id: dados.id ?? gerarIdentificadorUnico(),
      nome,
      descricao: dados.descricao,
      custo,
      referenciaPagina: referencia.length > 0 ? referencia : null,
      ...(imagemUrl.length > 0 ? { imagemUrl } : {}),
      ...(dados.arteId.length > 0 ? { arteId: dados.arteId } : {}),
    };

    setErroLocal(null);
    onSalvar({ habilidade, salvarNaBiblioteca });
  };

  return (
    <form
      onSubmit={enviar}
      className="space-y-3 rounded-lg border border-border bg-background p-3"
      aria-label={dados.id ? "Editar habilidade" : "Nova habilidade"}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {dados.id ? "Editar habilidade" : "Nova habilidade (homebrew)"}
          </h3>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
            Habilidade criada por você, fora do catálogo das classes.
          </p>
        </div>
        <Botao variante="fantasma" tamanho="sm" onClick={onCancelar} type="button">
          <X aria-hidden="true" className="h-3.5 w-3.5" />
          Fechar
        </Botao>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoTexto
          id={`${idBase}-nome`}
          rotulo="Nome"
          obrigatorio
          placeholder="Texto livre"
          value={dados.nome}
          onChange={(evento) => setDados((atual) => ({ ...atual, nome: evento.target.value }))}
        />
        <CampoNumeroFicha
          id={`${idBase}-custo`}
          rotulo="Custo em PE (opcional)"
          valor={dados.custo.trim().length > 0 ? Number(dados.custo) || 0 : 0}
          minimo={0}
          maximo={999}
          dica="Deixe em 0 para habilidades sem custo de PE."
          onValor={(valor) =>
            setDados((atual) => ({ ...atual, custo: valor === 0 ? "" : String(valor) }))
          }
        />
        <CampoTexto
          id={`${idBase}-referencia`}
          rotulo="Referência de página (opcional)"
          placeholder="Ex.: ref. p. 24"
          value={dados.referenciaPagina}
          onChange={(evento) =>
            setDados((atual) => ({ ...atual, referenciaPagina: evento.target.value }))
          }
        />
        <div className="sm:col-span-2">
          <AreaTexto
            id={`${idBase}-descricao`}
            rotulo="Descrição"
            linhas={4}
            placeholder="Como funciona, pré-requisitos, limitações…"
            value={dados.descricao}
            onChange={(evento) => setDados((atual) => ({ ...atual, descricao: evento.target.value }))}
          />
        </div>

        {/* Imagem — arquivo do próprio usuário (ou URL pública) */}
        <div className="space-y-2 rounded-lg border border-border bg-card/40 p-3 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Imagem (opcional)
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-border-forte focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background motion-reduce:transition-none">
              <ImagePlus aria-hidden="true" className="h-3.5 w-3.5" />
              Anexar imagem
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={anexarImagem}
              />
            </label>
            {dados.imagemUrl.length > 0 || dados.arteId.length > 0 ? (
              <Botao variante="fantasma" tamanho="sm" type="button" onClick={limparImagem}>
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Remover imagem
              </Botao>
            ) : null}
            <span className="text-[11px] text-muted-foreground">PNG, JPEG ou WebP até 500 KB.</span>
          </div>

          <CampoTexto
            id={`${idBase}-imagem`}
            rotulo="Ou informe uma URL"
            placeholder="https://… ou /habilidades/minha_arte.jpg"
            value={dados.imagemUrl}
            erro={erroImagem}
            autoComplete="off"
            onChange={(evento) => {
              setErroImagem(null);
              setDados((atual) => ({ ...atual, imagemUrl: evento.target.value, arteId: "" }));
            }}
          />

          {previa ? (
            <ImagemDaHabilidade
              arte={previa}
              alt={
                previa.alt ??
                `Prévia da imagem ${
                  dados.nome.trim().length > 0 ? `de ${dados.nome.trim()}` : "da habilidade"
                }`
              }
            />
          ) : null}
        </div>

        {/* Biblioteca local (Homebrew) */}
        <label
          className={cn(
            "flex cursor-pointer items-start gap-2 rounded-lg border border-border bg-card/40 p-3 sm:col-span-2",
            "transition-colors hover:border-border-forte motion-reduce:transition-none"
          )}
        >
          <input
            type="checkbox"
            checked={salvarNaBiblioteca}
            onChange={(evento) => setSalvarNaBiblioteca(evento.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--accent))]"
          />
          <span className="min-w-0">
            <span className="block text-xs font-medium text-foreground">
              Salvar também na biblioteca local
            </span>
            <span className="block text-[11px] leading-snug text-muted-foreground">
              Guarda uma cópia no pacote Homebrew “Minhas habilidades” para reutilizar em outra
              ficha. Nada vai para a nuvem.
            </span>
          </span>
        </label>
      </div>

      {erroLocal ? (
        <AvisoEstado variante="erro" titulo="Verifique os dados">
          {erroLocal}
        </AvisoEstado>
      ) : null}

      {erro ? (
        <AvisoEstado variante="erro" titulo="Não foi possível salvar">
          {erro}
        </AvisoEstado>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Botao variante="contorno" tamanho="sm" type="button" onClick={onCancelar}>
          Cancelar
        </Botao>
        <Botao type="submit" tamanho="sm" carregando={salvando}>
          <Save aria-hidden="true" className="h-3.5 w-3.5" />
          {dados.id ? "Salvar alterações" : "Adicionar habilidade"}
        </Botao>
      </div>
    </form>
  );
}
