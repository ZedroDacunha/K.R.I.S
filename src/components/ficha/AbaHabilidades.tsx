"use client";

/**
 * Aba de Habilidades & Poderes — dois fluxos bem separados:
 *
 * 1. **Adicionar habilidade** (botão principal) → `ModalCatalogoHabilidades`:
 *    catálogo tipado de `src/lib/regras/catalogoHabilidades.ts`, com abas
 *    Combatente / Especialista / Ocultista (abre na classe da ficha).
 *    Poderes de combatente, de especialista e de ocultista passam por
 *    `adicionarPoderCombate`, `adicionarPoderEspecialista` e
 *    `adicionarPoderOcultista`, que conferem pré-requisitos e vagas de NEX (o
 *    id decide qual dos três: `poder:`, `poder_esp:` ou `poder_ocu:`);
 *    habilidade de classe por `adicionarHabilidadeDaClasse`, que não duplica.
 *
 * 2. **Nova habilidade** (botão secundário) → `FormularioHabilidade`:
 *    criação/edição manual (homebrew), com imagem opcional e a opção de
 *    guardar uma cópia na biblioteca local (pacote “Minhas habilidades”).
 *
 * O que é regra vive em `src/lib/regras/`; aqui só há estado de tela.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { ChevronDown, Dices, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";

import { BotaoGastoPe } from "@/components/ficha/BotaoGastoPe";
import { FormularioHabilidade, rascunhoDaHabilidade, rascunhoVazio } from "@/components/ficha/FormularioHabilidade";
import type { RascunhoHabilidade, ResultadoFormularioHabilidade } from "@/components/ficha/FormularioHabilidade";
import { ImagemDaHabilidade } from "@/components/ficha/ImagemDaHabilidade";
import { ModalCatalogoHabilidades } from "@/components/ficha/ModalCatalogoHabilidades";
import { TextoComDados } from "@/components/ficha/TextoComDados";
import { resolverArteHabilidade } from "@/components/ficha/artesHabilidade";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { degrausAte, definicaoPorChave } from "@/lib/dados/habilidades";
import { poderCombatePorChave } from "@/lib/dados/habilidades/poderesCombate";
import { poderEspecialistaPorChave } from "@/lib/dados/habilidades/poderesEspecialista";
import { poderOcultistaPorChave } from "@/lib/dados/habilidades/poderesOcultista";
import { poderParanormalPorChave, ROTULO_ELEMENTO_PODER } from "@/lib/dados/habilidades/poderesParanormais";
import { salvarHabilidadeNaBiblioteca } from "@/lib/db/homebrew";
import { ehHabilidadeDeClasse, adicionarHabilidadeDaClasse, PREFIXO_HABILIDADE_CLASSE } from "@/lib/regras/habilidadesClasse";
import {
  ehHabilidadeDeOrigem,
  PREFIXO_HABILIDADE_ORIGEM,
  rolagemAuxiliarOrigem,
} from "@/lib/regras/origens";
import {
  adicionarPoderCombate,
  ehPoderCombate,
  poderesEscolhidos,
  resumoVagasDePoder,
  vagaDaVersatilidade,
  PREFIXO_PODER_COMBATE,
} from "@/lib/regras/poderesCombate";
import {
  adicionarPoderEspecialista,
  ehPoderEspecialista,
  poderesEspecialistaEscolhidos,
  resumoVagasDePoderEspecialista,
  vagaDaVersatilidadeEspecialista,
  PREFIXO_PODER_ESPECIALISTA,
} from "@/lib/regras/poderesEspecialista";
import {
  adicionarPoderOcultista,
  ehPoderOcultista,
  poderesOcultistaEscolhidos,
  resumoVagasDePoderOcultista,
  vagaDaVersatilidadeOcultista,
  PREFIXO_PODER_OCULTISTA,
} from "@/lib/regras/poderesOcultista";
import {
  adicionarPoderParanormal,
  chaveDoPoderParanormal,
  ehPoderParanormal,
  poderesParanormaisEscolhidos,
  resumoVagasParanormais,
  PREFIXO_PODER_PARANORMAL,
} from "@/lib/regras/poderesParanormais";
import { SeletorTrilha } from "@/components/ficha/SeletorTrilha";
import { itemCatalogoPorId } from "@/lib/regras/catalogoHabilidades";
import type { HabilidadeCatalogo } from "@/lib/regras/catalogoHabilidades";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import { normalizarTexto } from "@/lib/utils/texto";
import { trilhasDaClasse } from "@/lib/dados/habilidades/trilhas";
import {
  ehHabilidadeDeTrilha,
  proximoPoderDaTrilha,
  sincronizarHabilidadesDaTrilha,
  trilhaDaFicha,
} from "@/lib/regras/trilhas";
import { textoPlanoComDados } from "@/lib/utils/textoDados";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Ficha, Habilidade } from "@/schemas/ficha";

export interface PropsAbaHabilidades {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
}

/** Feedback curto depois de uma ação (some ao editar de novo). */
interface Feedback {
  titulo: string;
  texto: string;
}

/** Mensagem de erro em PT-BR a partir de qualquer causa. */
function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

export function AbaHabilidades({ ficha, onAtualizar }: PropsAbaHabilidades) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [catalogoAberto, setCatalogoAberto] = useState(false);
  const [rascunho, setRascunho] = useState<RascunhoHabilidade | null>(null);
  const [erroCatalogo, setErroCatalogo] = useState<string | null>(null);
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [salvandoFormulario, setSalvandoFormulario] = useState(false);
  const [excluindo, setExcluindo] = useState<Habilidade | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  /** Descrição recolhida por padrão; a seta do cartão abre uma por vez. */
  const [descricoesAbertas, setDescricoesAbertas] = useState<Record<string, boolean>>({});
  const [erroRolagem, setErroRolagem] = useState<string | null>(null);

  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);
  const idsNaFicha = new Set(ficha.habilidades.map((item) => item.id));
  const vagasPoder = resumoVagasDePoder(ficha);
  const poderesNaFicha = poderesEscolhidos(ficha);
  const vagasPoderEspecialista = resumoVagasDePoderEspecialista(ficha);
  const poderesEspecialistaNaFicha = poderesEspecialistaEscolhidos(ficha);
  const vagasPoderOcultista = resumoVagasDePoderOcultista(ficha);
  const poderesOcultistaNaFicha = poderesOcultistaEscolhidos(ficha);
  const vagasParanormais = resumoVagasParanormais(ficha);
  const ocorrenciasParanormais = new Map(
    poderesParanormaisEscolhidos(ficha).map((item) => [item.id, item])
  );

  // Trilha da classe: escolhida aqui também (wizard e identidade têm o mesmo
  // seletor). Os poderes acompanham a escolha e o NEX na hora de trocar.
  const trilhasDisponiveis = trilhasDaClasse(ficha.classe);
  const trilhaOficial = trilhaDaFicha(ficha.classe, ficha.trilhaId);
  const trilhaAutoral =
    !trilhaOficial &&
    (ficha.trilhaId === "autoral" || (ficha.subclasse ?? "").trim().length > 0);
  const valorTrilha = trilhaOficial?.chave ?? (trilhaAutoral ? "autoral" : "");

  /** Troca a trilha (ou tira a escolha) e sincroniza os poderes na hora. */
  const escolherTrilha = (valor: string) => {
    const trilhaId = valor === "" ? null : valor;
    onAtualizar((atual) => ({
      ...atual,
      trilhaId,
      // Só a trilha de autoria própria usa o nome livre: oficial e "sem
      // trilha" limpam o texto (senão o seletor voltaria para "autoral").
      subclasse: valor === "autoral" ? atual.subclasse : null,
      habilidades: sincronizarHabilidadesDaTrilha(
        atual.habilidades,
        atual.classe,
        trilhaId,
        atual.progressao.nex
      ),
    }));
  };

  const termo = normalizarTexto(busca);
  const habilidades = ficha.habilidades.filter((habilidade) => {
    if (termo.length === 0) return true;
    return (
      normalizarTexto(habilidade.nome).includes(termo) ||
      normalizarTexto(textoPlanoComDados(habilidade.descricao)).includes(termo)
    );
  });

  /** Abre o formulário em branco (nova habilidade homebrew). */
  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErroFormulario(null);
    setErroCatalogo(null);
    setFeedback(null);
  };

  /** Abre o formulário com os dados da habilidade (edição). */
  const abrirEdicao = (habilidade: Habilidade) => {
    setRascunho(rascunhoDaHabilidade(habilidade));
    setErroFormulario(null);
    setErroCatalogo(null);
    setFeedback(null);
  };

  /**
   * Adiciona um item do catálogo respeitando as regras de cada tipo:
   * poder de combatente (vaga + pré-requisitos) ou habilidade de classe.
   */
  const adicionarDoCatalogo = (item: HabilidadeCatalogo) => {
    setErroCatalogo(null);

    if (item.id.startsWith(PREFIXO_PODER_PARANORMAL)) {
      const poder = poderParanormalPorChave(item.id.slice(PREFIXO_PODER_PARANORMAL.length));
      if (!poder) {
        setErroCatalogo(`"${item.nome}" não está mais no catálogo de poderes paranormais.`);
        return;
      }

      const resultado = adicionarPoderParanormal(ficha, poder);
      if (resultado.erro) {
        setErroCatalogo(resultado.erro);
        setFeedback(null);
        return;
      }

      onAtualizar((atual) => ({ ...atual, habilidades: resultado.ficha.habilidades }));
      setFeedback({
        titulo: "Poder paranormal adicionado",
        texto:
          resultado.ocorrencia > 1 && poder.repetivel !== true
            ? `"${poder.nome}" recebeu o benefício de Afinidade e ocupou outra vaga de Transcender.`
            : `"${poder.nome}" entrou na ficha e ocupou uma vaga de Transcender.`,
      });
      return;
    }

    if (item.id.startsWith(PREFIXO_PODER_ESPECIALISTA)) {
      const poder = poderEspecialistaPorChave(item.id.slice(PREFIXO_PODER_ESPECIALISTA.length));
      if (!poder) {
        setErroCatalogo(`"${item.nome}" não está mais no catálogo de poderes de especialista.`);
        return;
      }

      const resultado = adicionarPoderEspecialista(ficha, poder);
      if (resultado.erro) {
        setErroCatalogo(resultado.erro);
        setFeedback(null);
        return;
      }

      onAtualizar((atual) => ({ ...atual, habilidades: resultado.ficha.habilidades }));
      setFeedback({
        titulo: "Poder adicionado",
        texto: `"${poder.nome}" entrou na ficha e ocupou uma vaga de poder de especialista.`,
      });
      return;
    }

    if (item.id.startsWith(PREFIXO_PODER_OCULTISTA)) {
      const poder = poderOcultistaPorChave(item.id.slice(PREFIXO_PODER_OCULTISTA.length));
      if (!poder) {
        setErroCatalogo(`"${item.nome}" não está mais no catálogo de poderes de ocultista.`);
        return;
      }

      const resultado = adicionarPoderOcultista(ficha, poder);
      if (resultado.erro) {
        setErroCatalogo(resultado.erro);
        setFeedback(null);
        return;
      }

      onAtualizar((atual) => ({ ...atual, habilidades: resultado.ficha.habilidades }));
      setFeedback({
        titulo: "Poder adicionado",
        texto: `"${poder.nome}" entrou na ficha e ocupou uma vaga de poder de ocultista.`,
      });
      return;
    }

    if (item.id.startsWith(PREFIXO_PODER_COMBATE)) {
      const poder = poderCombatePorChave(item.id.slice(PREFIXO_PODER_COMBATE.length));
      if (!poder) {
        setErroCatalogo(`"${item.nome}" não está mais no catálogo de poderes.`);
        return;
      }

      const resultado = adicionarPoderCombate(ficha, poder);
      if (resultado.erro) {
        setErroCatalogo(resultado.erro);
        setFeedback(null);
        return;
      }

      onAtualizar((atual) => ({ ...atual, habilidades: resultado.ficha.habilidades }));
      setFeedback({
        titulo: "Poder adicionado",
        texto: `"${poder.nome}" entrou na ficha e ocupou uma vaga de poder.`,
      });
      return;
    }

    if (ehHabilidadeDeClasse(item.id)) {
      const definicao = definicaoPorChave(item.id.slice(PREFIXO_HABILIDADE_CLASSE.length));
      if (definicao) {
        if (idsNaFicha.has(item.id)) {
          setErroCatalogo(`"${definicao.nome}" já está na ficha.`);
          return;
        }

        onAtualizar((atual) => {
          const resultado = adicionarHabilidadeDaClasse(atual.habilidades, definicao);
          return resultado.adicionada ? { ...atual, habilidades: resultado.habilidades } : atual;
        });
        setFeedback({
          titulo: "Habilidade adicionada",
          texto: `"${definicao.nome}" entrou na ficha.`,
        });
        return;
      }
    }

    // Item do catálogo sem definição detalhada ainda: entra com o resumo próprio.
    if (idsNaFicha.has(item.id)) {
      setErroCatalogo(`"${item.nome}" já está na ficha.`);
      return;
    }

    const habilidade: Habilidade = {
      id: item.id,
      nome: item.nome,
      descricao: item.resumo,
      custo: item.custoPe ?? null,
      referenciaPagina: item.referencia ?? null,
      arteId: item.arteId,
      origemCatalogoId: item.id,
    };
    onAtualizar((atual) => ({ ...atual, habilidades: [...atual.habilidades, habilidade] }));
    setFeedback({ titulo: "Habilidade adicionada", texto: `"${item.nome}" entrou na ficha.` });
  };

  /**
   * Salva o formulário homebrew na ficha e, quando marcado, também na
   * biblioteca local (Dexie). Erro da biblioteca não desfaz a ficha: aparece
   * em aviso, com o motivo.
   */
  const salvarFormulario = async (resultado: ResultadoFormularioHabilidade) => {
    const { habilidade, salvarNaBiblioteca } = resultado;
    setErroFormulario(null);

    onAtualizar((atual) => {
      const existe = atual.habilidades.some((item) => item.id === habilidade.id);
      return {
        ...atual,
        habilidades: existe
          ? atual.habilidades.map((item) => (item.id === habilidade.id ? habilidade : item))
          : [...atual.habilidades, habilidade],
      };
    });

    if (!salvarNaBiblioteca) {
      setRascunho(null);
      setFeedback({ titulo: "Habilidade salva", texto: `"${habilidade.nome}" está na ficha.` });
      return;
    }

    setSalvandoFormulario(true);
    try {
      const { criado } = await salvarHabilidadeNaBiblioteca({
        id: habilidade.id,
        nome: habilidade.nome,
        descricao: habilidade.descricao,
        custo: habilidade.custo,
        referenciaPagina: habilidade.referenciaPagina ?? undefined,
      });
      setRascunho(null);
      setFeedback({
        titulo: "Habilidade salva",
        texto: `"${habilidade.nome}" está na ficha e na biblioteca local${
          criado ? " (pacote “Minhas habilidades” criado)" : ""
        }.`,
      });
    } catch (causa) {
      setErroFormulario(
        `A habilidade entrou na ficha, mas não foi para a biblioteca local: ${mensagemDeErro(causa)}`
      );
    } finally {
      setSalvandoFormulario(false);
    }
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
        <div className="flex flex-wrap items-center gap-1.5">
          <Botao variante="fantasma" tamanho="sm" onClick={abrirNovo}>
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            Nova habilidade
          </Botao>
          <Botao
            tamanho="sm"
            onClick={() => {
              setCatalogoAberto(true);
              setErroCatalogo(null);
              setFeedback(null);
            }}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Adicionar habilidade
          </Botao>
        </div>
      }
    >
      <div className="space-y-3">
        {trilhasDisponiveis.length > 0 || valorTrilha === "autoral" ? (
          <div className="flex flex-wrap items-start gap-2">
            <div className="w-full max-w-[15rem]">
              <SeletorTrilha
                classe={ficha.classe}
                nex={ficha.progressao.nex}
                valor={valorTrilha}
                nomeAutoral={ficha.subclasse}
                onChange={escolherTrilha}
                rotulo="Trilha"
                ajuda="Escolhida em NEX 10%; os poderes entram sozinhos conforme o NEX."
              />
            </div>
            {trilhaOficial?.requisitos ? (
              <p className="w-full rounded-md border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-2 py-1 text-[11px] leading-relaxed text-estado-sobrecarga">
                {trilhaOficial.requisitos}
              </p>
            ) : null}
            {valorTrilha === "autoral" ? (
              <div className="w-full max-w-[18rem]">
                <CampoTexto
                  id={`${idBase}-trilha-livre`}
                  rotulo="Nome da trilha"
                  placeholder="De minha autoria"
                  value={ficha.subclasse ?? ""}
                  onChange={(evento) => onAtualizar({ subclasse: evento.target.value })}
                />
              </div>
            ) : null}
          </div>
        ) : null}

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
          <div className="flex flex-wrap items-center gap-1.5">
            {trilhaDaFicha(ficha.classe, ficha.trilhaId) ? (
              (() => {
                const trilha = trilhaDaFicha(ficha.classe, ficha.trilhaId)!;
                const liberados = trilha.poderes.filter(
                  (poder) => poder.nex <= ficha.progressao.nex
                ).length;
                const proximo = proximoPoderDaTrilha(trilha, ficha.progressao.nex);
                return (
                  <Badge
                    variante="neutro"
                    title={`${trilha.descricao} Os poderes entram sozinhos em NEX 10%, 40%, 65% e 99%.${
                      proximo ? ` Próximo em NEX ${proximo.nex}%: ${proximo.nome}.` : ""
                    }`}
                  >
                    Trilha {trilha.nome} · {liberados}/{trilha.poderes.length}
                  </Badge>
                );
              })()
            ) : null}
            {ficha.classe === "combatente" ? (
              <Badge
                variante={vagasPoder.usadas >= vagasPoder.total ? "destaque" : "neutro"}
                title="Vagas de poder de combatente liberadas pelo NEX (15%, 30%, 45%, 60%, 75% e 90%, mais a Versatilidade em 50%)."
              >
                Poderes {vagasPoder.usadas}/{vagasPoder.total}
              </Badge>
            ) : null}
            {vagaDaVersatilidade(ficha.progressao.nex) && ficha.classe === "combatente" ? (
              <Badge title="Em NEX 50% a Versatilidade troca a trilha por um poder de combatente a mais.">
                +1 Versatilidade
              </Badge>
            ) : null}
            {ficha.classe === "especialista" ? (
              <Badge
                variante={
                  vagasPoderEspecialista.usadas >= vagasPoderEspecialista.total
                    ? "destaque"
                    : "neutro"
                }
                title="Vagas de poder de especialista liberadas pelo NEX (15%, 30%, 45%, 60%, 75% e 90%, mais a Versatilidade em 50%)."
              >
                Poderes de especialista {vagasPoderEspecialista.usadas}/
                {vagasPoderEspecialista.total}
              </Badge>
            ) : null}
            {vagaDaVersatilidadeEspecialista(ficha.progressao.nex) &&
            ficha.classe === "especialista" ? (
              <Badge title="Em NEX 50% a Versatilidade troca a trilha por um poder de especialista a mais.">
                +1 Versatilidade
              </Badge>
            ) : null}
            {ficha.classe === "ocultista" ? (
              <Badge
                variante={vagasPoderOcultista.usadas >= vagasPoderOcultista.total ? "destaque" : "neutro"}
                title="Vagas de poder de ocultista liberadas pelo NEX (15%, 30%, 45%, 60%, 75% e 90%, mais a versatilidade em 50%)."
              >
                Poderes de ocultista {vagasPoderOcultista.usadas}/
                {vagasPoderOcultista.total}
              </Badge>
            ) : null}
            {vagaDaVersatilidadeOcultista(ficha.progressao.nex) && ficha.classe === "ocultista" ? (
              <Badge title="Em NEX 50% a versatilidade troca a trilha por um poder de ocultista a mais.">
                +1 Versatilidade
              </Badge>
            ) : null}
            {vagasParanormais.total > 0 ? (
              <Badge
                variante={vagasParanormais.livres === 0 ? "destaque" : "neutro"}
                title="Cada Transcender escolhido libera um poder paranormal; a conta soma Combatente, Especialista e Ocultista."
              >
                Transcender {vagasParanormais.usadas}/{vagasParanormais.total}
              </Badge>
            ) : null}
            <Badge variante="neutro">PE atual: {ficha.vitais.pe.atual}</Badge>
          </div>
        </div>

        {erroRolagem ? (
          <AvisoEstado variante="erro" titulo="Rolagem não realizada">
            {erroRolagem}
          </AvisoEstado>
        ) : null}

        {feedback ? (
          <AvisoEstado variante="sucesso" titulo={feedback.titulo}>
            {feedback.texto}
          </AvisoEstado>
        ) : null}

        {rascunho ? (
          <FormularioHabilidade
            key={rascunho.id ?? "nova"}
            rascunho={rascunho}
            erro={erroFormulario}
            salvando={salvandoFormulario}
            onSalvar={(resultado) => {
              void salvarFormulario(resultado);
            }}
            onCancelar={() => {
              setRascunho(null);
              setErroFormulario(null);
            }}
          />
        ) : null}

        {ficha.habilidades.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-sm text-muted-foreground">Nenhuma habilidade registrada.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Botao tamanho="sm" onClick={() => setCatalogoAberto(true)}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Adicionar do catálogo
              </Botao>
              <Botao variante="contorno" tamanho="sm" onClick={abrirNovo}>
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                Criar do zero
              </Botao>
            </div>
          </div>
        ) : habilidades.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nenhuma habilidade corresponde à busca.
          </p>
        ) : (
          <ul className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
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
              // Recolhido (com descrição para abrir) o nome fica em 2 linhas;
              // aberto — ou sem descrição — aparece inteiro.
              const tituloCompleto = descricaoAberta || !temDescricao;
              const idRegiaoDescricao = `${idBase}-descricao-${habilidade.id}`;
              const custoMinimo =
                degraus.length > 0 ? Math.min(...degraus.map((item) => item.custoPe)) : null;
              const custoMaximo =
                degraus.length > 0 ? Math.max(...degraus.map((item) => item.custoPe)) : null;
              const doCatalogo = itemCatalogoPorId(habilidade.origemCatalogoId ?? habilidade.id);
              const paranormalNaFicha = ocorrenciasParanormais.get(habilidade.id);
              const poderParanormal = paranormalNaFicha?.poder ?? null;

              return (
                <li
                  key={habilidade.id}
                  className="min-w-0 overflow-hidden rounded-xl border border-border bg-background"
                >
                  {arte ? (
                    <ImagemDaHabilidade
                      arte={arte}
                      alt={arte.alt ?? `Imagem da habilidade ${habilidade.nome}`}
                    />
                  ) : null}
                  <div className="flex min-w-0 flex-col gap-2 p-3">
                    {/* Linha 1: barra de controles — ícone à esquerda, ações à direita */}
                    <div className="flex items-center justify-between gap-2">
                      <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-accent" />
                      {/*
                        `px-0!` (importante): o `cn` do projeto só concatena
                        classes e o `px-3` do tamanho `sm` do `Botao` venceria
                        por ordem no CSS — o ícone ficaria espremido a 12px
                        dentro do quadrado de 36px.
                      */}
                      <div className="flex shrink-0 items-center gap-0.5">
                        {temDescricao ? (
                          <Botao
                            variante="fantasma"
                            tamanho="sm"
                            className="h-9 w-9 px-0!"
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
                              className={
                                descricaoAberta
                                  ? "h-3.5 w-3.5 rotate-180 transition-transform duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] motion-reduce:transition-none"
                                  : "h-3.5 w-3.5 transition-transform duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] motion-reduce:transition-none"
                              }
                            />
                          </Botao>
                        ) : null}
                        {/* Poder de trilha é derivado: editar/excluir à mão seria
                            desfeito na próxima sincronização. Troca-se pela trilha. */}
                        {ehHabilidadeDeTrilha(habilidade.id) ? null : (
                          <>
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              className="h-9 w-9 px-0!"
                              onClick={() => abrirEdicao(habilidade)}
                              aria-label={`Editar ${habilidade.nome}`}
                            >
                              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                            </Botao>
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              className="h-9 w-9 px-0!"
                              onClick={() => setExcluindo(habilidade)}
                              aria-label={`Excluir ${habilidade.nome}`}
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </Botao>
                          </>
                        )}
                      </div>
                    </div>

                    {/*
                      Linha 2: título em 100% da largura do cartão. Sem `truncate`:
                      o nome quebra em duas linhas quando recolhido (`line-clamp-2`)
                      e aparece inteiro quando a descrição está aberta.
                    */}
                    <h3
                      title={habilidade.nome}
                      className={cn(
                        "w-full min-w-0 break-words text-sm font-semibold leading-snug tracking-normal normal-case text-foreground sm:text-[15px]",
                        tituloCompleto ? null : "line-clamp-2"
                      )}
                    >
                      {habilidade.nome}
                    </h3>

                    {/* Linha 3: badges em 100% da largura, cada uma sem quebrar */}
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
                      {ehHabilidadeDeTrilha(habilidade.id) ? (
                        <Badge variante="neutro" title="Poder da trilha, liberado pelo NEX">
                          Trilha
                        </Badge>
                      ) : null}
                      {ehPoderEspecialista(habilidade.id) ? (
                        <Badge variante="neutro" title="Poder de especialista escolhido por NEX">
                          Poder
                        </Badge>
                      ) : null}
                      {ehPoderOcultista(habilidade.id) ? (
                        <Badge variante="neutro" title="Poder de ocultista escolhido por NEX">
                          Poder
                        </Badge>
                      ) : null}
                      {ehPoderParanormal(habilidade.id) ? (
                        <Badge variante="destaque" title="Poder paranormal escolhido por Transcender">
                          Paranormal
                        </Badge>
                      ) : null}
                      {poderParanormal ? (
                        <Badge
                          variante="neutro"
                          title={`Elemento do poder: ${ROTULO_ELEMENTO_PODER[poderParanormal.elemento]}`}
                        >
                          {ROTULO_ELEMENTO_PODER[poderParanormal.elemento]}
                        </Badge>
                      ) : null}
                      {paranormalNaFicha?.afinidade ? (
                        <Badge variante="sucesso" title={poderParanormal?.afinidade ?? undefined}>
                          Afinidade
                        </Badge>
                      ) : null}
                      {!ehHabilidadeDeOrigem(habilidade.id) &&
                      !ehPoderCombate(habilidade.id) &&
                      !ehPoderEspecialista(habilidade.id) &&
                      !ehPoderOcultista(habilidade.id) &&
                      !ehPoderParanormal(habilidade.id) &&
                      !ehHabilidadeDeClasse(habilidade.id) &&
                      !ehHabilidadeDeTrilha(habilidade.id) ? (
                        <Badge variante="neutro" title="Habilidade criada à mão (homebrew)">
                          Homebrew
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
                      ) : doCatalogo?.nexMinimo !== undefined ? (
                        <Badge variante="neutro">NEX {doCatalogo.nexMinimo}%+</Badge>
                      ) : null}
                    </div>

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

                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {poderesNaFicha.length > 0 ||
        poderesEspecialistaNaFicha.length > 0 ||
        poderesOcultistaNaFicha.length > 0 ? (
          <p className="text-[11px] leading-snug text-muted-foreground">
            {[
              poderesNaFicha.length > 0
                ? `${poderesNaFicha.length} ${poderesNaFicha.length === 1 ? "poder de combatente" : "poderes de combatente"} na ficha.`
                : null,
              poderesEspecialistaNaFicha.length > 0
                ? `${poderesEspecialistaNaFicha.length} ${poderesEspecialistaNaFicha.length === 1 ? "poder de especialista" : "poderes de especialista"} na ficha.`
                : null,
              poderesOcultistaNaFicha.length > 0
                ? `${poderesOcultistaNaFicha.length} ${poderesOcultistaNaFicha.length === 1 ? "poder de ocultista" : "poderes de ocultista"} na ficha.`
                : null,
            ]
              .filter((trecho) => trecho !== null)
              .join(" ")}{" "}
            Para trocar um poder, exclua o cartão: a vaga volta para o catálogo.
          </p>
        ) : null}
      </div>

      <ModalCatalogoHabilidades
        aberto={catalogoAberto}
        ficha={ficha}
        idsNaFicha={idsNaFicha}
        erro={erroCatalogo}
        onFechar={() => setCatalogoAberto(false)}
        onAdicionar={adicionarDoCatalogo}
      />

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
