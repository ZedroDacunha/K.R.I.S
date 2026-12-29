/**
 * Estado compartilhado do Wizard de criação de agente (Parte 2B).
 *
 * Aqui ficam apenas tipos, valores iniciais e funções **puras** de apoio:
 * nenhuma fórmula de regra é escrita neste arquivo — tudo vem de
 * `src/lib/regras/` (`calcularPericiasIniciais`, `calcularProgressao`,
 * `calcularVitaisMaximos`, `calcularCargaMaxima`…).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { VALOR_INICIAL_ATRIBUTO } from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { CLASSES_POR_CHAVE, DESLOCAMENTO_PADRAO } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { PASSOS_NEX } from "@/lib/dados/nex";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import type { ChavePericia } from "@/lib/dados/pericias";
import { criarInstanteAgora, gerarIdentificadorUnico } from "@/lib/db/fichas";
import { calcularPericiasIniciais } from "@/lib/regras/classes";
import { sincronizarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import { sincronizarHabilidadesDaTrilha } from "@/lib/regras/trilhas";
import {
  bonusLimitePePorTurnoOrigem,
  buscarOrigemPorId,
  criarHabilidadeOrigem,
  habilidadesComOrigem,
  ID_ORIGEM_PERSONALIZADA,
} from "@/lib/regras/origens";
import type { DefinicaoOrigem } from "@/lib/regras/origens";
import { calcularProgressao } from "@/lib/regras/progressao";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
import { validarAvatarUrl } from "@/lib/utils/avatar";
import { EDICAO_PADRAO_ID, VERSAO_SCHEMA_ATUAL } from "@/schemas/ficha";
import type { Ficha, PericiaFicha } from "@/schemas/ficha";

// ---------------------------------------------------------------------------
// Constantes de apoio
// ---------------------------------------------------------------------------

/** NEX inicial de um agente recém-criado (RULES_SPEC §5). */
export const NEX_INICIAL = 5;

/** Patente inicial sugerida (campo livre, sem bloqueio automático). */
export const PATENTE_PADRAO = "Recruta";

/** Quantidade de perícias concedidas pela Origem. */
export const PERICIAS_DA_ORIGEM = 2;

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

/** Habilidade/poder da Origem, opcionalmente registrado na criação. */
export interface HabilidadeRascunho {
  nome: string;
  descricao: string;
  custo: string;
}

/**
 * Rascunho de ficha mantido durante as 4 etapas do Wizard.
 * Ainda não é uma `Ficha` válida: `montarFicha` converte e o motor recalcula.
 */
export interface RascunhoAgente {
  // Etapa 1 — Atributos
  atributos: Record<ChaveAtributo, number>;

  // Etapa 2 — Origem
  /** Nome exibido da Origem (livre, inclusive para homebrew). */
  origem: string;
  /**
   * Id da Origem no catálogo `op-1e` (`src/lib/regras/origens.ts`),
   * `"personalizada"` para homebrew ou `""` enquanto nada foi escolhido.
   */
  origemId: string;
  referenciaPaginaOrigem: string;
  habilidadeOrigem: HabilidadeRascunho;
  periciasOrigem: ChavePericia[];

  // Etapa 3 — Classe, NEX, Transcender e perícias
  classe: ChaveClasse;
  nex: number;
  /** Trilha de autoria própria (texto livre). */
  subclasse: string;
  /** Slug da trilha oficial escolhida (vazio = sem trilha). */
  trilhaId: string;
  niveisTranscender: number[];
  /** Uma escolha por grupo de escolha única da classe (ex.: luta OU pontaria). */
  escolhasGrupo: Array<ChavePericia | null>;
  /** Escolhas livres da classe (quantidade vem de `calcularPericiasIniciais`). */
  periciasClasse: ChavePericia[];

  // Etapa 4 — Identidade e revisão
  nome: string;
  jogador: string;
  patente: string;
  prestigio: number;
  notas: string;
  avatarUrl: string;
}

/** Props comuns às etapas do Wizard. */
export interface PropsEtapaWizard {
  rascunho: RascunhoAgente;
  /** Aplica um patch parcial no rascunho (o orquestrador guarda o estado). */
  atualizar: (parcial: Partial<RascunhoAgente>) => void;
}

/** Resultado simples de validação de uma etapa (mensagens em PT-BR). */
export interface ValidacaoEtapa {
  valido: boolean;
  erros: string[];
}

// ---------------------------------------------------------------------------
// Estado inicial
// ---------------------------------------------------------------------------

/** Rascunho inicial: todos os atributos em 1 (soma 5, reserva de 4 pontos). */
export function criarRascunhoInicial(): RascunhoAgente {
  return {
    atributos: {
      agi: VALOR_INICIAL_ATRIBUTO,
      for: VALOR_INICIAL_ATRIBUTO,
      int: VALOR_INICIAL_ATRIBUTO,
      pre: VALOR_INICIAL_ATRIBUTO,
      vig: VALOR_INICIAL_ATRIBUTO,
    },
    origem: "",
    origemId: "",
    referenciaPaginaOrigem: "",
    habilidadeOrigem: { nome: "", descricao: "", custo: "" },
    periciasOrigem: [],
    classe: "combatente",
    nex: NEX_INICIAL,
    subclasse: "",
    trilhaId: "",
    niveisTranscender: [],
    escolhasGrupo: [null, null],
    periciasClasse: [],
    nome: "",
    jogador: "",
    patente: PATENTE_PADRAO,
    prestigio: 0,
    notas: "",
    avatarUrl: "",
  };
}

// ---------------------------------------------------------------------------
// Derivações puras a partir do rascunho
// ---------------------------------------------------------------------------

/** Perícias iniciais da classe para a distribuição de atributos atual. */
export function obterPericiasIniciais(rascunho: RascunhoAgente) {
  return calcularPericiasIniciais(rascunho.classe, rascunho.atributos.int);
}

/**
 * Origem pronta atualmente selecionada.
 *
 * `null` quando o rascunho está vazio, em `"personalizada"` ou com um slug
 * desconhecido — nesses casos nenhum bônus automático é aplicado.
 */
export function origemProntaDoRascunho(rascunho: RascunhoAgente): DefinicaoOrigem | null {
  return buscarOrigemPorId(rascunho.origemId);
}

/**
 * Perícias que a Origem concede de fato.
 *
 * Quando o catálogo define as 2 perícias, elas vencem o estado local (evita
 * rascunho inconsistente se a origem mudar); no Amnésico, que tem escolha
 * livre, vale o que o jogador marcou.
 */
export function periciasDaOrigemEfetivas(rascunho: RascunhoAgente): ChavePericia[] {
  const definicao = origemProntaDoRascunho(rascunho);
  if (definicao && definicao.pericias.length > 0) return [...definicao.pericias];
  return [...rascunho.periciasOrigem];
}

/** `"p. 16–18"` → `"16–18"` (o campo da ficha mostra só o número). */
export function paginaDaOrigem(referenciaPagina: string): string {
  return referenciaPagina.replace(/^p\.\s*/i, "").trim();
}

/**
 * Aplica uma Origem do catálogo ao rascunho: nome, página, poder e as 2
 * perícias treinadas. Função pura — o chamador grava o resultado.
 */
export function aplicarOrigemPronta(
  rascunho: RascunhoAgente,
  definicao: DefinicaoOrigem
): RascunhoAgente {
  const custo = definicao.poder.custoPe;
  return {
    ...rascunho,
    origemId: definicao.id,
    origem: definicao.nome,
    referenciaPaginaOrigem: paginaDaOrigem(definicao.referenciaPagina),
    habilidadeOrigem: {
      nome: definicao.poder.nome,
      descricao: definicao.poder.descricaoCurta,
      custo: typeof custo === "number" && custo > 0 ? String(custo) : "",
    },
    periciasOrigem: [...definicao.pericias],
  };
}

/**
 * Volta para a Origem personalizada (homebrew), limpando o que veio do
 * catálogo — inclusive as perícias, que passam a ser escolha manual.
 */
export function aplicarOrigemPersonalizada(rascunho: RascunhoAgente): RascunhoAgente {
  return {
    ...rascunho,
    origemId: ID_ORIGEM_PERSONALIZADA,
    origem: "",
    referenciaPaginaOrigem: "",
    habilidadeOrigem: { nome: "", descricao: "", custo: "" },
    periciasOrigem: [],
  };
}

/** Perícias obrigatórias da classe (ex.: ocultismo e vontade do Ocultista). */
export function periciasObrigatoriasDaClasse(rascunho: RascunhoAgente): ChavePericia[] {
  return [...obterPericiasIniciais(rascunho).obrigatorias];
}

/** Grupos de escolha única da classe (ex.: `[[luta, pontaria], [fortitude, reflexos]]`). */
export function gruposDeEscolhaUnica(rascunho: RascunhoAgente): ChavePericia[][] {
  return obterPericiasIniciais(rascunho).gruposEscolhaUnica.map((grupo) => [...grupo]);
}

/**
 * Todas as perícias já ocupadas pelo rascunho, na ordem:
 * Origem → obrigatórias da classe → grupos → escolhas livres.
 * Perícias repetidas são descartadas (um slot por perícia).
 */
export function chavesPericiasEscolhidas(rascunho: RascunhoAgente): ChavePericia[] {
  const selecionadas: ChavePericia[] = [];
  const adicionar = (chave: ChavePericia | null | undefined) => {
    if (!chave) return;
    if (!selecionadas.includes(chave)) selecionadas.push(chave);
  };

  for (const chave of periciasDaOrigemEfetivas(rascunho)) adicionar(chave);
  for (const chave of periciasObrigatoriasDaClasse(rascunho)) adicionar(chave);
  for (const chave of rascunho.escolhasGrupo) adicionar(chave);
  for (const chave of rascunho.periciasClasse) adicionar(chave);

  return selecionadas;
}

/** Perícias indisponíveis para escolha livre (Origem, obrigatórias e grupos). */
export function periciasBloqueadasParaEscolhaLivre(rascunho: RascunhoAgente): ChavePericia[] {
  const bloqueadas: ChavePericia[] = [];
  const adicionar = (chave: ChavePericia | null | undefined) => {
    if (!chave) return;
    if (!bloqueadas.includes(chave)) bloqueadas.push(chave);
  };

  for (const chave of periciasDaOrigemEfetivas(rascunho)) adicionar(chave);
  for (const chave of periciasObrigatoriasDaClasse(rascunho)) adicionar(chave);
  for (const chave of rascunho.escolhasGrupo) adicionar(chave);

  return bloqueadas;
}

/**
 * Reconcilia o rascunho após qualquer alteração:
 * - alinha as escolhas de grupo com os grupos da classe atual;
 * - descarta escolhas livres repetidas ou além do permitido;
 * - remove níveis de Transcender acima do NEX atual.
 */
export function reconciliarRascunho(rascunho: RascunhoAgente): RascunhoAgente {
  const grupos = gruposDeEscolhaUnica(rascunho);
  const escolhasGrupo = grupos.map((grupo, indice) => {
    const atual = rascunho.escolhasGrupo[indice] ?? null;
    return atual !== null && grupo.includes(atual) ? atual : null;
  });

  const base: RascunhoAgente = {
    ...rascunho,
    escolhasGrupo,
    periciasOrigem: periciasDaOrigemEfetivas(rascunho),
  };
  const bloqueadas = periciasBloqueadasParaEscolhaLivre(base);
  const livres = base.periciasClasse.filter((chave) => !bloqueadas.includes(chave));
  const maximoLivres = obterPericiasIniciais(base).escolhasLivres;

  return {
    ...base,
    periciasClasse: livres.slice(0, Math.max(0, maximoLivres)),
    niveisTranscender: base.niveisTranscender
      .filter((nivel) => nivel <= base.nex)
      .sort((a, b) => a - b),
  };
}

/**
 * Monta o documento `Ficha` (formato 1.0.0, edição `op-1e`) a partir do
 * rascunho. Os vitais vêm de `calcularVitaisMaximos` e a progressão de
 * `calcularProgressao`; o orquestrador ainda aplica `recalcularFicha` e
 * `fichaSchema` antes de gravar.
 */
export function montarFicha(rascunho: RascunhoAgente): Ficha {
  const definicaoOrigem = origemProntaDoRascunho(rascunho);
  const pericias: Record<string, PericiaFicha> = {};
  for (const chave of chavesPericiasEscolhidas(rascunho)) {
    const definicao = PERICIAS_POR_CHAVE[chave];
    pericias[chave] = { grau: "treinado", atributo: definicao.atributoPadrao, bonus: 0 };
  }

  const progressao = calcularProgressao(rascunho.nex);
  const vitais = calcularVitaisMaximos({
    classe: rascunho.classe,
    atributos: rascunho.atributos,
    nex: rascunho.nex,
    niveisTranscender: rascunho.niveisTranscender,
    origemId: rascunho.origemId,
    trilhaId: rascunho.trilhaId,
  });

  const instante = criarInstanteAgora();
  const referenciaPagina = rascunho.referenciaPaginaOrigem.trim();

  // Habilidade da Origem: quando vem do catálogo, o id é determinístico
  // (`origem:<slug>`) e substitui qualquer versão anterior em vez de duplicar.
  const habilidadesManuais: Ficha["habilidades"] = [];
  const nomeHabilidade = rascunho.habilidadeOrigem.nome.trim();
  const custoTexto = rascunho.habilidadeOrigem.custo.trim();
  const custoInformado = custoTexto.length > 0 ? Number(custoTexto) : null;
  const custoValido =
    custoInformado !== null && Number.isFinite(custoInformado) && custoInformado >= 0
      ? Math.trunc(custoInformado)
      : null;

  // Origem pronta: a habilidade vem do catálogo (id `origem:<slug>`). O texto
  // digitado só entra como ajuste — nunca como segunda entrada.
  const ajustaPoderDoCatalogo =
    definicaoOrigem !== null && nomeHabilidade === definicaoOrigem.poder.nome;

  if (nomeHabilidade.length > 0 && !ajustaPoderDoCatalogo) {
    habilidadesManuais.push({
      id: gerarIdentificadorUnico(),
      nome: nomeHabilidade,
      descricao: rascunho.habilidadeOrigem.descricao,
      custo: custoValido,
      referenciaPagina: referenciaPagina.length > 0 ? referenciaPagina : null,
    });
  }

  // A classe escolhida já traz as habilidades dela (Combatente → Ataque
  // Especial; Especialista → Eclético + Perito; Ocultista → Escolhido pelo
  // Outro Lado). A sincronização é idempotente e não toca no poder da Origem.
  const trilhaId = rascunho.trilhaId.trim().length > 0 ? rascunho.trilhaId.trim() : null;

  const habilidades = sincronizarHabilidadesDaTrilha(
    sincronizarHabilidadesDeClasse(
      habilidadesComOrigem(
        habilidadesManuais,
        rascunho.origemId,
        ajustaPoderDoCatalogo
          ? { descricao: rascunho.habilidadeOrigem.descricao, custo: custoValido }
          : undefined
      ),
      rascunho.classe,
      rascunho.nex
    ),
    rascunho.classe,
    trilhaId,
    rascunho.nex
  );

  const prestigio =
    Number.isFinite(rascunho.prestigio) && rascunho.prestigio >= 0
      ? Math.trunc(rascunho.prestigio)
      : 0;

  return {
    versaoSchema: VERSAO_SCHEMA_ATUAL,
    edicaoId: EDICAO_PADRAO_ID,
    id: gerarIdentificadorUnico(),
    criadoEm: instante,
    atualizadoEm: instante,
    nome: rascunho.nome.trim().length > 0 ? rascunho.nome.trim() : "Agente sem nome",
    jogador: rascunho.jogador,
    classe: rascunho.classe,
    subclasse: rascunho.subclasse.trim().length > 0 ? rascunho.subclasse.trim() : null,
    trilhaId,
    origem: rascunho.origem,
    avatarUrl: rascunho.avatarUrl.trim().length > 0 ? rascunho.avatarUrl.trim() : null,
    patente: rascunho.patente.trim().length > 0 ? rascunho.patente.trim() : PATENTE_PADRAO,
    prestigio,
    deslocamento: DESLOCAMENTO_PADRAO.metros,
    referenciaPagina: referenciaPagina.length > 0 ? referenciaPagina : null,
    modificadores: { defesa: 0, dtRitual: 0, cargaBonus: 0, deslocamento: 0 },
    atributos: { ...rascunho.atributos },
    progressao: {
      nex: rascunho.nex,
      passo: progressao.passo,
      g: progressao.g,
      limitePePorTurno:
        progressao.limitePePorTurno + bonusLimitePePorTurnoOrigem(rascunho.origemId),
      origemId: rascunho.origemId,
      niveisTranscender: [...rascunho.niveisTranscender].sort((a, b) => a - b),
    },
    vitais: {
      pv: {
        atual: vitais.pv.maxEfetivo,
        max: vitais.pv.maxEfetivo,
        temporario: 0,
        sobrescreverMax: null,
      },
      pe: {
        atual: vitais.pe.maxEfetivo,
        max: vitais.pe.maxEfetivo,
        temporario: 0,
        sobrescreverMax: null,
      },
      sanidade: {
        atual: vitais.sanidade.maxEfetivo,
        max: vitais.sanidade.maxEfetivo,
        temporario: 0,
        sobrescreverMax: null,
        perdaPermanente: 0,
      },
    },
    pericias,
    ataques: [],
    habilidadesDeClasseSincronizadas: true,
    habilidades,
    rituais: [],
    inventario: { itens: [], nota: "" },
    condicoes: [],
    notas: rascunho.notas,
  };
}

// ---------------------------------------------------------------------------
// Validações de etapa
// ---------------------------------------------------------------------------

/** Rótulo legível da classe (PT-BR). */
export function rotuloDaClasse(classe: ChaveClasse): string {
  return CLASSES_POR_CHAVE[classe].rotulo;
}

/** `true` se o NEX informado é um passo válido da tabela. */
export function nexValido(nex: number): boolean {
  return (PASSOS_NEX as readonly number[]).includes(nex);
}

/** Etapa 3 (NEX): o valor precisa existir na tabela de passos. */
export function validarNex(rascunho: RascunhoAgente): ValidacaoEtapa {
  return nexValido(rascunho.nex)
    ? { valido: true, erros: [] }
    : { valido: false, erros: ["Escolha um NEX válido (5 a 95 de 5 em 5, ou 99)."] };
}

/** Etapa 3: grupos preenchidos e quantidade exata de escolhas livres. */
export function validarEtapaClasse(rascunho: RascunhoAgente): ValidacaoEtapa {
  const erros: string[] = [];
  const iniciais = obterPericiasIniciais(rascunho);
  const grupos = gruposDeEscolhaUnica(rascunho);

  grupos.forEach((grupo, indice) => {
    const escolha = rascunho.escolhasGrupo[indice];
    if (!escolha || !grupo.includes(escolha)) {
      const nomes = grupo.map((chave) => PERICIAS_POR_CHAVE[chave].nome).join(" ou ");
      erros.push(`Escolha obrigatória da classe pendente: ${nomes}.`);
    }
  });

  const restantes = iniciais.escolhasLivres - rascunho.periciasClasse.length;
  if (restantes > 0) {
    erros.push(
      `Faltam ${restantes} escolha(s) livre(s) de perícia da classe (${rascunho.periciasClasse.length} de ${iniciais.escolhasLivres}).`
    );
  }
  if (restantes < 0) {
    erros.push(
      `Há ${Math.abs(restantes)} escolha(s) livre(s) além do permitido pela classe (${iniciais.escolhasLivres}).`
    );
  }

  if (!nexValido(rascunho.nex)) {
    erros.push("NEX inválido: use um passo da tabela (5 a 95 de 5 em 5, ou 99).");
  }

  const niveisInvalidos = rascunho.niveisTranscender.filter((nivel) => nivel > rascunho.nex);
  if (niveisInvalidos.length > 0) {
    erros.push(
      `Níveis de Transcender acima do NEX atual: ${niveisInvalidos.join("%, ")}%.`
    );
  }

  return { valido: erros.length === 0, erros };
}

/**
 * Junta várias validações de etapa em uma só (ordem preservada, sem repetir
 * mensagem). A UI usa isso para validar telas que compartilham campos — como
 * `origem` e `pericias-origem`, que dividem o custo da habilidade.
 */
export function combinarValidacoes(...validacoes: ValidacaoEtapa[]): ValidacaoEtapa {
  const erros: string[] = [];
  for (const validacao of validacoes) {
    for (const erro of validacao.erros) {
      if (!erros.includes(erro)) erros.push(erro);
    }
  }
  return { valido: erros.length === 0, erros };
}

/** Etapa 2a: nome da Origem preenchido. */
export function validarNomeOrigem(rascunho: RascunhoAgente): ValidacaoEtapa {
  return rascunho.origem.trim().length > 0
    ? { valido: true, erros: [] }
    : { valido: false, erros: ["Informe o nome da Origem do agente."] };
}

/**
 * Etapa 2b: exatamente as perícias concedidas pela Origem.
 *
 * A origem pronta do catálogo já traz as duas; o Amnésico (e a origem
 * personalizada) dependem da escolha do jogador — por isso a contagem é feita
 * sobre as perícias **efetivas**.
 */
export function validarPericiasOrigem(rascunho: RascunhoAgente): ValidacaoEtapa {
  const escolhidas = periciasDaOrigemEfetivas(rascunho);
  if (escolhidas.length === PERICIAS_DA_ORIGEM) return { valido: true, erros: [] };

  return {
    valido: false,
    erros: [
      `Escolha exatamente ${PERICIAS_DA_ORIGEM} perícias da Origem (selecionadas: ${escolhidas.length}).`,
    ],
  };
}

/**
 * Custo da habilidade da Origem: vazio (sem custo) ou inteiro ≥ 0.
 *
 * Sem isso o Wizard aceitava `"12,5"` ou `"-3"` e `montarFicha` gravava
 * `custo: null` sem avisar — o valor digitado desaparecia em silêncio.
 */
export function validarCustoHabilidadeOrigem(rascunho: RascunhoAgente): ValidacaoEtapa {
  const custoTexto = rascunho.habilidadeOrigem.custo.trim();
  if (custoTexto.length === 0) return { valido: true, erros: [] };

  const custo = Number(custoTexto);
  if (Number.isFinite(custo) && custo >= 0 && Number.isInteger(custo)) {
    return { valido: true, erros: [] };
  }

  return {
    valido: false,
    erros: ["O custo da habilidade deve ser um número inteiro maior ou igual a 0."],
  };
}

/** Etapa 2 completa: nome, perícias e custo da habilidade da Origem. */
export function validarEtapaOrigem(rascunho: RascunhoAgente): ValidacaoEtapa {
  return combinarValidacoes(
    validarNomeOrigem(rascunho),
    validarPericiasOrigem(rascunho),
    validarCustoHabilidadeOrigem(rascunho)
  );
}

/** Etapa 4: nome obrigatório, prestígio inteiro e avatar em formato aceito. */
export function validarEtapaIdentidade(rascunho: RascunhoAgente): ValidacaoEtapa {
  const erros: string[] = [];

  if (rascunho.nome.trim().length === 0) {
    erros.push("O nome do agente é obrigatório.");
  }
  if (!Number.isInteger(rascunho.prestigio) || rascunho.prestigio < 0) {
    erros.push("Prestígio deve ser um número inteiro maior ou igual a 0.");
  }

  const problemaAvatar = validarAvatarUrl(rascunho.avatarUrl);
  if (problemaAvatar) erros.push(problemaAvatar);

  return { valido: erros.length === 0, erros };
}
