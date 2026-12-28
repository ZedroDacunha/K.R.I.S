"use client";

/**
 * Modal de criação/edição manual de item — o "Novo item" da aba Inventário.
 *
 * Fluxo: primeiro **qual tipo de item** está sendo criado (arma, item comum,
 * item paranormal, equipamento ou geral); depois os campos comuns e, quando é
 * arma, a seção completa de combate (proficiência, empunhadura, tipo de ataque,
 * dano validado com `parseExpressao`, margem e multiplicador de crítico) com
 * prévia das regras e exemplo de crítico.
 *
 * Os quatro tipos não-arma entram só com os campos base nesta parte — as
 * especificações próprias ficam para as próximas (ver os `TODO(Parte 2+)`).
 *
 * Regras de camada: `createPortal(document.body)`, fundo **opaco** (`--popover`),
 * `z-[120]`, `print:hidden`, `role="dialog"`/`aria-modal`, `Escape` e clique no
 * fundo fecham, foco inicial no nome e `prefers-reduced-motion` respeitado pela
 * classe `motion-reduce:*`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Backpack,
  Boxes,
  Info,
  Package,
  Shield,
  ShieldCheck,
  Sparkles,
  Sword,
  TriangleAlert,
  X,
} from "lucide-react";

import {
  AreaTexto,
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ATRIBUTO_FOCO_INICIAL, usarModalFixo } from "@/components/ficha/modalFixo";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import {
  converterArmaParaItemEAtaque,
  descricaoOficialDoItem,
  type ItemEAtaqueConvertidos,
} from "@/lib/regras/catalogoItens";
import {
  dadosArmaPadrao,
  EMPUNHADURAS_ARMA,
  formatarCriticoArma,
  obterProficienciasBase,
  obterTagsRegrasArma,
  PROFICIENCIAS_ARMA,
  ROTULOS_EMPUNHADURA,
  ROTULOS_PROFICIENCIA_ARMA,
  ROTULOS_SUBTIPO_DISTANCIA,
  ROTULOS_TIPO_ATAQUE,
  ROTULOS_TIPO_ITEM,
  simularExemploCritico,
  SUBTIPOS_DISTANCIA,
  TEXTO_PENALIDADE_SEM_PROFICIENCIA,
  TIPOS_ITEM,
  type DadosArma,
  type EmpunhaduraArma,
  type ProficienciaArma,
  type SubtipoDistanciaArma,
  type TipoAtaqueArma,
  type TipoItemFicha,
} from "@/lib/regras/armas";
import { parseExpressao } from "@/lib/regras/expressoes";
import { municaoDaArma } from "@/lib/regras/municaoArma";
import { PERICIAS, type ChavePericia } from "@/lib/dados/pericias";
import {
  ROTULOS_ACESSORIO,
  TIPOS_ACESSORIO,
  type TipoAcessorio,
} from "@/lib/dados/equipamentosGerais";
import {
  REGRAS_ACESSORIO,
  TEXTO_BONUS_NAO_CUMULATIVO,
  periciasDoAcessorio,
} from "@/lib/regras/itensGerais";
import {
  MODIFICACOES_ACESSORIO,
  type ModificacaoAcessorioId,
} from "@/lib/dados/acessoriosModificacoes";
import {
  ROTULOS_ELEMENTO,
  elementosDoItem,
  itemPedeElemento,
  nomeComElemento,
  type Elemento,
} from "@/lib/dados/elementos";
import {
  baseDoAcessorio,
  derivarAcessorio,
  modificacoesDoAcessorio,
  podeAplicarModificacaoAcessorio,
  rotuloModificacaoAplicada,
} from "@/lib/regras/acessoriosModificacoes";
import {
  MODIFICACOES_PROTECAO,
  ROTULOS_TIPO_PROTECAO,
  TEXTO_CATEGORIA_MODIFICACAO,
  TEXTO_PENALIDADE_PROTECAO,
  TIPOS_PROTECAO,
  protecaoPorTipo,
  type ModificacaoProtecaoId,
  type TipoProtecao,
} from "@/lib/dados/protecoes";
import {
  alternarModificacao,
  derivarProtecao,
  podeAplicarModificacao,
  resumoProtecao,
} from "@/lib/regras/protecoes";
import {
  alcanceComModificacoes,
  alternarModificacaoArma,
  baseDaArma,
  categoriaComModificacoes,
  danoComModificacoes,
  derivarArma,
  espacosComModificacoes,
  margemComModificacoes,
  modificacoesDaArma,
  multiplicadorComModificacoes,
} from "@/lib/regras/armasModificacoes";
import { modificacaoArma } from "@/lib/dados/armasModificacoes";
import type { ModificacaoArmaId } from "@/lib/dados/armasModificacoes";
import {
  ROTULOS_MUNICAO,
  TIPOS_MUNICAO,
  alternarModificacaoMunicao,
  baseDaMunicao,
  categoriaComMunicao,
  derivarMunicao,
  modificacoesDaMunicao,
  tipoMunicaoDoItem,
  type ModificacaoMunicaoId,
  type TipoMunicao,
} from "@/lib/regras/municoes";
import type { Ficha, ItemInventario } from "@/schemas/ficha";

export interface PropsModalNovoItem {
  aberto: boolean;
  ficha: Ficha;
  /** Item em edição (`null` = criação). */
  item: ItemInventario | null;
  /** Tipo pré-selecionado (vem da aba atual do catálogo). */
  tipoInicial?: TipoItemFicha;
  onFechar: () => void;
  onSalvar: (resultado: ItemEAtaqueConvertidos) => void;
  /** Ficha somente leitura: esconde salvar/cancelar e trava os campos. */
  somenteLeitura?: boolean;
}

/** Rótulo compacto dos botões de tipo (a grade tem cinco colunas no desktop). */
const ROTULOS_CURTOS_TIPO: Record<TipoItemFicha, string> = {
  arma: "Arma",
  municao: "Munição",
  protecao: "Proteção",
  comum: "Comum",
  paranormal: "Paranormal",
  equipamento: "Equipamento",
  geral: "Geral",
};

/** Ícone discreto de cada tipo de item. */
const ICONES_TIPO: Record<TipoItemFicha, typeof Sword> = {
  arma: Sword,
  municao: Boxes,
  protecao: ShieldCheck,
  comum: Package,
  paranormal: Sparkles,
  equipamento: Shield,
  geral: Backpack,
};

/** Categorias oferecidas no select (o texto antigo é preservado como opção extra). */
const CATEGORIAS_PADRAO = ["0", "I", "II", "III", "IV"] as const;

interface FormularioItem {
  tipoItem: TipoItemFicha;
  nome: string;
  categoria: string;
  /** Texto para aceitar "0,5" e digitação parcial. */
  espacos: string;
  observacao: string;
  arma: Omit<DadosArma, "ataqueId">;
  incluirEmCombate: boolean;
  /** Tipo e modificações da proteção (tabela 3.7). */
  protecao: { tipo: TipoProtecao; modificacoes: ModificacaoProtecaoId[] };
  /** Tipo e modificações da munição (tabela 3.5). */
  municao: { tipo: TipoMunicao | ""; modificacoes: ModificacaoMunicaoId[] };
  /** Elemento do Outro Lado dos itens paranormais (tabela 3.10). */
  elemento: Elemento | "";
  /** Acessório da tabela 3.8 (kit, utensílio ou vestimenta), a perícia e as modificações da 3.9. */
  acessorio: {
    tipo: TipoAcessorio | "";
    pericia: ChavePericia | "";
    modificacoes: Array<{ tipo: ModificacaoAcessorioId | ""; pericia: ChavePericia | "" }>;
  };
}

/** Converte texto decimal (aceita vírgula) em número `>= 0`. */
function converterDecimal(texto: string): number | null {
  const normalizado = texto.trim().replace(",", ".");
  if (normalizado.length === 0) return null;
  const numero = Number(normalizado);
  if (!Number.isFinite(numero) || numero < 0) return null;
  return Math.round(numero * 1000) / 1000;
}

/** `null` quando a expressão de dano é válida; mensagem em PT-BR quando não. */
function validarDano(dano: string): string | null {
  try {
    parseExpressao(dano);
    return null;
  } catch (causa) {
    return causa instanceof Error ? causa.message : String(causa);
  }
}

function formularioInicial(
  item: ItemInventario | null,
  tipoInicial: TipoItemFicha
): FormularioItem {
  if (!item) {
    return {
      tipoItem: tipoInicial,
      nome: "",
      categoria: "",
      espacos: "1",
      observacao: "",
      arma: dadosArmaPadrao(),
      incluirEmCombate: tipoInicial === "arma",
      protecao: {
        tipo: tipoInicial === "protecao" ? "leve" : "leve",
        modificacoes: [],
      },
      municao: { tipo: "", modificacoes: [] },
      elemento: "",
      acessorio: { tipo: "", pericia: "", modificacoes: [] },
    };
  }

  const arma = item.arma
    ? dadosArmaPadrao({
        proficiencia: item.arma.proficiencia,
        tipoAtaque: item.arma.tipoAtaque,
        ...(item.arma.subtipoDistancia ? { subtipoDistancia: item.arma.subtipoDistancia } : {}),
        empunhadura: item.arma.empunhadura,
        dano: item.arma.dano,
        ...(item.arma.danoDuasMaos !== undefined
          ? { danoDuasMaos: item.arma.danoDuasMaos }
          : {}),
        margemCritico: item.arma.margemCritico,
        multiplicadorCritico: item.arma.multiplicadorCritico,
        ...(item.arma.alcance !== undefined ? { alcance: item.arma.alcance } : {}),
        ...(item.arma.tipoDano !== undefined ? { tipoDano: item.arma.tipoDano } : {}),
        ...(item.arma.modificacoes ? { modificacoes: [...item.arma.modificacoes] } : {}),
      })
    : dadosArmaPadrao();

  // A categoria/espaços do item já vêm com a derivação: o formulário trabalha
  // com a base para não somar as modificações duas vezes.
  const base = item.arma
    ? baseDaArma(item)
    : item.tipoItem === "municao" || item.municao
    ? { categoria: baseDaMunicao(item), espacos: item.espacos }
    : item.acessorio
      ? baseDoAcessorio(item)
      : { categoria: item.categoria, espacos: item.espacos };

  return {
    tipoItem: item.tipoItem ?? tipoInicial,
    nome: item.nome,
    categoria: base.categoria,
    espacos: String(base.espacos),
    observacao: item.observacao,
    arma,
    incluirEmCombate: Boolean(item.arma?.ataqueId),
    protecao: {
      tipo: item.protecao?.tipo ?? "leve",
      modificacoes: [...(item.protecao?.modificacoes ?? [])],
    },
    municao: {
      tipo: item.municao?.tipo ?? tipoMunicaoDoItem(item) ?? "",
      modificacoes: [...(item.municao?.modificacoes ?? [])],
    },
    elemento: item.elemento ?? "",
    acessorio: {
      tipo: item.acessorio?.tipo ?? "",
      pericia: item.acessorio?.pericia ?? "",
      modificacoes: (item.acessorio?.modificacoes ?? []).map((modificacao) => ({
        tipo: modificacao.tipo,
        pericia: modificacao.pericia ?? "",
      })),
    },
  };
}

/** Campo decimal de espaços (0, 0.5, 1, 1.5…). */
function CampoEspacos({
  id,
  valor,
  onValor,
  erro,
  desabilitado,
}: {
  id: string;
  valor: number;
  onValor: (valor: number) => void;
  erro?: string | null;
  desabilitado?: boolean;
}) {
  const [texto, setTexto] = useState(String(valor));

  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
      >
        Espaços
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={0.5}
        min={0}
        value={texto}
        disabled={desabilitado}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : `${id}-ajuda`}
        onChange={(evento) => {
          setTexto(evento.target.value);
          const convertido = converterDecimal(evento.target.value);
          if (convertido !== null) onValor(convertido);
        }}
        onBlur={() => setTexto(String(valor))}
        className={cn(
          "w-full rounded-md border border-border bg-input/70 px-3 py-2 font-sans text-sm text-foreground tabular-nums",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-accent",
          "disabled:cursor-not-allowed disabled:opacity-60",
          erro && "border-vital-pv/60 focus-visible:ring-vital-pv"
        )}
      />
      {erro ? (
        <p id={`${id}-erro`} className="text-xs text-vital-pv">
          {erro}
        </p>
      ) : (
        <p id={`${id}-ajuda`} className="text-[10px] leading-snug text-muted-foreground">
          1 é o padrão · 2 para arma de duas mãos, proteção leve e item volumoso · 5 para proteção
          pesada e recipiente · 10 para algo como uma pessoa.
        </p>
      )}
    </div>
  );
}

/** Campo inteiro com atalhos (usado em margem e multiplicador de crítico). */
function CampoInteiro({
  id,
  rotulo,
  valor,
  minimo,
  maximo,
  dica,
  atalhos,
  onValor,
  desabilitado,
}: {
  id: string;
  rotulo: string;
  valor: number;
  minimo: number;
  maximo: number;
  dica?: string;
  atalhos?: readonly number[];
  onValor: (valor: number) => void;
  desabilitado?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
      >
        {rotulo}
      </label>
      <div className="flex items-center gap-1.5">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={minimo}
          max={maximo}
          step={1}
          value={valor}
          disabled={desabilitado}
          aria-describedby={dica ? `${id}-dica` : undefined}
          onChange={(evento) => {
            const numero = Number(evento.target.value);
            if (!Number.isFinite(numero)) return;
            onValor(Math.min(maximo, Math.max(minimo, Math.trunc(numero))));
          }}
          className={cn(
            "w-16 shrink-0 rounded-md border border-border bg-input/70 px-2 py-2 text-center font-sans text-sm text-foreground tabular-nums",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-accent",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
        />
        {atalhos?.map((atalho) => (
          <button
            key={atalho}
            type="button"
            disabled={desabilitado}
            onClick={() => onValor(atalho)}
            aria-pressed={valor === atalho}
            className={cn(
              "inline-flex h-8 min-w-7 shrink-0 items-center justify-center rounded-full border px-1.5 text-[11px] font-medium tabular-nums",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:cursor-not-allowed disabled:opacity-60",
              valor === atalho
                ? "border-accent/60 bg-accent/15 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {atalho}
          </button>
        ))}
      </div>
      {dica ? (
        <p id={`${id}-dica`} className="text-xs text-muted-foreground">
          {dica}
        </p>
      ) : null}
    </div>
  );
}

/** Modal de criação/edição de item do inventário. */
export function ModalNovoItem({
  aberto,
  ficha,
  item,
  tipoInicial = "geral",
  onFechar,
  onSalvar,
  somenteLeitura = false,
}: PropsModalNovoItem) {
  const idBase = useId();
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const { montado, fechar } = usarModalFixo({ aberto, onFechar, caixaRef });

  const [formulario, setFormulario] = useState<FormularioItem>(() =>
    formularioInicial(item, tipoInicial)
  );
  const [erro, setErro] = useState<string | null>(null);
  /** Modificação de arma cuja descrição está aberta na edição. */
  const [modificacaoDescrita, setModificacaoDescrita] = useState<ModificacaoArmaId | null>(null);

  /**
   * Descrição de leitura da arma/munição do catálogo: só aparece ao editar um
   * item que veio da tabela 3.3, para o texto oficial ficar à vista enquanto
   * os campos mecânicos são ajustados.
   */
  const descricaoOficial = useMemo(
    () => (item ? descricaoOficialDoItem(item.id) : null),
    [item]
  );

  // Abrir/trocar de item sempre recomeça do estado certo.
  useEffect(() => {
    if (!aberto) return;
    setFormulario(formularioInicial(item, tipoInicial));
    setErro(null);
  }, [aberto, item, tipoInicial]);

  const alterar = (parcial: Partial<FormularioItem>) => {
    setFormulario((atual) => ({ ...atual, ...parcial }));
  };

  const alterarArma = (parcial: Partial<Omit<DadosArma, "ataqueId">>) => {
    // Trocar o tipo de ataque troca o grupo da tabela 3.5: a descrição aberta
    // de uma modificação que não vale mais para esta arma deixa de fazer sentido.
    if ("tipoAtaque" in parcial || "subtipoDistancia" in parcial) {
      setModificacaoDescrita(null);
    }
    setFormulario((atual) => ({ ...atual, arma: { ...atual.arma, ...parcial } }));
  };

  const trocarTipoMunicao = (tipo: TipoMunicao | "") => {
    setFormulario((atual) => {
      const selecionadas = atual.municao.modificacoes.reduce<ModificacaoMunicaoId[]>(
        (validas, id) =>
          modificacoesDaMunicao(tipo === "" ? null : tipo).includes(id)
            ? [...validas, id]
            : validas,
        []
      );
      return { ...atual, municao: { tipo, modificacoes: selecionadas } };
    });
  };

  const alterarProtecao = (parcial: Partial<FormularioItem["protecao"]>) => {
    setFormulario((atual) => ({ ...atual, protecao: { ...atual.protecao, ...parcial } }));
  };

  /** Troca o tipo de proteção e mantém só as modificações que o novo tipo aceita. */
  const trocarTipoProtecao = (tipo: TipoProtecao) => {
    setFormulario((atual) => ({
      ...atual,
      protecao: {
        tipo,
        modificacoes: atual.protecao.modificacoes.reduce<ModificacaoProtecaoId[]>(
          (validas, id) => (podeAplicarModificacao(tipo, validas, id) ? [...validas, id] : validas),
          []
        ),
      },
    }));
  };

  const proficiencias = useMemo(
    () => obterProficienciasBase(ficha.classe, ficha.habilidades),
    [ficha.classe, ficha.habilidades]
  );

  if (!montado || !aberto) return null;

  const ehArma = formulario.tipoItem === "arma";
  const ehProtecao = formulario.tipoItem === "protecao";
  const protecaoDerivada = ehProtecao
    ? derivarProtecao(formulario.protecao.tipo, formulario.protecao.modificacoes)
    : null;
  const arma = formulario.arma;
  const ehMunicao = formulario.tipoItem === "municao";
  const municaoDerivada = derivarMunicao({
    nome: formulario.nome,
    municao: {
      ...(formulario.municao.tipo ? { tipo: formulario.municao.tipo } : {}),
      modificacoes: formulario.municao.modificacoes,
    },
  });
  const armaDerivada = derivarArma(arma);
  const categoriasDaArma = modificacoesDaArma(arma);
  const dadosDaModificacaoDescrita =
    modificacaoDescrita && categoriasDaArma.some((modificacao) => modificacao.id === modificacaoDescrita)
      ? modificacaoArma(modificacaoDescrita)
      : null;
  const erroDano = arma.dano.trim().length > 0 ? validarDano(arma.dano) : null;
  const erroDanoDuasMaos =
    arma.danoDuasMaos && arma.danoDuasMaos.trim().length > 0
      ? validarDano(arma.danoDuasMaos)
      : null;
  const semProficiencia = ehArma && !proficiencias.temProficiencia(arma.proficiencia);
  const exemploCritico = simularExemploCritico(arma.dano, arma.multiplicadorCritico);
  const exemploCriticoDuasMaos =
    arma.danoDuasMaos && arma.danoDuasMaos !== arma.dano
      ? simularExemploCritico(arma.danoDuasMaos, arma.multiplicadorCritico)
      : null;
  const categorias = CATEGORIAS_PADRAO.includes(
    formulario.categoria as (typeof CATEGORIAS_PADRAO)[number]
  )
    ? CATEGORIAS_PADRAO
    : [...CATEGORIAS_PADRAO, formulario.categoria];

  const tipoDaMunicao = formulario.municao.tipo || tipoMunicaoDoItem({ nome: formulario.nome });
  const opcoesMunicao = modificacoesDaMunicao(tipoDaMunicao);
  const categoriaFinalMunicao = categoriaComMunicao(
    formulario.categoria || "0",
    municaoDerivada
  );

  const modificacoesAcessorio = formulario.acessorio.modificacoes.filter(
    (modificacao): modificacao is { tipo: ModificacaoAcessorioId; pericia: ChavePericia | "" } =>
      modificacao.tipo !== ""
  );
  const derivadoAcessorio = formulario.acessorio.tipo
    ? derivarAcessorio(
        {
          tipo: formulario.acessorio.tipo,
          ...(formulario.acessorio.pericia ? { pericia: formulario.acessorio.pericia } : {}),
          modificacoes: modificacoesAcessorio.map((modificacao) => ({
            tipo: modificacao.tipo,
            ...(modificacao.pericia ? { pericia: modificacao.pericia } : {}),
          })),
        },
        {
          categoria: formulario.categoria || "0",
          espacos: converterDecimal(formulario.espacos) ?? 0,
        }
      )
    : null;

  const municaoDaArmaAtual = ehArma ? municaoDaArma(formulario.nome) : null;
  // Luta e Pontaria não recebem +2 de utensílio/vestimenta (tabela 3.8).
  const periciasAcessorio = formulario.acessorio.tipo
    ? periciasDoAcessorio(formulario.acessorio.tipo)
    : [];
  /**
   * Alvos possíveis do Aprimorado: a perícia base e a da Função Adicional.
   * O segundo Aprimorado só pode mirar um alvo ainda livre — assim o botão
   * não cria uma modificação que a derivação descartaria em silêncio.
   */
  const alvosDoAprimorado = [
    ...(formulario.acessorio.pericia ? [formulario.acessorio.pericia] : []),
    ...modificacoesAcessorio
      .filter((modificacao) => modificacao.tipo === "funcao-adicional")
      .map((modificacao) => modificacao.pericia)
      .filter((pericia): pericia is ChavePericia => pericia !== ""),
  ].filter(
    (pericia, indice, lista) =>
      lista.indexOf(pericia) === indice && periciasAcessorio.includes(pericia)
  );
  const aprimoradosUsados = modificacoesAcessorio
    .filter((modificacao) => modificacao.tipo === "aprimorado")
    .map((modificacao) => modificacao.pericia || formulario.acessorio.pericia)
    .filter((pericia): pericia is ChavePericia => pericia !== "");
  const alvoAprimoradoLivre = alvosDoAprimorado.find(
    (pericia) => !aprimoradosUsados.includes(pericia)
  );

  const espacosBaseArma = converterDecimal(formulario.espacos) ?? 0;
  const categoriaFinalArma = categoriaComModificacoes(
    formulario.categoria || "0",
    armaDerivada
  );
  const espacosFinalArma = espacosComModificacoes(espacosBaseArma, armaDerivada);

  const salvar = () => {
    const nome = formulario.nome.trim();
    if (nome.length === 0) {
      setErro("Informe o nome do item.");
      return;
    }

    const espacos = converterDecimal(formulario.espacos);
    if (espacos === null) {
      setErro("Os espaços devem ser um número maior ou igual a 0 (ex.: 0, 0.5, 1).");
      return;
    }

    if (ehProtecao && protecaoDerivada) {
      const base = protecaoPorTipo(formulario.protecao.tipo) ?? protecaoPorTipo("leve")!;
      const salvo: ItemInventario = {
        id: item?.id ?? gerarIdentificadorUnico(),
        nome,
        // Espaços e categoria vêm da derivação: cada modificação muda os dois.
        espacos: protecaoDerivada.espacos,
        categoria: protecaoDerivada.categoria,
        observacao: formulario.observacao,
        tipoItem: "protecao",
        protecao: {
          tipo: base.tipo,
          defesa: base.defesa,
          ...(protecaoDerivada.modificacoes.length > 0
            ? { modificacoes: [...protecaoDerivada.modificacoes] }
            : {}),
          ...(item?.protecao?.equipada ? { equipada: true } : {}),
        },
      };
      onSalvar({ item: salvo, ataque: null });
      return;
    }

    if (ehMunicao) {
      const salvo: ItemInventario = {
        id: item?.id ?? gerarIdentificadorUnico(),
        nome,
        espacos,
        // Cada modificação de munição sobe I na categoria.
        categoria: categoriaComMunicao(formulario.categoria || "0", municaoDerivada),
        observacao: formulario.observacao,
        tipoItem: "municao",
        // A marca de uso do card não se perde ao editar a munição.
        ...(item?.uso ? { uso: item.uso } : {}),
        ...(formulario.municao.tipo || municaoDerivada.modificacoes.length > 0
          ? {
              municao: {
                ...(formulario.municao.tipo ? { tipo: formulario.municao.tipo } : {}),
                ...(municaoDerivada.modificacoes.length > 0
                  ? { modificacoes: [...municaoDerivada.modificacoes] }
                  : {}),
              },
            }
          : {}),
      };
      onSalvar({ item: salvo, ataque: null });
      return;
    }

    if (!ehArma) {
      const tipoAcessorio = formulario.acessorio.tipo;
      const salvo: ItemInventario = {
        id: item?.id ?? gerarIdentificadorUnico(),
        nome,
        // Categoria e espaços do acessório vêm da derivação (tabela 3.9).
        espacos: derivadoAcessorio ? derivadoAcessorio.espacos : espacos,
        categoria: derivadoAcessorio ? derivadoAcessorio.categoria : formulario.categoria,
        observacao: formulario.observacao,
        tipoItem: formulario.tipoItem,
        ...(tipoAcessorio
          ? {
              acessorio: {
                tipo: tipoAcessorio,
                ...(formulario.acessorio.pericia
                  ? { pericia: formulario.acessorio.pericia }
                  : {}),
                ...(modificacoesAcessorio.length > 0
                  ? {
                      modificacoes: modificacoesAcessorio.map((modificacao) => ({
                        tipo: modificacao.tipo,
                        ...(modificacao.pericia ? { pericia: modificacao.pericia } : {}),
                      })),
                    }
                  : {}),
              },
            }
          : {}),
        // Itens com capacidade extra (mochila militar) mantêm o valor ao editar.
        ...(formulario.elemento ? { elemento: formulario.elemento } : {}),
        ...(item?.capacidadeExtra ? { capacidadeExtra: item.capacidadeExtra } : {}),
        // Uso e munição salvos antes continuam valendo ao editar o item.
        ...(item?.uso ? { uso: item.uso } : {}),
      };
      onSalvar({ item: salvo, ataque: null });
      return;
    }

    if (erroDano) {
      setErro(`Dano inválido: ${erroDano}`);
      return;
    }

    if (erroDanoDuasMaos) {
      setErro(`Dano com duas mãos inválido: ${erroDanoDuasMaos}`);
      return;
    }

    const dados: Omit<DadosArma, "ataqueId"> = {
      proficiencia: arma.proficiencia,
      tipoAtaque: arma.tipoAtaque,
      ...(arma.tipoAtaque === "distancia" && arma.subtipoDistancia
        ? { subtipoDistancia: arma.subtipoDistancia }
        : {}),
      empunhadura: arma.empunhadura,
      dano: arma.dano.trim(),
      ...(arma.danoDuasMaos && arma.danoDuasMaos.trim().length > 0
        ? { danoDuasMaos: arma.danoDuasMaos.trim() }
        : {}),
      margemCritico: arma.margemCritico,
      multiplicadorCritico: arma.multiplicadorCritico,
      ...(arma.alcance && arma.alcance.trim().length > 0 ? { alcance: arma.alcance.trim() } : {}),
      ...(arma.tipoDano && arma.tipoDano.trim().length > 0 ? { tipoDano: arma.tipoDano.trim() } : {}),
      // A marca de arma favorita não está neste formulário: ela vem da
      // mochila (estrela do card) e é preservada ao editar o item.
      ...(item?.arma?.favorita ? { favorita: true } : {}),
      ...(armaDerivada.modificacoes.length > 0
        ? { modificacoes: [...armaDerivada.modificacoes] }
        : {}),
    };

    const convertido = converterArmaParaItemEAtaque(
      {
        ...(item ? { id: item.id } : {}),
        ...(item?.arma?.ataqueId ? { idAtaque: item.arma.ataqueId } : {}),
        nome,
        categoria: formulario.categoria,
        espacos,
        observacao: formulario.observacao,
        // A marca de empunhado/vestido do card não se perde ao editar a arma.
        ...(item?.uso ? { uso: item.uso } : {}),
        arma: dados,
      },
      { incluirEmCombate: formulario.incluirEmCombate }
    );

    onSalvar(convertido);
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-3 print:hidden">
      <div
        aria-hidden="true"
        onClick={fechar}
        className="absolute inset-0 bg-black/80 print:hidden"
      />

      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        tabIndex={-1}
        className={cn(
          "modal-entrada relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden",
          "rounded-t-2xl border border-border bg-popover text-foreground shadow-2xl shadow-black/80",
          "sm:rounded-xl motion-reduce:animate-none",
          "focus-visible:outline-none"
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 id={`${idBase}-titulo`} className="text-sm font-semibold text-foreground">
              {item ? "Editar item" : "Novo item"}
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Escolha o tipo e preencha o que a ficha precisa saber.
            </p>
          </div>
          <Botao
            variante="fantasma"
            tamanho="sm"
            onClick={fechar}
            aria-label="Fechar criação de item"
            className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Botao>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3 sm:px-5">
          {descricaoOficial ? (
            <p className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Descrição oficial. </span>
              {descricaoOficial}
            </p>
          ) : null}

          <fieldset className="space-y-2">
            <legend className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Tipo de item
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TIPOS_ITEM.map((tipo) => {
                const Icone = ICONES_TIPO[tipo];
                const ativo = formulario.tipoItem === tipo;
                return (
                  <button
                    key={tipo}
                    type="button"
                    aria-pressed={ativo}
                    disabled={somenteLeitura}
                    onClick={() =>
                      alterar({
                        tipoItem: tipo,
                        incluirEmCombate: tipo === "arma" ? formulario.incluirEmCombate : false,
                      })
                    }
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "disabled:cursor-not-allowed disabled:opacity-60",
                      ativo
                        ? "border-accent/70 bg-accent/15 text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icone aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="min-w-0 truncate">{ROTULOS_CURTOS_TIPO[tipo]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CampoTexto
              id={`${idBase}-nome`}
              rotulo="Nome"
              obrigatorio
              placeholder={ehArma ? "Ex.: arma da mochila" : "Texto livre"}
              value={formulario.nome}
              disabled={somenteLeitura}
              onChange={(evento) => alterar({ nome: evento.target.value })}
              autoComplete="off"
              {...{ [ATRIBUTO_FOCO_INICIAL]: "" }}
            />
            {ehProtecao ? null : (
              <>
                <SelectCampo
                  id={`${idBase}-categoria`}
                  rotulo="Categoria"
                  value={formulario.categoria}
                  disabled={somenteLeitura}
                  onChange={(evento) => alterar({ categoria: evento.target.value })}
                  opcoes={[
                    { valor: "", rotulo: "Sem categoria" },
                    ...categorias.map((categoria) => ({ valor: categoria, rotulo: categoria })),
                  ]}
                />
                <CampoEspacos
                  id={`${idBase}-espacos`}
                  valor={converterDecimal(formulario.espacos) ?? 0}
                  desabilitado={somenteLeitura}
                  erro={converterDecimal(formulario.espacos) === null ? "Informe 0 ou mais." : null}
                  onValor={(valor) => alterar({ espacos: String(valor) })}
                />
              </>
            )}
            <div className="sm:col-span-2">
              <AreaTexto
                id={`${idBase}-observacao`}
                rotulo="Descrição / Observação"
                linhas={3}
                placeholder="Anotações suas sobre o item"
                value={formulario.observacao}
                disabled={somenteLeitura}
                onChange={(evento) => alterar({ observacao: evento.target.value })}
              />
            </div>
          </div>

          {ehProtecao && protecaoDerivada ? (
            <section aria-label="Características da proteção" className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Proteção
              </h3>

              <SelectCampo
                id={`${idBase}-tipo-protecao`}
                rotulo="Tipo de proteção"
                value={formulario.protecao.tipo}
                disabled={somenteLeitura}
                onChange={(evento) => trocarTipoProtecao(evento.target.value as TipoProtecao)}
                opcoes={TIPOS_PROTECAO.map((tipo) => ({
                  valor: tipo,
                  rotulo: ROTULOS_TIPO_PROTECAO[tipo],
                }))}
              />

              <p className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Ficha da proteção. </span>
                <span className="tabular-nums">{resumoProtecao(protecaoDerivada)}</span>
                {protecaoDerivada.rd > 0
                  ? ` · resistência a ${protecaoDerivada.tiposResistencia.join(", ")}`
                  : ""}
                {protecaoDerivada.penalidadeCarga !== 0
                  ? ` · ${protecaoDerivada.penalidadeCarga} em perícias que sofrem penalidade de carga`
                  : ""}
              </p>

              <fieldset className="space-y-2">
                <legend className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Modificações
                </legend>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {TEXTO_CATEGORIA_MODIFICACAO}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MODIFICACOES_PROTECAO.map((modificacao) => {
                    const ativa = formulario.protecao.modificacoes.includes(modificacao.id);
                    const permitida =
                      ativa ||
                      podeAplicarModificacao(
                        formulario.protecao.tipo,
                        formulario.protecao.modificacoes,
                        modificacao.id
                      );
                    return (
                      <button
                        key={modificacao.id}
                        type="button"
                        aria-pressed={ativa}
                        disabled={somenteLeitura || !permitida}
                        title={`${modificacao.resumo} ${modificacao.descricao}`}
                        onClick={() =>
                          alterarProtecao({
                            modificacoes: alternarModificacao(
                              formulario.protecao.tipo,
                              formulario.protecao.modificacoes,
                              modificacao.id
                            ),
                          })
                        }
                        className={cn(
                          "min-h-11 rounded-lg border px-2.5 text-[11px] font-medium sm:min-h-9",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          "disabled:cursor-not-allowed disabled:opacity-40",
                          ativa
                            ? "border-accent/70 bg-accent/15 text-foreground"
                            : "border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {modificacao.nome}
                      </button>
                    );
                  })}
                </div>

                {protecaoDerivada.modificacoes.length > 0 ? (
                  <ul className="space-y-1">
                    {protecaoDerivada.modificacoes.map((id) => {
                      const modificacao = MODIFICACOES_PROTECAO.find((entrada) => entrada.id === id);
                      if (!modificacao) return null;
                      return (
                        <li key={id} className="text-[11px] leading-snug text-muted-foreground">
                          <span className="font-medium text-foreground">{modificacao.nome}.</span>{" "}
                          {modificacao.resumo}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                <p className="text-[11px] leading-snug text-muted-foreground">
                  Sem proficiência na proteção: {TEXTO_PENALIDADE_PROTECAO}.
                </p>
              </fieldset>
            </section>
          ) : null}

          {ehArma ? (
            <section aria-label="Características da arma" className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Classificação
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectCampo
                  id={`${idBase}-proficiencia`}
                  rotulo="Proficiência"
                  value={arma.proficiencia}
                  disabled={somenteLeitura}
                  onChange={(evento) =>
                    alterarArma({ proficiencia: evento.target.value as ProficienciaArma })
                  }
                  opcoes={PROFICIENCIAS_ARMA.map((valor) => ({
                    valor,
                    rotulo: ROTULOS_PROFICIENCIA_ARMA[valor],
                  }))}
                />
                <SelectCampo
                  id={`${idBase}-empunhadura`}
                  rotulo="Empunhadura"
                  value={arma.empunhadura}
                  disabled={somenteLeitura}
                  onChange={(evento) =>
                    alterarArma({ empunhadura: evento.target.value as EmpunhaduraArma })
                  }
                  opcoes={EMPUNHADURAS_ARMA.map((valor) => ({
                    valor,
                    rotulo: ROTULOS_EMPUNHADURA[valor],
                  }))}
                />
                <SelectCampo
                  id={`${idBase}-tipo-ataque`}
                  rotulo="Tipo de ataque"
                  value={arma.tipoAtaque}
                  disabled={somenteLeitura}
                  onChange={(evento) => {
                    const tipo = evento.target.value as TipoAtaqueArma;
                    alterarArma({
                      tipoAtaque: tipo,
                      ...(tipo === "distancia"
                        ? { subtipoDistancia: arma.subtipoDistancia ?? "disparo" }
                        : { subtipoDistancia: undefined }),
                    });
                  }}
                  opcoes={(["corpo_a_corpo", "distancia"] as TipoAtaqueArma[]).map((valor) => ({
                    valor,
                    rotulo: ROTULOS_TIPO_ATAQUE[valor],
                  }))}
                />
                {arma.tipoAtaque === "distancia" ? (
                  <SelectCampo
                    id={`${idBase}-subtipo`}
                    rotulo="Subtipo à distância"
                    value={arma.subtipoDistancia ?? "disparo"}
                    disabled={somenteLeitura}
                    onChange={(evento) =>
                      alterarArma({ subtipoDistancia: evento.target.value as SubtipoDistanciaArma })
                    }
                    opcoes={SUBTIPOS_DISTANCIA.map((valor) => ({
                      valor,
                      rotulo: ROTULOS_SUBTIPO_DISTANCIA[valor],
                    }))}
                  />
                ) : null}
              </div>

              {semProficiencia ? (
                <p className="flex items-start gap-1.5 rounded-lg border border-estado-sobrecarga/40 bg-estado-sobrecarga/10 px-2.5 py-2 text-[11px] leading-snug text-estado-sobrecarga">
                  <TriangleAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Sem proficiência nesta categoria: −2d20 nos testes de ataque. A ficha não
                    bloqueia — é só um lembrete.
                  </span>
                </p>
              ) : null}

              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Características de combate
              </h3>

              <div className="sm:col-span-2">
                <CampoTexto
                  id={`${idBase}-dano`}
                  rotulo="Dano"
                  obrigatorio
                  placeholder="1d8+3"
                  value={arma.dano}
                  disabled={somenteLeitura}
                  erro={erroDano}
                  dica={erroDano ? undefined : 'Aceita termos como "2d6+4" ou "3d6+1d4+2".'}
                  onChange={(evento) => alterarArma({ dano: evento.target.value })}
                />
              </div>
              {arma.empunhadura === "duas_maos" ? null : (
                <div className="sm:col-span-2">
                  <CampoTexto
                    id={`${idBase}-dano-duas-maos`}
                    rotulo="Dano com duas mãos (opcional)"
                    placeholder="1d10"
                    value={arma.danoDuasMaos ?? ""}
                    disabled={somenteLeitura}
                    erro={erroDanoDuasMaos}
                    dica={
                      erroDanoDuasMaos
                        ? undefined
                        : "Preencha quando a arma rende mais empunhada com as duas mãos."
                    }
                    onChange={(evento) => alterarArma({ danoDuasMaos: evento.target.value })}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2">
                <CampoInteiro
                  id={`${idBase}-margem`}
                  rotulo="Margem de crítico"
                  valor={arma.margemCritico}
                  minimo={1}
                  maximo={20}
                  dica="20 = só no 20 natural · 19 = 19–20 · 18 = 18–20"
                  desabilitado={somenteLeitura}
                  onValor={(valor) => alterarArma({ margemCritico: valor })}
                />
                <CampoInteiro
                  id={`${idBase}-multiplicador`}
                  rotulo="Multiplicador"
                  valor={arma.multiplicadorCritico}
                  minimo={2}
                  maximo={10}
                  atalhos={[2, 3, 4]}
                  desabilitado={somenteLeitura}
                  onValor={(valor) => alterarArma({ multiplicadorCritico: valor })}
                />
                <CampoTexto
                  id={`${idBase}-alcance`}
                  rotulo="Alcance (opcional)"
                  placeholder="Corpo a corpo, curto…"
                  value={arma.alcance ?? ""}
                  disabled={somenteLeitura}
                  onChange={(evento) => alterarArma({ alcance: evento.target.value })}
                />
                <CampoTexto
                  id={`${idBase}-tipo-dano`}
                  rotulo="Tipo de dano (opcional)"
                  placeholder="Corte, perfuração, impacto…"
                  value={arma.tipoDano ?? ""}
                  disabled={somenteLeitura}
                  onChange={(evento) => alterarArma({ tipoDano: evento.target.value })}
                />
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-background/60 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Prévia de regras
                </p>
                <p className="text-xs text-foreground">
                  Crítico{" "}
                  <span className="font-mono tabular-nums">
                    {formatarCriticoArma(arma.margemCritico, arma.multiplicadorCritico)}
                  </span>
                  {exemploCritico ? (
                    <>
                      {" · "}
                      <span className="font-mono text-[11px]">{arma.dano}</span>
                      {" → "}
                      <span className="font-mono text-[11px] text-accent">{exemploCritico}</span>
                      {" no crítico (só os dados multiplicam)"}
                    </>
                  ) : (
                    <span className="text-muted-foreground">
                      {" "}
                      · informe um dano válido para ver o exemplo
                    </span>
                  )}
                </p>
                {exemploCriticoDuasMaos ? (
                  <p className="text-[11px] text-muted-foreground">
                    Com duas mãos:{" "}
                    <span className="font-mono text-[11px] text-foreground">
                      {arma.danoDuasMaos}
                    </span>
                    {" → "}
                    <span className="font-mono text-[11px] text-accent">{exemploCriticoDuasMaos}</span>
                    {" no crítico"}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-1.5">
                  {obterTagsRegrasArma(arma).map((tag) => (
                    <Badge key={tag} variante="neutro" className="whitespace-nowrap">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>

              <section aria-label="Modificações da arma" className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Modificações (tabela 3.5)
                  </h3>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    Cat. {categoriaFinalArma} · {espacosFinalArma.toString().replace(".", ",")} esp.
                  </span>
                </div>

                {municaoDaArmaAtual ? (
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    <span className="font-medium text-foreground">Munição:</span>{" "}
                    {ROTULOS_MUNICAO[municaoDaArmaAtual]}.
                    {armaDerivada.modificacoes.includes("calibre-grosso") &&
                    municaoDaArmaAtual !== "balas-longas" ? (
                      <span className="mt-1 block text-estado-alerta">
                        Calibre Grosso só rende o dado extra com munição de calibre grosso (Balas
                        longas).
                      </span>
                    ) : null}
                  </p>
                ) : null}

                {categoriasDaArma.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                    A tabela 3.5 não traz modificações para este tipo de arma. Escolha corpo a
                    corpo, disparo, arremesso ou fogo.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {categoriasDaArma.map((modificacao) => {
                      const ativa = armaDerivada.modificacoes.includes(modificacao.id);
                      const descrita = modificacaoDescrita === modificacao.id;
                      return (
                        <span
                          key={modificacao.id}
                          className="inline-flex min-h-9 items-stretch rounded-md border border-border"
                        >
                          <button
                            type="button"
                            aria-pressed={ativa}
                            disabled={somenteLeitura}
                            onClick={() =>
                              alterarArma({
                                modificacoes: alternarModificacaoArma(
                                  arma,
                                  armaDerivada.modificacoes,
                                  modificacao.id
                                ),
                              })
                            }
                            title={`${modificacao.resumo} ${modificacao.descricao}`}
                            className={cn(
                              "rounded-l-md border-0 px-2.5 py-1 text-[11px] font-medium",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                              "disabled:cursor-not-allowed disabled:opacity-60",
                              ativa
                                ? "bg-accent/15 text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {modificacao.nome}
                          </button>
                          <button
                            type="button"
                            aria-expanded={descrita}
                            aria-controls={`${idBase}-descricao-${modificacao.id}`}
                            aria-label={
                              descrita
                                ? `Ocultar descrição de ${modificacao.nome}`
                                : `Ver descrição de ${modificacao.nome}`
                            }
                            title={descrita ? "Ocultar descrição" : "Ver descrição"}
                            onClick={() =>
                              setModificacaoDescrita(descrita ? null : modificacao.id)
                            }
                            className={cn(
                              "inline-flex w-8 items-center justify-center rounded-r-md border-0 border-l border-border/70",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                              descrita
                                ? "bg-accent/15 text-accent"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Info aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {dadosDaModificacaoDescrita ? (
                  <div
                    id={`${idBase}-descricao-${dadosDaModificacaoDescrita.id}`}
                    role="region"
                    aria-label={`Descrição de ${dadosDaModificacaoDescrita.nome}`}
                    className="rounded-lg border border-accent/40 bg-accent/5 px-3 py-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-foreground">
                          {dadosDaModificacaoDescrita.nome}
                        </p>
                        <p className="text-[11px] leading-snug text-muted-foreground">
                          {dadosDaModificacaoDescrita.resumo}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setModificacaoDescrita(null)}
                        aria-label="Fechar descrição"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                      {dadosDaModificacaoDescrita.descricao}
                    </p>
                    <p className="mt-1 text-[10px] leading-snug text-muted-foreground/80">
                      Cada modificação sobe I na categoria; a mesma não se acumula.
                    </p>
                  </div>
                ) : null}

                {armaDerivada.modificacoes.length > 0 ? (
                  <div className="space-y-1 rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                    {armaDerivada.modificacoes.map((id: ModificacaoArmaId) => {
                      const modificacao = modificacaoArma(id);
                      if (!modificacao) return null;
                      return (
                        <p key={id} className="text-[11px] leading-snug text-muted-foreground">
                          <span className="font-medium text-foreground">{modificacao.nome}.</span>{" "}
                          {modificacao.resumo}
                        </p>
                      );
                    })}
                    <p className="text-[10px] leading-snug text-muted-foreground/80">
                      Cada modificação sobe I na categoria e iguais não se acumulam. Na ficha: dano{" "}
                      <span className="font-mono">{danoComModificacoes(arma.dano, armaDerivada)}</span>
                      {" · crítico "}
                      <span className="font-mono">
                        {formatarCriticoArma(
                          margemComModificacoes(arma.margemCritico, armaDerivada),
                          multiplicadorComModificacoes(
                            arma.multiplicadorCritico,
                            armaDerivada
                          )
                        )}
                      </span>
                      {alcanceComModificacoes(arma.alcance, armaDerivada)
                        ? ` · alcance ${alcanceComModificacoes(arma.alcance, armaDerivada)}`
                        : ""}
                      .
                    </p>
                  </div>
                ) : null}
              </section>

              <label className="flex min-h-11 items-start gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={formulario.incluirEmCombate}
                  disabled={somenteLeitura}
                  onChange={(evento) => alterar({ incluirEmCombate: evento.target.checked })}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                />
                <span className="min-w-0">
                  {item?.arma?.ataqueId
                    ? "Atualizar ataque vinculado em Combate"
                    : "Adicionar também como ataque em Combate"}
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    Cria o card de ataque com dano, margem e multiplicador desta arma — dá para
                    rolar o dano direto na aba Combate.
                  </span>
                </span>
              </label>
            </section>
          ) : ehMunicao ? (
            <section aria-label="Munição" className="space-y-3">
              <SelectCampo
                id={`${idBase}-tipo-municao`}
                rotulo="Tipo de munição"
                value={formulario.municao.tipo}
                disabled={somenteLeitura}
                onChange={(evento) => trocarTipoMunicao(evento.target.value as TipoMunicao | "")}
                opcoes={[
                  { valor: "", rotulo: "Outra / não listada" },
                  ...TIPOS_MUNICAO.map((tipo) => ({ valor: tipo, rotulo: ROTULOS_MUNICAO[tipo] })),
                ]}
              />

              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Modificações (tabela 3.5)
                  </h3>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    Cat. {categoriaFinalMunicao}
                  </span>
                </div>

                {opcoesMunicao.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                    Dum Dum e Explosiva só podem ser aplicadas em balas curtas e longas. Escolha um
                    desses tipos para liberar as modificações.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {opcoesMunicao.map((id) => {
                      const modificacao = modificacaoArma(id);
                      if (!modificacao) return null;
                      const ativa = municaoDerivada.modificacoes.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={ativa}
                          disabled={somenteLeitura}
                          onClick={() =>
                            setFormulario((atual) => ({
                              ...atual,
                              municao: {
                                ...atual.municao,
                                modificacoes: alternarModificacaoMunicao(
                                  tipoDaMunicao,
                                  atual.municao.modificacoes,
                                  id
                                ),
                              },
                            }))
                          }
                          title={`${modificacao.resumo} ${modificacao.descricao}`}
                          className={cn(
                            "min-h-9 rounded-md border px-2.5 py-1 text-[11px] font-medium",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            "disabled:cursor-not-allowed disabled:opacity-60",
                            ativa
                              ? "border-accent/70 bg-accent/15 text-foreground"
                              : "border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {modificacao.nome}
                        </button>
                      );
                    })}
                  </div>
                )}

                {municaoDerivada.modificacoes.length > 0 ? (
                  <div className="space-y-1 rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                    {municaoDerivada.modificacoes.map((id) => {
                      const modificacao = modificacaoArma(id);
                      if (!modificacao) return null;
                      return (
                        <p key={id} className="text-[11px] leading-snug text-muted-foreground">
                          <span className="font-medium text-foreground">{modificacao.nome}.</span>{" "}
                          {modificacao.resumo}
                        </p>
                      );
                    })}
                    <p className="text-[10px] leading-snug text-muted-foreground/80">
                      Cada modificação sobe I na categoria. O efeito vale quando a munição é usada
                      numa arma compatível.
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          ) : (
            <>
              {formulario.tipoItem === "paranormal" || itemPedeElemento(formulario.nome) ? (
                <section aria-label="Elemento" className="space-y-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Elemento (tabela 3.10)
                  </h3>
                  <SelectCampo
                    id={`${idBase}-elemento`}
                    rotulo="Elemento do Outro Lado"
                    value={formulario.elemento}
                    disabled={somenteLeitura}
                    onChange={(evento) =>
                      setFormulario((atual) => ({
                        ...atual,
                        elemento: evento.target.value as Elemento | "",
                      }))
                    }
                    opcoes={[
                      { valor: "", rotulo: "Não definido" },
                      ...elementosDoItem(formulario.nome).map((elemento) => ({
                        valor: elemento,
                        rotulo: ROTULOS_ELEMENTO[elemento],
                      })),
                    ]}
                  />
                  {formulario.elemento && itemPedeElemento(formulario.nome) ? (
                    <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                      O item aparece como{" "}
                      <span className="font-medium text-foreground">
                        {nomeComElemento(formulario.nome, formulario.elemento)}
                      </span>
                      .
                    </p>
                  ) : null}
                </section>
              ) : null}

              <section aria-label="Acessório" className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Acessório (tabela 3.8)
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectCampo
                    id={`${idBase}-acessorio`}
                    rotulo="Tipo de acessório"
                    value={formulario.acessorio.tipo}
                    disabled={somenteLeitura}
                    onChange={(evento) =>
                      setFormulario((atual) => {
                        const tipo = evento.target.value as TipoAcessorio | "";
                        // Utensílio/vestimenta não valem em Luta nem Pontaria:
                        // trocar o tipo não pode deixar uma perícia impossível.
                        const pericia = atual.acessorio.pericia;
                        const periciaValida =
                          tipo !== "" && pericia !== "" &&
                          periciasDoAcessorio(tipo).includes(pericia);
                        return {
                          ...atual,
                          acessorio: {
                            ...atual.acessorio,
                            tipo,
                            ...(pericia !== "" && !periciaValida ? { pericia: "" } : {}),
                          },
                        };
                      })
                    }
                    opcoes={[
                      { valor: "", rotulo: "Nenhum / item comum" },
                      ...TIPOS_ACESSORIO.map((tipo) => ({
                        valor: tipo,
                        rotulo: ROTULOS_ACESSORIO[tipo],
                      })),
                    ]}
                  />
                  <SelectCampo
                    id={`${idBase}-acessorio-pericia`}
                    rotulo="Perícia do acessório"
                    value={formulario.acessorio.pericia}
                    disabled={somenteLeitura || formulario.acessorio.tipo === ""}
                    onChange={(evento) =>
                      setFormulario((atual) => ({
                        ...atual,
                        acessorio: {
                          ...atual.acessorio,
                          pericia: evento.target.value as ChavePericia | "",
                        },
                      }))
                    }
                    opcoes={[
                      { valor: "", rotulo: "Escolha a perícia" },
                      ...PERICIAS.filter((pericia) =>
                        periciasAcessorio.includes(pericia.chave)
                      ).map((pericia) => ({
                        valor: pericia.chave,
                        rotulo: pericia.nome,
                      })),
                    ]}
                  />
                </div>
                {formulario.acessorio.tipo ? (
                  <>
                    <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                      {REGRAS_ACESSORIO[formulario.acessorio.tipo]}{" "}
                      {TEXTO_BONUS_NAO_CUMULATIVO}
                    </p>

                    <div className="space-y-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Modificações (tabela 3.9)
                        </h4>
                        <span className="text-[11px] tabular-nums text-muted-foreground">
                          {derivadoAcessorio
                            ? `Cat. ${derivadoAcessorio.categoria} · ${derivadoAcessorio.espacos} esp.`
                            : ""}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {modificacoesDoAcessorio(formulario.acessorio.tipo).map((modificacao) => {
                          const pode =
                            podeAplicarModificacaoAcessorio(
                              {
                                tipo: formulario.acessorio.tipo || "utensilio",
                                modificacoes: modificacoesAcessorio.map((aplicada) => ({
                                  tipo: aplicada.tipo as ModificacaoAcessorioId,
                                  ...(aplicada.pericia ? { pericia: aplicada.pericia } : {}),
                                })),
                              },
                              modificacao.id,
                              modificacao.id === "aprimorado" ? alvoAprimoradoLivre : undefined
                            ) &&
                            (modificacao.id !== "aprimorado" || alvoAprimoradoLivre !== undefined);
                          return (
                            <button
                              key={modificacao.id}
                              type="button"
                              disabled={somenteLeitura || !pode}
                              title={modificacao.descricao}
                              onClick={() =>
                                setFormulario((atual) => ({
                                  ...atual,
                                  acessorio: {
                                    ...atual.acessorio,
                                    modificacoes: [
                                      ...atual.acessorio.modificacoes,
                                      {
                                        tipo: modificacao.id,
                                        pericia:
                                          modificacao.id === "aprimorado"
                                            ? alvoAprimoradoLivre ?? ""
                                            : "",
                                      },
                                    ],
                                  },
                                }))
                              }
                              className={cn(
                                "min-h-9 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                "hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                              )}
                            >
                              + {modificacao.nome}
                            </button>
                          );
                        })}
                      </div>

                      {formulario.acessorio.modificacoes.length > 0 ? (
                        <ul className="space-y-1.5">
                          {formulario.acessorio.modificacoes.map((aplicada, indice) => {
                            const dados = MODIFICACOES_ACESSORIO.find(
                              (modificacao) => modificacao.id === aplicada.tipo
                            );
                            if (!dados) return null;
                            return (
                              <li key={`${aplicada.tipo}-${indice}`} className="flex flex-wrap items-center gap-1.5">
                                <span className="min-w-0 flex-1 text-[11px] font-medium text-foreground">
                                  {rotuloModificacaoAplicada({
                                    tipo: dados.id,
                                    ...(aplicada.pericia ? { pericia: aplicada.pericia } : {}),
                                  })}
                                </span>
                                {dados.pedePericia ? (
                                  <select
                                    aria-label={`Perícia de ${dados.nome}`}
                                    value={aplicada.pericia}
                                    disabled={somenteLeitura}
                                    onChange={(evento) =>
                                      setFormulario((atual) => ({
                                        ...atual,
                                        acessorio: {
                                          ...atual.acessorio,
                                          modificacoes: atual.acessorio.modificacoes.map(
                                            (outra, outroIndice) =>
                                              outroIndice === indice
                                                ? {
                                                    ...outra,
                                                    pericia: evento.target.value as ChavePericia | "",
                                                  }
                                                : outra
                                          ),
                                        },
                                      }))
                                    }
                                    className="h-8 rounded-md border border-border bg-background px-2 text-[11px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    <option value="">Escolha a perícia</option>
                                    {PERICIAS.filter((pericia) =>
                                      periciasAcessorio.includes(pericia.chave)
                                    ).map((pericia) => (
                                      <option key={pericia.chave} value={pericia.chave}>
                                        {pericia.nome}
                                      </option>
                                    ))}
                                  </select>
                                ) : null}
                                <button
                                  type="button"
                                  disabled={somenteLeitura}
                                  aria-label={`Remover ${dados.nome}`}
                                  onClick={() =>
                                    setFormulario((atual) => ({
                                      ...atual,
                                      acessorio: {
                                        ...atual.acessorio,
                                        modificacoes: atual.acessorio.modificacoes.filter(
                                          (_outra, outroIndice) => outroIndice !== indice
                                        ),
                                      },
                                    }))
                                  }
                                  className="text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-40"
                                >
                                  Remover
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}

                      {derivadoAcessorio?.resumo ? (
                        <p className="text-[11px] leading-snug text-muted-foreground">
                          {derivadoAcessorio.resumo}
                        </p>
                      ) : null}
                      <p className="text-[10px] leading-snug text-muted-foreground/80">
                        Cada modificação sobe I na categoria; a mesma não se repete, exceto
                        Aprimorado quando há Função Adicional.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                    Kit, utensílio e vestimenta da tabela 3.8 dão bônus ou impõem penalidade
                    em uma perícia. Sem escolha, é um item comum.
                  </p>
                )}
              </section>

              <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                Especificações adicionais deste tipo poderão ser adicionadas nas próximas
                atualizações.
              </p>
            </>
          )}

          {erro ? (
            <AvisoEstado variante="erro" titulo="Verifique os dados">
              {erro}
            </AvisoEstado>
          ) : null}
        </div>

        <footer className="flex flex-col gap-2 border-t border-border px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span className="order-2 text-[10px] uppercase tracking-wide text-muted-foreground sm:order-1">
            {somenteLeitura ? "Somente leitura" : `Tipo: ${ROTULOS_TIPO_ITEM[formulario.tipoItem]}`}
          </span>
          <div className="order-1 flex gap-2 sm:order-2">
            <Botao
              variante="contorno"
              tamanho="sm"
              onClick={fechar}
              className="min-h-11 flex-1 sm:min-h-9 sm:flex-none"
            >
              {somenteLeitura ? "Fechar" : "Cancelar"}
            </Botao>
            {somenteLeitura ? null : (
              <Botao
                tamanho="sm"
                onClick={salvar}
                className="min-h-11 flex-1 sm:min-h-9 sm:flex-none"
              >
                {item ? "Salvar alterações" : "Adicionar à mochila"}
              </Botao>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
