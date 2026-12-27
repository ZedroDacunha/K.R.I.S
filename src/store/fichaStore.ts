/**
 * Store da ficha aberta/em edição.
 *
 * Regra de ouro: **nenhuma fórmula de regra aqui**. Toda alteração passa por
 * `recalcularFicha` (`src/lib/regras/motor.ts`), que resolve a edição pelo
 * registro e recalcula passo, G, limite de PE por turno e máximos vitais.
 *
 * Os componentes de ficha (Parte 2B) usam este store para editar e salvar;
 * a persistência fica em `src/lib/db/fichas.ts`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { create } from "zustand";

import { obterFichaPorId, salvarFicha } from "@/lib/db/fichas";
import { migrarHabilidadesDeClasse } from "@/lib/regras/habilidadesClasse";
import { sincronizarTrilhaDaFicha } from "@/lib/regras/trilhas";
import { recalcularFicha } from "@/lib/regras/motor";
import type { Ficha } from "@/schemas/ficha";

// ---------------------------------------------------------------------------
// Utilitários internos
// ---------------------------------------------------------------------------

type ResultadoRecalculo =
  | { ok: true; ficha: Ficha }
  | { ok: false; erro: string };

/** Recalcula os derivados pelo motor; devolve erro em PT-BR se a edição falhar. */
function tentarRecalcular(ficha: Ficha): ResultadoRecalculo {
  try {
    return { ok: true, ficha: recalcularFicha(ficha) };
  } catch (causa) {
    return { ok: false, erro: causa instanceof Error ? causa.message : String(causa) };
  }
}

function mensagemDeErro(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa);
}

/**
 * Fila de gravação: **uma gravação por vez**, sempre na ordem das chamadas.
 *
 * O autosave pode chamar `salvarFichaAtual` de novo enquanto a gravação
 * anterior ainda está no IndexedDB. Sem a fila, as duas terminavam em ordem
 * arbitrária (o banco ficava com a versão antiga) e o `set` da primeira
 * descartava o que o usuário digitou no meio — perda silenciosa de edição.
 */
let filaDeGravacao: Promise<unknown> = Promise.resolve();

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export interface EstadoFicha {
  /** Ficha aberta (já recalculada) ou `null` quando nada está aberto. */
  ficha: Ficha | null;
  /** `true` quando não há alterações pendentes em relação ao banco local. */
  salva: boolean;
  /** `true` durante a gravação no IndexedDB. */
  salvando: boolean;
  /** Erro em PT-BR da última operação (ou `null`). */
  erro: string | null;

  /** Carrega uma ficha do banco local e recalcula os derivados. */
  carregarFicha: (id: string) => Promise<Ficha | null>;
  /** Define a ficha em edição (aplica `recalcularFicha`). */
  definirFicha: (ficha: Ficha) => void;
  /** Atualiza campos da ficha (objeto parcial ou função) e recalcula. */
  atualizarFicha: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  /** Grava a ficha atual no banco local (validação + motor + `put`). */
  salvarFichaAtual: () => Promise<Ficha | null>;
  /** Fecha a ficha em edição. */
  limparFicha: () => void;
  /** Limpa a mensagem de erro. */
  limparErro: () => void;
}

export const useFichaStore = create<EstadoFicha>()((set, get) => ({
  ficha: null,
  salva: true,
  salvando: false,
  erro: null,

  async carregarFicha(id) {
    set({ erro: null, salvando: false });
    try {
      const encontrada = await obterFichaPorId(id);
      if (!encontrada) {
        set({
          ficha: null,
          salva: true,
          erro: `Ficha não encontrada localmente: "${id}".`,
        });
        return null;
      }

      // Ficha gravada antes do catálogo de habilidades prontas: aplica as da
      // classe uma única vez e grava, para a marca (`habilidadesDeClasseSincronizadas`)
      // impedir que uma habilidade removida pela pessoa volte depois.
      const migrada = migrarHabilidadesDeClasse(encontrada);
      let base = encontrada;
      let salva = true;
      if (migrada) {
        base = migrada;
        try {
          base = await salvarFicha(migrada);
        } catch {
          // Sem banco (ou gravação recusada), segue com a versão migrada em
          // memória e deixa pendente para a próxima gravação.
          salva = false;
        }
      }

      // Trilha: garante os poderes que o NEX já libera (ficha importada ou
      // gravada antes do catálogo de trilhas). Sem mudança, nada é gravado.
      const comTrilha = sincronizarTrilhaDaFicha(base);
      if (comTrilha) {
        base = comTrilha;
        try {
          base = await salvarFicha(comTrilha);
        } catch {
          salva = false;
        }
      }

      const recalculada = tentarRecalcular(base);
      if (!recalculada.ok) {
        set({ ficha: null, salva: true, erro: recalculada.erro });
        return null;
      }

      set({ ficha: recalculada.ficha, salva, erro: null });
      return recalculada.ficha;
    } catch (causa) {
      set({ ficha: null, salva: true, erro: mensagemDeErro(causa) });
      return null;
    }
  },

  definirFicha(ficha) {
    const recalculada = tentarRecalcular(ficha);
    if (!recalculada.ok) {
      set({ erro: recalculada.erro });
      return;
    }
    set({ ficha: recalculada.ficha, salva: false, erro: null });
  },

  atualizarFicha(parcial) {
    const atual = get().ficha;
    if (!atual) {
      set({ erro: "Nenhuma ficha aberta para atualizar." });
      return;
    }

    const proxima = typeof parcial === "function" ? parcial(atual) : { ...atual, ...parcial };
    const recalculada = tentarRecalcular(proxima);
    if (!recalculada.ok) {
      set({ erro: recalculada.erro });
      return;
    }

    set({ ficha: recalculada.ficha, salva: false, erro: null });
  },

  salvarFichaAtual() {
    // A leitura do rascunho acontece **na vez da fila**: se o usuário editou
    // enquanto outra gravação rodava, é a versão nova que vai para o banco.
    const gravar = async (): Promise<Ficha | null> => {
      const atual = get().ficha;
      if (!atual) {
        set({ erro: "Nenhuma ficha aberta para salvar." });
        return null;
      }

      set({ salvando: true, erro: null });
      try {
        const gravada = await salvarFicha(atual);
        const depois = get().ficha;

        // A ficha foi fechada, trocada ou editada durante a gravação: o estado
        // atual é mais novo que o snapshot gravado — não sobrescreve.
        if (depois !== atual) {
          set({ salvando: false, erro: null });
          return gravada;
        }

        set({ ficha: gravada, salva: true, salvando: false, erro: null });
        return gravada;
      } catch (causa) {
        set({ salvando: false, erro: mensagemDeErro(causa) });
        return null;
      }
    };

    const proxima = filaDeGravacao.then(gravar, gravar);
    filaDeGravacao = proxima.then(
      () => undefined,
      () => undefined
    );
    return proxima;
  },

  limparFicha() {
    set({ ficha: null, salva: true, salvando: false, erro: null });
  },

  limparErro() {
    set({ erro: null });
  },
}));
