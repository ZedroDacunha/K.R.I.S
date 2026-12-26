"use client";

/**
 * Aba de Habilidades & Poderes — CRUD de `ficha.habilidades`.
 *
 * Nada é pré-cadastrado: nome, descrição, custo e referência de página são
 * preenchidos pelo próprio usuário (a referência aponta para o material que
 * ele possui, nunca para texto do livro).
 *
 * O botão "Gastar PE" usa `BotaoGastoPe`, que confirma quando o custo passa do
 * PE atual e nunca deixa o valor negativo.
 *
 * Habilidades criadas pelo Wizard a partir de uma Origem pronta têm id
 * `origem:<slug>`: ganham o selo "Origem" e, quando o poder tem dado
 * (Amnésico `1d4`, Religioso `1d6+PRE`), uma rolagem auxiliar que passa pelo
 * motor de dados real (`avaliarExpressao` + histórico de `rolagemStore`).
 *
 * Imagem: cada habilidade pode ter uma arte. A arte vem do manifesto
 * `artesHabilidade.ts` (registro explícito, sem caminho inventado e sem 404)
 * ou de uma imagem anexada pelo próprio usuário (`habilidade.imagemUrl`),
 * validada por `validarImagemHabilidade` — mesma régua do avatar: URL, caminho
 * do site ou PNG/JPEG/WebP até 500 KB. Sem arte, o cartão fica limpo, sem
 * `<img>` e sem requisição.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import type { ChangeEvent } from "react";
import { ChevronDown, Dices, ImagePlus, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";

import { BotaoGastoPe } from "@/components/ficha/BotaoGastoPe";
import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { posicaoDaArteHabilidade, resolverArteHabilidade } from "@/components/ficha/artesHabilidade";
import { TextoComDados } from "@/components/ficha/TextoComDados";
import type { ArteHabilidade } from "@/components/ficha/artesHabilidade";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  degrausAte,
  definicaoPorChave,
  gruposVisiveis,
  marcosDaClasse,
} from "@/lib/dados/habilidades";
import type { DefinicaoHabilidade } from "@/lib/dados/habilidades";
import { poderCombatePorChave } from "@/lib/dados/habilidades/poderesCombate";
import type { PoderCombate } from "@/lib/dados/habilidades/poderesCombate";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import {
  adicionarHabilidadeDaClasse,
  ehHabilidadeDeClasse,
  idHabilidadeClasse,
  PREFIXO_HABILIDADE_CLASSE,
} from "@/lib/regras/habilidadesClasse";
import {
  adicionarPoderCombate,
  ehPoderCombate,
  pendenciasDoPoder,
  poderesEscolhidos,
  poderesLiberadosPorNex,
  removerPoderDaFicha,
  resumoVagasDePoder,
  vagaDaVersatilidade,
} from "@/lib/regras/poderesCombate";
import type { PoderNaFicha } from "@/lib/regras/poderesCombate";
import {
  ehHabilidadeDeOrigem,
  PREFIXO_HABILIDADE_ORIGEM,
  rolagemAuxiliarOrigem,
} from "@/lib/regras/origens";
import {
  validarArquivoImagemHabilidade,
  validarImagemHabilidade,
} from "@/lib/utils/imagemHabilidade";
import { normalizarTexto } from "@/lib/utils/texto";
import { textoPlanoComDados } from "@/lib/utils/textoDados";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Ficha, Habilidade } from "@/schemas/ficha";

export interface PropsAbaHabilidades {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
}

interface Feedback {
  titulo: string;
  texto: string;
}

interface RascunhoHabilidade {
  id: string | null;
  nome: string;
  descricao: string;
  /** Texto para aceitar campo vazio (custo opcional). */
  custo: string;
  referenciaPagina: string;
  /** Imagem anexada (URL, caminho do site ou Data URL). Vazio = sem imagem. */
  imagemUrl: string;
  /** Chave de uma arte pronta do manifesto. Vazio = sem escolha explícita. */
  arteId: string;
}

function rascunhoVazio(): RascunhoHabilidade {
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

/** Acento de reserva quando a arte não declara cor (azul-aço discreto). */
const ACENTO_PADRAO_HABILIDADE = "176, 196, 214";

/** Moldura da arte: cena com fundo (`object-cover`) ou recorte transparente. */
function ImagemDaHabilidade({ arte, alt }: { arte: ArteHabilidade; alt: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;

  const recorte = arte.modo === "recorte";
  const acento = arte.acentoRgb ?? ACENTO_PADRAO_HABILIDADE;

  return (
    <div
      className={cn("relative overflow-hidden border-b", recorte ? "h-32 sm:h-36" : "h-28 sm:h-32")}
      style={{ borderColor: `rgba(${acento}, 0.28)` }}
    >
      {recorte ? (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `radial-gradient(70% 90% at 50% 100%, rgba(${acento}, 0.22) 0%, transparent 72%)`,
          }}
        />
      ) : null}
      <img
        src={arte.imagem}
        alt={alt}
        draggable={false}
        decoding="async"
        loading="lazy"
        onError={() => setFalhou(true)}
        style={{ objectPosition: posicaoDaArteHabilidade(arte.posicao) }}
        className={cn(
          "relative h-full w-full",
          recorte ? "object-contain object-bottom p-1" : "object-cover"
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg, transparent 52%, rgba(0,0,0,0.45) 100%)" }}
      />
    </div>
  );
}

/** Habilidades e poderes com busca e gasto de PE. */
export function AbaHabilidades({ ficha, onAtualizar }: PropsAbaHabilidades) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [rascunho, setRascunho] = useState<RascunhoHabilidade | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Habilidade | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  /** Descrição recolhida por padrão; a seta do cartão abre uma por vez. */
  const [descricoesAbertas, setDescricoesAbertas] = useState<Record<string, boolean>>({});
  const [erroRolagem, setErroRolagem] = useState<string | null>(null);
  const [erroImagem, setErroImagem] = useState<string | null>(null);
  /** Poder de combatente escolhido no seletor (ainda não está na ficha). */
  const [poderSelecionado, setPoderSelecionado] = useState("");

  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);
  const idsNaFicha = new Set(ficha.habilidades.map((item) => item.id));
  // A classe já entra com as habilidades dela (ver `montarFicha` e o seletor de
  // classe); o painel só oferece o que ainda não está na ficha — seja porque a
  // pessoa removeu, seja porque veio de outro grupo (Gerais).
  const secoesCatalogo = gruposVisiveis(ficha.classe, ficha.progressao.nex)
    .map((secao) => ({
      ...secao,
      definicoes: secao.definicoes.filter(
        (definicao) => !idsNaFicha.has(idHabilidadeClasse(definicao.chave))
      ),
    }))
    .filter((secao) => secao.definicoes.length > 0);
  const totalCatalogo = secoesCatalogo.reduce(
    (soma, secao) => soma + secao.definicoes.length,
    0
  );
  const marcos = marcosDaClasse(ficha.classe);
  // Poderes de combatente: vagas liberadas pelo NEX, nunca automáticos.
  const vagasPoder = resumoVagasDePoder(ficha);
  const poderesNaFicha = poderesEscolhidos(ficha);
  // Repetíveis (Transcender, Treinamento em Perícia) continuam na lista.
  const chavesJaEscolhidas = new Set(
    poderesNaFicha.filter((item) => item.poder.repetivel !== true).map((item) => item.poder.chave)
  );
  const poderesOferecidos = poderesLiberadosPorNex(ficha.progressao.nex).filter(
    (poder) => !chavesJaEscolhidas.has(poder.chave)
  );
  const poderSelecionadoDetalhe = poderCombatePorChave(poderSelecionado);
  const previaDoRascunho = rascunho
    ? resolverArteHabilidade({
        id: rascunho.id ?? undefined,
        nome: rascunho.nome,
        arteId: rascunho.arteId.length > 0 ? rascunho.arteId : undefined,
        imagemUrl: rascunho.imagemUrl,
      })
    : null;

  const termo = normalizarTexto(busca);
  const habilidades = ficha.habilidades.filter((habilidade) => {
    if (termo.length === 0) return true;
    return (
      normalizarTexto(habilidade.nome).includes(termo) ||
      normalizarTexto(textoPlanoComDados(habilidade.descricao)).includes(termo)
    );
  });

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErro(null);
    setErroImagem(null);
    setFeedback(null);
  };

  const abrirEdicao = (habilidade: Habilidade) => {
    setRascunho({
      id: habilidade.id,
      nome: habilidade.nome,
      descricao: habilidade.descricao,
      custo: habilidade.custo === null ? "" : String(habilidade.custo),
      referenciaPagina: habilidade.referenciaPagina ?? "",
      imagemUrl: habilidade.imagemUrl ?? "",
      arteId: habilidade.arteId ?? "",
    });
    setErro(null);
    setErroImagem(null);
    setFeedback(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome da habilidade.");
      return;
    }

    const custoTexto = rascunho.custo.trim();
    let custo: number | null = null;
    if (custoTexto.length > 0) {
      const numero = Number(custoTexto);
      if (!Number.isInteger(numero) || numero < 0) {
        setErro("O custo em PE deve ser um número inteiro maior ou igual a 0 (ou ficar vazio).");
        return;
      }
      custo = numero;
    }

    const imagemUrl = rascunho.imagemUrl.trim();
    const erroDaImagem = validarImagemHabilidade(imagemUrl);
    if (erroDaImagem) {
      setErroImagem(erroDaImagem);
      return;
    }

    const referencia = rascunho.referenciaPagina.trim();
    const habilidade: Habilidade = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      descricao: rascunho.descricao,
      custo,
      referenciaPagina: referencia.length > 0 ? referencia : null,
      ...(imagemUrl.length > 0 ? { imagemUrl } : {}),
      ...(rascunho.arteId.length > 0 ? { arteId: rascunho.arteId } : {}),
    };

    onAtualizar((atual) => {
      const existe = atual.habilidades.some((item) => item.id === habilidade.id);
      return {
        ...atual,
        habilidades: existe
          ? atual.habilidades.map((item) => (item.id === habilidade.id ? habilidade : item))
          : [...atual.habilidades, habilidade],
      };
    });

    setRascunho(null);
    setErro(null);
  };

  /** Acrescenta uma habilidade pronta da classe (id determinístico, sem duplicar). */
  const adicionarDoCatalogo = (definicao: DefinicaoHabilidade) => {
    if (idsNaFicha.has(idHabilidadeClasse(definicao.chave))) {
      setFeedback({ titulo: "Já está na ficha", texto: `"${definicao.nome}" já está na ficha.` });
      return;
    }

    onAtualizar((atual) => {
      const resultado = adicionarHabilidadeDaClasse(atual.habilidades, definicao);
      return resultado.adicionada ? { ...atual, habilidades: resultado.habilidades } : atual;
    });
    setErro(null);
    setFeedback({ titulo: "Habilidade adicionada", texto: `"${definicao.nome}" entrou na ficha.` });
  };

  /** Escolhe um poder de combatente numa das vagas liberadas pelo NEX. */
  const adicionarPoder = () => {
    const poder = poderCombatePorChave(poderSelecionado);
    if (!poder) {
      setErro("Escolha um poder de combatente na lista.");
      return;
    }

    const resultado = adicionarPoderCombate(ficha, poder);
    if (resultado.erro) {
      setErro(resultado.erro);
      setFeedback(null);
      return;
    }

    onAtualizar((atual) => ({ ...atual, habilidades: resultado.ficha.habilidades }));
    setPoderSelecionado("");
    setErro(null);
    setFeedback({
      titulo: "Poder de combatente adicionado",
      texto: `"${poder.nome}" entrou na ficha e ocupou uma vaga de poder.`,
    });
  };

  /** Devolve a vaga: a ocorrência sai da ficha, o catálogo a oferece de novo. */
  const removerPoder = (ocorrencia: PoderNaFicha) => {
    onAtualizar((atual) => ({ ...atual, habilidades: removerPoderDaFicha(atual, ocorrencia.id).habilidades }));
    setErro(null);
    setFeedback({
      titulo: "Poder de combatente removido",
      texto: `"${ocorrencia.poder.nome}" saiu da ficha e a vaga ficou livre.`,
    });
  };

  /** Anexa um arquivo local como Data URL (mesmo limite do avatar: 500 KB). */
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
      setRascunho((atual) => (atual ? { ...atual, imagemUrl: resultado, arteId: "" } : atual));
    };
    leitor.onerror = () => setErroImagem("Não foi possível ler a imagem escolhida.");
    leitor.readAsDataURL(arquivo);
  };

  const limparImagem = () => {
    setErroImagem(null);
    setRascunho((atual) => (atual ? { ...atual, imagemUrl: "", arteId: "" } : atual));
  };

  const excluir = (habilidade: Habilidade) => {
    onAtualizar((atual) => ({
      ...atual,
      habilidades: atual.habilidades.filter((item) => item.id !== habilidade.id),
    }));
    setFeedback(null);
  };

  const gastarPe = (habilidade: Habilidade, custo: number, novoPe: number) => {
    const antes = ficha.vitais.pe.atual;
    onAtualizar((atual) => ({
      ...atual,
      vitais: { ...atual.vitais, pe: { ...atual.vitais.pe, atual: novoPe } },
    }));
    setFeedback({
      titulo: "PE atualizado",
      texto: `Gasto de ${Math.max(0, antes - novoPe)} PE em "${habilidade.nome}". PE: ${antes} → ${novoPe}${
        antes < custo ? " (o valor não fica negativo)" : ""
      }.`,
    });
  };

  /** Abre/fecha a descrição do cartão (o resto do cartão continua visível). */
  const alternarDescricao = (idHabilidade: string) => {
    setDescricoesAbertas((atual) => ({
      ...atual,
      [idHabilidade]: !(atual[idHabilidade] ?? false),
    }));
  };

  /**
   * Rolagem auxiliar de um poder de Origem (ex.: `1d4` do Amnésico).
   * A expressão é montada aqui só somando o valor do atributo — a regra vive
   * em `rolagemAuxiliarOrigem` e os dados são rolados pelo motor.
   */
  const rolarAuxiliar = (habilidade: Habilidade) => {
    const origemId = habilidade.id.slice(PREFIXO_HABILIDADE_ORIGEM.length);
    const rolagem = rolagemAuxiliarOrigem(origemId);
    if (!rolagem) return;

    const atributo = rolagem.atributo ? ficha.atributos[rolagem.atributo] : 0;
    const expressao = rolagem.atributo ? `${rolagem.formula}+${atributo}` : rolagem.formula;
    const titulo = `${habilidade.nome} — rolagem auxiliar`;

    try {
      const resultado = avaliarExpressao(expressao);
      registrarRolagem({
        tipo: "expressao",
        titulo,
        expressaoOriginal: resultado.expressaoOriginal,
        expressaoAvaliada: resultado.expressaoAvaliada,
        multiplicadorCritico: 1,
        termos: resultado.detalhes.map((detalhe) => ({
          rotulo: detalhe.rotulo,
          sinal: detalhe.sinal,
          rolados: [...detalhe.rolados],
          subtotal: detalhe.subtotal,
        })),
        total: resultado.total,
        parametrosRepeticao: { titulo, expressao, multiplicadorCritico: 1 },
      });
      setErroRolagem(null);
    } catch (causa) {
      setErroRolagem(causa instanceof Error ? causa.message : String(causa));
    }
  };

  return (
    <Cartao
      titulo={`Habilidades & Poderes (${ficha.habilidades.length})`}
      espacamento="compacto"
      acoes={
        rascunho ? (
          <Botao variante="fantasma" tamanho="sm" onClick={() => setRascunho(null)}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Fechar formulário
          </Botao>
        ) : (
          <Botao tamanho="sm" onClick={abrirNovo}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Nova habilidade
          </Botao>
        )
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <CampoTexto
            id={`${idBase}-busca`}
            rotulo="Buscar habilidade"
            placeholder="Nome ou descrição"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            autoComplete="off"
            className="max-w-sm"
          />
          <Badge variante="neutro">PE atual: {ficha.vitais.pe.atual}</Badge>
        </div>

        {ficha.classe === "combatente" ? (
          <section
            aria-label="Poderes de combatente"
            className="rounded-md border border-border bg-card/40 p-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Poderes de combatente
                </h3>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  Um poder em NEX 15%, outro em NEX 30% e mais um a cada 15% de NEX depois.
                  Eles não vêm com o personagem: você escolhe quais ocupam as vagas.
                </p>
              </div>
              <Badge variante={vagasPoder.usadas >= vagasPoder.total ? "destaque" : "neutro"}>
                {vagasPoder.usadas}/{vagasPoder.total} escolhidos
              </Badge>
              {vagaDaVersatilidade(ficha.progressao.nex) ? (
                <Badge title="Em NEX 50% a Versatilidade troca a trilha por um poder de combatente a mais.">
                  +1 Versatilidade
                </Badge>
              ) : null}
            </div>

            {vagasPoder.total === 0 ? (
              <p className="mt-3 text-[11px] text-muted-foreground">
                A primeira vaga de poder de combatente abre no NEX 15%.
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <SelectCampo
                    id={`${idBase}-poder-combate`}
                    rotulo="Escolher poder"
                    value={poderSelecionado}
                    onChange={(evento) => setPoderSelecionado(evento.target.value)}
                    placeholder="Selecione um poder"
                    opcoes={poderesOferecidos.map((poder) => {
                      const pendencias = pendenciasDoPoder(ficha, poder);
                      return {
                        valor: poder.chave,
                        rotulo:
                          pendencias.length === 0
                            ? `${poder.nome}${poder.custoPe === null ? "" : ` · ${poder.custoPe} PE`}`
                            : `${poder.nome} · pré-requisito pendente`,
                      };
                    })}
                  />
                </div>
                <Botao
                  tamanho="sm"
                  onClick={adicionarPoder}
                  disabled={poderSelecionado.length === 0 || vagasPoder.usadas >= vagasPoder.total}
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Adicionar poder
                </Botao>
              </div>
            )}

            {poderSelecionadoDetalhe ? (
              <div className="mt-3 rounded-sm border border-border/70 bg-background/60 p-2.5">
                <p className="text-[11px] leading-relaxed text-foreground">
                  <TextoComDados texto={poderSelecionadoDetalhe.descricao} />
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {poderSelecionadoDetalhe.custoPe === null
                    ? "Passivo, sem custo em PE"
                    : `${poderSelecionadoDetalhe.custoPe} PE para ativar`}
                  {poderSelecionadoDetalhe.requisitosTexto
                    ? ` · ${poderSelecionadoDetalhe.requisitosTexto}`
                    : " · sem pré-requisitos"}
                </p>
                {pendenciasDoPoder(ficha, poderSelecionadoDetalhe).length > 0 ? (
                  <p className="mt-1 text-[11px] leading-snug text-estado-sobrecarga">
                    {pendenciasDoPoder(ficha, poderSelecionadoDetalhe)
                      .map((pendencia) => pendencia.texto)
                      .join(" ")}
                  </p>
                ) : null}
              </div>
            ) : null}

            <ul className="mt-3 divide-y divide-border/60">
              {poderesNaFicha.length === 0 ? (
                <li className="py-2 text-[11px] text-muted-foreground">
                  Nenhum poder escolhido ainda.
                </li>
              ) : (
                poderesNaFicha.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-foreground">
                        <span className="min-w-0 truncate">{item.poder.nome}</span>
                        {item.ocorrencia > 1 ? <Badge>{item.ocorrencia}ª vez</Badge> : null}
                        {item.poder.custoPe !== null ? (
                          <Badge variante="destaque">{item.poder.custoPe} PE</Badge>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        {item.poder.requisitosTexto ?? "Sem pré-requisitos."}
                      </p>
                    </div>
                    <Botao variante="fantasma" tamanho="sm" onClick={() => removerPoder(item)}>
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Remover
                    </Botao>
                  </li>
                ))
              )}
            </ul>
          </section>
        ) : null}

        {secoesCatalogo.length > 0 ? (
          <details className="rounded-lg border border-border bg-card/40 px-3 py-2">
            <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Habilidades prontas ({totalCatalogo})
            </summary>

            <div className="mt-1 space-y-3">
              {secoesCatalogo.map((secao) => (
                <section key={secao.grupo} aria-label={`Habilidades — ${secao.titulo}`}>
                  <h3 className="pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {secao.titulo} ({secao.definicoes.length})
                  </h3>
                  <ul className="divide-y divide-border/60">
                    {secao.definicoes.map((definicao) => {
                      const degraus = degrausAte(definicao, ficha.progressao.nex);
                      return (
                        <li
                          key={definicao.chave}
                          className="flex items-center justify-between gap-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {definicao.nome}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {definicao.custoPe === null ? "sem custo" : `${definicao.custoPe} PE`}{" "}
                              · NEX {definicao.nexMinimo}%+
                              {degraus.length > 1
                                ? ` · escala até ${degraus[degraus.length - 1]?.custoPe ?? definicao.custoPe} PE`
                                : ""}
                            </p>
                          </div>
                          <Botao
                            variante="contorno"
                            tamanho="sm"
                            onClick={() => adicionarDoCatalogo(definicao)}
                          >
                            Adicionar
                          </Botao>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </details>
        ) : null}

        {marcos.length > 0 ? (
          <details className="rounded-lg border border-border bg-card/40 px-3 py-2">
            <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Progressão da classe ({marcos.length})
            </summary>
            <ul className="mt-1 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              {marcos.map((marco) => {
                const atual = marco.nex <= ficha.progressao.nex;
                return (
                  <li
                    key={`${marco.nex}-${marco.nome}`}
                    className={cn(
                      "flex items-baseline gap-2 border-b border-border/60 py-1 text-[11px] last:border-b-0",
                      atual ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    <span className="w-9 shrink-0 tabular-nums text-muted-foreground">
                      {marco.nex}%
                    </span>
                    <span className="min-w-0">
                      {marco.nome}
                      {marco.detalhe ? (
                        <span className="text-muted-foreground"> ({marco.detalhe})</span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        ) : null}

        {erro ? (
          <AvisoEstado variante="erro" titulo="Verifique os dados">
            {erro}
          </AvisoEstado>
        ) : null}

        {feedback ? (
          <AvisoEstado variante="sucesso" titulo={feedback.titulo}>
            {feedback.texto}
          </AvisoEstado>
        ) : null}

        {erroRolagem ? (
          <AvisoEstado variante="erro" titulo="Rolagem não realizada">
            {erroRolagem}
          </AvisoEstado>
        ) : null}

        {rascunho ? (
          <form
            onSubmit={(evento) => {
              evento.preventDefault();
              salvar();
            }}
            className="space-y-3 rounded-lg border border-border bg-background p-3"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {rascunho.id ? "Editar habilidade" : "Nova habilidade"}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoTexto
                id={`${idBase}-nome`}
                rotulo="Nome"
                obrigatorio
                placeholder="Texto livre"
                value={rascunho.nome}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, nome: evento.target.value } : atual
                  )
                }
              />
              <CampoNumeroFicha
                id={`${idBase}-custo`}
                rotulo="Custo em PE (opcional)"
                valor={rascunho.custo.trim().length > 0 ? Number(rascunho.custo) || 0 : 0}
                minimo={0}
                maximo={999}
                dica="Deixe em 0 para habilidades sem custo de PE."
                onValor={(valor) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, custo: valor === 0 ? "" : String(valor) } : atual
                  )
                }
              />
              <CampoTexto
                id={`${idBase}-referencia`}
                rotulo="Referência de página (opcional)"
                placeholder="Ex.: p. 42 do meu material"
                value={rascunho.referenciaPagina}
                onChange={(evento) =>
                  setRascunho((atual) =>
                    atual ? { ...atual, referenciaPagina: evento.target.value } : atual
                  )
                }
              />
              <div className="sm:col-span-2">
                <AreaTexto
                  id={`${idBase}-descricao`}
                  rotulo="Descrição"
                  linhas={4}
                  placeholder="Como funciona, pré-requisitos, limitações…"
                  value={rascunho.descricao}
                  onChange={(evento) =>
                    setRascunho((atual) =>
                      atual ? { ...atual, descricao: evento.target.value } : atual
                    )
                  }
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
                  {rascunho.imagemUrl.length > 0 || rascunho.arteId.length > 0 ? (
                    <Botao variante="fantasma" tamanho="sm" type="button" onClick={limparImagem}>
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Remover imagem
                    </Botao>
                  ) : null}
                  <span className="text-[11px] text-muted-foreground">
                    PNG, JPEG ou WebP até 500 KB.
                  </span>
                </div>

                <CampoTexto
                  id={`${idBase}-imagem`}
                  rotulo="Ou informe uma URL"
                  placeholder="https://… ou /habilidades/minha_arte.jpg"
                  value={rascunho.imagemUrl}
                  erro={erroImagem}
                  autoComplete="off"
                  onChange={(evento) => {
                    setErroImagem(null);
                    setRascunho((atual) =>
                      atual
                        ? { ...atual, imagemUrl: evento.target.value, arteId: "" }
                        : atual
                    );
                  }}
                />

                {previaDoRascunho ? (
                  <ImagemDaHabilidade
                    arte={previaDoRascunho}
                    alt={
                      previaDoRascunho.alt ??
                      `Prévia da imagem ${rascunho.nome.trim().length > 0 ? `de ${rascunho.nome.trim()}` : "da habilidade"}`
                    }
                  />
                ) : null}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Botao variante="contorno" tamanho="sm" onClick={() => setRascunho(null)}>
                Cancelar
              </Botao>
              <Botao type="submit" tamanho="sm">
                {rascunho.id ? "Salvar alterações" : "Adicionar habilidade"}
              </Botao>
            </div>
          </form>
        ) : null}

        {ficha.habilidades.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-sm text-muted-foreground">Nenhuma habilidade registrada.</p>
            <Botao tamanho="sm" className="mt-3" onClick={abrirNovo}>
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              Nova habilidade
            </Botao>
          </div>
        ) : habilidades.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nenhuma habilidade corresponde à busca.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {habilidades.map((habilidade) => {
              const rolagem = ehHabilidadeDeOrigem(habilidade.id)
                ? rolagemAuxiliarOrigem(habilidade.id.slice(PREFIXO_HABILIDADE_ORIGEM.length))
                : null;
              const arte = resolverArteHabilidade(habilidade);
              const definicao = ehHabilidadeDeClasse(habilidade.id)
                ? definicaoPorChave(habilidade.id.slice(PREFIXO_HABILIDADE_CLASSE.length))
                : null;
              const degraus = definicao ? degrausAte(definicao, ficha.progressao.nex) : [];
              const temDescricao = habilidade.descricao.trim().length > 0;
              const descricaoAberta = descricoesAbertas[habilidade.id] ?? false;
              const idRegiaoDescricao = `${idBase}-descricao-${habilidade.id}`;
              const custoMinimo = degraus.length > 0 ? Math.min(...degraus.map((item) => item.custoPe)) : null;
              const custoMaximo = degraus.length > 0 ? Math.max(...degraus.map((item) => item.custoPe)) : null;

              return (
                <li
                  key={habilidade.id}
                  className="overflow-hidden rounded-xl border border-border bg-background"
                >
                  {arte ? (
                    <ImagemDaHabilidade
                      arte={arte}
                      alt={arte.alt ?? `Imagem da habilidade ${habilidade.nome}`}
                    />
                  ) : null}
                  <div className="space-y-2 p-3">
                  {/* Linha 1: ícone + título (flex-1) + ações (shrink-0) */}
                  <div className="flex items-center gap-2">
                    <Sparkles
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-accent"
                    />
                    <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {habilidade.nome}
                    </h3>
                    <div className="flex shrink-0 gap-1">
                      {temDescricao ? (
                        <Botao
                          variante="fantasma"
                          tamanho="sm"
                          onClick={() => alternarDescricao(habilidade.id)}
                          aria-expanded={descricaoAberta}
                          aria-controls={idRegiaoDescricao}
                          aria-label={`${descricaoAberta ? "Recolher" : "Mostrar"} a descrição de ${
                            habilidade.nome
                          }`}
                          title={descricaoAberta ? "Recolher descrição" : "Mostrar descrição"}
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "h-3.5 w-3.5 transition-transform duration-150 motion-reduce:transition-none",
                              descricaoAberta && "rotate-180"
                            )}
                          />
                        </Botao>
                      ) : null}
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => abrirEdicao(habilidade)}
                        aria-label={`Editar ${habilidade.nome}`}
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => setExcluindo(habilidade)}
                        aria-label={`Excluir ${habilidade.nome}`}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                    </div>
                  </div>

                  {/* Linha 2: badges em 100% da largura, cada uma sem quebrar */}
                  <div className="flex w-full flex-wrap items-center gap-1.5">
                    {ehHabilidadeDeOrigem(habilidade.id) ? (
                      <Badge variante="neutro" title="Habilidade concedida pela Origem">
                        Origem
                      </Badge>
                    ) : null}
                    {ehPoderCombate(habilidade.id) ? (
                      <Badge variante="neutro" title="Poder de combatente escolhido por NEX">
                        Poder
                      </Badge>
                    ) : null}
                    {custoMinimo !== null && custoMaximo !== null ? (
                      <Badge variante="destaque">
                        {custoMinimo === custoMaximo
                          ? `${custoMinimo} PE`
                          : `${custoMinimo}–${custoMaximo} PE`}
                      </Badge>
                    ) : habilidade.custo !== null ? (
                      <Badge variante={habilidade.custo > 0 ? "destaque" : "neutro"}>
                        {habilidade.custo} PE
                      </Badge>
                    ) : (
                      <Badge variante="neutro">sem custo</Badge>
                    )}
                    {habilidade.referenciaPagina ? (
                      <Badge variante="neutro">ref. {habilidade.referenciaPagina}</Badge>
                    ) : null}
                  </div>

                  {temDescricao ? (
                    <div id={idRegiaoDescricao} hidden={!descricaoAberta}>
                      <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                        <TextoComDados texto={habilidade.descricao} />
                      </p>
                    </div>
                  ) : null}

                  {rolagem ? (
                    <Botao
                      variante="contorno"
                      tamanho="sm"
                      larguraTotal
                      onClick={() => rolarAuxiliar(habilidade)}
                      title="Rola os dados auxiliares deste poder"
                    >
                      <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                      {`Rolar ${rolagem.formula}`}
                    </Botao>
                  ) : null}

                  {degraus.length > 1 ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      {degraus.map((degrau) => (
                        <BotaoGastoPe
                          key={degrau.nex}
                          custo={degrau.custoPe}
                          rotulo={`${habilidade.nome} ${degrau.bonus}`}
                          rotuloBotao={`${degrau.bonus} · ${degrau.custoPe} PE`}
                          peAtual={ficha.vitais.pe.atual}
                          onGastar={(novoPe) => gastarPe(habilidade, degrau.custoPe, novoPe)}
                          larguraTotal
                        />
                      ))}
                    </div>
                  ) : habilidade.custo !== null && habilidade.custo > 0 ? (
                    <BotaoGastoPe
                      custo={habilidade.custo}
                      rotulo={habilidade.nome}
                      peAtual={ficha.vitais.pe.atual}
                      onGastar={(novoPe) => gastarPe(habilidade, habilidade.custo ?? 0, novoPe)}
                      larguraTotal
                    />
                  ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

      </div>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-habilidade`}
        aberto={excluindo !== null}
        titulo="Excluir habilidade"
        descricao={excluindo ? `A habilidade "${excluindo.nome}" será removida desta ficha.` : ""}
        rotuloConfirmar="Excluir"
        varianteConfirmar="perigo"
        onConfirmar={() => {
          if (excluindo) excluir(excluindo);
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />
    </Cartao>
  );
}
