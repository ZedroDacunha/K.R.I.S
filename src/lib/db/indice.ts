/**
 * Banco local offline-first do K.R.I.S (IndexedDB via Dexie).
 * Segue o contrato de docs/ARCHITECTURE.md §6:
 *  - `fichas`      → documentos `Ficha` (formato `1.0.0`, edição `op-1e`)
 *  - `homebrew`    → pacotes do Compêndio/Homebrew (`PacoteHomebrew`)
 *  - `preferencias`→ pares chave/valor (ex.: cor de destaque em HSL)
 *
 * O banco é instanciado **preguiçosamente** e apenas no cliente: durante a
 * renderização no servidor (SSR do Next.js) `obterBancoLocal()` lança um erro
 * amigável em PT-BR em vez de tocar `indexedDB` inexistente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Dexie from "dexie";
import type { Table } from "dexie";

import type { Ficha } from "@/schemas/ficha";
import type { PacoteHomebrew } from "@/schemas/homebrew";

/** Nome do banco IndexedDB local. */
export const NOME_BANCO_LOCAL = "kris-local" as const;

/** Versão do esquema local (Dexie). Incremente ao mudar índices/estrutura. */
export const VERSAO_BANCO_LOCAL = 1 as const;

/** Registro genérico de preferência local (chave única + valor serializável). */
export interface PreferenciaLocal {
  chave: string;
  valor: unknown;
}

/**
 * Banco local do K.R.I.S.
 * Não instancie direto em componente: use `obterBancoLocal()`.
 */
export class BancoLocalKris extends Dexie {
  /** Fichas de agente salvas neste dispositivo. */
  declare fichas: Table<Ficha, string>;
  /** Pacotes Compêndio/Homebrew importados neste dispositivo. */
  declare homebrew: Table<PacoteHomebrew, string>;
  /** Preferências de interface (cor de destaque, último agente aberto…). */
  declare preferencias: Table<PreferenciaLocal, string>;

  constructor() {
    super(NOME_BANCO_LOCAL);

    // Índices declarados em docs/ARCHITECTURE.md §6.
    this.version(VERSAO_BANCO_LOCAL).stores({
      fichas: "id, nome, classe, edicaoId, atualizadoEm",
      homebrew: "id, nome, edicaoId, criadoEm",
      preferencias: "chave",
    });
  }
}

/** Instância única por processo do navegador (criada sob demanda). */
let instancia: BancoLocalKris | null = null;

/** `true` apenas quando existe `window` e `indexedDB` (ambiente de navegador). */
export function ambienteNavegadorDisponivel(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof globalThis.indexedDB !== "undefined" &&
    globalThis.indexedDB !== null
  );
}

/**
 * Retorna o banco local, criando-o na primeira chamada.
 * Lança erro em PT-BR quando executado fora do navegador (SSR/pré-render).
 */
export function obterBancoLocal(): BancoLocalKris {
  if (!ambienteNavegadorDisponivel()) {
    throw new Error(
      "O banco local (IndexedDB) só pode ser usado no navegador. " +
        "Execute a leitura/gravação de fichas em um componente de cliente."
    );
  }
  if (!instancia) {
    instancia = new BancoLocalKris();
  }
  return instancia;
}

/**
 * Fecha e descarta a instância atual (útil em testes de integração e logout).
 * Em ambiente sem navegador apenas limpa a referência.
 */
export function descartarBancoLocal(): void {
  if (instancia) {
    instancia.close();
    instancia = null;
  }
}
