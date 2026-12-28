"use client";

/**
 * Aba de Combate — CRUD de `ficha.ataques` e rolagem de dano/crítico.
 *
 * Nenhuma arma, texto ou tabela oficial é pré-cadastrada: os cartões só existem
 * depois que o próprio usuário cria um ataque (ou adiciona o exemplo
 * claramente fictício).
 *
 * **Cards recolhidos por padrão**, no mesmo padrão da aba de Inventário:
 * - a faixa de cima traz nome (+ ícone discreto quando vem do inventário),
 *   `dano`, o crítico compacto (`20/x3`) e o âmbar `−2d20` sem proficiência;
 * - a faixa de baixo deixa **Rolar Dano** e **Rolar Crítico** sempre à mão, sem
 *   precisar abrir nada;
 * - o resto (origem, perícia, tipo de ataque, empunhadura, atributo no dano,
 *   tipo de dano, alcance, crítico completo, prévia do crítico, regras e
 *   observação) vive no painel que a setinha abre, com transição de
 *   `grid-template-rows: 0fr → 1fr` em CSS puro, desligada por completo quando
 *   fechado (`inert` + `aria-hidden`, fora do Tab) e respeitando
 *   `prefers-reduced-motion`.
 *
 * A faixa de cima repete o inventário: o nome do item e, logo abaixo, a
 * descrição da arma (`Corpo a corpo · leve · dano 1d4 · crítico 20/x3 ·
 * perfuração`), com a setinha abrindo a ficha técnica em linhas
 * `rótulo → valor` — dano, crítico, rolagem crítica, tipo de dano, alcance
 * (que já resume o tipo de ataque), perícia, empunhadura, atributo no dano,
 * regras e observação. Ataque antigo, sem os campos opcionais da arma,
 * continua funcionando: nada é obrigatório e nenhuma rolagem muda.
 *
 * O dano é validado em tempo real com `parseExpressao` e as rolagens usam
 * `avaliarExpressao` — o multiplicador crítico multiplica **apenas** os dados
 * `NdF`, nunca os bônus fixos. Tudo é registrado no `rolagemStore`.
 *
 * `somenteLeitura` esconde criar/editar/excluir (a setinha e as rolagens
 * continuam).
 *
 * Apenas tokens CSS; sem radix/shadcn e sem dependência nova.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import {
  ChevronDown,
  Dices,
  Link2,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { IconeD20 } from "@/components/ui/IconeD20";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  armaSomaForcaNoDano,
  dadosArmaPadrao,
  obterPericiaAtaqueArma,
  obterProficienciasBase,
  obterTagsRegrasArma,
  ROTULOS_EMPUNHADURA,
  simularExemploCritico,
  type DadosArma,
} from "@/lib/regras/armas";
import { parseExpressao, avaliarExpressao } from "@/lib/regras/expressoes";
import { danoComModificacoes, derivarArma } from "@/lib/regras/armasModificacoes";
import {
  acertaODefesa,
  ameacaDeCritico,
  bonusDeAtaqueNaPericia,
  danoEfetivoDoAtaque,
  margemDeCriticoDoAtaque,
  margemDoTextoCritico,
  periciaDoAtaque,
  TIPOS_DE_DANO,
} from "@/lib/regras/combate";
import { resolverEdicao } from "@/lib/edicoes/registro";
import { calcularResultadoTeste } from "@/lib/regras/teste";
import { descricaoOficialDoItem } from "@/lib/regras/catalogoItens";
import { formatarCritico, resumoDaArma } from "@/components/ficha/resumoArma";
import { useRolagemStore } from "@/store/rolagemStore";
import { normalizarTexto } from "@/lib/utils/texto";
import type { Ataque, Ficha } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

export interface PropsAbaCombate {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  regrasOpcionais?: RegrasOpcionais;
  /** Ficha somente leitura: sem criar, editar ou excluir (a setinha fica). */
  somenteLeitura?: boolean;
}


interface RascunhoAtaque {
  /** `null` = ataque novo; caso contrário, é o ataque em edição. */
  id: string | null;
  nome: string;
  dano: string;
  critico: string;
  multiplicadorCritico: number;
  alcance: string;
  tipoDano: string;
  observacao: string;
}

/** Resultado do último teste de ataque feito no card (não vai para o JSON). */
interface TesteDeAtaque {
  total: number;
  defesa: number | null;
  acertou: boolean | null;
  ameaca: boolean;
  pericia: "Luta" | "Pontaria";
}

const OPCOES_TIPO_DANO = TIPOS_DE_DANO.map((tipo) => ({ valor: tipo, rotulo: tipo }));

function rascunhoVazio(): RascunhoAtaque {
  return {
    id: null,
    nome: "",
    dano: "1d6",
    critico: "",
    multiplicadorCritico: 2,
    alcance: "",
    tipoDano: "",
    observacao: "",
  };
}

/** `null` quando a expressão de dano é válida; mensagem em PT-BR quando não é. */
function validarDano(dano: string): string | null {
  try {
    parseExpressao(dano);
    return null;
  } catch (causa) {
    return causa instanceof Error ? causa.message : String(causa);
  }
}

/**
 * Observação que o próprio app gerou ao vincular a arma do inventário
 * ("Arma da mochila · teste de Luta."). Ela só repete as pílulas do painel.
 */
const OBSERVACAO_AUTOMATICA = /^arma da mochila · teste de (luta|pontaria)\.$/;

/** Combate: ataques recolhíveis com rolagem de dano e de crítico. */
export function AbaCombate({
  ficha,
  onAtualizar,
  regrasOpcionais,
  somenteLeitura = false,
}: PropsAbaCombate) {
  const idBase = useId();

  const [rascunho, setRascunho] = useState<RascunhoAtaque | null>(null);
  const [erroDano, setErroDano] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Ataque | null>(null);
  /** Defesa do alvo usada no teste de ataque; vazio = só rola o total. */
  const [defesaAlvo, setDefesaAlvo] = useState("");
  /** Último teste de ataque de cada card, para a leitura rápida. */
  const [testesDeAtaque, setTestesDeAtaque] = useState<Record<string, TesteDeAtaque>>({});
  /** Cards abertos, por chave do ataque. Começa vazio: tudo recolhido. */
  const [ataquesExpandidos, setAtaquesExpandidos] = useState<Record<string, boolean>>({});

  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);

  const proficiencias = useMemo(
    () => obterProficienciasBase(ficha.classe, ficha.habilidades),
    [ficha.classe, ficha.habilidades]
  );

  /** Chave estável do card (id do ataque; índice como rede de segurança). */
  const chaveDoAtaque = (ataque: Ataque, indice: number): string =>
    ataque.id && ataque.id.length > 0 ? ataque.id : `indice-${indice}`;

  const alternarAtaque = (chave: string) =>
    setAtaquesExpandidos((atual) => ({ ...atual, [chave]: !atual[chave] }));

  const todosExpandidos =
    ficha.ataques.length > 0 &&
    ficha.ataques.every((ataque, indice) => ataquesExpandidos[chaveDoAtaque(ataque, indice)]);

  const alternarTodos = () => {
    if (todosExpandidos) {
      setAtaquesExpandidos({});
      return;
    }

    const todos: Record<string, boolean> = {};
    ficha.ataques.forEach((ataque, indice) => {
      todos[chaveDoAtaque(ataque, indice)] = true;
    });
    setAtaquesExpandidos(todos);
  };

  const alterarRascunho = (parcial: Partial<RascunhoAtaque>) => {
    setRascunho((atual) => (atual ? { ...atual, ...parcial } : atual));
  };

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErroDano(null);
    setErro(null);
  };

  const abrirEdicao = (ataque: Ataque) => {
    setRascunho({
      id: ataque.id,
      nome: ataque.nome,
      dano: ataque.dano,
      critico: ataque.critico,
      multiplicadorCritico: ataque.multiplicadorCritico,
      alcance: ataque.alcance,
      tipoDano: ataque.tipoDano ?? "",
      observacao: ataque.observacao,
    });
    setErroDano(null);
    setErro(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome do ataque.");
      return;
    }

    const problemaDano = validarDano(rascunho.dano);
    if (problemaDano) {
      setErroDano(problemaDano);
      return;
    }

    if (
      !Number.isInteger(rascunho.multiplicadorCritico) ||
      rascunho.multiplicadorCritico < 2
    ) {
      setErro("O multiplicador crítico deve ser um número inteiro maior ou igual a 2.");
      return;
    }

    // Editar um ataque vindo do inventário não pode perder o vínculo nem os
    // campos da arma (tipo de ataque, perícia, empunhadura, margem etc.).
    const existente = rascunho.id
      ? ficha.ataques.find((item) => item.id === rascunho.id)
      : undefined;
    const tipoDano = rascunho.tipoDano.trim();
    const margemTextual = margemDoTextoCritico(rascunho.critico);
    const ataque: Ataque = {
      ...existente,
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      dano: rascunho.dano.trim(),
      critico: rascunho.critico.trim(),
      multiplicadorCritico: rascunho.multiplicadorCritico,
      alcance: rascunho.alcance,
      observacao: rascunho.observacao,
      ...(tipoDano ? { tipoDano } : {}),
      ...(margemTextual !== null ? { margemCritico: margemTextual } : {}),
    };
    // Limpar o tipo de dano no formulário também limpa o campo no JSON.
    if (!tipoDano) delete ataque.tipoDano;

    onAtualizar((atual) => {
      const existe = atual.ataques.some((item) => item.id === ataque.id);
      return {
        ...atual,
        ataques: existe
          ? atual.ataques.map((item) => (item.id === ataque.id ? ataque : item))
          : [...atual.ataques, ataque],
      };
    });

    setRascunho(null);
    setErro(null);
    setErroDano(null);
  };

  const excluir = (ataque: Ataque) => {
    onAtualizar((atual) => ({
      ...atual,
      ataques: atual.ataques.filter((item) => item.id !== ataque.id),
    }));
  };

  const adicionarExemplo = () => {
    const exemplo: Ataque = {
      id: gerarIdentificadorUnico(),
      nome: "Arma Exemplo (fictícia)",
      dano: "1d8+2",
      critico: "19-20",
      multiplicadorCritico: 2,
      alcance: "Corpo a corpo",
      observacao: "Exemplo genérico para testar a rolagem — edite ou exclua à vontade.",
    };
    onAtualizar((atual) => ({ ...atual, ataques: [...atual.ataques, exemplo] }));
  };

  const rolar = (ataque: Ataque, multiplicador: number) => {
    const rotulo = multiplicador > 1 ? `crítico x${multiplicador}` : "dano";
    const titulo = `${ataque.nome} — ${rotulo}`;
    // Corpo a corpo/arremesso somam Força; disparo/fogo usam só o dano da arma.
    const dano = danoEfetivoDoAtaque(ataque, ficha.atributos.for).expressao;

    try {
      const resultado = avaliarExpressao(dano, {
        multiplicadorCritico: multiplicador,
        multiplicarBonusFixo: regrasOpcionais?.criticoMultiplicaBonusFixo,
      });

      registrarRolagem({
        tipo: "expressao",
        titulo,
        expressaoOriginal: resultado.expressaoOriginal,
        expressaoAvaliada: resultado.expressaoAvaliada,
        multiplicadorCritico: multiplicador,
        termos: resultado.detalhes.map((detalhe) => ({
          rotulo: detalhe.rotulo,
          sinal: detalhe.sinal,
          rolados: [...detalhe.rolados],
          subtotal: detalhe.subtotal,
        })),
        total: resultado.total,
        parametrosRepeticao: {
          titulo,
          expressao: dano,
          multiplicadorCritico: multiplicador,
        },
      });
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  /**
   * Teste de ataque: rola Luta/Pontaria com os bônus da ficha + arma e compara
   * com a Defesa do alvo (quando informada). A ameaça de crítico usa o d20
   * mantido e a margem da arma.
   */
  const rolarAtaque = (ataque: Ataque) => {
    const chavePericia = periciaDoAtaque(ataque);
    const definicao = resolverEdicao(ficha.edicaoId)
      .pericias.listar()
      .find((pericia) => pericia.chave === chavePericia);

    if (!definicao) {
      setErro("A perícia de ataque não está disponível nesta edição.");
      return;
    }

    const dados = ficha.pericias[chavePericia] ?? {
      grau: "destreinado" as const,
      atributo: definicao.atributoPadrao,
      bonus: 0,
    };
    const itemDoAtaque = ataque.itemId
      ? ficha.inventario.itens.find((item) => item.id === ataque.itemId)
      : undefined;
    const bonusArma = itemDoAtaque?.arma ? derivarArma(itemDoAtaque.arma).bonusAtaque : 0;
    const bonusExtras = bonusDeAtaqueNaPericia(
      ficha,
      chavePericia,
      regrasOpcionais,
      bonusArma
    );
    const defesaTexto = defesaAlvo.trim();
    const defesaNumero = defesaTexto.length > 0 ? Number(defesaTexto) : null;
    const defesa =
      defesaNumero !== null && Number.isFinite(defesaNumero)
        ? Math.max(0, Math.floor(defesaNumero))
        : null;

    try {
      const resultado = calcularResultadoTeste({
        chavePericia,
        somenteTreinada: definicao.somenteTreinada,
        atributo: ficha.atributos[dados.atributo],
        grau: dados.grau,
        nex: ficha.progressao.nex,
        bonusExtras,
        liberarGrausSemNex: regrasOpcionais?.liberarGrausTreinamentoSemNex,
        permitirSomenteTreinadaSemTreino:
          regrasOpcionais?.permitirPericiaSomenteTreinadaSemTreino,
      });
      const acertou = defesa === null ? null : acertaODefesa(resultado.total, defesa);
      const ameaca = ameacaDeCritico(
        resultado.mantido,
        margemDeCriticoDoAtaque(ataque)
      );
      const partes = [`Ataque: ${ataque.nome} — ${resultado.total}`];
      if (defesa !== null) {
        partes.push(`vs Defesa ${defesa} · ${acertou ? "acerta" : "erra"}`);
      }
      if (ameaca) partes.push("ameaça de crítico");
      const titulo = partes.join(" ");

      registrarRolagem({
        tipo: "teste",
        titulo,
        notacao: resultado.notacao,
        atributoValor: resultado.atributo,
        rolados: [...resultado.rolados],
        mantido: resultado.mantido,
        descartados: [...resultado.descartados],
        grau: resultado.grau,
        bonusGrau: resultado.bonusGrau,
        bonusExtras: resultado.bonusExtras,
        total: resultado.total,
        parametrosRepeticao: {
          titulo: `Ataque: ${ataque.nome}`,
          atributo: resultado.atributo,
          grau: resultado.grau,
          nex: resultado.nex,
          bonusExtras: resultado.bonusExtras,
          somenteTreinada: definicao.somenteTreinada,
          chavePericia,
        },
      });
      setTestesDeAtaque((atual) => ({
        ...atual,
        [ataque.id]: {
          total: resultado.total,
          defesa,
          acertou,
          ameaca,
          pericia: chavePericia === "luta" ? "Luta" : "Pontaria",
        },
      }));
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  /** Arma montada a partir dos campos do ataque — só quando dá para confiar. */
  const dadosDaArma = (ataque: Ataque): DadosArma | null => {
    if (!ataque.proficiencia || !ataque.tipoAtaque || !ataque.empunhadura) return null;

    return dadosArmaPadrao({
      proficiencia: ataque.proficiencia,
      tipoAtaque: ataque.tipoAtaque,
      ...(ataque.subtipoDistancia ? { subtipoDistancia: ataque.subtipoDistancia } : {}),
      empunhadura: ataque.empunhadura,
      dano: ataque.dano,
      margemCritico: ataque.margemCritico ?? 20,
      multiplicadorCritico: ataque.multiplicadorCritico,
      ...(ataque.alcance.trim().length > 0 ? { alcance: ataque.alcance } : {}),
      ...(ataque.tipoDano ? { tipoDano: ataque.tipoDano } : {}),
    });
  };

  return (
    <Cartao
      titulo={`Combate (${ficha.ataques.length})`}
      espacamento="compacto"
      acoes={
        somenteLeitura ? (
          <Badge variante="neutro">Somente leitura</Badge>
        ) : rascunho ? (
          <Botao variante="fantasma" tamanho="sm" onClick={() => setRascunho(null)}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Fechar formulário
          </Botao>
        ) : ficha.ataques.length > 0 ? (
          <Botao tamanho="sm" onClick={abrirNovo} className="min-h-11 sm:min-h-9">
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Novo ataque
          </Botao>
        ) : null
      }
    >
      <div className="space-y-3">
        {erro ? (
          <AvisoEstado variante="erro" titulo="Ação não concluída">
            {erro}
          </AvisoEstado>
        ) : null}

        {rascunho && !somenteLeitura ? (
          <form
            onSubmit={(evento) => {
              evento.preventDefault();
              salvar();
            }}
            className="space-y-3 rounded-lg border border-border bg-background p-3"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {rascunho.id ? "Editar ataque" : "Novo ataque"}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoTexto
                id={`${idBase}-nome`}
                rotulo="Nome do ataque"
                obrigatorio
                placeholder="Texto livre"
                value={rascunho.nome}
                onChange={(evento) => alterarRascunho({ nome: evento.target.value })}
              />
              <CampoTexto
                id={`${idBase}-dano`}
                rotulo="Dano (expressão)"
                obrigatorio
                placeholder="1d8+2"
                value={rascunho.dano}
                erro={erroDano}
                dica='Dano da arma. A Força entra automaticamente em corpo a corpo/arremesso; não a repita aqui. Aceita "2d6+4" ou "3d6+1d4+2".'
                onChange={(evento) => {
                  const valor = evento.target.value;
                  alterarRascunho({ dano: valor });
                  setErroDano(valor.trim().length > 0 ? validarDano(valor) : null);
                }}
              />
              <CampoTexto
                id={`${idBase}-critico`}
                rotulo="Margem de crítico (opcional)"
                placeholder="19-20"
                value={rascunho.critico}
                onChange={(evento) => alterarRascunho({ critico: evento.target.value })}
              />
              <CampoNumeroFicha
                id={`${idBase}-multiplicador`}
                rotulo="Multiplicador crítico"
                valor={rascunho.multiplicadorCritico}
                minimo={2}
                maximo={10}
                dica={
                  regrasOpcionais?.criticoMultiplicaBonusFixo
                    ? "Multiplica dados e bônus fixos (ex.: 2d6+4 x2 = 4d6+8)."
                    : "Multiplica só os dados NdF (ex.: 2d6+4 x2 = 4d6+4)."
                }
                onValor={(valor) => alterarRascunho({ multiplicadorCritico: valor })}
              />
              <CampoTexto
                id={`${idBase}-alcance`}
                rotulo="Alcance (opcional)"
                placeholder="Corpo a corpo, curto…"
                value={rascunho.alcance}
                onChange={(evento) => alterarRascunho({ alcance: evento.target.value })}
              />
              <SelectCampo
                id={`${idBase}-tipo-dano`}
                rotulo="Tipo de dano (opcional)"
                placeholder="Sem tipo definido"
                opcoes={
                  rascunho.tipoDano &&
                  !(TIPOS_DE_DANO as readonly string[]).includes(rascunho.tipoDano)
                    ? [
                        ...OPCOES_TIPO_DANO,
                        { valor: rascunho.tipoDano, rotulo: rascunho.tipoDano },
                      ]
                    : OPCOES_TIPO_DANO
                }
                value={rascunho.tipoDano}
                onChange={(evento) => alterarRascunho({ tipoDano: evento.target.value })}
              />
              <CampoTexto
                id={`${idBase}-observacao`}
                rotulo="Observação (opcional)"
                placeholder="Anotações suas"
                value={rascunho.observacao}
                onChange={(evento) => alterarRascunho({ observacao: evento.target.value })}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Botao variante="contorno" tamanho="sm" onClick={() => setRascunho(null)}>
                Cancelar
              </Botao>
              <Botao type="submit" tamanho="sm">
                {rascunho.id ? "Salvar alterações" : "Adicionar ataque"}
              </Botao>
            </div>
          </form>
        ) : null}

        {ficha.ataques.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-sm text-muted-foreground">Nenhum ataque</p>
            {somenteLeitura ? null : (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Botao tamanho="sm" onClick={abrirNovo}>
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Novo ataque
                </Botao>
                <Botao variante="contorno" tamanho="sm" onClick={adicionarExemplo}>
                  Adicionar ataque de exemplo
                </Botao>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            {/* Defesa do alvo + ação discreta da lista (com 2+ ataques). */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                Defesa do alvo
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={defesaAlvo}
                  onChange={(evento) => setDefesaAlvo(evento.target.value)}
                  placeholder="—"
                  aria-label="Defesa do alvo para o teste de ataque"
                  className={cn(
                    "h-9 w-20 rounded-md border border-border bg-background px-2 text-center",
                    "font-mono text-xs tabular-nums text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  )}
                />
              </label>
              {ficha.ataques.length >= 2 ? (
                <button
                  type="button"
                  onClick={alternarTodos}
                  className={cn(
                    "min-h-9 rounded-md px-1.5 text-[11px] text-muted-foreground",
                    "underline-offset-2 hover:text-foreground hover:underline",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  )}
                >
                  {todosExpandidos ? "Recolher todos" : "Expandir todos"}
                </button>
              ) : null}
            </div>

            <ul className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              {ficha.ataques.map((ataque, indice) => {
                const chave = chaveDoAtaque(ataque, indice);
                const painelId = `${idBase}-detalhes-${indice}`;
                const aberto = Boolean(ataquesExpandidos[chave]);
                const testeDoAtaque = testesDeAtaque[ataque.id];
                const proficienciaDoAtaque = ataque.proficiencia;
                const semProficiencia = proficienciaDoAtaque
                  ? !proficiencias.temProficiencia(proficienciaDoAtaque)
                  : false;
                // Crítico no formato de leitura: `20/x3` e, quando a margem é
                // menor que 20, a faixa inteira (`19-20/x3`).
                const criticoCurto = formatarCritico({
                  dano: ataque.dano,
                  multiplicadorCritico: ataque.multiplicadorCritico,
                  margemCritico: ataque.margemCritico,
                  criticoTexto: ataque.critico,
                });

                const arma = dadosDaArma(ataque);
                // Dano já com a Força que a arma soma (ou só o dano da arma
                // em disparo/fogo). É essa expressão que as rolagens usam.
                const danoEfetivo = danoEfetivoDoAtaque(ataque, ficha.atributos.for);
                const danoCalculado = danoEfetivo.expressao;
                const tagsDeRegra = arma
                  ? obterTagsRegrasArma(arma).filter((tag) => {
                      // O que já virou linha da ficha técnica acima não se repete.
                      if (tag.startsWith("Teste:")) return false;
                      if (tag === "Soma FOR no dano" || tag === "Não soma atributo no dano")
                        return false;
                      if (tag === "Leve (1 mão)") return false;
                      if (tag.startsWith("Alcance:") && ataque.alcance.trim().length > 0)
                        return false;
                      if (ataque.tipoDano && tag === ataque.tipoDano.trim()) return false;
                      return true;
                    })
                  : [];

                const exemploCritico = simularExemploCritico(
                  danoCalculado,
                  ataque.multiplicadorCritico
                );

                const observacao = ataque.observacao.trim();
                const observacaoReal =
                  observacao.length > 0 &&
                  !OBSERVACAO_AUTOMATICA.test(normalizarTexto(observacao));

                /**
                 * Resumo que abre o card, no mesmo tom da descrição do item no
                 * inventário. Vem do próprio item quando o ataque está
                 * vinculado; sem vínculo, é montado com os campos do ataque.
                 */
                const itemDoAtaque = ataque.itemId
                  ? ficha.inventario.itens.find((item) => item.id === ataque.itemId)
                  : undefined;

                // `danoDuasMaos` só existe na arma do inventário: usa quando o
                // dano do ataque ainda é o da arma (`1d4 (1d6 com duas mãos)`).
                const armaDoItem = itemDoAtaque?.arma;
                // O ataque guarda o dano já com as modificações da tabela 3.5;
                // o dano com duas mãos precisa da mesma derivação para exibir
                // o par coerente (`1d8+2 (1d10+2 com duas mãos)`).
                const derivadaDoItem = armaDoItem ? derivarArma(armaDoItem) : null;
                const danoDerivadoDoItem =
                  armaDoItem && derivadaDoItem
                    ? danoComModificacoes(armaDoItem.dano, derivadaDoItem)
                    : null;

                /** Texto de leitura da arma, quando ela veio do catálogo. */
                const descricaoOficial = itemDoAtaque
                  ? descricaoOficialDoItem(itemDoAtaque.id)
                  : null;
                const danoDuasMaosBruto =
                  armaDoItem &&
                  derivadaDoItem &&
                  (armaDoItem.dano === ataque.dano || danoDerivadoDoItem === ataque.dano)
                    ? armaDoItem.danoDuasMaos
                      ? danoComModificacoes(armaDoItem.danoDuasMaos, derivadaDoItem)
                      : null
                    : null;
                const danoDuasMaos = danoDuasMaosBruto
                  ? danoEfetivoDoAtaque({ ...ataque, dano: danoDuasMaosBruto }, ficha.atributos.for)
                      .expressao
                  : null;

                const descricaoDaArma = resumoDaArma({
                  dano: danoCalculado,
                  multiplicadorCritico: ataque.multiplicadorCritico,
                  empunhadura: ataque.empunhadura,
                  danoDuasMaos,
                  margemCritico: ataque.margemCritico,
                  criticoTexto: ataque.critico,
                  alcance: ataque.alcance.trim().length > 0 ? ataque.alcance : null,
                  tipoDano: ataque.tipoDano,
                  tipoAtaque: ataque.tipoAtaque,
                  subtipoDistancia: ataque.subtipoDistancia,
                });

                const rotuloPericiaDoTeste = periciaDoAtaque(ataque) === "luta" ? "Luta" : "Pontaria";

                const atributoNoDano = ataque.tipoAtaque
                  ? armaSomaForcaNoDano({
                      tipoAtaque: ataque.tipoAtaque,
                      subtipoDistancia: ataque.subtipoDistancia,
                    })
                    ? danoEfetivo.somaForca !== 0
                      ? `Soma FOR no dano (${danoEfetivo.somaForca > 0 ? "+" : "−"}${Math.abs(danoEfetivo.somaForca)})`
                      : "Soma FOR no dano"
                    : "Não soma atributo"
                  : null;

                /** Ficha técnica do painel: uma linha `rótulo → valor` por dado real. */
                const linhas: Array<{ rotulo: string; valor: ReactNode }> = [
                  {
                    rotulo: "Dano",
                    valor: <span className="font-mono text-[13px]">{danoCalculado}</span>,
                  },
                  {
                    rotulo: "Crítico",
                    valor: (
                      <span className="font-mono text-[13px]">{criticoCurto}</span>
                    ),
                  },
                ];

                if (exemploCritico) {
                  linhas.push({
                    rotulo: "Rolagem crítica",
                    valor: (
                      <span className="flex flex-wrap items-baseline gap-1">
                        <span className="font-mono">{danoCalculado}</span>
                        <span aria-hidden="true" className="text-muted-foreground">
                          →
                        </span>
                        <span className="font-mono text-accent">{exemploCritico}</span>
                        <span className="text-[10px] text-muted-foreground">
                          (só os dados multiplicam)
                        </span>
                      </span>
                    ),
                  });
                }

                if (ataque.tipoDano && ataque.tipoDano.trim().length > 0) {
                  linhas.push({ rotulo: "Tipo de dano", valor: ataque.tipoDano });
                }

                // O alcance já resume o tipo de ataque ("Corpo a corpo",
                // "Médio", "À distância"), então não há linha separada para ele.
                const alcanceDoAtaque =
                  ataque.alcance.trim().length > 0
                    ? ataque.alcance.trim()
                    : ataque.tipoAtaque === "corpo_a_corpo"
                      ? "Corpo a corpo"
                      : ataque.tipoAtaque === "distancia"
                        ? "À distância"
                        : null;

                if (alcanceDoAtaque) {
                  linhas.push({ rotulo: "Alcance", valor: alcanceDoAtaque });
                }

                if (ataque.tipoAtaque) {
                  linhas.push({ rotulo: "Perícia", valor: rotuloPericiaDoTeste });
                }

                if (ataque.empunhadura) {
                  linhas.push({
                    rotulo: "Empunhadura",
                    valor: ROTULOS_EMPUNHADURA[ataque.empunhadura],
                  });
                }

                if (atributoNoDano) {
                  linhas.push({ rotulo: "Atributo no dano", valor: atributoNoDano });
                }

                if (tagsDeRegra.length > 0) {
                  linhas.push({
                    rotulo: "Regras",
                    valor: (
                      <span className="flex flex-wrap gap-1">
                        {tagsDeRegra.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-border/70 bg-muted/30 px-1.5 py-0.5 text-[10px] leading-tight text-muted-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </span>
                    ),
                  });
                }
                linhas.push({
                  rotulo: "Observação",
                  valor: observacaoReal ? (
                    <span className="whitespace-pre-line text-muted-foreground">
                      {ataque.observacao}
                    </span>
                  ) : (
                    <span className="italic text-muted-foreground">
                      Nenhuma observação adicional registrada.
                    </span>
                  ),
                });

                return (
                  <li
                    key={chave}
                    className="min-w-0 rounded-xl border border-border bg-background p-2.5"
                  >
                    {/* Faixa 1 — nome + metadados mínimos + ações */}
                    <div className="flex items-start gap-1 sm:items-center">
                      <button
                        type="button"
                        onClick={() => alternarAtaque(chave)}
                        aria-expanded={aberto}
                        aria-controls={painelId}
                        className={cn(
                          "flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-md py-1 text-left",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        )}
                      >
                        <span className="min-w-0 truncate text-sm font-medium text-foreground">
                          {ataque.nome}
                        </span>
                        {ataque.itemId ? (
                          <span
                            title="Vinculado ao inventário"
                            aria-label="Vinculado ao inventário"
                            role="img"
                            className="inline-flex shrink-0"
                          >
                            <Link2 aria-hidden="true" className="h-3.5 w-3.5 text-accent/70" />
                          </span>
                        ) : null}
                        {semProficiencia ? (
                          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-1.5 py-0.5 text-[10px] font-medium text-estado-sobrecarga">
                            <TriangleAlert aria-hidden="true" className="h-3 w-3" />
                            −2d20
                          </span>
                        ) : null}
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        <button
                          type="button"
                          onClick={() => alternarAtaque(chave)}
                          aria-expanded={aberto}
                          aria-controls={painelId}
                          aria-label={
                            aberto
                              ? `Ocultar detalhes de ${ataque.nome}`
                              : `Mostrar detalhes de ${ataque.nome}`
                          }
                          title={aberto ? "Ocultar detalhes" : "Mostrar detalhes"}
                          className={cn(
                            "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md",
                            "text-muted-foreground hover:text-foreground",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            "sm:min-h-9 sm:min-w-9"
                          )}
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "h-4 w-4 transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-clean)] motion-reduce:transition-none",
                              aberto && "rotate-180"
                            )}
                          />
                        </button>

                        {somenteLeitura ? null : (
                          <>
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              onClick={() => abrirEdicao(ataque)}
                              aria-label={`Editar ${ataque.nome}`}
                              className="opacity-70 hover:opacity-100"
                            >
                              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                            </Botao>
                            <Botao
                              variante="fantasma"
                              tamanho="sm"
                              onClick={() => setExcluindo(ataque)}
                              aria-label={`Excluir ${ataque.nome}`}
                              className="opacity-70 hover:opacity-100"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </Botao>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Descrição da arma — mesma leitura da mochila */}
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {descricaoDaArma}
                    </p>

                    {testeDoAtaque ? (
                      <p
                        role="status"
                        aria-live="polite"
                        className={cn(
                          "mt-1 text-[11px] font-medium leading-snug",
                          testeDoAtaque.acertou === false
                            ? "text-estado-sobrecarga"
                            : "text-accent"
                        )}
                      >
                        Teste: {testeDoAtaque.total}
                        {testeDoAtaque.defesa !== null
                          ? ` vs Defesa ${testeDoAtaque.defesa}`
                          : ""}{" "}
                        ·{" "}
                        {testeDoAtaque.acertou === null
                          ? "sem Defesa informada"
                          : testeDoAtaque.acertou
                            ? "acerta"
                            : "erra"}
                        {testeDoAtaque.ameaca ? " · ameaça de crítico" : ""} ·{" "}
                        {testeDoAtaque.pericia}
                      </p>
                    ) : null}

                    {/* Faixa 2 — rolagem sempre a um clique */}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Botao
                        variante="contorno"
                        tamanho="sm"
                        onClick={() => rolarAtaque(ataque)}
                        aria-label={`Rolar ataque de ${ataque.nome}`}
                        title={`Teste de ataque (${rotuloPericiaDoTeste})`}
                        className="min-h-11 w-11 shrink-0 justify-center px-0 sm:min-h-9 sm:w-9"
                      >
                        <IconeD20 className="h-5 w-5 sm:h-4 sm:w-4" />
                      </Botao>
                      <Botao
                        variante="contorno"
                        tamanho="sm"
                        onClick={() => rolar(ataque, 1)}
                        aria-label={`Rolar dano de ${ataque.nome}`}
                        className="min-h-11 flex-1 whitespace-nowrap px-2 text-[11px] sm:min-h-9 sm:px-3 sm:text-xs"
                      >
                        <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                        Rolar Dano
                      </Botao>
                      <Botao
                        tamanho="sm"
                        onClick={() => rolar(ataque, ataque.multiplicadorCritico)}
                        aria-label={`Rolar crítico de ${ataque.nome}`}
                        className="min-h-11 flex-1 whitespace-nowrap px-2 text-[11px] sm:min-h-9 sm:px-3 sm:text-xs"
                      >
                        <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                        Rolar Crítico (x{ataque.multiplicadorCritico})
                      </Botao>
                    </div>

                    {/* Painel expansível — detalhes guardados */}
                    <div
                      id={painelId}
                      role="region"
                      aria-label={`Detalhes de ${ataque.nome}`}
                      aria-hidden={!aberto}
                      inert={!aberto}
                      className={cn(
                        "grid overflow-hidden transition-[grid-template-rows,opacity] duration-[var(--dur-modal)] ease-[var(--ease-out-clean)]",
                        "motion-reduce:transition-none",
                        aberto ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="mt-2.5 border-t border-border/60 pt-3">
                          <dl className="grid grid-cols-[5.25rem_1fr] items-baseline gap-x-2.5 gap-y-1.5 sm:grid-cols-[6.5rem_1fr] sm:gap-x-3 sm:gap-y-2">
                            {linhas.map((linha) => (
                              <Fragment key={linha.rotulo}>
                                <dt className="text-[11px] leading-snug text-muted-foreground sm:text-xs">
                                  {linha.rotulo}
                                </dt>
                                <dd className="min-w-0 text-xs leading-snug text-foreground">
                                  {linha.valor}
                                </dd>
                              </Fragment>
                            ))}
                          </dl>

                          {descricaoOficial ? (
                            <div className="mt-3 border-l-2 border-accent/40 pl-2.5">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/70">
                                Descrição
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                {descricaoOficial}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {ficha.ataques.length > 0 && !somenteLeitura ? (
          <div className="flex justify-end">
            <Botao variante="fantasma" tamanho="sm" onClick={adicionarExemplo}>
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              Adicionar ataque de exemplo
            </Botao>
          </div>
        ) : null}
      </div>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-ataque`}
        aberto={excluindo !== null}
        titulo="Excluir ataque"
        descricao={
          excluindo
            ? `O ataque "${excluindo.nome}" será removido desta ficha. Os registros já feitos no histórico de rolagens continuam lá.`
            : ""
        }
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
