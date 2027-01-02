"use client";

/**
 * Aba de Condições & Notas — `ficha.condicoes` e `ficha.notas`.
 *
 * Condições são textos livres do usuário (nome, descrição e duração opcional),
 * sem qualquer tabela oficial embutida. As notas usam uma área ampla, confortável
 * no celular e no desktop.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useMemo, useState } from "react";
import {
  ArrowRight,
  Brain,
  Clock,
  Dices,
  HeartPulse,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  Skull,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";

import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { ModalTabelaInsanidade } from "@/components/ficha/ModalTabelaInsanidade";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import { ehCondicaoSistema } from "@/lib/regras/condicoesSistema";
import {
  aplicarCondicaoHemorragia,
  lerCondicoesHemorragia,
  processarTurnoHemorragia,
  removerCondicaoHemorragia,
  SUCESSOS_PARA_ENCERRAR_HEMORRAGIA,
} from "@/lib/regras/condicoesContinuas";
import {
  adicionarEfeitoInsanidade,
  alternarEscopoEfeitoInsanidade,
  ehCondicaoSistemaInsanidade,
  encerrarEfeitosInsanidadeCena,
  encerrarTodosEfeitosInsanidade,
  lerEfeitosInsanidade,
  promoverEfeitosParaMissao,
  removerEfeitoInsanidade,
  rotuloDuracaoEscopo,
  sortearNumeroEfeitoInsanidade,
  type EscopoEfeitoInsanidade,
} from "@/lib/regras/insanidade";
import {
  DT_MEDICINA_ESTABILIZAR,
  encerrarMorrendo,
  lerEstadoFerimentos,
  LIMITE_TURNOS_MORRENDO,
  limiarMachucado,
  registrarInicioTurnoMorrendo,
  resetarTurnosMorrendoCena,
  reverterMorte,
  sincronizarCondicoesFerimentos,
  type TipoAlteracaoPv,
} from "@/lib/regras/ferimentos";
import {
  estabilizarEnlouquecendo,
  lerEstadoSanidade,
  LIMITE_RODADAS_ENLOUQUECENDO,
  limiarPerturbado,
  registrarRodadaEnlouquecendo,
  resetarRodadasEnlouquecendoCena,
  reverterInsanidade,
  sincronizarCondicoesSanidade,
  type TipoAlteracaoSanidade,
} from "@/lib/regras/sanidade";
import type { Condicao, Ficha } from "@/schemas/ficha";

export interface PropsAbaNotasCondicoes {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  /** PV máximo efetivo (calculado ou sobrescrito). */
  pvMaxEfetivo?: number;
  /** Sanidade máxima efetiva (calculada ou sobrescrita). */
  sanidadeMaxEfetiva?: number;
  /** Ficha compartilhada: mostra o estado, mas esconde toda ação. */
  somenteLeitura?: boolean;
  /** Abre o modal de Dano/Perda de Vida/Cura. */
  aoAbrirModalPv?: (tipo?: TipoAlteracaoPv) => void;
  /** Abre o modal de Dano Mental/Cura de Sanidade. */
  aoAbrirModalSanidade?: (tipo?: TipoAlteracaoSanidade) => void;
  /** Abre a Tabela 5.1 na página; sem callback, a aba abre o modal local. */
  aoAbrirModalInsanidade?: () => void;
  /** Handlers opcionais da página; sem eles, a aba aplica a regra pura local. */
  aoRegistrarTurnoMorrendo?: () => void;
  aoEstabilizarMorrendo?: () => void;
  aoRegistrarRodadaEnlouquecendo?: () => void;
  aoEstabilizarEnlouquecendo?: () => void;
  aoReverterInsanidade?: () => void;
  aoNovaCena?: () => void;
  aoReverterMorte?: () => void;
}

interface RascunhoCondicao {
  id: string | null;
  nome: string;
  descricao: string;
  /** Duração vazia = `null` no schema. */
  duracao: string;
}

function rascunhoVazio(): RascunhoCondicao {
  return { id: null, nome: "", descricao: "", duracao: "" };
}

/** Condições ativas e o caderno da ficha. */
export function AbaNotasCondicoes({
  ficha,
  onAtualizar,
  pvMaxEfetivo,
  sanidadeMaxEfetiva,
  somenteLeitura = false,
  aoAbrirModalPv,
  aoAbrirModalSanidade,
  aoAbrirModalInsanidade,
  aoRegistrarTurnoMorrendo,
  aoEstabilizarMorrendo,
  aoRegistrarRodadaEnlouquecendo,
  aoEstabilizarEnlouquecendo,
  aoReverterInsanidade,
  aoNovaCena,
  aoReverterMorte,
}: PropsAbaNotasCondicoes) {
  const idBase = useId();

  const [rascunho, setRascunho] = useState<RascunhoCondicao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Condicao | null>(null);
  const [confirmandoNovaCena, setConfirmandoNovaCena] = useState(false);
  const [confirmandoReverterMorte, setConfirmandoReverterMorte] = useState(false);
  const [confirmandoReverterInsanidade, setConfirmandoReverterInsanidade] = useState(false);
  const [modalInsanidadeAberto, setModalInsanidadeAberto] = useState(false);
  const [confirmandoEncerrarCenaInsanidade, setConfirmandoEncerrarCenaInsanidade] =
    useState(false);
  const [confirmandoEncerrarInsanidade, setConfirmandoEncerrarInsanidade] = useState(false);
  const [hemorragiaFeedback, setHemorragiaFeedback] = useState<string | null>(null);

  const pvMax = Math.max(0, pvMaxEfetivo ?? ficha.vitais.pv.sobrescreverMax ?? ficha.vitais.pv.max);
  const estadoFerimentos = lerEstadoFerimentos(ficha.condicoes, ficha.vitais.pv.atual, pvMax);
  const limiar = limiarMachucado(pvMax);
  const sanMax = Math.max(
    0,
    sanidadeMaxEfetiva ?? ficha.vitais.sanidade.sobrescreverMax ?? ficha.vitais.sanidade.max
  );
  const estadoSanidade = lerEstadoSanidade(ficha.condicoes, ficha.vitais.sanidade.atual, sanMax);
  const limiarSanidade = limiarPerturbado(sanMax);
  const efeitosInsanidade = useMemo(
    () => lerEfeitosInsanidade(ficha.condicoes),
    [ficha.condicoes]
  );
  const efeitosCena = efeitosInsanidade.filter((efeito) => efeito.escopo === "cena");
  const efeitosMissao = efeitosInsanidade.filter((efeito) => efeito.escopo === "missao");
  const condicoesLivres = ficha.condicoes.filter(
    (condicao) =>
      !ehCondicaoSistema(condicao.id) && !ehCondicaoSistemaInsanidade(condicao.id)
  );
  const hemorragias = useMemo(
    () => lerCondicoesHemorragia(ficha.condicoes),
    [ficha.condicoes]
  );

  /** Fallback local: a mesma regra pura, sem depender da página. */
  const alterarFerimentos = (
    transformar: (estado: typeof estadoFerimentos) => typeof estadoFerimentos
  ) => {
    onAtualizar((atual) => {
      const maximo = Math.max(
        0,
        pvMaxEfetivo ?? atual.vitais.pv.sobrescreverMax ?? atual.vitais.pv.max
      );
      const atualEstado = lerEstadoFerimentos(atual.condicoes, atual.vitais.pv.atual, maximo);
      const proximo = transformar(atualEstado);
      return {
        ...atual,
        condicoes: sincronizarCondicoesFerimentos(atual.condicoes, proximo),
      };
    });
  };

  /** Fallback local da Sanidade; a página usa os mesmos motores puros. */
  const alterarSanidade = (
    transformar: (estado: typeof estadoSanidade) => typeof estadoSanidade
  ) => {
    onAtualizar((atual) => {
      const maximo = Math.max(
        0,
        sanidadeMaxEfetiva ?? atual.vitais.sanidade.sobrescreverMax ?? atual.vitais.sanidade.max
      );
      const atualEstado = lerEstadoSanidade(
        atual.condicoes,
        atual.vitais.sanidade.atual,
        maximo
      );
      const proximo = transformar(atualEstado);
      return {
        ...atual,
        condicoes: sincronizarCondicoesSanidade(atual.condicoes, proximo),
      };
    });
  };

  const registrarRodada = () => {
    if (aoRegistrarRodadaEnlouquecendo) {
      aoRegistrarRodadaEnlouquecendo();
      return;
    }
    alterarSanidade(registrarRodadaEnlouquecendo);
  };

  const estabilizarSanidade = () => {
    if (aoEstabilizarEnlouquecendo) {
      aoEstabilizarEnlouquecendo();
      return;
    }
    alterarSanidade(estabilizarEnlouquecendo);
  };

  const registrarTurno = () => {
    if (aoRegistrarTurnoMorrendo) {
      aoRegistrarTurnoMorrendo();
      return;
    }
    alterarFerimentos(registrarInicioTurnoMorrendo);
  };

  const estabilizar = () => {
    if (aoEstabilizarMorrendo) {
      aoEstabilizarMorrendo();
      return;
    }
    alterarFerimentos(encerrarMorrendo);
  };

  const confirmarNovaCena = () => {
    if (aoNovaCena) {
      aoNovaCena();
    } else {
      onAtualizar((atual) => {
        const maximoPv = Math.max(
          0,
          pvMaxEfetivo ?? atual.vitais.pv.sobrescreverMax ?? atual.vitais.pv.max
        );
        const maximoSan = Math.max(
          0,
          sanidadeMaxEfetiva ?? atual.vitais.sanidade.sobrescreverMax ?? atual.vitais.sanidade.max
        );
        const ferimentos = resetarTurnosMorrendoCena(
          lerEstadoFerimentos(atual.condicoes, atual.vitais.pv.atual, maximoPv)
        );
        const sanidade = resetarRodadasEnlouquecendoCena(
          lerEstadoSanidade(atual.condicoes, atual.vitais.sanidade.atual, maximoSan)
        );
        const comFerimentos = sincronizarCondicoesFerimentos(atual.condicoes, ferimentos);
        const comSanidade = sincronizarCondicoesSanidade(comFerimentos, sanidade);
        let condicoes = encerrarEfeitosInsanidadeCena(comSanidade).condicoes;
        const estadoNovaCena = lerEstadoSanidade(
          condicoes,
          atual.vitais.sanidade.atual,
          maximoSan
        );
        if (estadoNovaCena.perturbado && !estadoNovaCena.enlouquecendo && !estadoNovaCena.insano) {
          const ativos = lerEfeitosInsanidade(condicoes);
          const sorteio = sortearNumeroEfeitoInsanidade(ativos);
          if (sorteio.numero !== null) {
            condicoes = adicionarEfeitoInsanidade(condicoes, sorteio.numero, "cena").condicoes;
          }
        }
        return { ...atual, condicoes };
      });
    }
    setConfirmandoNovaCena(false);
  };

  const confirmarReverterInsanidade = () => {
    if (aoReverterInsanidade) {
      aoReverterInsanidade();
    } else {
      onAtualizar((atual) => {
        const proximo = reverterInsanidade(
          lerEstadoSanidade(atual.condicoes, atual.vitais.sanidade.atual, sanMax),
          atual.vitais.sanidade.atual
        );
        return {
          ...atual,
          condicoes: sincronizarCondicoesSanidade(atual.condicoes, proximo),
        };
      });
    }
    setConfirmandoReverterInsanidade(false);
  };

  const confirmarReverterMorte = () => {
    if (aoReverterMorte) aoReverterMorte();
    else alterarFerimentos(reverterMorte);
    setConfirmandoReverterMorte(false);
  };

  const abrirTabelaInsanidade = () => {
    if (aoAbrirModalInsanidade) {
      aoAbrirModalInsanidade();
      return;
    }
    setModalInsanidadeAberto(true);
  };

  const adicionarEfeitoNaFicha = (
    numero: number,
    escopo: EscopoEfeitoInsanidade
  ) => {
    onAtualizar((atual) => {
      let condicoes = adicionarEfeitoInsanidade(atual.condicoes, numero, escopo).condicoes;
      const estado = lerEstadoSanidade(
        condicoes,
        atual.vitais.sanidade.atual,
        Math.max(
          0,
          sanidadeMaxEfetiva ?? atual.vitais.sanidade.sobrescreverMax ?? atual.vitais.sanidade.max
        )
      );
      if (estado.enlouquecendo || estado.insano) {
        condicoes = promoverEfeitosParaMissao(condicoes).condicoes;
      }
      return { ...atual, condicoes };
    });
  };

  const promoverEfeitos = () => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: promoverEfeitosParaMissao(atual.condicoes).condicoes,
    }));
  };

  const alternarEscopo = (id: string) => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: alternarEscopoEfeitoInsanidade(atual.condicoes, id).condicoes,
    }));
  };

  const removerEfeito = (id: string) => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: removerEfeitoInsanidade(atual.condicoes, id).condicoes,
    }));
  };

  const encerrarCenaInsanidade = () => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: encerrarEfeitosInsanidadeCena(atual.condicoes).condicoes,
    }));
    setConfirmandoEncerrarCenaInsanidade(false);
  };

  const encerrarMissaoInsanidade = () => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: encerrarTodosEfeitosInsanidade(atual.condicoes).condicoes,
    }));
    setConfirmandoEncerrarInsanidade(false);
  };

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErro(null);
  };

  const abrirEdicao = (condicao: Condicao) => {
    setRascunho({
      id: condicao.id,
      nome: condicao.nome,
      descricao: condicao.descricao,
      duracao: condicao.duracao ?? "",
    });
    setErro(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome da condição.");
      return;
    }

    const duracao = rascunho.duracao.trim();
    const condicao: Condicao = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      descricao: rascunho.descricao,
      duracao: duracao.length > 0 ? duracao : null,
    };

    onAtualizar((atual) => {
      const existe = atual.condicoes.some((item) => item.id === condicao.id);
      if (existe) {
        return {
          ...atual,
          condicoes: atual.condicoes.map((item) => (item.id === condicao.id ? condicao : item)),
        };
      }

      // Condições do sistema ficam sempre no fim, para a lista livre continuar
      // na ordem em que a pessoa criou.
      const primeiroSistema = atual.condicoes.findIndex((item) =>
        ehCondicaoSistema(item.id)
      );
      const posicao = primeiroSistema < 0 ? atual.condicoes.length : primeiroSistema;
      return {
        ...atual,
        condicoes: [
          ...atual.condicoes.slice(0, posicao),
          condicao,
          ...atual.condicoes.slice(posicao),
        ],
      };
    });

    setRascunho(null);
    setErro(null);
  };

  const excluir = (condicao: Condicao) => {
    onAtualizar((atual) => ({
      ...atual,
      condicoes: atual.condicoes.filter((item) => item.id !== condicao.id),
    }));
  };

  const adicionarHemorragia = (expressaoDano: "2d8" | "4d8") => {
    const { condicoes } = aplicarCondicaoHemorragia(ficha.condicoes, expressaoDano);
    onAtualizar((atual) => ({ ...atual, condicoes: [...condicoes] }));
    setHemorragiaFeedback(
      `Hemorragia (${expressaoDano}) adicionada. No início de cada turno afetado, o alvo faz o teste de Fortitude.`
    );
  };

  const registrarTurnoHemorragia = (id: string, passouFortitude: boolean) => {
    const resultado = processarTurnoHemorragia(ficha.condicoes, id, {
      passouFortitude,
    });
    onAtualizar((atual) => ({
      ...atual,
      condicoes: [...resultado.condicoes],
    }));
    if (resultado.encerrada) {
      setHemorragiaFeedback("Hemorragia encerrada: 2 sucessos seguidos no teste de Fortitude.");
    } else if (passouFortitude) {
      setHemorragiaFeedback(
        `Hemorragia: passou no Fortitude, ${resultado.expressaoDano ? "atualizando o contador de sucessos" : "contador atualizado"}.`
      );
    } else if (resultado.deveRolarDano) {
      setHemorragiaFeedback(
        `Hemorragia: falhou no Fortitude — role ${resultado.expressaoDano || "2d8"} de Sangue e os sucessos foram zerados.`
      );
    } else {
      setHemorragiaFeedback(null);
    }
  };

  const estancarHemorragia = (id: string) => {
    const condicoes = removerCondicaoHemorragia(ficha.condicoes, id);
    onAtualizar((atual) => ({ ...atual, condicoes }));
    setHemorragiaFeedback("Hemorragia removida (estancada).");
  };

  return (
    <div className="space-y-3">
      <Cartao
        titulo={`Condições ativas (${condicoesLivres.length})`}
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
              Nova condição
            </Botao>
          )
        }
      >
        <div className="space-y-3">
          {erro ? (
            <AvisoEstado variante="erro" titulo="Verifique os dados">
              {erro}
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
                {rascunho.id ? "Editar condição" : "Nova condição"}
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <CampoTexto
                  id={`${idBase}-nome`}
                  rotulo="Nome da condição"
                  obrigatorio
                  placeholder="Ex.: cambaleando"
                  value={rascunho.nome}
                  onChange={(evento) =>
                    setRascunho((atual) =>
                      atual ? { ...atual, nome: evento.target.value } : atual
                    )
                  }
                />
                <CampoTexto
                  id={`${idBase}-duracao`}
                  rotulo="Duração (opcional)"
                  placeholder="Ex.: 3 turnos, até o fim da cena"
                  value={rascunho.duracao}
                  onChange={(evento) =>
                    setRascunho((atual) =>
                      atual ? { ...atual, duracao: evento.target.value } : atual
                    )
                  }
                />
                <div className="sm:col-span-2">
                  <AreaTexto
                    id={`${idBase}-descricao`}
                    rotulo="Descrição / efeito"
                    linhas={3}
                    placeholder="O que muda na prática…"
                    value={rascunho.descricao}
                    onChange={(evento) =>
                      setRascunho((atual) =>
                        atual ? { ...atual, descricao: evento.target.value } : atual
                      )
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Botao variante="contorno" tamanho="sm" onClick={() => setRascunho(null)}>
                  Cancelar
                </Botao>
                <Botao type="submit" tamanho="sm">
                  {rascunho.id ? "Salvar alterações" : "Adicionar condição"}
                </Botao>
              </div>
            </form>
          ) : null}

          {condicoesLivres.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">Nenhuma condição ativa.</p>
              <Botao tamanho="sm" className="mt-3" onClick={abrirNovo}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Nova condição
              </Botao>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {condicoesLivres.map((condicao) => (
                <li
                  key={condicao.id}
                  className="space-y-1 rounded-lg border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{condicao.nome}</p>
                      {condicao.duracao ? (
                        <Badge variante="alerta" className="mt-1">
                          {condicao.duracao}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => abrirEdicao(condicao)}
                        aria-label={`Editar ${condicao.nome}`}
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        onClick={() => setExcluindo(condicao)}
                        aria-label={`Excluir ${condicao.nome}`}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                    </div>
                  </div>
                  {condicao.descricao.trim().length > 0 ? (
                    <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                      {condicao.descricao}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Cartao>

      {hemorragiaFeedback ? (
        <AvisoEstado variante="sucesso" titulo="Hemorragia">
          {hemorragiaFeedback}
        </AvisoEstado>
      ) : null}

      {!somenteLeitura && (hemorragias.length > 0 || true) ? (
        <Cartao
          titulo={
            <span className="inline-flex items-center gap-1.5">
              <Dices aria-hidden="true" className="h-4 w-4 text-vital-pv" />
              Hemorragia (dano contínuo)
            </span>
          }
          descricao="Condição de desgaste contínuo por turno. Botões registram o teste de Fortitude e o encerramento da condição."
          espacamento="compacto"
          acoes={
            <div className="flex flex-wrap gap-1.5">
              <Botao
                tamanho="sm"
                variante="contorno"
                onClick={() => adicionarHemorragia("2d8")}
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Hemorragia (2d8)
              </Botao>
              <Botao
                tamanho="sm"
                variante="contorno"
                onClick={() => adicionarHemorragia("4d8")}
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Hemorragia (4d8)
              </Botao>
            </div>
          }
        >
          <div className="space-y-3">
            {hemorragias.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">
                Nenhuma hemorragia ativa. Adicione uma para gerenciar o dano contínuo por turno.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                {hemorragias.map((hemorragia) => (
                  <li
                    key={hemorragia.id}
                    className="space-y-1.5 rounded-lg border border-border bg-background p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {hemorragia.nome}
                      </p>
                      <Badge variante="alerta">
                        Sucessos seguidos: {hemorragia.sucessosConsecutivos}/
                        {SUCESSOS_PARA_ENCERRAR_HEMORRAGIA}
                      </Badge>
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {hemorragia.expressaoDano} de Sangue por turno no início do turno do
                      alvo. {hemorragia.dt !== null ? `Teste de Fortitude contra DT ${hemorragia.dt}.` : "Teste de Fortitude contra o DT de rituais do conjurador."}
                      Falhar causa o dano e zera os sucessos; dois sucessos seguidos encerram.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Botao
                        tamanho="sm"
                        variante="fantasma"
                        onClick={() => registrarTurnoHemorragia(hemorragia.id, false)}
                      >
                        <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                        Falhou (rolar dano e zerar)
                      </Botao>
                      <Botao
                        tamanho="sm"
                        variante="fantasma"
                        onClick={() => registrarTurnoHemorragia(hemorragia.id, true)}
                      >
                        <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
                        Passou (+1 sucesso)
                      </Botao>
                      <Botao
                        tamanho="sm"
                        variante="fantasma"
                        onClick={() => estancarHemorragia(hemorragia.id)}
                      >
                        <X aria-hidden="true" className="h-3.5 w-3.5" />
                        Estancar / Remover
                      </Botao>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Cartao>
      ) : null}

      <Cartao
        titulo={
          <span className="inline-flex items-center gap-1.5">
            <HeartPulse aria-hidden="true" className="h-4 w-4 text-vital-pv" />
            Ferimentos &amp; Morte
          </span>
        }
        descricao="O estado clínico é derivado do PV e das condições automáticas. Nenhuma penalidade é aplicada sem a sua decisão."
        espacamento="compacto"
        acoes={
          !somenteLeitura && aoAbrirModalPv ? (
            <Botao
              variante="contorno"
              tamanho="sm"
              className="min-h-11 print:hidden"
              disabled={estadoFerimentos.morto}
              title={
                estadoFerimentos.morto
                  ? "Reverta a morte antes de alterar o PV"
                  : "Dano, Perda de Vida ou Cura"
              }
              onClick={() => aoAbrirModalPv("dano")}
            >
              Dano / Cura
            </Botao>
          ) : null
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Vida atual</p>
              <p className="font-[var(--font-mono)] text-2xl font-semibold tabular-nums text-foreground">
                {ficha.vitais.pv.atual}
                <span className="ml-1 text-sm font-normal text-muted-foreground">/ {pvMax}</span>
              </p>
              <p className="text-[11px] leading-snug text-muted-foreground">
                {pvMax > 0
                  ? `Machucado em ${limiar} PV ou menos (metade do máximo, arredondada para baixo).`
                  : "Sem PV máximo definido: Machucado fica desativado."}
                {ficha.vitais.pv.temporario > 0
                  ? ` · +${ficha.vitais.pv.temporario} PV temporários`
                  : ""}
              </p>
            </div>

            <div
              className="rounded-lg border border-border bg-background/70 px-3 py-2"
              aria-label={`Turnos morrendo: ${estadoFerimentos.turnosMorrendo} de ${LIMITE_TURNOS_MORRENDO}`}
              title="Contador de turnos morrendo nesta cena. Não zera ao estabilizar."
            >
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Turnos morrendo
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span aria-hidden="true" className="text-lg leading-none tracking-[0.22em] text-vital-pv">
                  {Array.from({ length: LIMITE_TURNOS_MORRENDO }, (_, indice) =>
                    indice < estadoFerimentos.turnosMorrendo ? "●" : "○"
                  ).join("")}
                </span>
                <span className="font-[var(--font-mono)] text-xs tabular-nums text-foreground">
                  {estadoFerimentos.turnosMorrendo}/{LIMITE_TURNOS_MORRENDO}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" aria-label="Estados ativos">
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
            {!estadoFerimentos.machucado &&
            !estadoFerimentos.inconsciente &&
            !estadoFerimentos.morrendo &&
            !estadoFerimentos.morto &&
            estadoFerimentos.turnosMorrendo === 0 ? (
              <span className="text-[11px] text-muted-foreground">Sem ferimentos ativos.</span>
            ) : null}
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Estabilizar exige um teste de Medicina DT {DT_MEDICINA_ESTABILIZAR} na mesa. O botão
            encerra apenas o estado Morrendo: não cura e não zera o contador. A morte ocorre no
            terceiro turno morrendo da mesma cena.
          </p>

          {!somenteLeitura ? (
            <div className="flex flex-wrap gap-1.5 print:hidden">
              {estadoFerimentos.morrendo && !estadoFerimentos.morto ? (
                <>
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    className="min-h-11"
                    title="Avança a contagem de turnos morrendo nesta cena. No terceiro turno, o personagem morre."
                    onClick={registrarTurno}
                  >
                    <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                    +1 Turno morrendo
                  </Botao>
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    className="min-h-11"
                    title={`Encerra o estado Morrendo (Medicina DT ${DT_MEDICINA_ESTABILIZAR} na mesa). Não cura e não zera o contador.`}
                    onClick={estabilizar}
                  >
                    <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
                    Estabilizar (Med. DT {DT_MEDICINA_ESTABILIZAR})
                  </Botao>
                </>
              ) : null}

              {estadoFerimentos.turnosMorrendo > 0 ? (
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  className="min-h-11"
                  title="Zera o contador de turnos morrendo desta cena. O PV e os estados ativos não mudam."
                  onClick={() => setConfirmandoNovaCena(true)}
                >
                  Nova cena
                </Botao>
              ) : null}

              {estadoFerimentos.morto ? (
                <Botao
                  variante="perigo"
                  tamanho="sm"
                  className="min-h-11"
                  title="Remove o estado Morto e zera o contador. O PV atual é mantido."
                  onClick={() => setConfirmandoReverterMorte(true)}
                >
                  Reverter morte
                </Botao>
              ) : null}
            </div>
          ) : null}
        </div>
      </Cartao>

      <Cartao
        titulo={
          <span className="inline-flex items-center gap-1.5">
            <Brain aria-hidden="true" className="h-4 w-4 text-vital-sanidade" />
            Sanidade &amp; Insanidade
          </span>
        }
        descricao="Perturbado é derivado da SAN atual; Enlouquecendo, estabilização e Insano ficam registrados nas condições automáticas. Efeitos temporários duram até o fim da missão e ficam nas condições livres."
        espacamento="compacto"
        acoes={
          !somenteLeitura && aoAbrirModalSanidade ? (
            <Botao
              variante="contorno"
              tamanho="sm"
              className="min-h-11 print:hidden"
              disabled={estadoSanidade.insano}
              title={
                estadoSanidade.insano
                  ? "Reverta a insanidade antes de alterar a SAN"
                  : "Dano Mental ou Cura de Sanidade"
              }
              onClick={() => aoAbrirModalSanidade("danoMental")}
            >
              Dano / Cura
            </Botao>
          ) : null
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Sanidade atual
              </p>
              <p className="font-[var(--font-mono)] text-2xl font-semibold tabular-nums text-foreground">
                {ficha.vitais.sanidade.atual}
                <span className="ml-1 text-sm font-normal text-muted-foreground">/ {sanMax}</span>
              </p>
              <p className="text-[11px] leading-snug text-muted-foreground">
                {sanMax > 0
                  ? `Perturbado com ${limiarSanidade} SAN ou menos (menos da metade).`
                  : "Sem Sanidade máxima definida: Perturbado fica desativado."}
                {ficha.vitais.sanidade.temporario > 0
                  ? ` · +${ficha.vitais.sanidade.temporario} SAN temporária`
                  : ""}
              </p>
            </div>

            <div
              className="rounded-lg border border-border bg-background/70 px-3 py-2"
              aria-label={`Rodadas enlouquecendo: ${estadoSanidade.rodadasEnlouquecendo} de ${LIMITE_RODADAS_ENLOUQUECENDO}`}
              title="Contador de rodadas enlouquecendo nesta cena. Não zera ao estabilizar."
            >
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Rodadas enlouquecendo
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="text-lg leading-none tracking-[0.22em] text-vital-sanidade"
                >
                  {Array.from({ length: LIMITE_RODADAS_ENLOUQUECENDO }, (_, indice) =>
                    indice < estadoSanidade.rodadasEnlouquecendo ? "●" : "○"
                  ).join("")}
                </span>
                <span className="font-[var(--font-mono)] text-xs tabular-nums text-foreground">
                  {estadoSanidade.rodadasEnlouquecendo}/{LIMITE_RODADAS_ENLOUQUECENDO}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" aria-label="Estados de Sanidade">
            {estadoSanidade.perturbado ? (
              <Badge
                variante="alerta"
                title={`SAN atual abaixo da metade (${limiarSanidade} ou menos). Sem penalidades automáticas.`}
              >
                Perturbado
              </Badge>
            ) : null}
            {estadoSanidade.enlouquecendo ? (
              <Badge
                variante="erro"
                title={`Chegou a 0 SAN: ${estadoSanidade.rodadasEnlouquecendo}/${LIMITE_RODADAS_ENLOUQUECENDO} rodadas. Sem estabilizar, fica Insano na terceira.`}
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
                Enlouquecimento estabilizado
              </Badge>
            ) : null}
            {estadoSanidade.insano ? (
              <Badge
                variante="erro"
                title="Personagem injogável: a ficha é entregue ao mestre. Reverter apenas para corrigir um engano."
              >
                <Skull aria-hidden="true" className="h-3 w-3" />
                Insano
              </Badge>
            ) : null}
            {!estadoSanidade.perturbado &&
            !estadoSanidade.enlouquecendo &&
            !estadoSanidade.estabilizado &&
            !estadoSanidade.insano ? (
              <span className="text-[11px] text-muted-foreground">
                Sem estados de insanidade ativos.
              </span>
            ) : null}
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Estabilizar exige a ação de mesa apropriada. O botão encerra apenas Enlouquecendo: não cura
            SAN e não zera o contador. Na terceira rodada sem estabilização, o personagem fica Insano.
          </p>

          {!somenteLeitura ? (
            <div className="flex flex-wrap gap-1.5 print:hidden">
              {estadoSanidade.enlouquecendo && !estadoSanidade.insano ? (
                <>
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    className="min-h-11"
                    title="Avança uma rodada enlouquecendo. Na terceira, o personagem fica Insano."
                    onClick={registrarRodada}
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

              {estadoSanidade.rodadasEnlouquecendo > 0 ? (
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  className="min-h-11"
                  title="Zera o contador de rodadas desta cena. A SAN e os estados ativos não mudam."
                  onClick={() => setConfirmandoNovaCena(true)}
                >
                  Nova cena
                </Botao>
              ) : null}

              {estadoSanidade.insano ? (
                <Botao
                  variante="perigo"
                  tamanho="sm"
                  className="min-h-11"
                  title="Remove Insano apenas para corrigir um engano. Com SAN 0, mantém o estado estabilizado."
                  onClick={() => setConfirmandoReverterInsanidade(true)}
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  Reverter insanidade
                </Botao>
              ) : null}
            </div>
          ) : null}
        </div>
      </Cartao>

      <Cartao
        titulo={
          <span className="inline-flex items-center gap-1.5">
            <Dices aria-hidden="true" className="h-4 w-4 text-vital-sanidade" />
            Efeitos de Insanidade (1d20)
          </span>
        }
        descricao="Efeitos interpretativos da Tabela 5.1: não aplicam penalidade numérica automática. Efeitos de cena terminam com a cena; efeitos de missão duram até o fim da missão."
        espacamento="compacto"
        acoes={
          !somenteLeitura ? (
            <Botao
              variante="contorno"
              tamanho="sm"
              className="min-h-11 print:hidden"
              onClick={abrirTabelaInsanidade}
            >
              <Dices aria-hidden="true" className="h-3.5 w-3.5" />
              + Sortear / Tabela (1d20)
            </Botao>
          ) : null
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] leading-snug text-muted-foreground">
              {efeitosInsanidade.length === 0
                ? "Nenhum efeito ativo."
                : `${efeitosInsanidade.length} ${efeitosInsanidade.length === 1 ? "ativo" : "ativos"} (${efeitosMissao.length} fim da missão · ${efeitosCena.length} fim da cena).`}
            </p>
            <Badge variante="neutro">Sem penalidade automática</Badge>
          </div>

          {efeitosInsanidade.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhum efeito de insanidade ativo. Ao ficar Perturbado, sorteie na Tabela 5.1.
              </p>
            </div>
          ) : (
            <ul className="space-y-2" aria-label="Efeitos de insanidade ativos">
              {efeitosInsanidade.map((efeito) => (
                <li
                  key={efeito.id}
                  className="rounded-lg border border-vital-sanidade/25 bg-vital-sanidade/5 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
                        <span className="rounded-full border border-vital-sanidade/40 bg-vital-sanidade/10 px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] tabular-nums text-vital-sanidade">
                          #{efeito.numero}
                        </span>
                        <span className="break-words">{efeito.tituloCurto}</span>
                      </p>
                      <p className="mt-1 whitespace-normal text-xs leading-relaxed text-muted-foreground">
                        {efeito.descricao}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full border border-vital-sanidade/40 bg-vital-sanidade/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-vital-sanidade"
                      title={`Duração: ${rotuloDuracaoEscopo(efeito.escopo)}`}
                    >
                      {efeito.escopo === "missao" ? "FIM DA MISSÃO" : "FIM DA CENA"}
                    </span>
                  </div>

                  {!somenteLeitura ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 print:hidden">
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        className="min-h-11"
                        onClick={() => alternarEscopo(efeito.id)}
                        aria-label={`Mover Insanidade #${efeito.numero} para ${efeito.escopo === "cena" ? "fim da missão" : "fim da cena"}`}
                        title={`Alternar para ${rotuloDuracaoEscopo(efeito.escopo === "cena" ? "missao" : "cena")}`}
                      >
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                        {efeito.escopo === "cena" ? "Mover para missão" : "Mover para cena"}
                      </Botao>
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        className="min-h-11 min-w-11 text-vital-pv"
                        onClick={() => removerEfeito(efeito.id)}
                        aria-label={`Remover Insanidade #${efeito.numero} — ${efeito.tituloCurto}`}
                        title="Remover apenas esta ocorrência"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </Botao>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          {!somenteLeitura ? (
            <div className="flex flex-wrap gap-1.5 print:hidden">
              <Botao
                variante="contorno"
                tamanho="sm"
                className="min-h-11"
                disabled={efeitosCena.length === 0}
                onClick={promoverEfeitos}
                title="Promove todos os efeitos de cena para missão; ocorre ao ficar Enlouquecendo."
              >
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                Promover cena → missão
              </Botao>
              <Botao
                variante="fantasma"
                tamanho="sm"
                className="min-h-11"
                disabled={efeitosCena.length === 0}
                onClick={() => setConfirmandoEncerrarCenaInsanidade(true)}
                title="Remove apenas os efeitos com duração Fim da cena."
              >
                Encerrar cena
              </Botao>
              <Botao
                variante="perigo"
                tamanho="sm"
                className="min-h-11"
                disabled={efeitosInsanidade.length === 0}
                onClick={() => setConfirmandoEncerrarInsanidade(true)}
                title="Remove todos os efeitos de insanidade, de cena e de missão."
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Encerrar missão
              </Botao>
            </div>
          ) : null}
        </div>
      </Cartao>

      <Cartao
        titulo={
          <span className="inline-flex items-center gap-1.5">
            <StickyNote aria-hidden="true" className="h-4 w-4 text-accent" />
            Notas do agente
          </span>
        }
        espacamento="compacto"
      >
        <AreaTexto
          id={`${idBase}-notas`}
          rotulo="Notas do agente"
          linhas={16}
          placeholder="Escreva à vontade…"
          value={ficha.notas}
          onChange={(evento) =>
            onAtualizar((atual) => ({ ...atual, notas: evento.target.value }))
          }
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-muted-foreground">
          {ficha.notas.length} caracteres
        </p>
      </Cartao>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-condicao`}
        aberto={excluindo !== null}
        titulo="Excluir condição"
        descricao={excluindo ? `A condição "${excluindo.nome}" será removida da ficha.` : ""}
        rotuloConfirmar="Excluir"
        varianteConfirmar="perigo"
        onConfirmar={() => {
          if (excluindo) excluir(excluindo);
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />

      <ModalConfirmacao
        idBase={`${idBase}-nova-cena`}
        aberto={confirmandoNovaCena}
        titulo="Iniciar nova cena"
        descricao="Zerar o contador de turnos morrendo desta cena? O PV atual e os estados ativos não mudam."
        rotuloConfirmar="Zerar contador"
        rotuloCancelar="Manter contador"
        onConfirmar={confirmarNovaCena}
        onCancelar={() => setConfirmandoNovaCena(false)}
      />

      <ModalConfirmacao
        idBase={`${idBase}-reverter-morte`}
        aberto={confirmandoReverterMorte}
        titulo="Reverter a morte"
        descricao="Remover o estado Morto e zerar o contador? O PV atual e a inconsciência são mantidos."
        rotuloConfirmar="Reverter morte"
        rotuloCancelar="Manter morto"
        varianteConfirmar="perigo"
        onConfirmar={confirmarReverterMorte}
        onCancelar={() => setConfirmandoReverterMorte(false)}
      />

      <ModalConfirmacao
        idBase={`${idBase}-reverter-insanidade`}
        aberto={confirmandoReverterInsanidade}
        titulo="Reverter a insanidade"
        descricao="Remover o estado Insano apenas para corrigir um engano? A SAN atual é mantida; com SAN 0, o personagem fica estabilizado."
        rotuloConfirmar="Reverter insanidade"
        rotuloCancelar="Manter insano"
        varianteConfirmar="perigo"
        onConfirmar={confirmarReverterInsanidade}
        onCancelar={() => setConfirmandoReverterInsanidade(false)}
      />

      <ModalConfirmacao
        idBase={`${idBase}-encerrar-cena-insanidade`}
        aberto={confirmandoEncerrarCenaInsanidade}
        titulo="Encerrar cena"
        descricao="Remover apenas os efeitos de insanidade com duração Fim da cena? Os efeitos de missão e as demais condições são preservados."
        rotuloConfirmar="Encerrar cena"
        rotuloCancelar="Manter efeitos"
        varianteConfirmar="perigo"
        onConfirmar={encerrarCenaInsanidade}
        onCancelar={() => setConfirmandoEncerrarCenaInsanidade(false)}
      />

      <ModalConfirmacao
        idBase={`${idBase}-encerrar-insanidade`}
        aberto={confirmandoEncerrarInsanidade}
        titulo="Encerrar missão"
        descricao="Remover todos os efeitos de insanidade da ficha, tanto os de cena quanto os de missão? Esta ação não altera as demais condições."
        rotuloConfirmar="Encerrar missão"
        rotuloCancelar="Manter efeitos"
        varianteConfirmar="perigo"
        onConfirmar={encerrarMissaoInsanidade}
        onCancelar={() => setConfirmandoEncerrarInsanidade(false)}
      />

      {!aoAbrirModalInsanidade ? (
        <ModalTabelaInsanidade
          aberto={modalInsanidadeAberto}
          nomeAgente={ficha.nome}
          condicoes={ficha.condicoes}
          onFechar={() => setModalInsanidadeAberto(false)}
          onAdicionar={adicionarEfeitoNaFicha}
        />
      ) : null}
    </div>
  );
}
