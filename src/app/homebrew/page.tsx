"use client";

/**
 * Página `/homebrew` — gerenciamento dos pacotes Compêndio/Homebrew.
 *
 * Fluxo offline-first (sem Supabase): cria, edita, duplica, exclui, exporta e
 * importa pacotes JSON salvos no IndexedDB deste dispositivo. A importação
 * valida tudo com `pacoteHomebrewSchema` antes de gravar e, quando o `id` já
 * existe, oferece acrescentar (mesclar entradas), substituir ou manter os dois.
 *
 * Nenhum conteúdo oficial é pré-cadastrado: os pacotes são textos do próprio
 * usuário, com `referenciaPagina` opcional apontando para o material dele.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Download, FileUp, Library, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";

import { EditorPacote } from "@/components/homebrew/EditorPacote";
import { AvisoEstado, Badge, Botao, Cartao } from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import {
  baixarPacoteJson,
  confirmarImportacaoPacote,
  duplicarPacoteHomebrew,
  excluirPacoteHomebrew,
  importarPacoteDeArquivo,
  listarPacotesHomebrew,
  salvarPacoteHomebrew,
} from "@/lib/db/homebrew";
import type { ModoImportacaoPacote } from "@/lib/db/homebrew";
import { contarEntradas, criarPacoteExemplo, criarPacoteVazio } from "@/lib/homebrew/pacotes";
import { formatarDataHora } from "@/lib/utils/data";
import type { PacoteHomebrew } from "@/schemas/homebrew";

/** Mensagem de erro em PT-BR a partir de qualquer causa. */
function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

/** Gerenciamento local dos pacotes Compêndio/Homebrew. */
export default function PaginaHomebrew() {
  const idBase = useId();
  const entradaArquivoRef = useRef<HTMLInputElement | null>(null);

  const [pacotes, setPacotes] = useState<PacoteHomebrew[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [erroDetalhes, setErroDetalhes] = useState<string[]>([]);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [pacoteEmEdicao, setPacoteEmEdicao] = useState<PacoteHomebrew | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<PacoteHomebrew | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [duplicandoId, setDuplicandoId] = useState<string | null>(null);
  const [importacaoPendente, setImportacaoPendente] = useState<PacoteHomebrew | null>(null);
  const [resolvendoImportacao, setResolvendoImportacao] = useState(false);

  const limparAvisos = () => {
    setErro(null);
    setErroDetalhes([]);
    setSucesso(null);
  };

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      const lista = await listarPacotesHomebrew();
      setPacotes(lista);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const abrirNovo = () => {
    limparAvisos();
    setPacoteEmEdicao(criarPacoteVazio());
  };

  const abrirExemplo = async () => {
    limparAvisos();
    try {
      await salvarPacoteHomebrew(criarPacoteExemplo());
      await recarregar();
      setSucesso("Pacote de exemplo fictício criado.");
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    }
  };

  const salvarPacote = async (pacote: PacoteHomebrew) => {
    setSalvando(true);
    try {
      await salvarPacoteHomebrew(pacote);
      setPacoteEmEdicao(null);
      await recarregar();
      setSucesso(`Pacote "${pacote.nome}" salvo.`);
      setErro(null);
      setErroDetalhes([]);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    } finally {
      setSalvando(false);
    }
  };

  const exportar = (pacote: PacoteHomebrew) => {
    try {
      baixarPacoteJson(pacote);
      setErro(null);
      setErroDetalhes([]);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    }
  };

  const duplicar = async (pacote: PacoteHomebrew) => {
    limparAvisos();
    setDuplicandoId(pacote.id);
    try {
      await duplicarPacoteHomebrew(pacote);
      await recarregar();
      setSucesso(`Cópia de "${pacote.nome}" criada.`);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    } finally {
      setDuplicandoId(null);
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirPacoteHomebrew(paraExcluir.id);
      setParaExcluir(null);
      await recarregar();
      setSucesso("Pacote excluído deste dispositivo.");
      setErro(null);
      setErroDetalhes([]);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    } finally {
      setExcluindo(false);
    }
  };

  const aoEscolherArquivo = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    limparAvisos();

    const leitura = await importarPacoteDeArquivo(arquivo);
    if (!leitura.ok) {
      setErro(leitura.erro);
      setErroDetalhes(leitura.detalhes);
      return;
    }

    if (leitura.conflitoId) {
      setImportacaoPendente(leitura.pacote);
      return;
    }

    try {
      const salvo = await confirmarImportacaoPacote(leitura.pacote, "acrescentar");
      await recarregar();
      setSucesso(`Pacote "${salvo.nome}" importado (${contarEntradas(salvo).total} entrada(s)).`);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    }
  };

  const resolverImportacao = async (modo: ModoImportacaoPacote) => {
    if (!importacaoPendente) return;
    setResolvendoImportacao(true);
    try {
      const salvo = await confirmarImportacaoPacote(importacaoPendente, modo);
      setImportacaoPendente(null);
      await recarregar();
      setSucesso(
        modo === "acrescentar"
          ? `Entradas mescladas em "${salvo.nome}" (${contarEntradas(salvo).total} no total).`
          : `Pacote "${salvo.nome}" importado.`
      );
      setErro(null);
      setErroDetalhes([]);
    } catch (causa) {
      setErro(mensagemDeErro(causa));
    } finally {
      setResolvendoImportacao(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Compêndio</p>
          <h1 className="mt-1 font-[var(--font-titulo)] text-3xl font-bold tracking-tight">Homebrew</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="font-[var(--font-titulo)] text-base font-semibold tabular-nums">
              Pacotes: {pacotes.length}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={entradaArquivoRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Importar pacote Homebrew em JSON"
            onChange={(evento) => {
              void aoEscolherArquivo(evento.target.files?.[0]);
              evento.target.value = "";
            }}
          />
          <Botao variante="contorno" onClick={() => entradaArquivoRef.current?.click()}>
            <FileUp aria-hidden="true" className="h-4 w-4" />
            Importar JSON
          </Botao>
          <Botao onClick={abrirNovo}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Novo pacote
          </Botao>
        </div>
      </header>

      {erro ? (
        <div className="mb-4">
          <AvisoEstado variante="erro" titulo="Ação não concluída">
            {erro}
            {erroDetalhes.length > 0 ? (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                {erroDetalhes.map((detalhe) => (
                  <li key={detalhe}>{detalhe}</li>
                ))}
              </ul>
            ) : null}
          </AvisoEstado>
        </div>
      ) : null}

      {sucesso ? (
        <div className="mb-4">
          <AvisoEstado variante="sucesso">{sucesso}</AvisoEstado>
        </div>
      ) : null}

      {pacoteEmEdicao ? (
        <div className="mb-6">
          <EditorPacote
            key={pacoteEmEdicao.id}
            pacote={pacoteEmEdicao}
            novo={!pacotes.some((item) => item.id === pacoteEmEdicao.id)}
            salvando={salvando}
            onSalvar={(pacote) => void salvarPacote(pacote)}
            onCancelar={() => setPacoteEmEdicao(null)}
          />
        </div>
      ) : null}

      {carregando ? (
        <p role="status" className="py-14 text-center text-sm text-muted-foreground">
          Lendo pacotes locais…
        </p>
      ) : pacotes.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border px-5 py-14 text-center">
          <Library aria-hidden="true" className="mx-auto mb-3 h-9 w-9 text-accent/70" />
          <h2 className="font-[var(--font-titulo)] text-xl font-semibold">Nenhum pacote</h2>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Botao onClick={abrirNovo}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              Novo pacote
            </Botao>
            <Botao variante="contorno" onClick={() => void abrirExemplo()}>
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              Pacote de exemplo
            </Botao>
            <Botao variante="contorno" onClick={() => entradaArquivoRef.current?.click()}>
              <FileUp aria-hidden="true" className="h-4 w-4" />
              Importar JSON
            </Botao>
          </div>
        </section>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pacotes.map((pacote) => {
            const resumo = contarEntradas(pacote);
            return (
              <li key={pacote.id}>
                <Cartao
                  titulo={pacote.nome}
                  espacamento="compacto"
                  acoes={
                    <div className="flex flex-wrap items-center gap-1">
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => {
                          limparAvisos();
                          setPacoteEmEdicao(pacote);
                        }}
                        aria-label={`Editar ${pacote.nome}`}
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        Editar
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => exportar(pacote)}
                        aria-label={`Exportar JSON de ${pacote.nome}`}
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => void duplicar(pacote)}
                        carregando={duplicandoId === pacote.id}
                        aria-label={`Duplicar ${pacote.nome}`}
                      >
                        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => setParaExcluir(pacote)}
                        aria-label={`Excluir ${pacote.nome}`}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                    </div>
                  }
                >
                  <div className="space-y-2">
                    <p className="text-[11px] text-muted-foreground">
                      {pacote.autor.trim().length > 0 ? `${pacote.autor} · ` : ""}
                      {formatarDataHora(pacote.criadoEm)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variante="neutro">Edição {pacote.edicaoId}</Badge>
                      <Badge variante="destaque">{resumo.origens} origens</Badge>
                      <Badge variante="destaque">{resumo.habilidades} habilidades</Badge>
                      <Badge variante="destaque">{resumo.rituais} rituais</Badge>
                      <Badge variante="destaque">{resumo.itens} itens</Badge>
                    </div>
                  </div>
                </Cartao>
              </li>
            );
          })}
        </ul>
      )}

      <ModalConfirmacao
        idBase={`${idBase}-excluir-pacote`}
        aberto={paraExcluir !== null}
        titulo="Excluir pacote"
        descricao={
          paraExcluir
            ? `O pacote "${paraExcluir.nome}" será removido deste dispositivo. Exporte o JSON antes se quiser guardar uma cópia.`
            : ""
        }
        rotuloConfirmar="Excluir pacote"
        rotuloCancelar="Manter pacote"
        varianteConfirmar="perigo"
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setParaExcluir(null)}
      />

      <ModalConfirmacao
        idBase={`${idBase}-importar-pacote`}
        aberto={importacaoPendente !== null}
        titulo="Este pacote já existe aqui"
        descricao={
          importacaoPendente
            ? `Já existe um pacote com o id de "${importacaoPendente.nome}". Escolha como continuar.`
            : ""
        }
        rotuloConfirmar="Acrescentar entradas"
        rotuloCancelar="Cancelar"
        carregando={resolvendoImportacao}
        onConfirmar={() => void resolverImportacao("acrescentar")}
        onCancelar={() => setImportacaoPendente(null)}
        acoesExtras={
          <div className="flex flex-wrap gap-2">
            <Botao
              variante="perigo"
              tamanho="sm"
              disabled={resolvendoImportacao}
              onClick={() => void resolverImportacao("substituir")}
            >
              Substituir pacote
            </Botao>
            <Botao
              variante="contorno"
              tamanho="sm"
              disabled={resolvendoImportacao}
              onClick={() => void resolverImportacao("manter-os-dois")}
            >
              Manter os dois
            </Botao>
          </div>
        }
      />
    </main>
  );
}
