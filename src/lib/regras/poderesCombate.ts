/**
 * Poderes de combatente na ficha — vagas por NEX, pré-requisitos e escolha.
 *
 * Regra: o Combatente escolhe **um** poder de combatente em NEX 15%, outro em
 * NEX 30% e mais um a cada 15% de NEX subsequente (45%, 60%, 75% e 90%). Os
 * poderes ficam disponíveis no catálogo, mas **nunca entram sozinhos** na
 * ficha: `sincronizarHabilidadesDeClasse` só cuida do prefixo `classe:` e
 * ignora o prefixo `poder:` daqui.
 *
 * Poderes marcados `repetivel` (Transcender, Treinamento em Perícia) podem
 * ocupar mais de uma vaga: a primeira ocorrência usa `poder:<chave>`, as
 * seguintes `poder:<chave>:2`, `:3`… — ids distintos para a mesma definição.
 *
 * Funções puras — sem DOM, store ou acesso à rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  MARCOS_PODER_COMBATE,
  PODERES_COMBATE,
  poderCombatePorChave,
} from "@/lib/dados/habilidades/poderesCombate";
import type { PoderCombate } from "@/lib/dados/habilidades/poderesCombate";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { concedeVersatilidade, NEX_VERSATILIDADE } from "@/lib/regras/concessoesNex";
import type { Ficha, Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids das habilidades criadas a partir de um poder de combatente. */
export const PREFIXO_PODER_COMBATE = "poder:";

/** Id determinístico do poder na ficha (`ocorrencia` 1 = sem sufixo). */
export function idPoderCombate(chave: string, ocorrencia = 1): string {
  const base = `${PREFIXO_PODER_COMBATE}${chave}`;
  return ocorrencia > 1 ? `${base}:${ocorrencia}` : base;
}

/** `true` quando o id veio do catálogo de poderes de combatente. */
export function ehPoderCombate(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_PODER_COMBATE);
}

/**
 * Chave do poder a partir do id da habilidade
 * (`poder:transcender:2` → `transcender`).
 */
export function chaveDoPoderCombate(idHabilidade: string): string {
  if (!ehPoderCombate(idHabilidade)) return idHabilidade;
  return idHabilidade.slice(PREFIXO_PODER_COMBATE.length).split(":")[0] ?? idHabilidade;
}

/**
 * NEX que abrem vaga de poder: os marcos da Tabela 1.3 (15/30/45/60/75/90) mais
 * a **Versatilidade** em 50%, que troca uma trilha por um poder de combatente.
 */
const MARCOS_VAGA_PODER: readonly number[] = [...MARCOS_PODER_COMBATE, NEX_VERSATILIDADE].sort(
  (a, b) => a - b
);

/** Quantas vagas de poder o NEX atual libera (0 a 7, com a Versatilidade). */
export function vagasDePoderCombate(nex: number): number {
  return MARCOS_VAGA_PODER.filter((marco) => nex >= marco).length;
}

/** `true` quando a vaga extra vem da Versatilidade (NEX 50%). */
export function vagaDaVersatilidade(nex: number): boolean {
  return concedeVersatilidade(nex);
}

/** Próximo NEX em que uma vaga nova é liberada (`null` quando já são todas). */
export function proximaVagaDePoderCombate(nex: number): number | null {
  return MARCOS_VAGA_PODER.find((marco) => nex < marco) ?? null;
}

/** Poderes já liberados pelo NEX, na ordem do catálogo. */
export function poderesLiberadosPorNex(nex: number): readonly PoderCombate[] {
  return PODERES_COMBATE.filter((poder) => poder.nexMinimo <= nex);
}

/** Uma ocorrência de poder na ficha (repetíveis aparecem mais de uma vez). */
export interface PoderNaFicha {
  /** Id da habilidade (`poder:<chave>` ou `poder:<chave>:N`). */
  id: string;
  /** Qual escolha do mesmo poder é (1 na primeira vez). */
  ocorrencia: number;
  poder: PoderCombate;
}

/** Poderes escolhidos que estão na ficha, na ordem em que aparecem. */
export function poderesEscolhidos(ficha: Ficha): PoderNaFicha[] {
  const contagem = new Map<string, number>();
  const lista: PoderNaFicha[] = [];

  for (const habilidade of ficha.habilidades) {
    if (!ehPoderCombate(habilidade.id)) continue;
    const chave = chaveDoPoderCombate(habilidade.id);
    const poder = poderCombatePorChave(chave);
    if (poder === null) continue;
    const ocorrencia = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, ocorrencia);
    lista.push({ id: habilidade.id, ocorrencia, poder });
  }

  return lista;
}

/** Quantas vezes um poder já foi escolhido. */
export function ocorrenciasDoPoder(ficha: Ficha, chave: string): number {
  return ficha.habilidades.filter(
    (habilidade) => ehPoderCombate(habilidade.id) && chaveDoPoderCombate(habilidade.id) === chave
  ).length;
}

/** Vagas ocupadas e total liberado no NEX atual. */
export function resumoVagasDePoder(ficha: Ficha): { usadas: number; total: number } {
  return { usadas: poderesEscolhidos(ficha).length, total: vagasDePoderCombate(ficha.progressao.nex) };
}

/** Um pré-requisito não atendido, já em PT-BR e pronto para a interface. */
export interface PendenciaPoder {
  texto: string;
}

/** Nome legível da perícia usada em pré-requisito. */
const ROTULOS_PERICIA: Record<string, string> = {
  luta: "Luta",
  pontaria: "Pontaria",
  iniciativa: "Iniciativa",
  percepcao: "Percepção",
  tatica: "Tática",
};

function rotuloPericia(chave: string): string {
  return ROTULOS_PERICIA[chave] ?? chave;
}

/** Verifica atributos, NEX, perícias treinadas e outros poderes exigidos. */
export function pendenciasDoPoder(ficha: Ficha, poder: PoderCombate): PendenciaPoder[] {
  const pendencias: PendenciaPoder[] = [];

  for (const [chave, minimo] of Object.entries(poder.requisitos.atributos ?? {})) {
    const valor = ficha.atributos[chave as ChaveAtributo] ?? 0;
    if (valor < Number(minimo)) {
      pendencias.push({ texto: `Precisa de ${chave.toUpperCase()} ${minimo} (atual ${valor}).` });
    }
  }

  const nexExigido = poder.requisitos.nex ?? 0;
  if (nexExigido > 0 && ficha.progressao.nex < nexExigido) {
    pendencias.push({ texto: `Precisa de NEX ${nexExigido}% (atual ${ficha.progressao.nex}%).` });
  }

  const pericias = poder.requisitos.pericias;
  if (pericias && pericias.chaves.length > 0) {
    const registro = ficha.pericias as Record<string, { grau?: string } | undefined>;
    const treinadas = pericias.chaves.filter(
      (chave) => (registro[chave]?.grau ?? "destreinado") !== "destreinado"
    );
    const ok = pericias.exigirTodas
      ? treinadas.length === pericias.chaves.length
      : treinadas.length > 0;
    if (!ok) {
      const nomes = pericias.chaves.map(rotuloPericia).join(" e ");
      const conectivo = pericias.exigirTodas ? "" : " (basta uma)";
      pendencias.push({ texto: `Precisa de treinamento em ${nomes}${conectivo}.` });
    }
  }

  for (const chaveExigida of poder.requisitos.poderes ?? []) {
    if (ocorrenciasDoPoder(ficha, chaveExigida) === 0) {
      const exigido = poderCombatePorChave(chaveExigida);
      pendencias.push({ texto: `Precisa do poder ${exigido?.nome ?? chaveExigida}.` });
    }
  }

  return pendencias;
}

/** `true` quando o poder pode ser escolhido agora (NEX e pré-requisitos). */
export function podeEscolherPoder(
  ficha: Ficha,
  poder: PoderCombate
): { ok: boolean; erro: string | null } {
  if (poder.nexMinimo > ficha.progressao.nex) {
    return { ok: false, erro: `"${poder.nome}" fica disponível a partir do NEX ${poder.nexMinimo}%.` };
  }

  const pendencias = pendenciasDoPoder(ficha, poder);
  if (pendencias.length > 0) {
    return { ok: false, erro: `Pré-requisitos não atendidos: ${pendencias.map((item) => item.texto).join(" ")}` };
  }

  return { ok: true, erro: null };
}

/** Monta a habilidade da ficha a partir do poder (id determinístico). */
export function criarHabilidadeDoPoder(poder: PoderCombate, ocorrencia = 1): Habilidade {
  return {
    id: idPoderCombate(poder.chave, ocorrencia),
    nome: poder.nome,
    descricao: poder.requisitosTexto ? `${poder.descricao}\n\n${poder.requisitosTexto}` : poder.descricao,
    custo: poder.custoPe,
    referenciaPagina: poder.referenciaPagina ?? null,
  };
}

/**
 * Adiciona o poder à ficha respeitando classe, NEX, pré-requisitos e vagas.
 *
 * Poderes `repetivel` ocupam outra vaga a cada escolha; os demais só entram uma
 * vez. Devolve sempre uma ficha (a mesma quando nada muda) e o motivo em PT-BR,
 * para a interface avisar em vez de falhar em silêncio.
 */
export function adicionarPoderCombate(
  ficha: Ficha,
  poder: PoderCombate
): { ficha: Ficha; erro: string | null } {
  if (ficha.classe !== "combatente") {
    return { ficha, erro: "Poderes de combatente são exclusivos da classe Combatente." };
  }

  const jaEscolhido = ocorrenciasDoPoder(ficha, poder.chave);
  if (jaEscolhido > 0 && poder.repetivel !== true) {
    return { ficha, erro: `"${poder.nome}" já está na ficha.` };
  }

  const liberacao = podeEscolherPoder(ficha, poder);
  if (!liberacao.ok) return { ficha, erro: liberacao.erro };

  const { usadas, total } = resumoVagasDePoder(ficha);
  if (usadas >= total) {
    const proxima = proximaVagaDePoderCombate(ficha.progressao.nex);
    return {
      ficha,
      erro:
        total === 0
          ? `Poderes de combatente começam no NEX 15% (atual ${ficha.progressao.nex}%).`
          : `Você já usou as ${total} vagas de poder liberadas até o NEX ${ficha.progressao.nex}%.` +
            (proxima ? ` A próxima vaga chega no NEX ${proxima}%.` : ""),
    };
  }

  const habilidade = criarHabilidadeDoPoder(poder, jaEscolhido + 1);
  return {
    ficha: { ...ficha, habilidades: [...ficha.habilidades, habilidade] },
    erro: null,
  };
}

/** Remove a ocorrência pelo id da habilidade (no-op quando não existe). */
export function removerPoderDaFicha(ficha: Ficha, idHabilidade: string): Ficha {
  if (!ficha.habilidades.some((habilidade) => habilidade.id === idHabilidade)) return ficha;
  return { ...ficha, habilidades: ficha.habilidades.filter((habilidade) => habilidade.id !== idHabilidade) };
}

/**
 * Remove a **última** ocorrência do poder pela chave.
 *
 * Atalho para quem só tem a chave em mãos; a interface usa
 * `removerPoderDaFicha` com o id exato da linha.
 */
export function removerPoderCombate(ficha: Ficha, chave: string): Ficha {
  const ocorrencias = poderesEscolhidos(ficha).filter((item) => item.poder.chave === chave);
  const ultima = ocorrencias[ocorrencias.length - 1];
  return ultima ? removerPoderDaFicha(ficha, ultima.id) : ficha;
}

/** Definição do poder a partir do id da habilidade (`null` quando não é do catálogo). */
export function poderDaHabilidade(idHabilidade: string): PoderCombate | null {
  if (!ehPoderCombate(idHabilidade)) return null;
  return poderCombatePorChave(chaveDoPoderCombate(idHabilidade));
}
