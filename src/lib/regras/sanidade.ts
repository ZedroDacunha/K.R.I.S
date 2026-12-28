/**
 * Sanidade, Dano Mental e Insanidade — motor puro de regras.
 *
 * Este arquivo **não conhece React, Zustand, DOM, IndexedDB nem Supabase**.
 * Recebe números e condições e devolve o próximo estado, para que a ficha, a
 * ficha compartilhada e a impressão usem a mesma matemática.
 *
 * Regras implementadas:
 *  - Perturbado é `sanMax > 0 && sanAtual * 2 < sanMax` (menos da metade,
 *    estritamente) e não aplica penalidade automática;
 *  - Dano Mental reduz SAN, consome SAN temporária antes da atual e aceita
 *    Resistência Mental;
 *  - chegar a 0 SAN inicia Enlouquecendo, com contador de 0 a 3 rodadas;
 *  - estabilizar encerra apenas Enlouquecendo, sem curar SAN e sem zerar o
 *    contador da cena;
 *  - na terceira rodada sem estabilização o personagem fica Insano;
 *  - Insano é terminal para a mesa: a ficha é entregue ao mestre. A função de
 *    reversão existe apenas para corrigir um engano, como em Ferimentos;
 *  - as condições automáticas usam ids determinísticos `sistema-sanidade-*`
 *    e preservam as condições livres e as de Ferimentos & Morte.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Condicao } from "@/schemas/ficha";
import { ehCondicaoSistemaSanidade } from "./condicoesSistema";

export { ehCondicaoSistemaSanidade } from "./condicoesSistema";

/** Rodadas para estabilizar alguém que chegou a 0 SAN. */
export const LIMITE_RODADAS_ENLOUQUECENDO = 3;

/** Ids reservados das condições automáticas de Sanidade. */
export const ID_CONDICAO_ENLOUQUECENDO = "sistema-sanidade-enlouquecendo";
export const ID_CONDICAO_ESTABILIZADO = "sistema-sanidade-estabilizado";
export const ID_CONDICAO_INSANO = "sistema-sanidade-insano";
export const ID_CONDICAO_RODADAS_ENLOUQUECENDO = "sistema-sanidade-rodadas-enlouquecendo";

/** Estado mental derivado das condições persistidas e da SAN atual. */
export interface EstadoSanidade {
  /** `sanMax > 0 && sanAtual * 2 < sanMax`. */
  perturbado: boolean;
  /** Chegou a 0 SAN e ainda pode ser estabilizado nesta cena. */
  enlouquecendo: boolean;
  /** Chegou a 0 SAN e foi estabilizado; não está mais na contagem. */
  estabilizado: boolean;
  /** Terceira rodada sem estabilização: personagem injogável. */
  insano: boolean;
  /** Rodadas enlouquecendo nesta cena, sempre entre 0 e 3. */
  rodadasEnlouquecendo: number;
}

/** Tipo de alteração escolhida no modal de Sanidade. */
export type TipoAlteracaoSanidade = "danoMental" | "cura";

/** Entrada da aplicação de dano mental ou cura de Sanidade. */
export interface EntradaAlteracaoSanidade {
  tipo: TipoAlteracaoSanidade;
  /** Valor bruto informado pelo usuário; é truncado para inteiro. */
  valor: number;
  sanAtual: number;
  sanMax: number;
  sanTemporario?: number;
  condicoes?: readonly Condicao[];
  /** Resistência Mental (apenas Dano Mental). Negativo conta como 0. */
  resistenciaMental?: number;
  /** Quando `true`, o dano mental não consome a SAN temporária. */
  ignorarTemporarios?: boolean;
}

/** Resultado completo de uma alteração de Sanidade. */
export interface ResultadoAlteracaoSanidade {
  sanAtual: number;
  sanTemporario: number;
  /** Dano após Resistência Mental (ou cura efetiva). */
  valorEfetivo: number;
  /** Quanto do dano foi absorvido pela SAN temporária. */
  absorvidoTemporario: number;
  /** Quanto efetivamente saiu da SAN atual (ou entrou, no caso de cura). */
  aplicadoNaSanidade: number;
  estado: EstadoSanidade;
  /** Condições já sincronizadas, prontas para gravar em `ficha.condicoes`. */
  condicoes: Condicao[];
  /** Mensagens curtas em PT-BR para a interface. */
  eventos: string[];
}

/** Resultado de uma edição direta da SAN (botões −5/−1/+1/+5 e campo). */
export interface ResultadoAjusteSanidadeDireto {
  sanAtual: number;
  estado: EstadoSanidade;
  condicoes: Condicao[];
}

/**
 * Maior valor inteiro de SAN que ainda conta como Perturbado.
 *
 * A regra é "menos da metade", então metade exata **não** conta. Para 27, o
 * limiar é 13 (`2 × 13 = 26 < 27`); para 28, também 13.
 */
export function limiarPerturbado(sanMax: number): number {
  if (!Number.isFinite(sanMax) || sanMax <= 0) return 0;
  return Math.max(0, Math.ceil(sanMax / 2) - 1);
}

/** `true` quando a SAN está estritamente abaixo da metade do máximo. */
export function estaPerturbado(sanAtual: number, sanMax: number): boolean {
  if (!Number.isFinite(sanAtual) || !Number.isFinite(sanMax) || sanMax <= 0) return false;
  const atual = Math.max(0, Math.floor(sanAtual));
  return atual <= limiarPerturbado(sanMax);
}

function normalizarNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function limitarRodadas(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.max(0, Math.min(LIMITE_RODADAS_ENLOUQUECENDO, Math.trunc(valor)));
}

/** Lê um contador no formato "2/3" ou "2 rodadas" de uma condição antiga. */
function lerRodadasDoTexto(texto: string | null, nome: string): number | null {
  const fontes = [texto ?? "", nome];
  for (const fonte of fontes) {
    const fracao = fonte.match(/(\d+)\s*\/\s*(\d+)/);
    if (fracao) {
      const valor = Number(fracao[1]);
      if (Number.isFinite(valor)) return valor;
    }
    const rodadas = fonte.match(/(\d+)\s+rodadas?/i);
    if (rodadas) {
      const valor = Number(rodadas[1]);
      if (Number.isFinite(valor)) return valor;
    }
  }
  return null;
}

/**
 * Lê o estado mental das condições persistidas.
 *
 * Aceita os ids determinísticos `sistema-sanidade-*` e condições antigas
 * criadas à mão com os nomes "Enlouquecendo", "Enlouquecido", "Insano" e
 * "Enlouquecimento estabilizado". O contador é lido da duração (`"2/3"`,
 * `"2/3 rodadas na cena"`) e limitado a 0..3.
 */
export function lerEstadoSanidade(
  condicoes: readonly Condicao[] = [],
  sanAtual = 0,
  sanMax = 0
): EstadoSanidade {
  let enlouquecendo = false;
  let estabilizado = false;
  let insano = false;
  let rodadasEnlouquecendo = 0;

  for (const condicao of condicoes) {
    const nome = normalizarNome(condicao.nome);
    const id = condicao.id;

    if (id === ID_CONDICAO_INSANO || nome === "insano" || nome === "insana") insano = true;
    if (id === ID_CONDICAO_ESTABILIZADO || nome === "enlouquecimento estabilizado") {
      estabilizado = true;
    }
    if (
      id === ID_CONDICAO_ENLOUQUECENDO ||
      id === ID_CONDICAO_ESTABILIZADO ||
      id === ID_CONDICAO_RODADAS_ENLOUQUECENDO ||
      nome === "enlouquecendo" ||
      nome === "enlouquecido" ||
      nome === "enlouquecimento estabilizado"
    ) {
      enlouquecendo = true;
      const lido = lerRodadasDoTexto(condicao.duracao, condicao.nome);
      if (lido !== null) rodadasEnlouquecendo = Math.max(rodadasEnlouquecendo, limitarRodadas(lido));
    }
  }

  const atual = Number.isFinite(sanAtual) ? Math.max(0, Math.floor(sanAtual)) : 0;
  const maximo = Number.isFinite(sanMax) ? Math.max(0, Math.floor(sanMax)) : 0;

  // SAN acima de 0 encerra a emergência e a estabilização; Insano permanece.
  if (atual > 0) {
    enlouquecendo = false;
    estabilizado = false;
    rodadasEnlouquecendo = 0;
  } else if (!insano && maximo > 0) {
    if (estabilizado) {
      enlouquecendo = false;
    } else if (atual === 0) {
      enlouquecendo = true;
    }
  }

  if (insano) {
    enlouquecendo = false;
    if (rodadasEnlouquecendo < LIMITE_RODADAS_ENLOUQUECENDO) {
      rodadasEnlouquecendo = LIMITE_RODADAS_ENLOUQUECENDO;
    }
  } else if (enlouquecendo && rodadasEnlouquecendo >= LIMITE_RODADAS_ENLOUQUECENDO) {
    enlouquecendo = false;
    insano = true;
  }

  return {
    perturbado: estaPerturbado(atual, maximo),
    enlouquecendo,
    estabilizado,
    insano,
    rodadasEnlouquecendo,
  };
}

function criarCondicaoSistema(
  id: string,
  nome: string,
  descricao: string,
  duracao: string | null
): Condicao {
  return { id, nome, descricao, duracao };
}

/**
 * Substitui apenas as condições automáticas de Sanidade, preservando ordem e
 * conteúdo das condições livres e das condições de Ferimentos & Morte.
 */
export function sincronizarCondicoesSanidade(
  condicoes: readonly Condicao[],
  estado: EstadoSanidade
): Condicao[] {
  const livres = condicoes.filter((condicao) => !ehCondicaoSistemaSanidade(condicao.id));
  const sistema: Condicao[] = [];
  const rodadas = limitarRodadas(estado.rodadasEnlouquecendo);

  if (estado.insano) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_INSANO,
        "Insano",
        "Sanidade 0 sem estabilização em três rodadas. O personagem fica injogável e a ficha é entregue ao mestre. Reverter apenas para corrigir um engano.",
        null
      )
    );
  } else if (estado.enlouquecendo) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_ENLOUQUECENDO,
        "Enlouquecendo",
        `Chegou a 0 SAN. Estabilize em até ${LIMITE_RODADAS_ENLOUQUECENDO} rodadas ou o personagem fica Insano.`,
        `${rodadas}/${LIMITE_RODADAS_ENLOUQUECENDO} rodadas na cena`
      )
    );
  } else if (estado.estabilizado) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_ESTABILIZADO,
        "Enlouquecimento estabilizado",
        "Sanidade 0, mas estabilizado antes da terceira rodada. Cura de pelo menos 1 SAN encerra este estado.",
        `${rodadas}/${LIMITE_RODADAS_ENLOUQUECENDO} rodadas`
      )
    );
  } else if (rodadas > 0) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_RODADAS_ENLOUQUECENDO,
        "Rodadas enlouquecendo",
        "Contador de rodadas enlouquecendo nesta cena. Zera em Nova cena.",
        `${rodadas}/${LIMITE_RODADAS_ENLOUQUECENDO}`
      )
    );
  }

  return [...livres, ...sistema];
}

function numeroNaoNegativo(valor: number): number {
  if (!Number.isFinite(valor) || valor < 0) return 0;
  return Math.floor(valor);
}

function inteiroNaoNegativo(valor: number, rotulo: string): number {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error(`${rotulo} deve ser um número finito maior ou igual a zero.`);
  }
  return Math.floor(valor);
}

/**
 * Aplica Dano Mental ou Cura de Sanidade.
 *
 * Dano Mental: `max(0, valor - Resistência Mental)`, consumindo a SAN
 * temporária antes da atual. Cura é limitada à SAN máxima e encerra
 * Enlouquecendo/estabilização. Personagem Insano não recebe alteração.
 */
export function aplicarAlteracaoSanidade(
  entrada: EntradaAlteracaoSanidade
): ResultadoAlteracaoSanidade {
  if (entrada.tipo !== "danoMental" && entrada.tipo !== "cura") {
    throw new Error("Tipo de alteração de Sanidade inválido.");
  }

  const condicoes = [...(entrada.condicoes ?? [])];
  const sanMax = numeroNaoNegativo(entrada.sanMax);
  let sanAtual = Math.max(0, numeroNaoNegativo(entrada.sanAtual));
  let sanTemporario = Math.max(0, numeroNaoNegativo(entrada.sanTemporario ?? 0));
  const valor = inteiroNaoNegativo(entrada.valor, "Valor");
  const estadoInicial = lerEstadoSanidade(condicoes, sanAtual, sanMax);

  if (estadoInicial.insano) {
    return {
      sanAtual,
      sanTemporario,
      valorEfetivo: 0,
      absorvidoTemporario: 0,
      aplicadoNaSanidade: 0,
      estado: estadoInicial,
      condicoes: sincronizarCondicoesSanidade(condicoes, estadoInicial),
      eventos: ["Personagem insano: reverta a insanidade apenas para corrigir um engano."],
    };
  }

  let valorEfetivo = 0;
  let absorvidoTemporario = 0;
  let aplicadoNaSanidade = 0;
  let estado: EstadoSanidade = estadoInicial;
  const eventos: string[] = [];

  if (entrada.tipo === "cura") {
    const espaco = Math.max(0, sanMax - sanAtual);
    valorEfetivo = Math.min(valor, espaco);
    aplicadoNaSanidade = valorEfetivo;
    sanAtual = Math.min(sanMax, sanAtual + valorEfetivo);

    if (valorEfetivo >= 1) {
      estado = {
        ...estado,
        perturbado: estaPerturbado(sanAtual, sanMax),
        enlouquecendo: false,
        estabilizado: false,
        rodadasEnlouquecendo: 0,
      };
      eventos.push("A cura encerrou Enlouquecendo e a estabilização.");
    } else if (valor === 0) {
      eventos.push("Nenhuma cura informada.");
    } else {
      eventos.push("A Sanidade já está no máximo: a cura não teve efeito.");
    }
  } else {
    const resistencia = Math.max(0, Math.floor(entrada.resistenciaMental ?? 0));
    valorEfetivo = Math.max(0, valor - resistencia);

    if (!entrada.ignorarTemporarios) {
      absorvidoTemporario = Math.min(sanTemporario, valorEfetivo);
      sanTemporario -= absorvidoTemporario;
    }

    const restante = valorEfetivo - absorvidoTemporario;
    aplicadoNaSanidade = Math.min(sanAtual, restante);
    const sanAnterior = sanAtual;
    sanAtual = Math.max(0, sanAtual - restante);

    if (valorEfetivo === 0) {
      eventos.push("Nenhum dano passou pela Resistência Mental.");
    } else if (absorvidoTemporario > 0) {
      eventos.push(`${absorvidoTemporario} de dano absorvido pela SAN temporária.`);
    }

    const chegouAZero = sanAtual === 0 && sanAnterior > 0;
    if (chegouAZero) {
      estado = {
        ...estado,
        enlouquecendo: true,
        estabilizado: false,
        rodadasEnlouquecendo: 0,
      };
      eventos.push(
        `O agente chegou a 0 SAN: está enlouquecendo. Estabilize em até ${LIMITE_RODADAS_ENLOUQUECENDO} rodadas.`
      );
    }
  }

  estado = {
    ...estado,
    perturbado: estaPerturbado(sanAtual, sanMax),
  };
  const condicoesFinais = sincronizarCondicoesSanidade(condicoes, estado);

  return {
    sanAtual,
    sanTemporario,
    valorEfetivo,
    absorvidoTemporario,
    aplicadoNaSanidade,
    estado,
    condicoes: condicoesFinais,
    eventos,
  };
}

/**
 * Edição direta da SAN (botões rápidos e campo do cabeçalho).
 *
 * - o novo valor é limitado a `0..sanMax`;
 * - descer de >0 para 0 inicia Enlouquecendo;
 * - subir de 0 para ≥1 encerra Enlouquecendo/estabilização;
 * - personagem insano não é alterado.
 */
export function ajustarSanidadeDireto(
  sanAtualAnterior: number,
  novaSanAtual: number,
  sanMax: number,
  condicoes: readonly Condicao[] = []
): ResultadoAjusteSanidadeDireto {
  if (!Number.isFinite(sanAtualAnterior) || sanAtualAnterior < 0) {
    throw new Error("Sanidade atual deve ser um número finito maior ou igual a zero.");
  }
  if (!Number.isFinite(novaSanAtual)) {
    throw new Error("Nova Sanidade deve ser um número finito.");
  }
  if (!Number.isFinite(sanMax) || sanMax < 0) {
    throw new Error("Sanidade máxima deve ser um número finito maior ou igual a zero.");
  }

  const maximo = Math.floor(sanMax);
  const anterior = Math.max(0, Math.floor(sanAtualAnterior));
  const pedido = Math.max(0, Math.min(maximo, Math.floor(novaSanAtual)));
  const estadoInicial = lerEstadoSanidade(condicoes, anterior, maximo);

  if (estadoInicial.insano) {
    return {
      sanAtual: anterior,
      estado: estadoInicial,
      condicoes: sincronizarCondicoesSanidade(condicoes, estadoInicial),
    };
  }

  let estado = estadoInicial;

  if (pedido > 0) {
    estado = {
      ...estado,
      enlouquecendo: false,
      estabilizado: false,
      rodadasEnlouquecendo: 0,
    };
  } else if (anterior > 0) {
    estado = {
      ...estado,
      enlouquecendo: true,
      estabilizado: false,
      rodadasEnlouquecendo: 0,
    };
  }

  estado = { ...estado, perturbado: estaPerturbado(pedido, maximo) };

  return {
    sanAtual: pedido,
    estado,
    condicoes: sincronizarCondicoesSanidade(condicoes, estado),
  };
}

/**
 * Avança uma rodada enlouquecendo na mesma cena. Não faz nada se o
 * personagem não está enlouquecendo ou já ficou insano. Na terceira rodada
 * adquire Insano e encerra a contagem ativa.
 */
export function registrarRodadaEnlouquecendo(estado: EstadoSanidade): EstadoSanidade {
  if (estado.insano || !estado.enlouquecendo) {
    return { ...estado, rodadasEnlouquecendo: limitarRodadas(estado.rodadasEnlouquecendo) };
  }

  const rodadas = limitarRodadas(estado.rodadasEnlouquecendo + 1);
  if (rodadas >= LIMITE_RODADAS_ENLOUQUECENDO) {
    return {
      ...estado,
      rodadasEnlouquecendo: LIMITE_RODADAS_ENLOUQUECENDO,
      enlouquecendo: false,
      estabilizado: false,
      insano: true,
    };
  }

  return { ...estado, rodadasEnlouquecendo: rodadas };
}

/**
 * Encerra apenas Enlouquecendo (estabilização). Não cura SAN e não zera o
 * contador da cena.
 */
export function estabilizarEnlouquecendo(estado: EstadoSanidade): EstadoSanidade {
  if (estado.insano || !estado.enlouquecendo) return estado;
  return { ...estado, enlouquecendo: false, estabilizado: true };
}

/**
 * Nova cena: zera o contador de rodadas sem curar SAN nem mudar os estados
 * ativos. Insano permanece insano.
 */
export function resetarRodadasEnlouquecendoCena(estado: EstadoSanidade): EstadoSanidade {
  return { ...estado, rodadasEnlouquecendo: 0 };
}

/**
 * Reverte a insanidade para corrigir um engano. Mantém a SAN atual; se ela
 * ainda estiver em 0, marca como estabilizado para não voltar a Insano no
 * próximo cálculo. Não é uma mecânica de jogo.
 */
export function reverterInsanidade(
  estado: EstadoSanidade,
  sanAtual = 0
): EstadoSanidade {
  const continuaSemSan = Number.isFinite(sanAtual) && Math.max(0, sanAtual) === 0;
  return {
    ...estado,
    insano: false,
    enlouquecendo: false,
    estabilizado: continuaSemSan,
    rodadasEnlouquecendo: 0,
  };
}
