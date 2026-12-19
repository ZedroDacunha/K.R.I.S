"use client";

/**
 * Aba de Rituais — CRUD de `ficha.rituais`, DT e limite de PE por turno.
 *
 * A DT de Rituais e o limite de PE/turno vêm do motor (`resumoDerivados` e da
 * progressão da ficha) — nenhuma fórmula é reimplementada aqui.
 *
 * Nenhum ritual oficial é pré-cadastrado: nome, elemento, custo, descrição e
 * referência são do usuário. Círculo, execução e resistência cabem na
 * descrição, sem criar campos fora do schema `1.0.0`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { Pencil, Plus, ScrollText, Trash2, X } from "lucide-react";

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
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import type { ResumoDerivados } from "@/lib/regras/motor";
import { normalizarTexto } from "@/lib/utils/texto";
import type { Ficha, Ritual } from "@/schemas/ficha";

/** Elementos aceitos pelo schema 1.0.0 (nada além do contrato). */
type Elemento = Ritual["elemento"];

export interface PropsAbaRituais {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  /** Derivados do motor (DT de Rituais vem daqui). */
  resumoDerivados: ResumoDerivados;
}

interface RascunhoRitual {
  id: string | null;
  nome: string;
  elemento: Elemento;
  custoPe: number;
  descricao: string;
  referenciaPagina: string;
}

const ELEMENTOS: readonly { chave: Elemento; rotulo: string }[] = [
  { chave: "morte", rotulo: "Morte" },
  { chave: "conhecimento", rotulo: "Conhecimento" },
  { chave: "sangue", rotulo: "Sangue" },
  { chave: "energia", rotulo: "Energia" },
  { chave: "medo", rotulo: "Medo" },
  { chave: "generico", rotulo: "Genérico" },
];

/** Identificação visual sutil por elemento — só tokens CSS. */
const ESTILO_ELEMENTO: Record<Elemento, { borda: string; fundo: string; texto: string }> = {
  morte: {
    borda: "border-elemento-morte/40",
    fundo: "bg-elemento-morte/10",
    texto: "text-elemento-morte",
  },
  conhecimento: {
    borda: "border-elemento-conhecimento/40",
    fundo: "bg-elemento-conhecimento/10",
    texto: "text-elemento-conhecimento",
  },
  sangue: {
    borda: "border-elemento-sangue/40",
    fundo: "bg-elemento-sangue/10",
    texto: "text-elemento-sangue",
  },
  energia: {
    borda: "border-elemento-energia/40",
    fundo: "bg-elemento-energia/10",
    texto: "text-elemento-energia",
  },
  medo: {
    borda: "border-elemento-medo/40",
    fundo: "bg-elemento-medo/10",
    texto: "text-elemento-medo",
  },
  generico: {
    borda: "border-elemento-generico/40",
    fundo: "bg-elemento-generico/10",
    texto: "text-elemento-generico",
  },
};

function rotuloDoElemento(elemento: Elemento): string {
  return ELEMENTOS.find((item) => item.chave === elemento)?.rotulo ?? "Genérico";
}

function rascunhoVazio(): RascunhoRitual {
  return {
    id: null,
    nome: "",
    elemento: "generico",
    custoPe: 0,
    descricao: "",
    referenciaPagina: "",
  };
}

/** Rituais com busca, filtro por elemento e conjuração com gasto de PE. */
export function AbaRituais({ ficha, onAtualizar, resumoDerivados }: PropsAbaRituais) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [filtroElemento, setFiltroElemento] = useState<"todos" | Elemento>("todos");
  const [rascunho, setRascunho] = useState<RascunhoRitual | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Ritual | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const limitePe = ficha.progressao.limitePePorTurno;
  const termo = normalizarTexto(busca);

  const rituais = ficha.rituais.filter((ritual) => {
    if (filtroElemento !== "todos" && ritual.elemento !== filtroElemento) return false;
    if (termo.length === 0) return true;
    return (
      normalizarTexto(ritual.nome).includes(termo) ||
      normalizarTexto(ritual.descricao).includes(termo)
    );
  });

  const abrirNovo = () => {
    setRascunho(rascunhoVazio());
    setErro(null);
    setFeedback(null);
  };

  const abrirEdicao = (ritual: Ritual) => {
    setRascunho({
      id: ritual.id,
      nome: ritual.nome,
      elemento: ritual.elemento,
      custoPe: ritual.custoPe,
      descricao: ritual.descricao,
      referenciaPagina: ritual.referenciaPagina ?? "",
    });
    setErro(null);
    setFeedback(null);
  };

  const salvar = () => {
    if (!rascunho) return;

    const nome = rascunho.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome do ritual.");
      return;
    }
    if (!Number.isInteger(rascunho.custoPe) || rascunho.custoPe < 0) {
      setErro("O custo em PE deve ser um número inteiro maior ou igual a 0.");
      return;
    }

    const referencia = rascunho.referenciaPagina.trim();
    const ritual: Ritual = {
      id: rascunho.id ?? gerarIdentificadorUnico(),
      nome,
      elemento: rascunho.elemento,
      custoPe: rascunho.custoPe,
      descricao: rascunho.descricao,
      referenciaPagina: referencia.length > 0 ? referencia : null,
    };

    onAtualizar((atual) => {
      const existe = atual.rituais.some((item) => item.id === ritual.id);
      return {
        ...atual,
        rituais: existe
          ? atual.rituais.map((item) => (item.id === ritual.id ? ritual : item))
          : [...atual.rituais, ritual],
      };
    });

    setRascunho(null);
    setErro(null);
  };

  const excluir = (ritual: Ritual) => {
    onAtualizar((atual) => ({
      ...atual,
      rituais: atual.rituais.filter((item) => item.id !== ritual.id),
    }));
    setFeedback(null);
  };

  const conjurar = (ritual: Ritual, novoPe: number) => {
    const antes = ficha.vitais.pe.atual;
    onAtualizar((atual) => ({
      ...atual,
      vitais: { ...atual.vitais, pe: { ...atual.vitais.pe, atual: novoPe } },
    }));
    setFeedback(
      `"${ritual.nome}" conjurado: ${Math.max(0, antes - novoPe)} PE gastos. PE: ${antes} → ${novoPe}${
        ritual.custoPe > limitePe ? " · acima do limite de PE/turno (registro livre)" : ""
      }.`
    );
  };

  return (
    <div className="space-y-3">
      <section
        aria-label="Parâmetros de conjuração calculados pelo motor"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        <div className="rounded-lg border border-border bg-card px-3 py-2">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            DT de Rituais
          </p>
          <p className="text-lg font-semibold tabular-nums text-foreground">
            {resumoDerivados.dtRitual}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card px-3 py-2">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Limite PE/turno
          </p>
          <p className="text-lg font-semibold tabular-nums text-foreground">{limitePe}</p>
        </div>
        <div className="col-span-2 rounded-lg border border-border bg-card px-3 py-2 sm:col-span-1">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">PE atual</p>
          <p className="text-lg font-semibold tabular-nums text-foreground">
            {ficha.vitais.pe.atual} / {ficha.vitais.pe.max}
          </p>
        </div>
      </section>

      <Cartao
        titulo={`Rituais (${ficha.rituais.length})`}
        descricao="Conteúdo criado por você. Círculo, execução e resistência podem ser anotados na descrição."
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
              Novo ritual
            </Botao>
          )
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <CampoTexto
              id={`${idBase}-busca`}
              rotulo="Buscar ritual"
              placeholder="Nome ou descrição"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              autoComplete="off"
            />
            <SelectCampo
              id={`${idBase}-filtro-elemento`}
              rotulo="Elemento"
              value={filtroElemento}
              onChange={(evento) =>
                setFiltroElemento(evento.target.value as "todos" | Elemento)
              }
              opcoes={[
                { valor: "todos", rotulo: "Todos" },
                ...ELEMENTOS.map((elemento) => ({
                  valor: elemento.chave,
                  rotulo: elemento.rotulo,
                })),
              ]}
            />
          </div>

          {erro ? (
            <AvisoEstado variante="erro" titulo="Verifique os dados">
              {erro}
            </AvisoEstado>
          ) : null}

          {feedback ? (
            <AvisoEstado variante="sucesso" titulo="PE atualizado">
              {feedback}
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
                {rascunho.id ? "Editar ritual" : "Novo ritual"}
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
                <SelectCampo
                  id={`${idBase}-elemento`}
                  rotulo="Elemento"
                  value={rascunho.elemento}
                  onChange={(evento) =>
                    setRascunho((atual) =>
                      atual ? { ...atual, elemento: evento.target.value as Elemento } : atual
                    )
                  }
                  opcoes={ELEMENTOS.map((elemento) => ({
                    valor: elemento.chave,
                    rotulo: elemento.rotulo,
                  }))}
                  dica="Só define a cor de identificação no cartão."
                />
                <CampoNumeroFicha
                  id={`${idBase}-custo`}
                  rotulo="Custo em PE"
                  valor={rascunho.custoPe}
                  minimo={0}
                  maximo={999}
                  dica={`Limite atual por turno: ${limitePe} PE.`}
                  onValor={(valor) =>
                    setRascunho((atual) => (atual ? { ...atual, custoPe: valor } : atual))
                  }
                />
                <CampoTexto
                  id={`${idBase}-referencia`}
                  rotulo="Referência de página (opcional)"
                  placeholder="Ex.: p. 88 do meu material"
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
                    placeholder="Efeito, alcance, resistência, duração…"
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
                  {rascunho.id ? "Salvar alterações" : "Adicionar ritual"}
                </Botao>
              </div>
            </form>
          ) : null}

          {ficha.rituais.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhum ritual cadastrado. Você mesmo cria os seus — o app não traz rituais
                prontos.
              </p>
              <Botao tamanho="sm" className="mt-3" onClick={abrirNovo}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Novo ritual
              </Botao>
            </div>
          ) : rituais.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Nenhum ritual corresponde aos filtros atuais.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {rituais.map((ritual) => {
                const estilo = ESTILO_ELEMENTO[ritual.elemento];
                const acimaDoLimite = ritual.custoPe > limitePe;
                return (
                  <li
                    key={ritual.id}
                    className={cn(
                      "space-y-2 rounded-xl border bg-background p-3",
                      estilo.borda
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <ScrollText
                            aria-hidden="true"
                            className={cn("h-3.5 w-3.5", estilo.texto)}
                          />
                          <span className="truncate">{ritual.nome}</span>
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                              estilo.borda,
                              estilo.fundo,
                              estilo.texto
                            )}
                          >
                            {rotuloDoElemento(ritual.elemento)}
                          </span>
                          <Badge variante="neutro">{ritual.custoPe} PE</Badge>
                          {acimaDoLimite ? (
                            <Badge variante="alerta">Acima do limite de PE/turno</Badge>
                          ) : null}
                          {ritual.referenciaPagina ? (
                            <Badge variante="neutro">ref. {ritual.referenciaPagina}</Badge>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Botao
                          variante="fantasma"
                          tamanho="sm"
                          onClick={() => abrirEdicao(ritual)}
                          aria-label={`Editar ${ritual.nome}`}
                        >
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        </Botao>
                        <Botao
                          variante="fantasma"
                          tamanho="sm"
                          onClick={() => setExcluindo(ritual)}
                          aria-label={`Excluir ${ritual.nome}`}
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </Botao>
                      </div>
                    </div>

                    {ritual.descricao.trim().length > 0 ? (
                      <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                        {ritual.descricao}
                      </p>
                    ) : null}

                    <BotaoGastoPe
                      custo={ritual.custoPe}
                      rotulo={ritual.nome}
                      peAtual={ficha.vitais.pe.atual}
                      onGastar={(novoPe) => conjurar(ritual, novoPe)}
                      rotuloBotao={`Conjurar (-${ritual.custoPe} PE)`}
                      larguraTotal
                    />
                  </li>
                );
              })}
            </ul>
          )}

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Conjurar acima do limite de PE por turno não é bloqueado: a marcação é apenas
            informativa, para efeitos especiais e homebrews da sua mesa.
          </p>
        </div>
      </Cartao>

      <ModalConfirmacao
        idBase={`${idBase}-excluir-ritual`}
        aberto={excluindo !== null}
        titulo="Excluir ritual"
        descricao={excluindo ? `O ritual "${excluindo.nome}" será removido desta ficha.` : ""}
        rotuloConfirmar="Excluir"
        varianteConfirmar="perigo"
        onConfirmar={() => {
          if (excluindo) excluir(excluindo);
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
