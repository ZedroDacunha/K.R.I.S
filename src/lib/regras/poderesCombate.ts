/**
 * Poderes de combatente na ficha — vagas por NEX, pré-requisitos e escolha.
 *
 * Regra: o Combatente escolhe **um** poder de combatente em NEX 15%, outro em
 * NEX 30% e mais um a cada 15% de NEX subsequente (45%, 60%, 75% e 90%). Os
 * poderes ficam disponíveis no catálogo, mas **nunca entram sozinhos** na
 * ficha: `sincronizarHabilidadesDeClasse` só cuida do prefixo `classe:` e
 * ignora o prefixo `poder:` daqui.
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
import type { Ficha, Habilidade } from "@/schemas/ficha";

/** Prefixo dos ids das habilidades criadas a partir de um poder de combatente. */
export const PREFIXO_PODER_COMBATE = "poder:";

/** Id determinístico do poder na ficha. */
export function idPoderCombate(chave: string): string {
  return `${PREFIXO_PODER_COMBATE}${chave}`;
}

/** `true` quando o id veio do catálogo de poderes de combatente. */
export function ehPoderCombate(idHabilidade: string): boolean {
  return idHabilidade.startsWith(PREFIXO_PODER_COMBATE);
}

/** Chave do poder a partir do id da habilidade (`poder:golpe_pesado` → `golpe_pesado`). */
export function chaveDoPoderCombate(idHabilidade: string): string {
  return ehPoderCombate(idHabilidade) ? idHabilidade.slice(PREFIXO_PODER_COMBATE.length) : idHabilidade;
}

/** Quantas vagas de poder o NEX atual libera (0 a 6). */
export function vagasDePoderCombate(nex: number): number {
  return MARCOS_PODER_COMBATE.filter((marco) => nex >= marco).length;
}

/** Próximo NEX em que uma vaga nova é liberada (`null` quando já são todas). */
export function proximaVagaDePoderCombate(nex: number): number | null {
  return MARCOS_PODER_COMBATE.find((marco) => nex < marco) ?? null;
}

/** Poderes já liberados pelo NEX, na ordem do catálogo. */
export function poderesLiberadosPorNex(nex: number): readonly PoderCombate[] {
  return PODERES_COMBATE.filter((poder) => poder.nexMinimo <= nex);
}

/** Poderes escolhidos que estão na ficha, na ordem do catálogo. */
export function poderesEscolhidos(ficha: Ficha): PoderCombate[] {
  const ids = new Set(ficha.habilidades.map((habilidade) => habilidade.id));
  return PODERES_COMBATE.filter((poder) => ids.has(idPoderCombate(poder.chave)));
}

/** Vagas ocupadas e total liberado no NEX atual. */
export function resumoVagasDePoder(ficha: Ficha): { usadas: number; total: number } {
  return { usadas: poderesEscolhidos(ficha).length, total: vagasDePoderCombate(ficha.progressao.nex) };
}

/** Um pré-requisito não atendido, já em PT-BR e pronto para a interface. */
export interface PendenciaPoder {
  texto: string;
}

/** Verifica atributos, NEX e perícias treinadas exigidas pelo poder. */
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
      const nomes = pericias.chaves.map((chave) => rotuloPericia(ficha, chave)).join(" ou ");
      pendencias.push({ texto: `Precisa de treinamento em ${nomes}.` });
    }
  }

  return pendencias;
}

/** Nome legível da perícia (cai para a chave quando a edição não a define). */
function rotuloPericia(ficha: Ficha, chave: string): string {
  const mapa: Record<string, string> = { luta: "Luta", pontaria: "Pontaria", iniciativa: "Iniciativa" };
  void ficha;
  return mapa[chave] ?? chave;
}

/** `true` quando o poder pode ser escolhido agora (NEX, pré-requisitos e vagas). */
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
export function criarHabilidadeDoPoder(poder: PoderCombate): Habilidade {
  return {
    id: idPoderCombate(poder.chave),
    nome: poder.nome,
    descricao: poder.requisitosTexto ? `${poder.descricao}\n\n${poder.requisitosTexto}` : poder.descricao,
    custo: poder.custoPe,
    referenciaPagina: poder.referenciaPagina ?? null,
  };
}

/**
 * Adiciona o poder à ficha respeitando classe, NEX, pré-requisitos e vagas.
 *
 * Devolve sempre uma ficha (a mesma quando nada muda) e o motivo em PT-BR,
 * para a interface avisar em vez de falhar em silêncio.
 */
export function adicionarPoderCombate(
  ficha: Ficha,
  poder: PoderCombate
): { ficha: Ficha; erro: string | null } {
  if (ficha.classe !== "combatente") {
    return { ficha, erro: "Poderes de combatente são exclusivos da classe Combatente." };
  }

  if (ficha.habilidades.some((habilidade) => habilidade.id === idPoderCombate(poder.chave))) {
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

  return {
    ficha: { ...ficha, habilidades: [...ficha.habilidades, criarHabilidadeDoPoder(poder)] },
    erro: null,
  };
}

/** Remove o poder da ficha (no-op quando ele não está lá). */
export function removerPoderCombate(ficha: Ficha, chave: string): Ficha {
  const id = idPoderCombate(chave);
  if (!ficha.habilidades.some((habilidade) => habilidade.id === id)) return ficha;
  return { ...ficha, habilidades: ficha.habilidades.filter((habilidade) => habilidade.id !== id) };
}

/** Definição do poder a partir do id da habilidade (`null` quando não é do catálogo). */
export function poderDaHabilidade(idHabilidade: string): PoderCombate | null {
  if (!ehPoderCombate(idHabilidade)) return null;
  return poderCombatePorChave(chaveDoPoderCombate(idHabilidade));
}
