/**
 * Catálogo central e tipado de habilidades e poderes das três classes.
 *
 * **Uma única porta de entrada** para a aba Habilidades: a interface só conhece
 * `HabilidadeCatalogo`, `CATALOGO_HABILIDADES` e as funções de filtro abaixo.
 * Para acrescentar um item novo basta uma entrada no array — nenhuma tela muda.
 *
 * **Clean-room:** `resumo` é uma descrição mecânica curta escrita para este
 * projeto (o que a habilidade faz em números e gatilhos), sem parágrafos do
 * livro; `referencia` aponta a tabela/página do material de referência do
 * próprio usuário. O texto completo que já vive no catálogo de dados
 * (`src/lib/dados/habilidades/**`) é usado apenas quando o item entra na ficha.
 *
 * **Sem trilhas ainda:** `tipo: "trilha"` existe no tipo e no filtro, mas o app
 * ainda não modela trilhas — por isso nenhum item desse tipo é declarado aqui.
 *
 * Módulo puro: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

import { PODERES_ESPECIALISTA } from "@/lib/dados/habilidades/poderesEspecialista";
import type { PoderEspecialista } from "@/lib/dados/habilidades/poderesEspecialista";
import { PODERES_OCULTISTA } from "@/lib/dados/habilidades/poderesOcultista";
import type { PoderOcultista } from "@/lib/dados/habilidades/poderesOcultista";
import {
  PODERES_PARANORMAIS,
  ROTULO_ELEMENTO_PODER,
} from "@/lib/dados/habilidades/poderesParanormais";
import type { PoderParanormal } from "@/lib/dados/habilidades/poderesParanormais";
import { PREFIXO_PODER_ESPECIALISTA } from "@/lib/regras/poderesEspecialista";
import { PREFIXO_PODER_OCULTISTA } from "@/lib/regras/poderesOcultista";
import { PREFIXO_PODER_PARANORMAL } from "@/lib/regras/poderesParanormais";

/** Classes cujas habilidades aparecem nas abas do catálogo. */
export type ClasseIdHabilidade = "combatente" | "especialista" | "ocultista" | "paranormais";

/** Natureza do item no catálogo. */
export type TipoCatalogoHabilidade = "base" | "poder" | "trilha";

/** Item do catálogo de habilidades. */
export interface HabilidadeCatalogo {
  /** ID estável único (ex.: "classe:ataque_especial", "poder:armamento_pesado"). */
  id: string;
  /** Chave usada em `ARTES_HABILIDADES` para reaproveitar a mesma imagem entre classes. */
  arteId: string;
  nome: string;
  /** Classes onde este item aparece no filtro (evita duplicar poderes compartilhados). */
  classes: ClasseIdHabilidade[];
  tipo: TipoCatalogoHabilidade;
  /** Nome da trilha quando `tipo === "trilha"`. */
  trilha?: string;
  /** Custo mínimo em PE (0 ou ausente = passiva/sem custo). */
  custoPe?: number;
  /** NEX mínimo sugerido (ex.: 5, 10, 15, 40…). */
  nexMinimo?: number;
  /** Texto curto de pré-requisito (ex.: "FOR 2", "Pontaria treinada"). */
  preRequisito?: string;
  /** Permite adicionar mais de uma vez na mesma ficha (ex.: Transcender). */
  permiteRepetir?: boolean;
  /** Elemento do poder paranormal (badge no catálogo). */
  elemento?: string;
  /** Benefício da segunda escolha com Afinidade. */
  afinidade?: string;
  /** Resumo mecânico curto (clean-room). */
  resumo: string;
  /** Referência opcional de página/tabela. */
  referencia?: string;
}

/** Ordem das abas e rótulos em PT-BR. */
export const CLASSES_HABILIDADE: readonly ClasseIdHabilidade[] = [
  "combatente",
  "especialista",
  "ocultista",
  "paranormais",
];

/** Rótulo de cada classe no seletor de abas. */
export const ROTULOS_CLASSE_HABILIDADE: Readonly<Record<ClasseIdHabilidade, string>> = {
  combatente: "Combatente",
  especialista: "Especialista",
  ocultista: "Ocultista",
  paranormais: "Paranormais",
};

/** Rótulo de cada tipo de item. */
export const ROTULOS_TIPO_HABILIDADE: Readonly<Record<TipoCatalogoHabilidade, string>> = {
  base: "Habilidade de classe",
  poder: "Poder",
  trilha: "Trilha",
};

/**
 * Poderes de especialista no formato do catálogo.
 *
 * Gerados a partir de `PODERES_ESPECIALISTA` (fonte única do texto e dos
 * pré-requisitos), um a um, para não haver duas listas para manter em sincronia.
 * O id usa o prefixo `poder_esp:` — o mesmo da ficha — para não colidir com
 * `poder:artista_marcial`, `poder:transcender` etc. do Combatente.
 */
const ITENS_PODERES_ESPECIALISTA: readonly HabilidadeCatalogo[] = PODERES_ESPECIALISTA.map(
  (poder: PoderEspecialista): HabilidadeCatalogo => ({
    id: `${PREFIXO_PODER_ESPECIALISTA}${poder.chave}`,
    arteId: poder.chave,
    nome: poder.nome,
    classes: ["especialista"],
    tipo: "poder",
    custoPe: poder.custoPe ?? undefined,
    nexMinimo: poder.nexMinimo,
    preRequisito: poder.requisitosTexto
      ? poder.requisitosTexto.replace(/^Pré-requisitos?:\s*/i, "")
      : undefined,
    permiteRepetir: poder.repetivel === true ? true : undefined,
    resumo: poder.resumo,
    referencia: poder.referenciaPagina ?? "Tabela 1.4",
  })
);

/**
 * Poderes de ocultista no formato do catálogo.
 *
 * Mesma receita dos de especialista: gerados de `PODERES_OCULTISTA` (fonte
 * única do texto e dos pré-requisitos) e com o prefixo `poder_ocu:` — o mesmo
 * da ficha, para não colidir com `poder:transcender` (Combatente) nem com
 * `poder_esp:transcender` (Especialista).
 */
const ITENS_PODERES_OCULTISTA: readonly HabilidadeCatalogo[] = PODERES_OCULTISTA.map(
  (poder: PoderOcultista): HabilidadeCatalogo => ({
    id: `${PREFIXO_PODER_OCULTISTA}${poder.chave}`,
    arteId: poder.chave,
    nome: poder.nome,
    classes: ["ocultista"],
    tipo: "poder",
    custoPe: poder.custoPe ?? undefined,
    nexMinimo: poder.nexMinimo,
    preRequisito: poder.requisitosTexto
      ? poder.requisitosTexto.replace(/^Pré-requisitos?:\s*/i, "")
      : undefined,
    permiteRepetir: poder.repetivel === true ? true : undefined,
    resumo: poder.resumo,
    referencia: poder.referenciaPagina ?? "Tabela 1.5",
  })
);

/**
 * Catálogo inteiro, na ordem das classes.
 *
 * `id` e `arteId` seguem o mesmo slug: `classe:<chave>` para as habilidades que
 * a classe entrega e `poder:<chave>` para os poderes escolhidos em vaga — os
 * mesmos prefixos usados pela ficha (`idHabilidadeClasse`, `idPoderCombate`).
 */
/**
 * Poderes paranormais no formato do catálogo.
 *
 * Eles não pertencem a uma classe: a aba própria reúne os 28 poderes e cada
 * ocorrência de Transcender libera um. O id usa `poder_par:`, o mesmo prefixo
 * da ficha.
 */
const ITENS_PODERES_PARANORMAIS: readonly HabilidadeCatalogo[] = PODERES_PARANORMAIS.map(
  (poder: PoderParanormal): HabilidadeCatalogo => ({
    id: `${PREFIXO_PODER_PARANORMAL}${poder.chave}`,
    arteId: poder.chave,
    nome: poder.nome,
    classes: ["paranormais"],
    tipo: "poder",
    custoPe: poder.custoPe ?? undefined,
    nexMinimo: 15,
    preRequisito: poder.requisitosTexto
      ? poder.requisitosTexto.replace(/^Pré-requisitos?:\s*/i, "")
      : undefined,
    permiteRepetir:
      poder.repetivel === true || poder.afinidade !== null ? true : undefined,
    elemento: ROTULO_ELEMENTO_PODER[poder.elemento],
    afinidade: poder.afinidade ?? undefined,
    resumo: poder.resumo,
    referencia: poder.referenciaPagina,
  })
);

export const CATALOGO_HABILIDADES: readonly HabilidadeCatalogo[] = [
  // ---------------------------------------------------------------- Combatente
  {
    id: "classe:ataque_especial",
    arteId: "ataque_especial",
    nome: "Ataque Especial",
    classes: ["combatente"],
    tipo: "base",
    custoPe: 2,
    nexMinimo: 5,
    resumo:
      "Gasta PE para somar +5 no teste de ataque ou na rolagem de dano; o teto de PE e o total de +5 sobem com o NEX.",
    referencia: "Tabela 1.3",
  },
  {
    id: "poder:armamento_pesado",
    arteId: "armamento_pesado",
    nome: "Armamento Pesado",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "FOR 2",
    resumo: "Concede proficiência com armas pesadas.",
    referencia: "Cap. 3 — Armas",
  },
  {
    id: "poder:artista_marcial",
    arteId: "artista_marcial",
    nome: "Artista Marcial",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    resumo:
      "Ataques desarmados causam 1d6 letal e ágil; sobem para 1d8 em NEX 35% e 1d10 em NEX 70%.",
    referencia: "Cap. 3 — Dano",
  },
  {
    id: "poder:ataque_de_oportunidade",
    arteId: "ataque_de_oportunidade",
    nome: "Ataque de Oportunidade",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 1,
    nexMinimo: 15,
    resumo:
      "Gasta a reação do turno e 1 PE para atacar quem sai voluntariamente de um espaço adjacente ao seu.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:combater_com_duas_armas",
    arteId: "combater_com_duas_armas",
    nome: "Combater com Duas Armas",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "AGI 3, treinado em Luta ou Pontaria",
    resumo:
      "Com duas armas (uma leve), a ação agredir vira dois ataques — com penalidade no dado até o próximo turno.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:combate_defensivo",
    arteId: "combate_defensivo",
    nome: "Combate Defensivo",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "INT 2",
    resumo: "Ao agredir, troca precisão por proteção: +5 na Defesa e penalidade nos ataques até o próximo turno.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:golpe_demolidor",
    arteId: "golpe_demolidor",
    nome: "Golpe Demolidor",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 1,
    nexMinimo: 15,
    preRequisito: "FOR 2, Luta treinada",
    resumo:
      "Gasta 1 PE na manobra quebrar ou contra objetos para somar dois dados de dano extra do tipo da arma.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:golpe_pesado",
    arteId: "golpe_pesado",
    nome: "Golpe Pesado",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    resumo: "Com arma corpo a corpo empunhada, o dano dela ganha um dado extra do mesmo tipo.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:incansavel",
    arteId: "incansavel",
    nome: "Incansável",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 2,
    nexMinimo: 15,
    resumo:
      "Uma vez por cena, gasta 2 PE para uma ação de investigação extra — usando Força ou Agilidade como atributo-base.",
    referencia: "Cap. 5 — Condições",
  },
  {
    id: "poder:presteza_atletica",
    arteId: "presteza_atletica",
    nome: "Presteza Atlética",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 1,
    nexMinimo: 15,
    resumo:
      "Gasta 1 PE para usar Força ou Agilidade no teste de facilitar a investigação; se passar, o próximo aliado que usar o bônus ganha um dado extra.",
    referencia: "Cap. 4 — Ações",
  },
  {
    id: "poder:protecao_pesada",
    arteId: "protecao_pesada",
    nome: "Proteção Pesada",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 30,
    preRequisito: "NEX 30%",
    resumo: "Concede proficiência com proteções pesadas.",
    referencia: "Cap. 3 — Proteções",
  },
  {
    id: "poder:reflexos_defensivos",
    arteId: "reflexos_defensivos",
    nome: "Reflexos Defensivos",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "AGI 2",
    resumo: "Recebe +2 em Defesa e em testes de resistência.",
    referencia: "Cap. 4 — Defesa",
  },
  {
    id: "poder:saque_rapido",
    arteId: "saque_rapido",
    nome: "Saque Rápido",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "Iniciativa treinada",
    resumo:
      "Sacar e guardar itens viram ação livre; com a regra opcional de munição, recarrega uma vez por rodada como ação livre.",
    referencia: "Cap. 4 — Ações",
  },
  {
    id: "poder:segurar_o_gatilho",
    arteId: "segurar_o_gatilho",
    nome: "Segurar o Gatilho",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 2,
    nexMinimo: 60,
    preRequisito: "NEX 60%",
    resumo:
      "Encadeia ataques extras com arma de fogo no mesmo alvo, pagando 2 PE a cada ataque já feito na rodada.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:sentido_tatico",
    arteId: "sentido_tatico",
    nome: "Sentido Tático",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 2,
    nexMinimo: 15,
    preRequisito: "INT 2, treinado em Percepção e Tática",
    resumo:
      "Gasta ação de movimento e 2 PE para somar o Intelecto em Defesa e resistências até o fim da cena.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:tanque_de_guerra",
    arteId: "tanque_de_guerra",
    nome: "Tanque de Guerra",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "Proteção Pesada",
    resumo: "Com proteção pesada, a Defesa e a resistência a dano dela sobem +2.",
    referencia: "Cap. 3 — Proteções",
  },
  {
    id: "poder:tiro_certeiro",
    arteId: "tiro_certeiro",
    nome: "Tiro Certeiro",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    preRequisito: "Pontaria treinada",
    resumo:
      "Com arma de disparo, soma Agilidade no dano e ignora a penalidade de atirar em alvo engajado.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:tiro_de_cobertura",
    arteId: "tiro_de_cobertura",
    nome: "Tiro de Cobertura",
    classes: ["combatente"],
    tipo: "poder",
    custoPe: 1,
    nexMinimo: 15,
    resumo:
      "Gasta ação padrão e 1 PE: teste de Pontaria contra Vontade prende o alvo no lugar e o penaliza em ataques.",
    referencia: "Cap. 4 — Combate",
  },
  {
    id: "poder:transcender",
    arteId: "transcender",
    nome: "Transcender",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    permiteRepetir: true,
    resumo:
      "Recebe um poder paranormal à escolha, sem ganhar Sanidade neste aumento de NEX. Pode ser escolhido mais de uma vez.",
    referencia: "Cap. 6 — Poderes paranormais",
  },
  {
    id: "poder:treinamento_em_pericia",
    arteId: "treinamento_em_pericia",
    nome: "Treinamento em Perícia",
    classes: ["combatente"],
    tipo: "poder",
    nexMinimo: 15,
    permiteRepetir: true,
    resumo:
      "Torna-se treinado em duas perícias; a partir de NEX 35% pode subir para veterano e, em NEX 70%, para expert. Repetível.",
    referencia: "Tabela 1.3",
  },

  // -------------------------------------------------------------- Especialista
  {
    id: "classe:ecletico",
    arteId: "ecletico",
    nome: "Eclético",
    classes: ["especialista"],
    tipo: "base",
    custoPe: 2,
    nexMinimo: 5,
    resumo:
      "Gasta 2 PE para contar como treinado na perícia do teste, mesmo sem ter treinamento nela.",
    referencia: "Tabela 1.4",
  },
  {
    id: "classe:perito",
    arteId: "perito",
    nome: "Perito",
    classes: ["especialista"],
    tipo: "base",
    custoPe: 2,
    nexMinimo: 5,
    resumo:
      "Escolhe duas perícias treinadas e gasta PE para somar um dado de bônus no teste; o dado cresce com o NEX.",
    referencia: "Tabela 1.4",
  },
  {
    id: "classe:engenhosidade",
    arteId: "engenhosidade",
    nome: "Engenhosidade",
    classes: ["especialista"],
    tipo: "base",
    custoPe: 2,
    nexMinimo: 40,
    resumo:
      "Com Eclético, gasta 2 PE adicionais para contar como veterano na perícia (NEX 40%) e 4 PE para contar como expert (NEX 75%).",
    referencia: "Tabela 1.4",
  },
  ...ITENS_PODERES_ESPECIALISTA,

  // ----------------------------------------------------------------- Ocultista
  {
    id: "classe:escolhido_pelo_outro_lado",
    arteId: "escolhido_pelo_outro_lado",
    nome: "Escolhido pelo Outro Lado",
    classes: ["ocultista"],
    tipo: "base",
    nexMinimo: 5,
    resumo:
      "Habilita rituais do 1º círculo e libera círculos maiores conforme o NEX (2º em 25%, 3º em 55%, 4º em 85%).",
    referencia: "Tabela 1.5",
  },
  {
    id: "classe:camuflar_ocultismo",
    arteId: "camuflar_ocultismo",
    nome: "Camuflar Ocultismo",
    classes: ["ocultista"],
    tipo: "base",
    custoPe: 2,
    nexMinimo: 5,
    resumo:
      "Esconde símbolos e sigilos com uma ação livre; gasta +2 PE para lançar ritual só com concentração, sem componentes nem gestos.",
    referencia: "Tabela 1.5",
  },
  {
    id: "classe:criar_selo",
    arteId: "criar_selo",
    nome: "Criar Selo",
    classes: ["ocultista"],
    tipo: "base",
    nexMinimo: 5,
    resumo:
      "Fabrica selos paranormais de rituais conhecidos: uma ação de interlúdio e PE iguais ao custo do ritual; máximo igual à Presença.",
    referencia: "Tabela 1.5",
  },
  {
    id: "classe:envolto_em_misterio",
    arteId: "envolto_em_misterio",
    nome: "Envolto em Mistério",
    classes: ["ocultista"],
    tipo: "base",
    nexMinimo: 5,
    resumo:
      "+5 em Enganação e Intimidação contra pessoas não treinadas em Ocultismo; o mestre define os limites.",
    referencia: "Tabela 1.5",
  },
  ...ITENS_PODERES_OCULTISTA,

  // ------------------------------------------------------------- Paranormais
  ...ITENS_PODERES_PARANORMAIS,
];

/** Itens de uma classe, na ordem do catálogo. */
export function itensDaClasse(classe: ClasseIdHabilidade): readonly HabilidadeCatalogo[] {
  return CATALOGO_HABILIDADES.filter((item) => item.classes.includes(classe));
}

/** Item pelo id (`null` quando não existe). */
export function itemCatalogoPorId(id: string): HabilidadeCatalogo | null {
  return CATALOGO_HABILIDADES.find((item) => item.id === id) ?? null;
}

/** Quantos itens cada classe tem (para o contador das abas). */
export function contarPorClasse(): Record<ClasseIdHabilidade, number> {
  const contagem = { combatente: 0, especialista: 0, ocultista: 0, paranormais: 0 };
  for (const item of CATALOGO_HABILIDADES) {
    for (const classe of item.classes) contagem[classe] += 1;
  }
  return contagem;
}

/** Filtros aceitos pela busca do catálogo. */
export interface FiltrosCatalogo {
  /** Classe da aba selecionada. */
  classe: ClasseIdHabilidade;
  /** Tipo do item (`null`/ausente = todos). */
  tipo?: TipoCatalogoHabilidade | null;
  /** Texto de busca (nome, resumo ou pré-requisito), já em minúsculas. */
  busca?: string;
  /** NEX da ficha: quando `true`, esconde o que ainda não está liberado. */
  apenasLiberados?: boolean;
  /** NEX usado por `apenasLiberados`. */
  nex?: number;
}

/** Normaliza texto para busca: minúsculas e sem acentos. */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Aplica classe, tipo, busca e (opcionalmente) o corte por NEX. */
export function filtrarCatalogo(filtros: FiltrosCatalogo): readonly HabilidadeCatalogo[] {
  const termo = normalizar(filtros.busca ?? "");
  const nex = filtros.nex ?? 0;

  return itensDaClasse(filtros.classe)
    .filter((item) => (filtros.tipo ? item.tipo === filtros.tipo : true))
    .filter((item) => (filtros.apenasLiberados === true ? (item.nexMinimo ?? 0) <= nex : true))
    .filter((item) => {
      if (termo.length === 0) return true;
      return (
        normalizar(item.nome).includes(termo) ||
        normalizar(item.resumo).includes(termo) ||
        normalizar(item.preRequisito ?? "").includes(termo)
      );
    });
}

/** Tipos presentes na classe (para não mostrar filtro que ficaria vazio). */
export function tiposDaClasse(classe: ClasseIdHabilidade): readonly TipoCatalogoHabilidade[] {
  const presentes = new Set<TipoCatalogoHabilidade>();
  for (const item of itensDaClasse(classe)) presentes.add(item.tipo);
  return (Object.keys(ROTULOS_TIPO_HABILIDADE) as TipoCatalogoHabilidade[]).filter((tipo) =>
    presentes.has(tipo)
  );
}
