/**
 * Poderes de ocultista na ficha — vagas por NEX, pré-requisitos e escolha.
 *
 * Regra (Tabela 1.5): o Ocultista escolhe **um** poder de ocultista em NEX 15%,
 * outro em NEX 30% e mais um a cada 15% de NEX subsequente (45%, 60%, 75% e
 * 90%) — seis vagas. Em **NEX 50%** a tabela concede, na mesma linha do aumento
 * de atributo, a **versatilidade**: pela regra geral da classe, ela troca a
 * trilha por um poder de classe a mais ("um poder de ocultista ou o primeiro
 * poder de uma trilha de ocultista que não a sua"); este app modela a primeira
 * opção, que é justamente a sétima vaga.
 *
 * Os poderes ficam no catálogo, mas **nunca entram sozinhos** na ficha: os ids
 * usam o prefixo próprio `poder_ocu:` e `sincronizarHabilidadesDeClasse` só
 * cuida de `classe:`.
 *
 * Poderes marcados `repetivel` (Transcender, Treinamento em Perícia) podem
 * ocupar mais de uma vaga: a primeira ocorrência usa `poder_ocu:<chave>`, as
 * seguintes `poder_ocu:<chave>:2`, `:3`… — ids distintos para a mesma definição.
 *
 * Espelha `src/lib/regras/poderesEspecialista.ts`, de propósito: mesma forma de
 * resultado (`{ ficha, erro }`), mesmas mensagens em PT-BR e mesma garantia de
 * não mexer em `habilidades` quando nada muda.
 *
 * Funções puras — sem DOM, store ou acesso à rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  MARCOS_PODER_OCULTISTA,
  PODERES_OCULTISTA,
  poderOcultistaPorChave,
} from "@/lib/dados/habilidades/poderesOcultista";
import type { PoderOcultista } from "@/lib/dados/habilidades/poderesOcultista";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { concedeVersatilidade, NEX_VERSATILIDADE } from "@/lib/regras/concessoesNex";
import type { Ficha, Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids das habilidades criadas a partir de um poder de ocultista. */
export const PREFIXO_PODER_OCULTISTA = "poder_ocu:";

/** Id determinístico do poder na ficha (`ocorrencia` 1 = sem sufixo). */
export function idPoderOcultista(chave: string, ocorrencia = 1): string {
  const base = `${PREFIXO_PODER_OCULTISTA}${chave}`;
  return ocorrencia > 1 ? `${base}:${ocorrencia}` : base;
}

/** `true` quando o id veio do catálogo de poderes de ocultista. */
export function ehPoderOcultista(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_PODER_OCULTISTA);
}

/**
 * Chave do poder a partir do id da habilidade
 * (`poder_ocu:transcender:2` → `transcender`).
 */
export function chaveDoPoderOcultista(idHabilidade: string): string {
  if (!ehPoderOcultista(idHabilidade)) return idHabilidade;
  return idHabilidade.slice(PREFIXO_PODER_OCULTISTA.length).split(":")[0] ?? idHabilidade;
}

/**
 * NEX que abrem vaga: os seis marcos da Tabela 1.5 (15/30/45/60/75/90) mais a
 * **versatilidade** em 50%, que dá a escolha entre um poder de ocultista ou o
 * primeiro poder de uma trilha que não a sua.
 */
const MARCOS_VAGA_PODER: readonly number[] = [
  ...MARCOS_PODER_OCULTISTA,
  NEX_VERSATILIDADE,
].sort((a, b) => a - b);

/** Quantas vagas de poder o NEX atual libera (0 a 7, com a versatilidade). */
export function vagasDePoderOcultista(nex: number): number {
  return MARCOS_VAGA_PODER.filter((marco) => nex >= marco).length;
}

/** `true` quando a sétima vaga vem da versatilidade (NEX 50%). */
export function vagaDaVersatilidadeOcultista(nex: number): boolean {
  return concedeVersatilidade(nex);
}

/** Próximo NEX em que uma vaga nova é liberada (`null` quando já são todas). */
export function proximaVagaDePoderOcultista(nex: number): number | null {
  return MARCOS_VAGA_PODER.find((marco) => nex < marco) ?? null;
}

/** Poderes já liberados pelo NEX, na ordem do catálogo. */
export function poderesOcultistaLiberadosPorNex(nex: number): readonly PoderOcultista[] {
  return PODERES_OCULTISTA.filter((poder) => poder.nexMinimo <= nex);
}

/** Uma ocorrência de poder na ficha (repetíveis aparecem mais de uma vez). */
export interface PoderOcultistaNaFicha {
  /** Id da habilidade (`poder_ocu:<chave>` ou `poder_ocu:<chave>:N`). */
  id: string;
  /** Qual escolha do mesmo poder é (1 na primeira vez). */
  ocorrencia: number;
  poder: PoderOcultista;
}

/** Poderes escolhidos que estão na ficha, na ordem em que aparecem. */
export function poderesOcultistaEscolhidos(ficha: Ficha): PoderOcultistaNaFicha[] {
  const contagem = new Map<string, number>();
  const lista: PoderOcultistaNaFicha[] = [];

  for (const habilidade of ficha.habilidades) {
    if (!ehPoderOcultista(habilidade.id)) continue;
    const chave = chaveDoPoderOcultista(habilidade.id);
    const poder = poderOcultistaPorChave(chave);
    if (poder === null) continue;
    const ocorrencia = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, ocorrencia);
    lista.push({ id: habilidade.id, ocorrencia, poder });
  }

  return lista;
}

/** Quantas vezes um poder já foi escolhido. */
export function ocorrenciasDoPoderOcultista(ficha: Ficha, chave: string): number {
  return ficha.habilidades.filter(
    (habilidade) =>
      ehPoderOcultista(habilidade.id) && chaveDoPoderOcultista(habilidade.id) === chave
  ).length;
}

/** Vagas ocupadas e total liberado no NEX atual. */
export function resumoVagasDePoderOcultista(ficha: Ficha): { usadas: number; total: number } {
  return {
    usadas: poderesOcultistaEscolhidos(ficha).length,
    total: vagasDePoderOcultista(ficha.progressao.nex),
  };
}

/** Um pré-requisito não atendido, já em PT-BR e pronto para a interface. */
export interface PendenciaPoderOcultista {
  texto: string;
}

/** Nome legível da perícia usada em pré-requisito. */
const ROTULOS_PERICIA: Record<string, string> = {
  ocultismo: "Ocultismo",
  vontade: "Vontade",
  investigacao: "Investigação",
  intuicao: "Intuição",
  atualidades: "Atualidades",
  tecnologia: "Tecnologia",
  religiao: "Religião",
  diplomacia: "Diplomacia",
  enganacao: "Enganação",
  intimidacao: "Intimidação",
};

function rotuloPericia(chave: string): string {
  return ROTULOS_PERICIA[chave] ?? chave;
}

/** Verifica atributos, NEX, perícias treinadas e outros poderes exigidos. */
export function pendenciasDoPoderOcultista(
  ficha: Ficha,
  poder: PoderOcultista
): PendenciaPoderOcultista[] {
  const pendencias: PendenciaPoderOcultista[] = [];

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
    if (ocorrenciasDoPoderOcultista(ficha, chaveExigida) === 0) {
      const exigido = poderOcultistaPorChave(chaveExigida);
      pendencias.push({ texto: `Precisa do poder ${exigido?.nome ?? chaveExigida}.` });
    }
  }

  return pendencias;
}

/** `true` quando o poder pode ser escolhido agora (NEX e pré-requisitos). */
export function podeEscolherPoderOcultista(
  ficha: Ficha,
  poder: PoderOcultista
): { ok: boolean; erro: string | null } {
  if (poder.nexMinimo > ficha.progressao.nex) {
    return {
      ok: false,
      erro: `"${poder.nome}" fica disponível a partir do NEX ${poder.nexMinimo}%.`,
    };
  }

  const pendencias = pendenciasDoPoderOcultista(ficha, poder);
  if (pendencias.length > 0) {
    return {
      ok: false,
      erro: `Pré-requisitos não atendidos: ${pendencias.map((item) => item.texto).join(" ")}`,
    };
  }

  return { ok: true, erro: null };
}

/** Monta a habilidade da ficha a partir do poder (id determinístico). */
export function criarHabilidadeDoPoderOcultista(
  poder: PoderOcultista,
  ocorrencia = 1
): Habilidade {
  return {
    id: idPoderOcultista(poder.chave, ocorrencia),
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
export function adicionarPoderOcultista(
  ficha: Ficha,
  poder: PoderOcultista
): { ficha: Ficha; erro: string | null } {
  if (ficha.classe !== "ocultista") {
    return { ficha, erro: "Poderes de ocultista são exclusivos da classe Ocultista." };
  }

  const jaEscolhido = ocorrenciasDoPoderOcultista(ficha, poder.chave);
  if (jaEscolhido > 0 && poder.repetivel !== true) {
    return { ficha, erro: `"${poder.nome}" já está na ficha.` };
  }

  const liberacao = podeEscolherPoderOcultista(ficha, poder);
  if (!liberacao.ok) return { ficha, erro: liberacao.erro };

  const { usadas, total } = resumoVagasDePoderOcultista(ficha);
  if (usadas >= total) {
    const proxima = proximaVagaDePoderOcultista(ficha.progressao.nex);
    return {
      ficha,
      erro:
        total === 0
          ? `Poderes de ocultista começam no NEX 15% (atual ${ficha.progressao.nex}%).`
          : `Você já usou as ${total} vagas de poder liberadas até o NEX ${ficha.progressao.nex}%.` +
            (proxima ? ` A próxima vaga chega no NEX ${proxima}%.` : ""),
    };
  }

  const habilidade = criarHabilidadeDoPoderOcultista(poder, jaEscolhido + 1);
  return {
    ficha: { ...ficha, habilidades: [...ficha.habilidades, habilidade] },
    erro: null,
  };
}

/** Remove a ocorrência pelo id da habilidade (no-op quando não existe). */
export function removerPoderOcultistaDaFicha(ficha: Ficha, idHabilidade: string): Ficha {
  if (!ficha.habilidades.some((habilidade) => habilidade.id === idHabilidade)) return ficha;
  return {
    ...ficha,
    habilidades: ficha.habilidades.filter((habilidade) => habilidade.id !== idHabilidade),
  };
}

/** Definição do poder a partir do id da habilidade (`null` quando não é do catálogo). */
export function poderOcultistaDaHabilidade(idHabilidade: string): PoderOcultista | null {
  if (!ehPoderOcultista(idHabilidade)) return null;
  return poderOcultistaPorChave(chaveDoPoderOcultista(idHabilidade));
}
