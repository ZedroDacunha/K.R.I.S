/**
 * Trilhas de classe na ficha: escolha pelo slug e poderes derivados do NEX.
 *
 * Regra do material: em NEX 10% o personagem escolhe a trilha e recebe o
 * primeiro poder; ganha outro em NEX 40%, 65% e 99%. Como as habilidades de
 * classe, os poderes de trilha **entram sozinhos** na ficha e têm id
 * determinístico (`trilha:<trilha>:<poder>`), então:
 *
 * - trocar de trilha troca os poderes (os da trilha antiga saem);
 * - subir de NEX acrescenta o próximo poder;
 * - voltar o NEX tira os que ainda não foram liberados;
 * - chamar de novo não duplica (idempotente).
 *
 * Fabricar habilidade manualmente é possível, mas o prefixo `trilha:` é
 * reservado: quem manda nesses ids é esta sincronização.
 *
 * Funções puras — sem DOM, store ou acesso à rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { ChaveClasse } from "@/lib/dados/classes";
import {
  poderesDaTrilhaAte,
  trilhaPorChave,
  trilhasDaClasse,
  type PoderTrilha,
  type Trilha,
} from "@/lib/dados/habilidades/trilhas";
import type { Ficha, Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids das habilidades criadas a partir da trilha. */
export const PREFIXO_HABILIDADE_TRILHA = "trilha:";

/** `true` quando o id veio da sincronização de trilha. */
export function ehHabilidadeDeTrilha(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_HABILIDADE_TRILHA);
}

/** Slug do poder dentro da trilha (`A Favorita` → `a-favorita`). */
export function slugDoPoder(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Id determinístico do poder na ficha (`trilha:aniquilador:a-favorita`). */
export function idHabilidadeTrilha(chaveTrilha: string, nomePoder: string): string {
  return `${PREFIXO_HABILIDADE_TRILHA}${chaveTrilha}:${slugDoPoder(nomePoder)}`;
}

/** Chave da trilha dona do id (`trilha:aniquilador:a-favorita` → `aniquilador`). */
export function chaveDaTrilhaDoId(idHabilidade: string): string | null {
  if (!ehHabilidadeDeTrilha(idHabilidade)) return null;
  return idHabilidade.slice(PREFIXO_HABILIDADE_TRILHA.length).split(":")[0] || null;
}

/**
 * Texto da habilidade na ficha: a descrição do poder e, quando ele lista
 * efeitos (Técnica Secreta/Sublime), um item por efeito.
 */
export function descricaoDoPoder(poder: PoderTrilha): string {
  const opcoes = poder.opcoes ?? [];
  if (opcoes.length === 0) return poder.descricao;
  return [poder.descricao, ...opcoes.map((opcao) => `${opcao.nome}. ${opcao.descricao}`)].join("\n");
}

/** Habilidade da ficha a partir de um poder de trilha. */
export function criarHabilidadeDoPoder(trilha: Trilha, poder: PoderTrilha): Habilidade {
  return {
    id: idHabilidadeTrilha(trilha.chave, poder.nome),
    nome: poder.nome,
    descricao: descricaoDoPoder(poder),
    custo: poder.custoPe,
    referenciaPagina: trilha.referenciaPagina,
  };
}

/** Poderes liberados no NEX, prontos para a ficha, na ordem do material. */
export function habilidadesDaTrilhaParaFicha(trilha: Trilha, nex: number): Habilidade[] {
  return poderesDaTrilhaAte(trilha, nex).map((poder) => criarHabilidadeDoPoder(trilha, poder));
}

/**
 * Trilha da ficha: `null` quando não há escolha, a classe não tem trilha no
 * catálogo ou o slug não existe (ficha antiga, trilha de outra edição).
 */
export function trilhaDaFicha(
  classe: ChaveClasse,
  trilhaId: string | null | undefined
): Trilha | null {
  if (!trilhaId) return null;
  const trilha = trilhaPorChave(trilhaId);
  if (!trilha || trilha.classe !== classe) return null;
  return trilha;
}

/**
 * Sincroniza os poderes da trilha com a escolha e o NEX.
 *
 * - habilidades de Origem, de classe, poderes e as criadas à mão passam
 *   intactas;
 * - **todas** as habilidades `trilha:` saem e são recriadas a partir do
 *   catálogo, então trocar a trilha não deixa poder órfão;
 * - sem trilha válida, a lista volta só com o que não é de trilha.
 */
export function sincronizarHabilidadesDaTrilha(
  habilidades: readonly Habilidade[],
  classe: ChaveClasse,
  trilhaId: string | null | undefined,
  nex: number
): Habilidade[] {
  const resultado = habilidades.filter((habilidade) => !ehHabilidadeDeTrilha(habilidade.id));
  const trilha = trilhaDaFicha(classe, trilhaId);
  if (!trilha) return resultado;

  for (const habilidade of habilidadesDaTrilhaParaFicha(trilha, nex)) {
    if (!resultado.some((item) => item.id === habilidade.id)) resultado.push(habilidade);
  }

  return resultado;
}

/** Parcela que a trilha soma nos máximos vitais (hoje: Casca Grossa, PV). */
export interface BonusVitaisTrilha {
  /** Slug da trilha (`tropa-de-choque`). */
  id: string;
  /** Nome da trilha, para a dica na ficha. */
  nome: string;
  /** Poder que concede o bônus (`Casca Grossa`). */
  poder: string;
  /** Parcela somada ao PV máximo. */
  pv: number;
}

/**
 * Bônus automático de poderes de trilha nos vitais.
 *
 * Só **Casca Grossa** (Tropa de Choque, NEX 10%) mexe em número derivado:
 * `+1 PV para cada 5% de NEX`. Os outros poderes são situacionais e ficam no
 * texto da habilidade. Devolve `null` quando nada se aplica.
 */
export function bonusVitaisDaTrilha(
  classe: ChaveClasse,
  trilhaId: string | null | undefined,
  nex: number
): BonusVitaisTrilha | null {
  const trilha = trilhaDaFicha(classe, trilhaId);
  if (!trilha) return null;

  const temCascaGrossa = poderesDaTrilhaAte(trilha, nex).some(
    (poder) => poder.nome === "Casca Grossa"
  );
  if (!temCascaGrossa) return null;

  return {
    id: trilha.chave,
    nome: trilha.nome,
    poder: "Casca Grossa",
    pv: Math.floor(Math.max(0, nex) / 5),
  };
}

/** Ocultista — Presença Poderosa: soma a Presença ao limite de PE por turno. */
export function bonusLimitePeDaTrilha(
  classe: ChaveClasse,
  trilhaId: string | null | undefined,
  nex: number,
  presenca: number
): number {
  const trilha = trilhaDaFicha(classe, trilhaId);
  if (!trilha) return 0;

  const temPresencaPoderosa = poderesDaTrilhaAte(trilha, nex).some(
    (poder) => poder.nome === "Presença Poderosa"
  );
  if (!temPresencaPoderosa) return 0;

  return Math.max(0, presenca);
}

/** Ocultista — Rituais Eficientes: +5 na DT para resistir aos rituais. */
export function bonusDtRitualDaTrilha(
  classe: ChaveClasse,
  trilhaId: string | null | undefined,
  nex: number
): number {
  const trilha = trilhaDaFicha(classe, trilhaId);
  if (!trilha) return 0;

  const temRituaisEficientes = poderesDaTrilhaAte(trilha, nex).some(
    (poder) => poder.nome === "Rituais Eficientes"
  );
  return temRituaisEficientes ? 5 : 0;
}

/**
 * Força extra para a capacidade de carga.
 *
 * **Inventário Otimizado** (Técnico, NEX 10%) soma o Intelecto à Força —
 * `5 × (Força + Intelecto)` espaços. Fora dessa trilha, soma zero.
 */
export function bonusForcaCargaDaTrilha(
  classe: ChaveClasse,
  trilhaId: string | null | undefined,
  nex: number,
  intelecto: number
): number {
  const trilha = trilhaDaFicha(classe, trilhaId);
  if (!trilha) return 0;

  const temInventarioOtimizado = poderesDaTrilhaAte(trilha, nex).some(
    (poder) => poder.nome === "Inventário Otimizado"
  );
  if (!temInventarioOtimizado) return 0;

  return Math.max(0, intelecto);
}

/**
 * Aplica `sincronizarHabilidadesDaTrilha` na ficha inteira, devolvendo a ficha
 * nova só quando algo mudou (`null` = nada a fazer). Usado ao abrir uma ficha:
 * garante os poderes de uma trilha importada sem regravar a cada abertura.
 */
export function sincronizarTrilhaDaFicha(ficha: Ficha): Ficha | null {
  const habilidades = sincronizarHabilidadesDaTrilha(
    ficha.habilidades,
    ficha.classe,
    ficha.trilhaId,
    ficha.progressao.nex
  );

  const mesmoConjunto =
    habilidades.length === ficha.habilidades.length &&
    habilidades.every((habilidade) =>
      ficha.habilidades.some((atual) => atual.id === habilidade.id)
    );

  return mesmoConjunto ? null : { ...ficha, habilidades };
}

/**
 * Nome da trilha para exibir: a oficial quando há slug válido, senão o texto
 * livre de `subclasse` (trilha de autoria própria).
 */
export function rotuloDaTrilha(ficha: {
  classe: ChaveClasse;
  trilhaId?: string | null;
  subclasse?: string | null;
}): string | null {
  const trilha = trilhaDaFicha(ficha.classe, ficha.trilhaId);
  if (trilha) return trilha.nome;
  const livre = (ficha.subclasse ?? "").trim();
  return livre.length > 0 ? livre : null;
}

/**
 * Próximo poder que a trilha libera (`null` quando todos já entraram):
 * alimenta a dica “próximo poder em NEX …” na ficha.
 */
export function proximoPoderDaTrilha(trilha: Trilha, nex: number): PoderTrilha | null {
  return trilha.poderes.find((poder) => poder.nex > nex) ?? null;
}

/** Trilhas disponíveis para a classe (vazio quando a classe ainda não tem). */
export function opcoesDeTrilha(classe: ChaveClasse): readonly Trilha[] {
  return trilhasDaClasse(classe);
}
