"use client";

/**
 * Aba de Rituais — criação, gestão e conjuração (capítulo 5).
 *
 * O motor (`src/lib/regras/rituais.ts`) decide custos, limites, DTs e perdas;
 * esta aba organiza a ficha, abre os modais e aplica **uma única** atualização
 * atômica ao conjurar (PE + Sanidade atual + Sanidade permanente + sustentação).
 *
 * Sem copiar o livro: o catálogo de 85 entradas traz apenas estrutura mecânica e
 * resumos curtos; nome, efeito e referência manuais continuam do usuário.
 *
 * Acessibilidade/impressão: apenas tokens CSS, `print:hidden` nos modais,
 * cartões legíveis no papel e modo `somenteLeitura` para o link compartilhado
 * (sem botões de escrita).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  Dices,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Waves,
  X,
} from "lucide-react";

import { ModalCatalogoRituais } from "@/components/ficha/ModalCatalogoRituais";
import { ModalConjurarRitual } from "@/components/ficha/ModalConjurarRitual";
import type { SolicitacaoConjuracao } from "@/components/ficha/ModalConjurarRitual";
import { ModalNovoRitual } from "@/components/ficha/ModalNovoRitual";
import { SimboloRitual } from "@/components/ficha/SimboloRitual";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { converterCatalogoParaRitualFicha } from "@/lib/dados/catalogoRituais";
import type { RitualCatalogo } from "@/lib/dados/catalogoRituais";
import {
  ALCANCES_RITUAL,
  CIRCULOS_RITUAL,
  CUSTO_PE_POR_CIRCULO,
  DURACOES_RITUAL,
  EFEITOS_RESISTENCIA,
  ELEMENTOS_RITUAL,
  EXECUCOES_RITUAL,
  ORIGENS_APRENDIZADO_RITUAL,
  PERICIAS_RESISTENCIA,
  ROTULO_ELEMENTO_GENERICO,
  rotuloElementoRitual,
  tokenElementoRitual,
} from "@/lib/dados/rituais";
import type {
  ElementoRitualFicha,
  OrigemAprendizadoRitual,
} from "@/lib/dados/rituais";
import { avaliarExpressao } from "@/lib/regras/expressoes";
import { resolverImpactoDescarnar } from "@/lib/regras/condicoesContinuas";
import type { ResumoDerivados } from "@/lib/regras/motor";
import {
  calcularCustoBasicoRitual,
  circuloDoRitual,
  contarRituaisPorOrigem,
  obterCirculoMaximoOcultista,
  obterRegrasSustentacao,
} from "@/lib/regras/rituais";
import { normalizarTexto } from "@/lib/utils/texto";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Ficha, Ritual } from "@/schemas/ficha";

export interface PropsAbaRituais {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  /** Derivados do motor (DT de Rituais vem daqui). */
  resumoDerivados: ResumoDerivados;
  /** Esconde criação/edição/conjuração (link compartilhado). */
  somenteLeitura?: boolean;
}

type FiltroElemento = "todos" | ElementoRitualFicha;
type FiltroCirculo = "todos" | "sem" | string;

/** Modal de criação/edição e de conjuração vivem fora da árvore do cartão. */
export function AbaRituais({
  ficha,
  onAtualizar,
  resumoDerivados,
  somenteLeitura = false,
}: PropsAbaRituais) {
  const idBase = useId();
  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);

  const [busca, setBusca] = useState("");
  const [filtroElemento, setFiltroElemento] = useState<FiltroElemento>("todos");
  const [filtroCirculo, setFiltroCirculo] = useState<FiltroCirculo>("todos");
  const [expandidos, setExpandidos] = useState<ReadonlySet<string>>(new Set());
  const [guiaAberta, setGuiaAberta] = useState(false);
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [catalogoAberto, setCatalogoAberto] = useState(false);
  const [ritualEmEdicao, setRitualEmEdicao] = useState<Ritual | null>(null);
  const [ritualConjurando, setRitualConjurando] = useState<Ritual | null>(null);
  const [excluindo, setExcluindo] = useState<Ritual | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const limitePe = ficha.progressao.limitePePorTurno;
  const circuloMaximo = obterCirculoMaximoOcultista(ficha.progressao.nex);
  const contagem = contarRituaisPorOrigem(ficha.rituais, ficha.atributos.int);
  const sustentacao = obterRegrasSustentacao(ficha.rituais, null);
  const termo = normalizarTexto(busca);

  const elementosPresentes = useMemo(() => {
    const chaves = new Set<ElementoRitualFicha>();
    for (const ritual of ficha.rituais) chaves.add(ritual.elemento);
    return chaves;
  }, [ficha.rituais]);

  const rituais = useMemo(() => {
    return ficha.rituais.filter((ritual) => {
      if (filtroElemento !== "todos" && ritual.elemento !== filtroElemento) return false;
      if (filtroCirculo === "sem" && ritual.circulo !== undefined) return false;
      if (
        filtroCirculo !== "todos" &&
        filtroCirculo !== "sem" &&
        String(circuloDoRitual(ritual)) !== filtroCirculo
      ) {
        return false;
      }
      if (termo.length === 0) return true;
      const texto = normalizarTexto(
        [
          ritual.nome,
          ritual.descricao,
          ritual.componentes ?? "",
          ritual.discente?.descricao ?? "",
          ritual.verdadeira?.descricao ?? "",
          ritual.referenciaPagina ?? "",
        ].join(" ")
      );
      return texto.includes(termo);
    });
  }, [ficha.rituais, filtroElemento, filtroCirculo, termo]);

  const ativo = ficha.rituais.find((ritual) => ritual.sustentadoAtivo === true) ?? null;
  const ativos = ficha.rituais.filter((ritual) => ritual.sustentadoAtivo === true);

  const alternarExpandido = (id: string) => {
    setExpandidos((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      return proximo;
    });
  };

  const abrirNovo = () => {
    if (somenteLeitura) return;
    setRitualEmEdicao(null);
    setModalNovoAberto(true);
    setErro(null);
    setFeedback(null);
  };

  const abrirCatalogo = () => {
    if (somenteLeitura) return;
    setCatalogoAberto(true);
    setErro(null);
    setFeedback(null);
  };

  /** Converte e anexa sem bloquear; o vínculo fica em `catalogoId`. */
  const adicionarDoCatalogo = (
    item: RitualCatalogo,
    origem: OrigemAprendizadoRitual
  ) => {
    if (somenteLeitura) return;
    const ritual = converterCatalogoParaRitualFicha(item, origem);
    onAtualizar((atual) => ({ ...atual, rituais: [...atual.rituais, ritual] }));
    setFeedback(
      `Ritual "${item.nome}" adicionado à ficha. Edite para completar os detalhes.`
    );
  };

  const abrirEdicao = (ritual: Ritual) => {
    if (somenteLeitura) return;
    setRitualEmEdicao(ritual);
    setModalNovoAberto(true);
    setErro(null);
  };

  const salvar = (ritual: Ritual) => {
    if (somenteLeitura) return;
    onAtualizar((atual) => {
      const existe = atual.rituais.some((item) => item.id === ritual.id);
      const rituaisAtualizados = existe
        ? atual.rituais.map((item) => (item.id === ritual.id ? ritual : item))
        : [...atual.rituais, ritual];
      // Um único sustentado por ficha.
      const normalizados = rituaisAtualizados.map((item) =>
        ritual.sustentadoAtivo && item.id !== ritual.id
          ? { ...item, sustentadoAtivo: false }
          : item
      );
      return { ...atual, rituais: normalizados };
    });
    setModalNovoAberto(false);
    setRitualEmEdicao(null);
    setFeedback(`Ritual "${ritual.nome}" ${ritualEmEdicao ? "atualizado" : "adicionado"}.`);
  };

  const excluir = (ritual: Ritual) => {
    if (somenteLeitura) return;
    onAtualizar((atual) => ({
      ...atual,
      rituais: atual.rituais.filter((item) => item.id !== ritual.id),
    }));
    setFeedback(`Ritual "${ritual.nome}" removido.`);
  };

  const conjurar = (solicitacao: SolicitacaoConjuracao) => {
    if (somenteLeitura) return;
    const antesPe = ficha.vitais.pe.atual;
    const antesSan = ficha.vitais.sanidade.atual;

    onAtualizar((atual) => ({
      ...atual,
      rituais: atual.rituais.map((item) => {
        if (item.id === solicitacao.ritualId) {
          return { ...item, sustentadoAtivo: solicitacao.sustentar };
        }
        return solicitacao.sustentar ? { ...item, sustentadoAtivo: false } : item;
      }),
      vitais: {
        ...atual.vitais,
        pe: { ...atual.vitais.pe, atual: solicitacao.novoPe },
        sanidade: {
          ...atual.vitais.sanidade,
          atual: solicitacao.novaSanidadeAtual,
          perdaPermanente: solicitacao.novaPerdaPermanente,
        },
      },
    }));

    const partes = [
      `PE ${antesPe} → ${solicitacao.novoPe}`,
      `Sanidade ${antesSan} → ${solicitacao.novaSanidadeAtual}`,
    ];
    if (solicitacao.novaPerdaPermanente > ficha.vitais.sanidade.perdaPermanente) {
      partes.push(
        `perda permanente ${ficha.vitais.sanidade.perdaPermanente} → ${solicitacao.novaPerdaPermanente}`
      );
    }
    if (solicitacao.sustentar) partes.push("sustentado ativo (1 PE/turno)");
    setFeedback(`Conjuração concluída: ${partes.join(" · ")}.`);
    setErro(null);
  };

  const manter = (ritual: Ritual) => {
    if (somenteLeitura) return;
    if (ficha.vitais.pe.atual < 1) {
      setErro("PE insuficiente para manter o ritual sustentado (1 PE/turno).");
      return;
    }
    onAtualizar((atual) => ({
      ...atual,
      vitais: {
        ...atual.vitais,
        pe: { ...atual.vitais.pe, atual: Math.max(0, atual.vitais.pe.atual - 1) },
      },
      rituais: atual.rituais.map((item) => ({
        ...item,
        sustentadoAtivo: item.id === ritual.id,
      })),
    }));
    setFeedback(`"${ritual.nome}" mantido: 1 PE gasto (${ficha.vitais.pe.atual - 1} PE restantes).`);
    setErro(null);
  };

  const dissipar = (ritual: Ritual) => {
    if (somenteLeitura) return;
    onAtualizar((atual) => ({
      ...atual,
      rituais: atual.rituais.map((item) =>
        item.id === ritual.id ? { ...item, sustentadoAtivo: false } : item
      ),
    }));
    setFeedback(`"${ritual.nome}" dissipado; sustentação encerrada.`);
    setErro(null);
  };

  const rolarEfeito = (ritual: Ritual) => {
    const expressao = ritual.expressaoDano?.trim();
    if (!expressao) return;
    try {
      const avaliacao = avaliarExpressao(expressao);
      registrarRolagem({
        tipo: "expressao",
        titulo: `Efeito — ${ritual.nome}`,
        expressaoOriginal: avaliacao.expressaoOriginal,
        expressaoAvaliada: avaliacao.expressaoAvaliada,
        multiplicadorCritico: 1,
        termos: avaliacao.detalhes.map((detalhe) => ({
          rotulo: detalhe.rotulo,
          sinal: detalhe.sinal,
          rolados: [...detalhe.rolados],
          subtotal: detalhe.subtotal,
        })),
        total: avaliacao.total,
        parametrosRepeticao: {
          titulo: `Efeito — ${ritual.nome}`,
          expressao,
          multiplicadorCritico: 1,
        },
      });
      setFeedback(`Rolagem de efeito de "${ritual.nome}" registrada: ${avaliacao.total}.`);
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  /** Forma usada no rolamento rápido do Descarnar (card do ritual). */
  const [descarnarForma, setDescarnarForma] = useState<"basica" | "discente" | "verdadeira">("basica");
  const [descarnarPassouResistencia, setDescarnarPassouResistencia] = useState(false);

  const rolarDescarnar = (ritual: Ritual) => {
    if (ritual.id !== "descarnar") return;
    try {
      const expressaoBase =
        descarnarForma === "discente" ? "10d8" : descarnarForma === "verdadeira" ? "4d8" : "6d8";
      const avaliacao = avaliarExpressao(expressaoBase);
      const impacto = resolverImpactoDescarnar({
        forma: descarnarForma,
        totalDano: avaliacao.total,
        passouResistenciaInicial: descarnarPassouResistencia,
      });
      registrarRolagem({
        tipo: "expressao",
        titulo: `Descarnar (${descarnarForma === "basica" ? "básica" : descarnarForma === "discente" ? "discente" : "verdadeira"}) — ${ritual.nome}`,
        expressaoOriginal: avaliacao.expressaoOriginal,
        expressaoAvaliada: avaliacao.expressaoAvaliada,
        multiplicadorCritico: 1,
        termos: avaliacao.detalhes.map((detalhe) => ({
          rotulo: detalhe.rotulo,
          sinal: detalhe.sinal,
          rolados: [...detalhe.rolados],
          subtotal: detalhe.subtotal,
        })),
        total: impacto.danoAplicado,
        parametrosRepeticao: {
          titulo: `Descarnar (${descarnarForma}) — ${ritual.nome}`,
          expressao: expressaoBase,
          multiplicadorCritico: 1,
        },
      });
      const divisaoTexto =
        impacto.divisao.corte > 0 || impacto.divisao.sangue > 0
          ? `dividida em ${impacto.divisao.corte} corte / ${impacto.divisao.sangue} Sangue`
          : "";
      setFeedback(
        `Rolagem de "${ritual.nome}" registrada: ${impacto.danoAplicado} de dano ${divisaoTexto}. ` +
          `${impacto.aplicouCondicaoContinua ? `Condição contínua Hemorragia imposta (${impacto.expressaoDanoContingente}).` : "Condição contínua não imposta."}`
      );
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  const opcoesElemento = [
    { valor: "todos", rotulo: "Todos" },
    ...[...elementosPresentes].map((elemento) => ({
      valor: elemento,
      rotulo: rotuloElementoRitual(elemento),
    })),
  ];

  return (
    <div className="space-y-3">
      <section
        aria-label="Parâmetros de conjuração calculados pelo motor"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        <Parametro rotulo="DT de Rituais" valor={resumoDerivados.dtRitual} />
        <Parametro rotulo="Limite PE/turno" valor={limitePe} />
        <Parametro rotulo="Círculo máx." valor={`${circuloMaximo}º`} />
        <Parametro
          rotulo="Aprender Ritual"
          valor={`${contagem.aprenderRitual} / ${contagem.limiteAprenderRitual}`}
          detalhe={`${contagem.classe} da classe · ${contagem.outro} outros`}
        />
      </section>

      {contagem.excedeuLimite ? (
        <AvisoEstado variante="alerta" titulo="Vagas de Aprender Ritual excedidas">
          Há {contagem.aprenderRitual} rituais marcados como Aprender Ritual para um limite de{" "}
          {contagem.limiteAprenderRitual} (Intelecto). Reclassifique ou remova um ritual.
        </AvisoEstado>
      ) : null}
      {contagem.temOrigemDesconhecida ? (
        <AvisoEstado variante="info" titulo="Rituais antigos sem origem">
          Alguns rituais não têm origem de aprendizado gravada (ficha 1.0.0). Eles contam como
          &quot;outros&quot; e não bloqueiam a ficha; edite um ritual para reclassificar.
        </AvisoEstado>
      ) : null}

      {ativos.length > 1 ? (
        <AvisoEstado variante="erro" titulo="Mais de um ritual sustentado">
          A ficha tem {ativos.length} rituais marcados como sustentados. Mantenha apenas um e
          dissipe os excedentes.
        </AvisoEstado>
      ) : null}

      {ativo ? (
        <section
          aria-label="Ritual sustentado"
          className="flex flex-col gap-2 rounded-xl border border-accent/45 bg-accent/10 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
              <Waves aria-hidden="true" className="h-3.5 w-3.5" />
              Sustentando: {ativo.nome}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Custo de manutenção: 1 PE por turno. PE atual: {ficha.vitais.pe.atual}.
            </p>
          </div>
          {!somenteLeitura ? (
            <div className="flex flex-wrap gap-2">
              <Botao tamanho="sm" variante="contorno" onClick={() => manter(ativo)}>
                Manter (-1 PE)
              </Botao>
              <Botao tamanho="sm" variante="fantasma" onClick={() => dissipar(ativo)}>
                Dissipar
              </Botao>
            </div>
          ) : null}
        </section>
      ) : null}

      <Cartao
        titulo={`Rituais (${ficha.rituais.length})`}
        descricao="Ficha técnica, formas Discente/Verdadeira e conjuração em três etapas."
        espacamento="compacto"
        acoes={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Botao
              variante="fantasma"
              tamanho="sm"
              onClick={() => setGuiaAberta((valor) => !valor)}
              aria-expanded={guiaAberta}
              aria-controls={`${idBase}-guia`}
              title="Guia rápido do capítulo 5"
            >
              <CircleHelp aria-hidden="true" className="h-3.5 w-3.5" />
              ?
            </Botao>
            {!somenteLeitura ? (
              <>
                <Botao
                  variante="contorno"
                  tamanho="sm"
                  className="min-h-11 print:hidden"
                  onClick={abrirNovo}
                >
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                  Novo ritual
                </Botao>
                <Botao
                  tamanho="sm"
                  className="min-h-11 print:hidden"
                  onClick={abrirCatalogo}
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Adicionar ritual
                </Botao>
              </>
            ) : null}
          </div>
        }
      >
        <div className="space-y-3">
          <div
            id={`${idBase}-guia`}
            className="acordeao"
            data-aberto={guiaAberta}
            aria-hidden={!guiaAberta}
          >
            <div className="acordeao-conteudo">
              <div className="mb-3 rounded-lg border border-border bg-background/45 p-3 text-[11px] leading-relaxed text-muted-foreground">
                <p>· Custo base por círculo: 1 → 1 PE · 2 → 3 PE · 3 → 6 PE · 4 → 10 PE.</p>
                <p>· Apenas uma forma por conjuração; Discente/Verdadeira somam o custo extra.</p>
                <p>· Concentração: ruim 15 + PE · terrível 20 + PE · dano perde automaticamente.</p>
                <p>· Custo do Paranormal: DT 20 + PE; falhar por 5+ perde 1 de Sanidade permanente.</p>
                <p>· Medo: sem componentes, sem afinidade e sem resistência; perde 1/2/3 de SAN permanente.</p>
                <p>· Sustentado: 1 PE por turno; somente um ritual ativo por ficha.</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <CampoTexto
              id={`${idBase}-busca`}
              rotulo="Buscar ritual"
              placeholder="Nome, descrição ou componente"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              autoComplete="off"
            />
            <SelectCampo
              id={`${idBase}-filtro-elemento`}
              rotulo="Elemento"
              value={filtroElemento}
              onChange={(evento) => setFiltroElemento(evento.target.value as FiltroElemento)}
              opcoes={opcoesElemento}
            />
            <SelectCampo
              id={`${idBase}-filtro-circulo`}
              rotulo="Círculo"
              value={filtroCirculo}
              onChange={(evento) => setFiltroCirculo(evento.target.value)}
              opcoes={[
                { valor: "todos", rotulo: "Todos" },
                ...CIRCULOS_RITUAL.map((circulo) => ({
                  valor: String(circulo),
                  rotulo: `${circulo}º círculo`,
                })),
                { valor: "sem", rotulo: "Sem círculo (legado)" },
              ]}
            />
          </div>

          {erro ? (
            <AvisoEstado variante="erro" titulo="Verifique os dados">
              {erro}
            </AvisoEstado>
          ) : null}
          {feedback ? (
            <AvisoEstado variante="sucesso" titulo="Rituais">
              {feedback}
            </AvisoEstado>
          ) : null}

          {ficha.rituais.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">Nenhum ritual cadastrado.</p>
              {!somenteLeitura ? (
                <div className="mt-3 flex flex-wrap justify-center gap-2 print:hidden">
                  <Botao tamanho="sm" className="min-h-11" onClick={abrirCatalogo}>
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    Adicionar ritual
                  </Botao>
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    className="min-h-11"
                    onClick={abrirNovo}
                  >
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Novo ritual
                  </Botao>
                </div>
              ) : null}
            </div>
          ) : rituais.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Nenhum ritual corresponde aos filtros atuais.
            </p>
          ) : (
            <ul className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-[repeat(auto-fit,minmax(400px,1fr))] [&>li:only-child]:col-span-full">
              {rituais.map((ritual) => (
                <CartaoRitual
                  key={ritual.id}
                  ritual={ritual}
                  limitePe={limitePe}
                  ativo={ritual.sustentadoAtivo === true}
                  expandido={expandidos.has(ritual.id)}
                  somenteLeitura={somenteLeitura}
                  onAlternarExpandido={() => alternarExpandido(ritual.id)}
                  onEditar={() => abrirEdicao(ritual)}
                  onExcluir={() => setExcluindo(ritual)}
                  onConjurar={() => setRitualConjurando(ritual)}
                  onRolarEfeito={() => rolarEfeito(ritual)}
                  onRolarDescarnar={() => rolarDescarnar(ritual)}
                  descarnarForma={descarnarForma}
                  descarnarPassouResistencia={descarnarPassouResistencia}
                  onDescarnarForma={setDescarnarForma}
                  onDescarnarPassouResistencia={setDescarnarPassouResistencia}
                  onSustentar={() => {
                    if (ritual.duracaoTipo !== "sustentada") {
                      setErro("Este ritual não tem duração sustentada.");
                      return;
                    }
                    if (!obterRegrasSustentacao(ficha.rituais, ritual.id).podeSustentar) {
                      setErro(
                        obterRegrasSustentacao(ficha.rituais, ritual.id).motivoBloqueio ??
                          "Não é possível sustentar este ritual agora."
                      );
                      return;
                    }
                    onAtualizar((atual) => ({
                      ...atual,
                      rituais: atual.rituais.map((item) => ({
                        ...item,
                        sustentadoAtivo: item.id === ritual.id,
                      })),
                    }));
                    setFeedback(`"${ritual.nome}" agora está sustentado (1 PE/turno).`);
                  }}
                  onDissipar={() => dissipar(ritual)}
                />
              ))}
            </ul>
          )}
        </div>
      </Cartao>

      {!somenteLeitura ? (
        <>
          <ModalCatalogoRituais
            aberto={catalogoAberto}
            ficha={ficha}
            onFechar={() => setCatalogoAberto(false)}
            onAdicionar={adicionarDoCatalogo}
          />

          <ModalNovoRitual
            aberto={modalNovoAberto}
            ritual={ritualEmEdicao}
            onFechar={() => {
              setModalNovoAberto(false);
              setRitualEmEdicao(null);
            }}
            onSalvar={salvar}
          />

          <ModalConjurarRitual
            aberto={ritualConjurando !== null}
            ritual={ritualConjurando}
            ficha={ficha}
            resumoDerivados={resumoDerivados}
            onFechar={() => setRitualConjurando(null)}
            onConjurar={conjurar}
          />

          <ModalConfirmacao
            idBase={`${idBase}-excluir-ritual`}
            aberto={excluindo !== null}
            titulo="Excluir ritual"
            descricao={
              excluindo ? `O ritual "${excluindo.nome}" será removido desta ficha.` : ""
            }
            rotuloConfirmar="Excluir"
            varianteConfirmar="perigo"
            onConfirmar={() => {
              if (excluindo) excluir(excluindo);
              setExcluindo(null);
            }}
            onCancelar={() => setExcluindo(null)}
          />
        </>
      ) : null}
    </div>
  );
}

function Parametro({
  rotulo,
  valor,
  detalhe,
}: {
  rotulo: string;
  valor: number | string;
  detalhe?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{rotulo}</p>
      <p className="text-lg font-semibold tabular-nums text-foreground">{valor}</p>
      {detalhe ? <p className="text-[10px] text-muted-foreground">{detalhe}</p> : null}
    </div>
  );
}

function rotuloOuValor(
  lista: readonly { chave: string; rotulo: string }[],
  chave: string | undefined,
  padrao = "Não informado"
): string {
  if (!chave) return padrao;
  return lista.find((item) => item.chave === chave)?.rotulo ?? chave;
}

function DadoTecnico({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="min-w-0">
      <dt className="inline font-medium text-foreground/80">{rotulo}: </dt>
      <dd className="inline break-words">{valor}</dd>
    </div>
  );
}

function CartaoRitual({
  ritual,
  limitePe,
  ativo,
  expandido,
  somenteLeitura,
  onAlternarExpandido,
  onEditar,
  onExcluir,
  onConjurar,
  onRolarEfeito,
  onSustentar,
  onDissipar,
  onRolarDescarnar,
  descarnarForma,
  descarnarPassouResistencia,
  onDescarnarForma,
  onDescarnarPassouResistencia,
}: {
  ritual: Ritual;
  limitePe: number;
  ativo: boolean;
  expandido: boolean;
  somenteLeitura: boolean;
  onAlternarExpandido: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  onConjurar: () => void;
  onRolarEfeito: () => void;
  onSustentar: () => void;
  onDissipar: () => void;
  onRolarDescarnar?: () => void;
  descarnarForma?: "basica" | "discente" | "verdadeira";
  descarnarPassouResistencia?: boolean;
  onDescarnarForma?: (forma: "basica" | "discente" | "verdadeira") => void;
  onDescarnarPassouResistencia?: (passou: boolean) => void;
}) {
  const idDescricao = useId();
  const circulo = circuloDoRitual(ritual);
  const custoBase = calcularCustoBasicoRitual(ritual);
  const acimaDoLimite = custoBase > limitePe;
  const elemento = ELEMENTOS_RITUAL.find((item) => item.chave === ritual.elemento);
  const semComponentes =
    ritual.elemento === "medo" ||
    ritual.exigeComponentes === false ||
    (ritual.exigeComponentes === undefined && elemento?.exigeComponentes !== true);
  const origem = ORIGENS_APRENDIZADO_RITUAL.find(
    (item) => item.chave === (ritual.origemAprendizado ?? "outro")
  );

  // Não exibe “Não informado” em série: campos ausentes simplesmente não entram.
  const execucao = ritual.execucao ? rotuloOuValor(EXECUCOES_RITUAL, ritual.execucao) : null;
  const alcance = ritual.alcance
    ? ritual.alcanceDetalhe?.trim()
      ? `${rotuloOuValor(ALCANCES_RITUAL, ritual.alcance)} (${ritual.alcanceDetalhe.trim()})`
      : rotuloOuValor(ALCANCES_RITUAL, ritual.alcance)
    : null;
  const duracaoBase = ritual.duracaoTipo
    ? rotuloOuValor(DURACOES_RITUAL, ritual.duracaoTipo)
    : null;
  const duracao =
    duracaoBase && ritual.duracaoDetalhe?.trim()
      ? `${duracaoBase} (${ritual.duracaoDetalhe.trim()})`
      : duracaoBase;
  const periciaResistencia = ritual.periciaResistencia
    ? rotuloOuValor(PERICIAS_RESISTENCIA, ritual.periciaResistencia)
    : null;
  const efeitoResistencia = ritual.efeitoResistencia
    ? rotuloOuValor(EFEITOS_RESISTENCIA, ritual.efeitoResistencia)
    : null;
  const alvo =
    ritual.tipoEfeito === "area"
      ? ritual.areaDetalhe?.trim() || null
      : ritual.alvo?.trim() || ritual.areaDetalhe?.trim() || null;
  const rotuloAlvo = ritual.tipoEfeito === "area" ? "Área" : "Alvo";
  const temParametros = Boolean(execucao || alcance || duracao || alvo || periciaResistencia);
  const descricao = ritual.descricao.trim();

  const formas = [
    ritual.discente ? `Discente +${ritual.discente.custoExtraPe} PE` : null,
    ritual.verdadeira ? `Verdadeira +${ritual.verdadeira.custoExtraPe} PE` : null,
  ].filter((item): item is string => item !== null);

  const componentes =
    ritual.elemento === "medo"
      ? "Sem componentes (Medo)"
      : semComponentes
        ? "Sem componentes"
        : ritual.componentes?.trim()
          ? `Componentes: ${ritual.componentes.trim()}`
          : "Exige componentes";

  const meta = [
    ritual.origemAprendizado ? origem?.rotulo ?? null : null,
    ritual.catalogoId ? "Catálogo" : null,
    formas.length > 0 ? `Formas: ${formas.join(" · ")}` : null,
    componentes,
  ]
    .filter((item): item is string => item !== null)
    .join(" · ");

  return (
    <li
      data-elemento={ritual.elemento}
      className={cn(
        "min-w-0 overflow-hidden rounded-xl border bg-background",
        ativo ? "border-accent/60 shadow-[0_0_0_1px_hsl(var(--accent)/.18)]" : "border-border"
      )}
      style={{ borderLeftColor: `hsl(var(${tokenElementoRitual(ritual.elemento)}))`, borderLeftWidth: 3 }}
    >
      <div className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-base font-semibold leading-snug tracking-normal normal-case text-foreground">
              {ritual.nome}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
                style={{
                  borderColor: `hsl(var(${tokenElementoRitual(ritual.elemento)}) / .45)`,
                  color: `hsl(var(${tokenElementoRitual(ritual.elemento)}))`,
                }}
              >
                {ritual.elemento === "generico"
                  ? ROTULO_ELEMENTO_GENERICO
                  : rotuloElementoRitual(ritual.elemento)}
                <span className="opacity-70">· {circulo}º</span>
              </span>
              <Badge variante="destaque">{custoBase} PE</Badge>
              {ativo ? <Badge variante="sucesso">Sustentado</Badge> : null}
              {acimaDoLimite ? <Badge variante="alerta">Acima do limite</Badge> : null}
            </div>
          </div>

          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border bg-card/60 p-1.5 sm:h-20 sm:w-20"
            style={{
              borderColor: `hsl(var(${tokenElementoRitual(ritual.elemento)}) / .35)`,
              backgroundColor: `hsl(var(${tokenElementoRitual(ritual.elemento)}) / .08)`,
            }}
          >
            <SimboloRitual
              simbolo={ritual.simbolo}
              elemento={ritual.elemento}
              className="h-full w-full"
            />
          </div>
        </div>

        {temParametros ? (
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground sm:text-xs">
            {execucao ? <DadoTecnico rotulo="Execução" valor={execucao} /> : null}
            {alcance ? <DadoTecnico rotulo="Alcance" valor={alcance} /> : null}
            {alvo ? <DadoTecnico rotulo={rotuloAlvo} valor={alvo} /> : null}
            {duracao ? <DadoTecnico rotulo="Duração" valor={duracao} /> : null}
            {periciaResistencia ? (
              <DadoTecnico
                rotulo="Resistência"
                valor={`${periciaResistencia}${
                  efeitoResistencia ? ` (${efeitoResistencia})` : ""
                }`}
              />
            ) : null}
          </dl>
        ) : (
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Parâmetros ainda não preenchidos — edite o ritual para completar.
          </p>
        )}

        {meta ? (
          <p className="mt-2 break-words text-[10px] leading-relaxed text-muted-foreground/90">
            {meta}
          </p>
        ) : null}
      </div>

      {descricao.length > 0 ? (
        <div className="border-t border-border/70">
          <button
            type="button"
            onClick={onAlternarExpandido}
            aria-expanded={expandido}
            aria-controls={idDescricao}
            aria-label={`${expandido ? "Recolher" : "Expandir"} a descrição de ${ritual.nome}`}
            className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              Descrição
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] motion-reduce:transition-none",
                expandido && "rotate-180"
              )}
            />
          </button>

          <div id={idDescricao} className="px-3 pb-3 sm:px-4">
            <p
              className={cn(
                "whitespace-pre-line text-xs leading-relaxed text-muted-foreground print:line-clamp-none",
                !expandido && "line-clamp-2"
              )}
            >
              {descricao}
            </p>

            {expandido ? (
              <div className="mt-2 space-y-2">
                {ritual.discente ? (
                  <div className="rounded-md border border-border bg-card/50 p-2 text-[11px] text-muted-foreground">
                    <p className="font-medium text-foreground">
                      Discente · +{ritual.discente.custoExtraPe} PE
                      {ritual.discente.circuloMinimo
                        ? ` · mínimo ${ritual.discente.circuloMinimo}º círculo`
                        : ""}
                      {ritual.discente.exigeAfinidade ? " · exige Afinidade" : ""}
                    </p>
                    <p className="mt-0.5 whitespace-pre-line">
                      {ritual.discente.descricao || "Sem descrição."}
                    </p>
                  </div>
                ) : null}
                {ritual.verdadeira ? (
                  <div className="rounded-md border border-border bg-card/50 p-2 text-[11px] text-muted-foreground">
                    <p className="font-medium text-foreground">
                      Verdadeira · +{ritual.verdadeira.custoExtraPe} PE
                      {ritual.verdadeira.circuloMinimo
                        ? ` · mínimo ${ritual.verdadeira.circuloMinimo}º círculo`
                        : ""}
                      {ritual.verdadeira.exigeAfinidade ? " · exige Afinidade" : ""}
                    </p>
                    <p className="mt-0.5 whitespace-pre-line">
                      {ritual.verdadeira.descricao || "Sem descrição."}
                    </p>
                  </div>
                ) : null}
                {ritual.expressaoDano ? (
                  <p className="text-[11px] text-muted-foreground">
                    <strong className="text-foreground">Expressão de efeito:</strong>{" "}
                    {ritual.expressaoDano}
                  </p>
                ) : null}
                {ritual.referenciaPagina ? (
                  <p className="text-[11px] text-muted-foreground">
                    <strong className="text-foreground">Referência:</strong>{" "}
                    {ritual.referenciaPagina}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {!somenteLeitura ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-3 py-2.5 sm:px-4">
          <Botao tamanho="sm" variante="contorno" onClick={onConjurar}>
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            Conjurar
          </Botao>
          {ritual.id === "descarnar" && onRolarDescarnar ? (
            <div className="flex w-full flex-col gap-2 rounded-lg border border-border/70 bg-card/40 px-2 py-1.5 sm:flex-row sm:items-center sm:gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-muted-foreground">Forma:</span>
                {(["basica", "discente", "verdadeira"] as const).map((forma) => (
                  <button
                    key={forma}
                    type="button"
                    onClick={() => onDescarnarForma?.(forma)}
                    aria-pressed={descarnarForma === forma}
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      descarnarForma === forma
                        ? "border-accent text-accent"
                        : "border-border text-muted-foreground"
                    )}
                  >
                    {forma === "basica" ? "Básica (6d8)" : forma === "discente" ? "Discente (10d8)" : "Verdadeira (+4d8)"}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={descarnarPassouResistencia}
                  onChange={(evento) => onDescarnarPassouResistencia?.(evento.target.checked)}
                  className="h-4 w-4 accent-[hsl(var(--accent))]"
                />
                Resistência inicial passou
              </label>
              <Botao tamanho="sm" variante="fantasma" onClick={onRolarDescarnar} className="sm:ml-auto">
                <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                Rolar dano
              </Botao>
            </div>
          ) : null}
          {ritual.expressaoDano?.trim() ? (
            <Botao tamanho="sm" variante="fantasma" onClick={onRolarEfeito}>
              <Dices aria-hidden="true" className="h-3.5 w-3.5" />
              Rolar efeito
            </Botao>
          ) : null}
          {ritual.duracaoTipo === "sustentada" ? (
            ativo ? (
              <>
                <Botao tamanho="sm" variante="fantasma" onClick={onSustentar}>
                  <Flame aria-hidden="true" className="h-3.5 w-3.5" />
                  Manter (-1 PE)
                </Botao>
                <Botao tamanho="sm" variante="fantasma" onClick={onDissipar}>
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  Dissipar
                </Botao>
              </>
            ) : (
              <Botao tamanho="sm" variante="fantasma" onClick={onSustentar}>
                <Waves aria-hidden="true" className="h-3.5 w-3.5" />
                Sustentar
              </Botao>
            )
          ) : null}

          <div className="ml-auto flex items-center gap-0.5">
            <Botao
              variante="fantasma"
              tamanho="sm"
              className="h-9 w-9 px-0!"
              onClick={onEditar}
              aria-label={`Editar ${ritual.nome}`}
              title={`Editar ${ritual.nome}`}
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            </Botao>
            <Botao
              variante="fantasma"
              tamanho="sm"
              className="h-9 w-9 px-0!"
              onClick={onExcluir}
              aria-label={`Excluir ${ritual.nome}`}
              title={`Excluir ${ritual.nome}`}
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            </Botao>
          </div>
        </div>
      ) : null}
    </li>
  );
}
