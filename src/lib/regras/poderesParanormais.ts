/**
 * Poderes paranormais na ficha — vaga de Transcender, pré-requisitos de
 * elemento e benefício de Afinidade.
 *
 * Regra modelada:
 *  - cada ocorrência de **Transcender** (Combatente, Especialista ou Ocultista)
 *    libera **um** poder paranormal;
 *  - pré-requisitos como "Morte 2" contam **outros** poderes paranormais do
 *    mesmo elemento já presentes na ficha;
 *  - cada poder pode ser escolhido uma vez, exceto **Aprender Ritual**
 *    (repetível pelo material) e a **segunda escolha com Afinidade** de um
 *    poder do elemento afinado;
 *  - a segunda escolha não inventa um campo novo: vira outra `Habilidade` com
 *    id `poder_par:<chave>:2` e a linha de Afinidade anexada à descrição.
 *
 * A ficha continua em `versaoSchema: "1.0.0"`: tudo vive em
 * `ficha.habilidades`, como as demais habilidades e poderes.
 *
 * Funções puras — sem DOM, store ou acesso à rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import {
  PODERES_PARANORMAIS,
  poderParanormalPorChave,
  ROTULO_ELEMENTO_PODER,
} from "@/lib/dados/habilidades/poderesParanormais";
import type {
  ElementoPoderParanormal,
  PoderParanormal,
} from "@/lib/dados/habilidades/poderesParanormais";
import type { Ficha, Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids das habilidades criadas a partir de um poder paranormal. */
export const PREFIXO_PODER_PARANORMAL = "poder_par:";

/** Prefixos dos poderes de classe que representam Transcender. */
const PREFIXOS_TRANSCENDER = ["poder:", "poder_esp:", "poder_ocu:"] as const;

/** Id determinístico do poder na ficha (`ocorrencia` 1 = sem sufixo). */
export function idPoderParanormal(chave: string, ocorrencia = 1): string {
  const base = `${PREFIXO_PODER_PARANORMAL}${chave}`;
  return ocorrencia > 1 ? `${base}:${ocorrencia}` : base;
}

/** `true` quando o id veio do catálogo de poderes paranormais. */
export function ehPoderParanormal(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_PODER_PARANORMAL);
}

/** Chave do poder a partir do id (`poder_par:sangue_vivo:2` → `sangue_vivo`). */
export function chaveDoPoderParanormal(idHabilidade: string): string {
  if (!ehPoderParanormal(idHabilidade)) return idHabilidade;
  return idHabilidade.slice(PREFIXO_PODER_PARANORMAL.length).split(":")[0] ?? idHabilidade;
}

/** `true` quando o id é uma ocorrência de Transcender de qualquer classe. */
export function ehTranscender(idHabilidade: string): boolean {
  return PREFIXOS_TRANSCENDER.some((prefixo) => {
    const sufixo = idHabilidade.slice(prefixo.length);
    if (!idHabilidade.startsWith(prefixo)) return false;
    return sufixo === "transcender" || /^transcender:\d+$/.test(sufixo);
  });
}

/** Quantas vezes o personagem escolheu Transcender (todas as classes). */
export function totalTranscender(ficha: Ficha): number {
  return ficha.habilidades.filter((habilidade) => ehTranscender(habilidade.id)).length;
}

/** Uma ocorrência de poder paranormal na ficha. */
export interface PoderParanormalNaFicha {
  id: string;
  /** Qual escolha do mesmo poder é (1 na primeira, 2 na cópia de Afinidade). */
  ocorrencia: number;
  poder: PoderParanormal;
  /** `true` quando é a segunda escolha com o benefício de Afinidade. */
  afinidade: boolean;
}

/** Poderes paranormais presentes na ficha, na ordem em que aparecem. */
export function poderesParanormaisEscolhidos(ficha: Ficha): PoderParanormalNaFicha[] {
  const contagem = new Map<string, number>();
  const lista: PoderParanormalNaFicha[] = [];

  for (const habilidade of ficha.habilidades) {
    if (!ehPoderParanormal(habilidade.id)) continue;
    const chave = chaveDoPoderParanormal(habilidade.id);
    const poder = poderParanormalPorChave(chave);
    if (poder === null) continue;
    const ocorrencia = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, ocorrencia);
    lista.push({
      id: habilidade.id,
      ocorrencia,
      poder,
      afinidade: ocorrencia > 1 && poder.repetivel !== true && poder.afinidade !== null,
    });
  }

  return lista;
}

/** Quantas vezes um poder já foi escolhido. */
export function ocorrenciasDoPoderParanormal(ficha: Ficha, chave: string): number {
  return ficha.habilidades.filter(
    (habilidade) =>
      ehPoderParanormal(habilidade.id) && chaveDoPoderParanormal(habilidade.id) === chave
  ).length;
}

/** Quantos poderes de um elemento já existem, opcionalmente ignorando a chave. */
export function contarPoderesDoElemento(
  ficha: Ficha,
  elemento: ElementoPoderParanormal,
  chaveIgnorada?: string
): number {
  return poderesParanormaisEscolhidos(ficha).filter(
    (item) => item.poder.elemento === elemento && item.poder.chave !== chaveIgnorada
  ).length;
}

/** Vagas de Transcender ocupadas e disponíveis. */
export function resumoVagasParanormais(ficha: Ficha): {
  usadas: number;
  total: number;
  livres: number;
} {
  const total = totalTranscender(ficha);
  const usadas = poderesParanormaisEscolhidos(ficha).length;
  return { usadas, total, livres: Math.max(0, total - usadas) };
}

/** Rótulo do elemento do poder, incluindo o caso geral. */
export function rotuloElementoDoPoder(poder: PoderParanormal): string {
  return ROTULO_ELEMENTO_PODER[poder.elemento];
}

/** Um pré-requisito não atendido, já em PT-BR e pronto para a interface. */
export interface PendenciaPoderParanormal {
  texto: string;
}

/**
 * Pré-requisitos do poder para a ficha atual.
 *
 * A cópia de Afinidade exige que o elemento afinado seja o do poder e que ele
 * ainda não tenha sido escolhido duas vezes. `Aprender Ritual` é a única
 * repetição comum permitida pelo material.
 */
export function pendenciasDoPoderParanormal(
  ficha: Ficha,
  poder: PoderParanormal
): PendenciaPoderParanormal[] {
  const pendencias: PendenciaPoderParanormal[] = [];
  const vagas = resumoVagasParanormais(ficha);
  const ocorrencias = ocorrenciasDoPoderParanormal(ficha, poder.chave);

  if (vagas.total === 0) {
    pendencias.push({
      texto: "Adicione Transcender antes de escolher um poder paranormal.",
    });
  } else if (vagas.livres === 0) {
    pendencias.push({
      texto: `Todos os ${vagas.total} Transcender já estão ocupados por um poder paranormal.`,
    });
  }

  const segundaComAfinidade =
    ocorrencias === 1 &&
    poder.repetivel !== true &&
    poder.afinidade !== null &&
    ficha.progressao.afinidadeElemento === poder.elemento;

  if (ocorrencias > 0 && poder.repetivel !== true && !segundaComAfinidade) {
    if (poder.afinidade === null) {
      pendencias.push({ texto: `"${poder.nome}" já está na ficha e não é repetível.` });
    } else {
      pendencias.push({
        texto: `"${poder.nome}" já foi escolhido; a segunda vez exige Afinidade com ${ROTULO_ELEMENTO_PODER[poder.elemento]}.`,
      });
    }
  }

  const requisito = poder.requisitoElemento;
  if (requisito) {
    const outros = contarPoderesDoElemento(ficha, requisito.elemento, poder.chave);
    if (outros < requisito.quantidade) {
      pendencias.push({
        texto: `Precisa de ${requisito.quantidade} outro(s) poder(es) de ${
          ROTULO_ELEMENTO_PODER[requisito.elemento]
        } (atual ${outros}).`,
      });
    }
  }

  return pendencias;
}

/** `true` quando o poder pode ser escolhido agora. */
export function podeEscolherPoderParanormal(
  ficha: Ficha,
  poder: PoderParanormal
): { ok: boolean; erro: string | null } {
  const pendencias = pendenciasDoPoderParanormal(ficha, poder);
  if (pendencias.length > 0) {
    return {
      ok: false,
      erro: `Pré-requisitos não atendidos: ${pendencias.map((item) => item.texto).join(" ")}`,
    };
  }
  return { ok: true, erro: null };
}

/** Monta a habilidade da ficha a partir do poder (id determinístico). */
export function criarHabilidadeDoPoderParanormal(
  poder: PoderParanormal,
  ocorrencia = 1
): Habilidade {
  const comAfinidade = ocorrencia > 1 && poder.repetivel !== true && poder.afinidade !== null;
  const partes = [poder.descricao];

  if (poder.requisitosTexto) partes.push(poder.requisitosTexto);
  if (comAfinidade) partes.push(`Afinidade: ${poder.afinidade}`);

  return {
    id: idPoderParanormal(poder.chave, ocorrencia),
    nome: comAfinidade ? `${poder.nome} (Afinidade)` : poder.nome,
    descricao: partes.join("\n\n"),
    custo: poder.custoPe,
    referenciaPagina: poder.referenciaPagina,
    origemCatalogoId: idPoderParanormal(poder.chave),
  };
}

/**
 * Adiciona um poder paranormal. Devolve a ficha intacta e o erro em PT-BR
 * quando não há vaga, o pré-requisito não foi cumprido ou a repetição não é
 * permitida.
 */
export function adicionarPoderParanormal(
  ficha: Ficha,
  poder: PoderParanormal
): { ficha: Ficha; erro: string | null; ocorrencia: number } {
  const resultado = podeEscolherPoderParanormal(ficha, poder);
  if (!resultado.ok) {
    return { ficha, erro: resultado.erro, ocorrencia: 0 };
  }

  const ocorrencia = ocorrenciasDoPoderParanormal(ficha, poder.chave) + 1;
  const habilidade = criarHabilidadeDoPoderParanormal(poder, ocorrencia);

  return {
    ficha: { ...ficha, habilidades: [...ficha.habilidades, habilidade] },
    erro: null,
    ocorrencia,
  };
}

/** Catálogo completo na ordem do material. */
export const CATALOGO_PODERES_PARANORMAIS = PODERES_PARANORMAIS;
