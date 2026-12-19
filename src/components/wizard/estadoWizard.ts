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
import { calcularProgressao } from "@/lib/regras/progressao";
import { calcularVitaisMaximos } from "@/lib/regras/vitais";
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

/** Limite de tamanho do avatar enviado por upload (500 KB). */
export const TAMANHO_MAXIMO_AVATAR = 500 * 1024;

/** Tipos de imagem aceitos no upload de avatar. */
export const TIPOS_AVATAR_ACEITOS = ["image/png", "image/jpeg", "image/webp"] as const;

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
  origem: string;
  referenciaPaginaOrigem: string;
  habilidadeOrigem: HabilidadeRascunho;
  periciasOrigem: ChavePericia[];

  // Etapa 3 — Classe, NEX, Transcender e perícias
  classe: ChaveClasse;
  nex: number;
  subclasse: string;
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
    referenciaPaginaOrigem: "",
    habilidadeOrigem: { nome: "", descricao: "", custo: "" },
    periciasOrigem: [],
    classe: "combatente",
    nex: NEX_INICIAL,
    subclasse: "",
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

  for (const chave of rascunho.periciasOrigem) adicionar(chave);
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

  for (const chave of rascunho.periciasOrigem) adicionar(chave);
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

  const base: RascunhoAgente = { ...rascunho, escolhasGrupo };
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
  });

  const instante = criarInstanteAgora();
  const referenciaPagina = rascunho.referenciaPaginaOrigem.trim();

  const habilidades: Ficha["habilidades"] = [];
  const nomeHabilidade = rascunho.habilidadeOrigem.nome.trim();
  if (nomeHabilidade.length > 0) {
    const custoTexto = rascunho.habilidadeOrigem.custo.trim();
    const custo = custoTexto.length > 0 ? Number(custoTexto) : null;
    habilidades.push({
      id: gerarIdentificadorUnico(),
      nome: nomeHabilidade,
      descricao: rascunho.habilidadeOrigem.descricao,
      custo: custo !== null && Number.isFinite(custo) && custo >= 0 ? Math.trunc(custo) : null,
      referenciaPagina: referenciaPagina.length > 0 ? referenciaPagina : null,
    });
  }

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
      limitePePorTurno: progressao.limitePePorTurno,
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
      },
    },
    pericias,
    ataques: [],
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

/** Etapa 2: origem nomeada e exatamente 2 perícias escolhidas. */
export function validarEtapaOrigem(rascunho: RascunhoAgente): ValidacaoEtapa {
  const erros: string[] = [];

  if (rascunho.origem.trim().length === 0) {
    erros.push("Informe o nome da Origem do agente.");
  }
  if (rascunho.periciasOrigem.length !== PERICIAS_DA_ORIGEM) {
    erros.push(
      `Escolha exatamente ${PERICIAS_DA_ORIGEM} perícias da Origem (selecionadas: ${rascunho.periciasOrigem.length}).`
    );
  }

  const custoTexto = rascunho.habilidadeOrigem.custo.trim();
  if (custoTexto.length > 0) {
    const custo = Number(custoTexto);
    if (!Number.isFinite(custo) || custo < 0 || !Number.isInteger(custo)) {
      erros.push("O custo da habilidade deve ser um número inteiro maior ou igual a 0.");
    }
  }

  return { valido: erros.length === 0, erros };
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

  const avatar = rascunho.avatarUrl.trim();
  if (avatar.length > 0 && !avatar.startsWith("data:")) {
    if (!/^https?:\/\//i.test(avatar)) {
      erros.push("O avatar deve ser uma URL iniciada por http:// ou https://, ou uma imagem enviada.");
    }
  }

  return { valido: erros.length === 0, erros };
}

/**
 * Valida um arquivo de avatar: tipo aceito e tamanho máximo.
 * Retorna `null` quando o arquivo é válido, ou a mensagem em PT-BR.
 */
export function validarArquivoAvatar(arquivo: Pick<File, "type" | "size" | "name">): string | null {
  if (!(TIPOS_AVATAR_ACEITOS as readonly string[]).includes(arquivo.type)) {
    return `Formato de imagem não suportado em "${arquivo.name}". Use PNG, JPEG ou WebP.`;
  }
  if (arquivo.size > TAMANHO_MAXIMO_AVATAR) {
    const kb = Math.ceil(arquivo.size / 1024);
    return `A imagem "${arquivo.name}" tem ${kb} KB e passa do limite de 500 KB.`;
  }
  return null;
}
