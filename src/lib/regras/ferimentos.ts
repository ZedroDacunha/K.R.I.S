/**
 * Ferimentos, Vida e Morte — motor puro de regras.
 *
 * Este arquivo **não conhece React, Zustand, DOM, IndexedDB nem Supabase**.
 * Recebe dados simples e devolve o próximo estado, para que a ficha inteira
 * (cabeçalho, aba de Descrição, ficha compartilhada e Portrait) use a mesma
 * matemática.
 *
 * Regras implementadas:
 *  - PV nunca fica negativo;
 *  - Dano aplica RD (`max(0, valor - RD)`) e consome PV temporários antes do
 *    PV atual; Perda de Vida ignora RD, mas também consome temporários;
 *  - Cura nunca passa do PV máximo e encerra **apenas** a inconsciência;
 *  - Machucado é `pvMax > 0 && pvAtual <= floor(pvMax / 2)` e não aplica
 *    penalidade automática;
 *  - chegar a 0 PV adquire Inconsciente **e** Morrendo juntos;
 *  - estabilizar encerra **apenas** Morrendo: não cura e não zera o contador;
 *  - o contador de turnos morrendo pertence à cena, fica entre 0 e 3 e só
 *    zera em "Nova cena" ou ao reverter a morte;
 *  - no terceiro turno morrendo o personagem morre;
 *  - as condições do sistema usam ids determinísticos `sistema-*` dentro de
 *    `ficha.condicoes`, preservando as condições livres do usuário.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { Condicao } from "@/schemas/ficha";

/** DT do teste de Medicina para estabilizar alguém que está morrendo. */
export const DT_MEDICINA_ESTABILIZAR = 20;

/** Turnos morrendo permitidos na mesma cena antes da morte. */
export const LIMITE_TURNOS_MORRENDO = 3;

/** Ids reservados das condições automáticas (nunca editáveis como texto livre). */
export const ID_CONDICAO_INCONSCIENTE = "sistema-ferimentos-inconsciente";
export const ID_CONDICAO_MORRENDO = "sistema-ferimentos-morrendo";
export const ID_CONDICAO_MORTO = "sistema-ferimentos-morto";
export const ID_CONDICAO_TURNOS_MORRENDO = "sistema-ferimentos-turnos-morrendo";

const PREFIXO_ID_SISTEMA = "sistema-";

/** Estado clínico derivado das condições persistidas. */
export interface EstadoFerimentos {
  /** `pvMax > 0 && pvAtual <= floor(pvMax / 2)`. */
  machucado: boolean;
  inconsciente: boolean;
  morrendo: boolean;
  morto: boolean;
  /** Turnos morrendo nesta cena, sempre entre 0 e 3. */
  turnosMorrendo: number;
}

/** Tipo de alteração escolhida no modal de PV. */
export type TipoAlteracaoPv = "dano" | "perdaVida" | "cura";

/** Entrada da aplicação de dano, perda de vida ou cura. */
export interface EntradaAlteracaoPv {
  tipo: TipoAlteracaoPv;
  /** Valor bruto informado pelo usuário; é truncado para inteiro. */
  valor: number;
  pvAtual: number;
  pvMax: number;
  pvTemporario?: number;
  condicoes?: readonly Condicao[];
  /** Redução de Dano (apenas Dano comum). Negativo conta como 0. */
  resistenciaDano?: number;
  /** Quando `true`, o dano/perda não consome os PV temporários. */
  ignorarTemporarios?: boolean;
}

/** Resultado completo de uma alteração de PV. */
export interface ResultadoAlteracaoPv {
  pvAtual: number;
  pvTemporario: number;
  /** Dano após RD (ou cura efetiva), antes de limitar ao PV existente. */
  valorEfetivo: number;
  /** Quanto do dano foi absorvido pelos PV temporários. */
  absorvidoTemporario: number;
  /** Quanto efetivamente saiu do PV atual (ou entrou, no caso de cura). */
  aplicadoNosPv: number;
  estado: EstadoFerimentos;
  /** Condições já sincronizadas, prontas para gravar em `ficha.condicoes`. */
  condicoes: Condicao[];
  /** Mensagens curtas em PT-BR para a interface. */
  eventos: string[];
}

/** Resultado de uma edição direta do PV (botões −5/−1/+1/+5 e campo). */
export interface ResultadoAjustePvDireto {
  pvAtual: number;
  estado: EstadoFerimentos;
  condicoes: Condicao[];
}

/**
 * Ids `sistema-*` são reservados para estados automáticos. Condições livres
 * do usuário nunca devem usar esse prefixo.
 */
export function ehCondicaoSistemaFerimentos(id: string): boolean {
  return typeof id === "string" && id.startsWith(PREFIXO_ID_SISTEMA);
}

/** Limiar exato de Machucado: metade do PV máximo, arredondada para baixo. */
export function limiarMachucado(pvMax: number): number {
  if (!Number.isFinite(pvMax) || pvMax <= 0) return 0;
  return Math.floor(pvMax / 2);
}

/** `true` quando o personagem está machucado (inclusive com 0 PV). */
export function estaMachucado(pvAtual: number, pvMax: number): boolean {
  if (!Number.isFinite(pvAtual) || !Number.isFinite(pvMax) || pvMax <= 0) return false;
  const atual = Math.max(0, Math.floor(pvAtual));
  return atual <= limiarMachucado(pvMax);
}

/**
 * Percentual de PV restante, de 0 a 100. Usado apenas para leitura visual;
 * a regra de Machucado continua sendo o limiar inteiro de `limiarMachucado`.
 */
export function calcularPercentualMachucado(pvAtual: number, pvMax: number): number {
  if (!Number.isFinite(pvAtual) || !Number.isFinite(pvMax) || pvMax <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((Math.max(0, pvAtual) / pvMax) * 100)));
}

/** Normaliza nome para reconhecer condições antigas sem acento e sem caixa. */
function normalizarNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

/** Lê um contador no formato "2/3" ou "2 turnos" de uma condição antiga. */
function lerTurnosDoTexto(texto: string | null, nome: string): number | null {
  const fontes = [texto ?? "", nome];
  for (const fonte of fontes) {
    const fracao = fonte.match(/(\d+)\s*\/\s*(\d+)/);
    if (fracao) {
      const valor = Number(fracao[1]);
      if (Number.isFinite(valor)) return valor;
    }
    const turnos = fonte.match(/(\d+)\s+turnos?/i);
    if (turnos) {
      const valor = Number(turnos[1]);
      if (Number.isFinite(valor)) return valor;
    }
  }
  return null;
}

function limitarTurnos(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.max(0, Math.min(LIMITE_TURNOS_MORRENDO, Math.trunc(valor)));
}

/**
 * Lê o estado de ferimentos das condições persistidas.
 *
 * Aceita tanto os ids determinísticos `sistema-*` quanto condições antigas
 * criadas à mão com os nomes "Inconsciente", "Morrendo" e "Morto". O contador
 * é lido da duração (`"2/3"`, `"2/3 turnos na cena"`) e limitado a 0..3.
 */
export function lerEstadoFerimentos(
  condicoes: readonly Condicao[] = [],
  pvAtual = 0,
  pvMax = 0
): EstadoFerimentos {
  let inconsciente = false;
  let morrendo = false;
  let morto = false;
  let turnosMorrendo = 0;

  for (const condicao of condicoes) {
    const nome = normalizarNome(condicao.nome);
    const id = condicao.id;

    if (id === ID_CONDICAO_INCONSCIENTE || nome === "inconsciente") inconsciente = true;
    if (id === ID_CONDICAO_MORRENDO || nome === "morrendo") morrendo = true;
    if (id === ID_CONDICAO_MORTO || nome === "morto") morto = true;

    if (
      id === ID_CONDICAO_MORRENDO ||
      id === ID_CONDICAO_TURNOS_MORRENDO ||
      nome === "morrendo"
    ) {
      const lido = lerTurnosDoTexto(condicao.duracao, condicao.nome);
      if (lido !== null) turnosMorrendo = Math.max(turnosMorrendo, limitarTurnos(lido));
    }
  }

  if (morto) {
    morrendo = false;
  } else if (morrendo && turnosMorrendo >= LIMITE_TURNOS_MORRENDO) {
    morrendo = false;
    morto = true;
  }

  return {
    machucado: estaMachucado(pvAtual, pvMax),
    inconsciente,
    morrendo,
    morto,
    turnosMorrendo,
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
 * Substitui apenas as condições automáticas, preservando ordem e conteúdo das
 * condições livres do usuário. As condições do sistema vão para o fim.
 */
export function sincronizarCondicoesFerimentos(
  condicoes: readonly Condicao[],
  estado: EstadoFerimentos
): Condicao[] {
  const livres = condicoes.filter((condicao) => !ehCondicaoSistemaFerimentos(condicao.id));
  const sistema: Condicao[] = [];
  const turnos = limitarTurnos(estado.turnosMorrendo);

  if (estado.inconsciente) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_INCONSCIENTE,
        "Inconsciente",
        "Encerrado por qualquer efeito que cure ao menos 1 PV. Não impede o estado Morrendo.",
        null
      )
    );
  }

  if (estado.morrendo) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_MORRENDO,
        "Morrendo",
        `Teste de Medicina (DT ${DT_MEDICINA_ESTABILIZAR}) ou efeito específico encerra este estado. O contador da cena é preservado.`,
        `${turnos}/${LIMITE_TURNOS_MORRENDO} turnos na cena`
      )
    );
  } else if (turnos > 0) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_TURNOS_MORRENDO,
        "Turnos morrendo",
        "Contador de turnos morrendo nesta cena. Não zera ao estabilizar; zera em Nova cena ou ao reverter a morte.",
        `${turnos}/${LIMITE_TURNOS_MORRENDO}`
      )
    );
  }

  if (estado.morto) {
    sistema.push(
      criarCondicaoSistema(
        ID_CONDICAO_MORTO,
        "Morto",
        "Personagem morto. Reverta apenas para corrigir um engano; o PV atual é mantido.",
        null
      )
    );
  }

  return [...livres, ...sistema];
}

function inteiroNaoNegativo(valor: number, rotulo: string): number {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error(`${rotulo} deve ser um número finito maior ou igual a zero.`);
  }
  return Math.floor(valor);
}

function numeroNaoNegativo(valor: number): number {
  if (!Number.isFinite(valor) || valor < 0) return 0;
  return Math.floor(valor);
}

/**
 * Aplica Dano, Perda de Vida ou Cura e devolve o estado completo.
 *
 * Dano: `max(0, floor(valor) - max(0, floor(RD)))`, consumindo temporários
 * antes do PV atual. Perda de Vida ignora a RD. Cura é limitada ao PV máximo
 * e, quando cura ao menos 1 PV, encerra **somente** a inconsciência.
 *
 * Personagem morto não recebe alteração automática: reverta a morte primeiro.
 */
export function aplicarAlteracaoPv(entrada: EntradaAlteracaoPv): ResultadoAlteracaoPv {
  if (entrada.tipo !== "dano" && entrada.tipo !== "perdaVida" && entrada.tipo !== "cura") {
    throw new Error("Tipo de alteração de PV inválido.");
  }

  const condicoes = [...(entrada.condicoes ?? [])];
  const pvMax = numeroNaoNegativo(entrada.pvMax);
  let pvAtual = Math.max(0, numeroNaoNegativo(entrada.pvAtual));
  let pvTemporario = Math.max(0, numeroNaoNegativo(entrada.pvTemporario ?? 0));
  const valor = inteiroNaoNegativo(entrada.valor, "Valor");
  const estadoInicial = lerEstadoFerimentos(condicoes, pvAtual, pvMax);

  if (estadoInicial.morto) {
    return {
      pvAtual,
      pvTemporario,
      valorEfetivo: 0,
      absorvidoTemporario: 0,
      aplicadoNosPv: 0,
      estado: estadoInicial,
      condicoes: sincronizarCondicoesFerimentos(condicoes, estadoInicial),
      eventos: ["Personagem morto: reverta a morte antes de alterar o PV."],
    };
  }

  let valorEfetivo = 0;
  let absorvidoTemporario = 0;
  let aplicadoNosPv = 0;
  let estado: EstadoFerimentos = estadoInicial;
  const eventos: string[] = [];

  if (entrada.tipo === "cura") {
    const espaco = Math.max(0, pvMax - pvAtual);
    valorEfetivo = Math.min(valor, espaco);
    aplicadoNosPv = valorEfetivo;
    pvAtual = Math.min(pvMax, pvAtual + valorEfetivo);

    if (valorEfetivo >= 1 && estado.inconsciente) {
      estado = { ...estado, inconsciente: false };
      eventos.push("A cura encerrou a inconsciência. O estado Morrendo, se ativo, continua.");
    }
    if (valorEfetivo >= 1) {
      eventos.push(`Cura efetiva: ${valorEfetivo} PV.`);
    } else if (valor === 0) {
      eventos.push("Nenhuma cura informada.");
    } else {
      eventos.push("O PV já está no máximo: a cura não teve efeito.");
    }
  } else {
    const rd = entrada.tipo === "dano" ? Math.max(0, Math.floor(entrada.resistenciaDano ?? 0)) : 0;
    valorEfetivo = Math.max(0, valor - rd);

    if (!entrada.ignorarTemporarios) {
      absorvidoTemporario = Math.min(pvTemporario, valorEfetivo);
      pvTemporario -= absorvidoTemporario;
    }

    const restante = valorEfetivo - absorvidoTemporario;
    aplicadoNosPv = Math.min(pvAtual, restante);
    const pvAnterior = pvAtual;
    pvAtual = Math.max(0, pvAtual - restante);

    if (valorEfetivo === 0) {
      eventos.push("Nenhum dano passou pela redução de dano.");
    } else if (absorvidoTemporario > 0) {
      eventos.push(`${absorvidoTemporario} de dano absorvido pelos PV temporários.`);
    }

    const chegouAZero = pvAtual === 0 && (pvAnterior > 0 || restante > 0);
    if (chegouAZero) {
      estado = {
        ...estado,
        inconsciente: true,
        morrendo: true,
      };
      eventos.push("O agente chegou a 0 PV: agora está inconsciente e morrendo.");
    }
  }

  estado = {
    ...estado,
    machucado: estaMachucado(pvAtual, pvMax),
  };
  const condicoesFinais = sincronizarCondicoesFerimentos(condicoes, estado);

  return {
    pvAtual,
    pvTemporario,
    valorEfetivo,
    absorvidoTemporario,
    aplicadoNosPv,
    estado,
    condicoes: condicoesFinais,
    eventos,
  };
}

/**
 * Edição direta do PV (botões rápidos e campo do cabeçalho).
 *
 * - o novo valor é limitado a `0..pvMax`;
 * - descer de >0 para 0 ativa Inconsciente + Morrendo juntos;
 * - subir de 0 para ≥1 encerra **apenas** Inconsciente;
 * - personagem morto não é alterado.
 */
export function ajustarPvDireto(
  pvAtualAnterior: number,
  novoPvAtual: number,
  pvMax: number,
  condicoes: readonly Condicao[] = []
): ResultadoAjustePvDireto {
  if (!Number.isFinite(pvAtualAnterior) || pvAtualAnterior < 0) {
    throw new Error("PV atual deve ser um número finito maior ou igual a zero.");
  }
  if (!Number.isFinite(novoPvAtual)) {
    throw new Error("Novo PV deve ser um número finito.");
  }
  if (!Number.isFinite(pvMax) || pvMax < 0) {
    throw new Error("PV máximo deve ser um número finito maior ou igual a zero.");
  }

  const maximo = Math.floor(pvMax);
  const anterior = Math.max(0, Math.floor(pvAtualAnterior));
  const pedido = Math.max(0, Math.min(maximo, Math.floor(novoPvAtual)));
  const estadoInicial = lerEstadoFerimentos(condicoes, anterior, maximo);

  if (estadoInicial.morto) {
    return {
      pvAtual: anterior,
      estado: estadoInicial,
      condicoes: sincronizarCondicoesFerimentos(condicoes, estadoInicial),
    };
  }

  let estado = estadoInicial;

  if (pedido > 0 && anterior === 0) {
    estado = { ...estado, inconsciente: false };
  } else if (pedido === 0 && anterior > 0) {
    estado = { ...estado, inconsciente: true, morrendo: true };
  }

  estado = { ...estado, machucado: estaMachucado(pedido, maximo) };

  return {
    pvAtual: pedido,
    estado,
    condicoes: sincronizarCondicoesFerimentos(condicoes, estado),
  };
}

/**
 * Avança um turno morrendo na mesma cena. Não faz nada se o personagem não
 * está morrendo ou já morreu. No terceiro turno adquire Morto e encerra a
 * contagem ativa.
 */
export function registrarInicioTurnoMorrendo(estado: EstadoFerimentos): EstadoFerimentos {
  if (estado.morto || !estado.morrendo) {
    return { ...estado, turnosMorrendo: limitarTurnos(estado.turnosMorrendo) };
  }

  const turnos = limitarTurnos(estado.turnosMorrendo + 1);
  if (turnos >= LIMITE_TURNOS_MORRENDO) {
    return {
      ...estado,
      turnosMorrendo: LIMITE_TURNOS_MORRENDO,
      morrendo: false,
      morto: true,
    };
  }

  return { ...estado, turnosMorrendo: turnos };
}

/**
 * Encerra apenas o estado Morrendo (estabilização). Não cura, não encerra a
 * inconsciência e **não zera** o contador da cena.
 */
export function encerrarMorrendo(estado: EstadoFerimentos): EstadoFerimentos {
  return { ...estado, morrendo: false };
}

/**
 * Encerra apenas a inconsciência. Não mexe em Morrendo, Morto ou no contador.
 */
export function encerrarInconsciente(estado: EstadoFerimentos): EstadoFerimentos {
  return { ...estado, inconsciente: false };
}

/**
 * Nova cena: zera o contador de turnos morrendo sem curar nem mudar os estados
 * ativos.
 */
export function resetarTurnosMorrendoCena(estado: EstadoFerimentos): EstadoFerimentos {
  return { ...estado, turnosMorrendo: 0 };
}

/**
 * Reverte a morte para corrigir um engano: remove Morto e zera o contador,
 * mantendo o PV atual e a inconsciência.
 */
export function reverterMorte(estado: EstadoFerimentos): EstadoFerimentos {
  return {
    ...estado,
    morto: false,
    morrendo: false,
    turnosMorrendo: 0,
  };
}
