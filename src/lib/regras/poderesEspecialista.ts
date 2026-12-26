/**
 * Poderes de especialista na ficha — vagas por NEX, pré-requisitos e escolha.
 *
 * Regra (Tabela 1.4): o Especialista escolhe **um** poder de especialista em
 * NEX 15%, outro em NEX 30% e mais um a cada 15% de NEX subsequente (45%, 60%,
 * 75% e 90%) — seis vagas. Em **NEX 50%** a Versatilidade abre uma sétima:
 * "escolha entre receber um poder de especialista ou o primeiro poder de uma
 * trilha de especialista que não a sua" — este app modela a primeira opção, que
 * é justamente a vaga de poder. Os poderes ficam disponíveis no catálogo, mas
 * **nunca entram sozinhos** na ficha: os ids usam o prefixo próprio `poder_esp:`
 * e `sincronizarHabilidadesDeClasse` só cuida de `classe:`.
 *
 * Poderes marcados `repetivel` (Transcender, Treinamento em Perícia) podem
 * ocupar mais de uma vaga: a primeira ocorrência usa `poder_esp:<chave>`, as
 * seguintes `poder_esp:<chave>:2`, `:3`… — ids distintos para a mesma definição.
 *
 * Espelha `src/lib/regras/poderesCombate.ts`, de propósito: mesma forma de
 * resultado (`{ ficha, erro }`), mesmas mensagens em PT-BR e mesma garantia de
 * não mexer em `habilidades` quando nada muda.
 *
 * Funções puras — sem DOM, store ou acesso à rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  MARCOS_PODER_ESPECIALISTA,
  PODERES_ESPECIALISTA,
  poderEspecialistaPorChave,
} from "@/lib/dados/habilidades/poderesEspecialista";
import type { PoderEspecialista } from "@/lib/dados/habilidades/poderesEspecialista";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { concedeVersatilidade, NEX_VERSATILIDADE } from "@/lib/regras/concessoesNex";
import type { Ficha, Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids das habilidades criadas a partir de um poder de especialista. */
export const PREFIXO_PODER_ESPECIALISTA = "poder_esp:";

/** Id determinístico do poder na ficha (`ocorrencia` 1 = sem sufixo). */
export function idPoderEspecialista(chave: string, ocorrencia = 1): string {
  const base = `${PREFIXO_PODER_ESPECIALISTA}${chave}`;
  return ocorrencia > 1 ? `${base}:${ocorrencia}` : base;
}

/** `true` quando o id veio do catálogo de poderes de especialista. */
export function ehPoderEspecialista(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_PODER_ESPECIALISTA);
}

/**
 * Chave do poder a partir do id da habilidade
 * (`poder_esp:transcender:2` → `transcender`).
 */
export function chaveDoPoderEspecialista(idHabilidade: string): string {
  if (!ehPoderEspecialista(idHabilidade)) return idHabilidade;
  return idHabilidade.slice(PREFIXO_PODER_ESPECIALISTA.length).split(":")[0] ?? idHabilidade;
}

/**
 * NEX que abrem vaga: os seis marcos da Tabela 1.4 (15/30/45/60/75/90) mais a
 * **Versatilidade** em 50%, que dá a escolha entre um poder de especialista ou
 * o primeiro poder de uma trilha que não a sua.
 */
const MARCOS_VAGA_PODER: readonly number[] = [
  ...MARCOS_PODER_ESPECIALISTA,
  NEX_VERSATILIDADE,
].sort((a, b) => a - b);

/** Quantas vagas de poder o NEX atual libera (0 a 7, com a Versatilidade). */
export function vagasDePoderEspecialista(nex: number): number {
  return MARCOS_VAGA_PODER.filter((marco) => nex >= marco).length;
}

/** `true` quando a sétima vaga vem da Versatilidade (NEX 50%). */
export function vagaDaVersatilidadeEspecialista(nex: number): boolean {
  return concedeVersatilidade(nex);
}

/** Próximo NEX em que uma vaga nova é liberada (`null` quando já são todas). */
export function proximaVagaDePoderEspecialista(nex: number): number | null {
  return MARCOS_VAGA_PODER.find((marco) => nex < marco) ?? null;
}

/**
 * Poderes já liberados pelo NEX, na ordem do catálogo.
 *
 * Todos os 15 têm `nexMinimo: 15`, então o corte por NEX serve para o dia em
 * que algum poder exigir um marco maior.
 */
export function poderesEspecialistaLiberadosPorNex(nex: number): readonly PoderEspecialista[] {
  return PODERES_ESPECIALISTA.filter((poder) => poder.nexMinimo <= nex);
}

/** Uma ocorrência de poder na ficha (repetíveis aparecem mais de uma vez). */
export interface PoderEspecialistaNaFicha {
  /** Id da habilidade (`poder_esp:<chave>` ou `poder_esp:<chave>:N`). */
  id: string;
  /** Qual escolha do mesmo poder é (1 na primeira vez). */
  ocorrencia: number;
  poder: PoderEspecialista;
}

/** Poderes escolhidos que estão na ficha, na ordem em que aparecem. */
export function poderesEspecialistaEscolhidos(ficha: Ficha): PoderEspecialistaNaFicha[] {
  const contagem = new Map<string, number>();
  const lista: PoderEspecialistaNaFicha[] = [];

  for (const habilidade of ficha.habilidades) {
    if (!ehPoderEspecialista(habilidade.id)) continue;
    const chave = chaveDoPoderEspecialista(habilidade.id);
    const poder = poderEspecialistaPorChave(chave);
    if (poder === null) continue;
    const ocorrencia = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, ocorrencia);
    lista.push({ id: habilidade.id, ocorrencia, poder });
  }

  return lista;
}

/** Quantas vezes um poder já foi escolhido. */
export function ocorrenciasDoPoderEspecialista(ficha: Ficha, chave: string): number {
  return ficha.habilidades.filter(
    (habilidade) =>
      ehPoderEspecialista(habilidade.id) && chaveDoPoderEspecialista(habilidade.id) === chave
  ).length;
}

/** Vagas ocupadas e total liberado no NEX atual. */
export function resumoVagasDePoderEspecialista(ficha: Ficha): { usadas: number; total: number } {
  return {
    usadas: poderesEspecialistaEscolhidos(ficha).length,
    total: vagasDePoderEspecialista(ficha.progressao.nex),
  };
}

/** Um pré-requisito não atendido, já em PT-BR e pronto para a interface. */
export interface PendenciaPoderEspecialista {
  texto: string;
}

/** Nome legível da perícia usada em pré-requisito. */
const ROTULOS_PERICIA: Record<string, string> = {
  tecnologia: "Tecnologia",
  crime: "Crime",
  atletismo: "Atletismo",
  luta: "Luta",
  pontaria: "Pontaria",
  atualidades: "Atualidades",
  diplomacia: "Diplomacia",
  enganacao: "Enganação",
  intimidacao: "Intimidação",
  intuicao: "Intuição",
};

function rotuloPericia(chave: string): string {
  return ROTULOS_PERICIA[chave] ?? chave;
}

/** Verifica atributos, NEX, perícias treinadas e outros poderes exigidos. */
export function pendenciasDoPoderEspecialista(
  ficha: Ficha,
  poder: PoderEspecialista
): PendenciaPoderEspecialista[] {
  const pendencias: PendenciaPoderEspecialista[] = [];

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
    if (ocorrenciasDoPoderEspecialista(ficha, chaveExigida) === 0) {
      const exigido = poderEspecialistaPorChave(chaveExigida);
      pendencias.push({ texto: `Precisa do poder ${exigido?.nome ?? chaveExigida}.` });
    }
  }

  return pendencias;
}

/** `true` quando o poder pode ser escolhido agora (NEX e pré-requisitos). */
export function podeEscolherPoderEspecialista(
  ficha: Ficha,
  poder: PoderEspecialista
): { ok: boolean; erro: string | null } {
  if (poder.nexMinimo > ficha.progressao.nex) {
    return {
      ok: false,
      erro: `"${poder.nome}" fica disponível a partir do NEX ${poder.nexMinimo}%.`,
    };
  }

  const pendencias = pendenciasDoPoderEspecialista(ficha, poder);
  if (pendencias.length > 0) {
    return {
      ok: false,
      erro: `Pré-requisitos não atendidos: ${pendencias.map((item) => item.texto).join(" ")}`,
    };
  }

  return { ok: true, erro: null };
}

/** Monta a habilidade da ficha a partir do poder (id determinístico). */
export function criarHabilidadeDoPoderEspecialista(
  poder: PoderEspecialista,
  ocorrencia = 1
): Habilidade {
  return {
    id: idPoderEspecialista(poder.chave, ocorrencia),
    nome: poder.nome,
    descricao: poder.requisitosTexto ? `${poder.descricao}\n\n${poder.requisitosTexto}` : poder.descricao,
    custo: poder.custoPe,
    referenciaPagina: poder.referenciaPagina ?? null,
    arteId: poder.chave,
  };
}

/**
 * Adiciona o poder à ficha respeitando classe, NEX, pré-requisitos e vagas.
 *
 * Poderes `repetivel` ocupam outra vaga a cada escolha; os demais só entram uma
 * vez. Devolve sempre uma ficha (a mesma quando nada muda) e o motivo em PT-BR,
 * para a interface avisar em vez de falhar em silêncio.
 */
export function adicionarPoderEspecialista(
  ficha: Ficha,
  poder: PoderEspecialista
): { ficha: Ficha; erro: string | null } {
  if (ficha.classe !== "especialista") {
    return { ficha, erro: "Poderes de especialista são exclusivos da classe Especialista." };
  }

  const jaEscolhido = ocorrenciasDoPoderEspecialista(ficha, poder.chave);
  if (jaEscolhido > 0 && poder.repetivel !== true) {
    return { ficha, erro: `"${poder.nome}" já está na ficha.` };
  }

  const liberacao = podeEscolherPoderEspecialista(ficha, poder);
  if (!liberacao.ok) return { ficha, erro: liberacao.erro };

  const { usadas, total } = resumoVagasDePoderEspecialista(ficha);
  if (usadas >= total) {
    const proxima = proximaVagaDePoderEspecialista(ficha.progressao.nex);
    return {
      ficha,
      erro:
        total === 0
          ? `Poderes de especialista começam no NEX 15% (atual ${ficha.progressao.nex}%).`
          : `Você já usou as ${total} vagas de poder liberadas até o NEX ${ficha.progressao.nex}%.` +
            (proxima ? ` A próxima vaga chega no NEX ${proxima}%.` : ""),
    };
  }

  const habilidade = criarHabilidadeDoPoderEspecialista(poder, jaEscolhido + 1);
  return {
    ficha: { ...ficha, habilidades: [...ficha.habilidades, habilidade] },
    erro: null,
  };
}

/** Remove a ocorrência pelo id da habilidade (no-op quando não existe). */
export function removerPoderEspecialistaDaFicha(ficha: Ficha, idHabilidade: string): Ficha {
  if (!ficha.habilidades.some((habilidade) => habilidade.id === idHabilidade)) return ficha;
  return {
    ...ficha,
    habilidades: ficha.habilidades.filter((habilidade) => habilidade.id !== idHabilidade),
  };
}

/** Definição do poder a partir do id da habilidade (`null` quando não é do catálogo). */
export function poderEspecialistaDaHabilidade(idHabilidade: string): PoderEspecialista | null {
  if (!ehPoderEspecialista(idHabilidade)) return null;
  return poderEspecialistaPorChave(chaveDoPoderEspecialista(idHabilidade));
}
