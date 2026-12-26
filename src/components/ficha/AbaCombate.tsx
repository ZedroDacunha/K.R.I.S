"use client";

/**
 * Aba de Combate — CRUD de `ficha.ataques` e rolagem de dano/crítico.
 *
 * Nenhuma arma, texto ou tabela oficial é pré-cadastrada: os cartões só existem
 * depois que o próprio usuário cria um ataque (ou adiciona o exemplo
 * claramente fictício).
 *
 * Quando o ataque veio de uma arma da mochila (`itemId` + os campos opcionais
 * `proficiencia`/`tipoAtaque`/`subtipoDistancia`/`empunhadura`), o cartão ganha
 * chips de leitura — perícia, "Soma FOR", empunhadura, proficiência e o aviso
 * âmbar de −2d20 sem proficiência. Ataque antigo, sem esses campos, continua
 * exatamente como era: nada é obrigatório e nenhuma rolagem muda.
 *
 * O dano é validado em tempo real com `parseExpressao` e as rolagens usam
 * `avaliarExpressao` — o multiplicador crítico multiplica **apenas** os dados
 * `NdF`, nunca os bônus fixos. Tudo é registrado no `rolagemStore`.
 *
 * Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useMemo, useState } from "react";
import { Dices, Pencil, Plus, Swords, Trash2, X } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  cn,
} from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  armaSomaForcaNoDano,
  obterPericiaAtaqueArma,
  obterProficienciasBase,
  ROTULOS_EMPUNHADURA,
  ROTULOS_PROFICIENCIA_ARMA,
  rotuloTipoAtaqueArma,
  TEXTO_PENALIDADE_SEM_PROFICIENCIA,
} from "@/lib/regras/armas";
import { parseExpressao, avaliarExpressao } from "@/lib/regras/expressoes";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Ataque, Ficha } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

export interface PropsAbaCombate {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  regrasOpcionais?: RegrasOpcionais;
}

interface RascunhoAtaque {
  /** `null` = ataque novo; caso contrário, é o ataque em edição. */
  id: string | null;
  nome: string;
  dano: string;
  critico: string;
  multiplicadorCritico: number;
  alcance: string;
  observacao: string;
}

function rascunhoVazio(): RascunhoAtaque {
  return {
    id: null,
    nome: "",
    dano: "1d6",
    critico: "",
    multiplicadorCritico: 2,
    alcance: "",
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

/** Ataques da ficha com rolagem de dano e de crítico. */
export function AbaCombate({ ficha, onAtualizar, regrasOpcionais }: PropsAbaCombate) {
  const idBase = useId();

  const [rascunho, setRascunho] = useState<RascunhoAtaque | null>(null);
  const [erroDano, setErroDano] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Ataque | null>(null);

  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);

  const proficiencias = useMemo(
    () => obterProficienciasBase(ficha.classe, ficha.habilidades),
    [ficha.classe, ficha.habilidades]
  );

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

    const ataque: Ataque = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      dano: rascunho.dano.trim(),
      critico: rascunho.critico,
      multiplicadorCritico: rascunho.multiplicadorCritico,
      alcance: rascunho.alcance,
      observacao: rascunho.observacao,
    };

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

    try {
      const resultado = avaliarExpressao(ataque.dano, {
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
          expressao: ataque.dano,
          multiplicadorCritico: multiplicador,
        },
      });
      setErro(null);
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : String(causa));
    }
  };

  return (
    <Cartao
      titulo={`Combate (${ficha.ataques.length})`}
      espacamento="compacto"
      acoes={
        rascunho ? (
          <Botao variante="fantasma" tamanho="sm" onClick={() => setRascunho(null)}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Fechar formulário
          </Botao>
        ) : ficha.ataques.length > 0 ? (
          <Botao tamanho="sm" onClick={abrirNovo}>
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

        {rascunho ? (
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
                dica='Aceita termos como "2d6+4" ou "3d6+1d4+2".'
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
                dica={regrasOpcionais?.criticoMultiplicaBonusFixo ? "Multiplica dados e bônus fixos (ex.: 2d6+4 x2 = 4d6+8)." : "Multiplica só os dados NdF (ex.: 2d6+4 x2 = 4d6+4)."}
                onValor={(valor) => alterarRascunho({ multiplicadorCritico: valor })}
              />
              <CampoTexto
                id={`${idBase}-alcance`}
                rotulo="Alcance (opcional)"
                placeholder="Corpo a corpo, curto…"
                value={rascunho.alcance}
                onChange={(evento) => alterarRascunho({ alcance: evento.target.value })}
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
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Botao tamanho="sm" onClick={abrirNovo}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Novo ataque
              </Botao>
              <Botao variante="contorno" tamanho="sm" onClick={adicionarExemplo}>
                Adicionar ataque de exemplo
              </Botao>
            </div>
          </div>
        ) : (
          <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            {ficha.ataques.map((ataque) => (
              <li
                key={ataque.id}
                className="min-w-0 space-y-2 rounded-xl border border-border bg-background p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Swords aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                      <span className="truncate">{ataque.nome}</span>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variante="destaque">{ataque.dano}</Badge>
                      {ataque.critico.trim().length > 0 ? (
                        <Badge variante="neutro">crítico {ataque.critico}</Badge>
                      ) : null}
                      <Badge variante="neutro">x{ataque.multiplicadorCritico}</Badge>
                      {ataque.alcance.trim().length > 0 ? (
                        <Badge variante="neutro">{ataque.alcance}</Badge>
                      ) : null}
                      {ataque.tipoAtaque ? (
                        <>
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {obterPericiaAtaqueArma({ tipoAtaque: ataque.tipoAtaque }) === "luta"
                              ? "Luta"
                              : "Pontaria"}
                          </Badge>
                          <Badge variante="neutro" className="whitespace-nowrap">
                            {rotuloTipoAtaqueArma({
                              tipoAtaque: ataque.tipoAtaque,
                              subtipoDistancia: ataque.subtipoDistancia,
                            })}
                          </Badge>
                          {armaSomaForcaNoDano({
                            tipoAtaque: ataque.tipoAtaque,
                            subtipoDistancia: ataque.subtipoDistancia,
                          }) ? (
                            <Badge variante="neutro" className="whitespace-nowrap">
                              Soma FOR
                            </Badge>
                          ) : (
                            <Badge variante="neutro" className="whitespace-nowrap">
                              Sem atributo no dano
                            </Badge>
                          )}
                        </>
                      ) : null}
                      {ataque.empunhadura ? (
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {ROTULOS_EMPUNHADURA[ataque.empunhadura]}
                        </Badge>
                      ) : null}
                      {ataque.proficiencia ? (
                        <Badge variante="neutro" className="whitespace-nowrap">
                          {ROTULOS_PROFICIENCIA_ARMA[ataque.proficiencia]}
                        </Badge>
                      ) : null}
                      {ataque.proficiencia && !proficiencias.temProficiencia(ataque.proficiencia) ? (
                        <Badge variante="alerta" className="whitespace-nowrap">
                          {TEXTO_PENALIDADE_SEM_PROFICIENCIA}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() => abrirEdicao(ataque)}
                      aria-label={`Editar ${ataque.nome}`}
                    >
                      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    </Botao>
                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() => setExcluindo(ataque)}
                      aria-label={`Excluir ${ataque.nome}`}
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </Botao>
                  </div>
                </div>

                {ataque.observacao.trim().length > 0 ? (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                    {ataque.observacao}
                  </p>
                ) : null}

                <div className={cn("flex flex-col gap-2 sm:flex-row")}>
                  <Botao
                    variante="contorno"
                    tamanho="sm"
                    larguraTotal
                    onClick={() => rolar(ataque, 1)}
                    aria-label={`Rolar dano de ${ataque.nome}`}
                  >
                    <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                    Rolar Dano
                  </Botao>
                  <Botao
                    tamanho="sm"
                    larguraTotal
                    onClick={() => rolar(ataque, ataque.multiplicadorCritico)}
                    aria-label={`Rolar crítico de ${ataque.nome}`}
                  >
                    <Dices aria-hidden="true" className="h-3.5 w-3.5" />
                    Rolar Crítico (x{ataque.multiplicadorCritico})
                  </Botao>
                </div>
              </li>
            ))}
          </ul>
        )}

        {ficha.ataques.length > 0 ? (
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
