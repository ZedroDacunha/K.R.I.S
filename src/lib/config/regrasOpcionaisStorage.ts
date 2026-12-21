import {
  REGRAS_OPCIONAIS_PADRAO,
  resolverRegrasOpcionaisEfetivas,
  validarRegrasOpcionais,
} from "@/lib/regras/opcionais";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

export const CHAVE_REGRAS_GLOBAL = "kris:regras-opcionais:global";

export function obterChaveRegrasFicha(fichaId: string): string {
  return `kris:regras-opcionais:ficha:${fichaId}`;
}

function lerJson(chave: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const valor = window.localStorage.getItem(chave);
    return valor === null ? null : JSON.parse(valor);
  } catch {
    return null;
  }
}

function salvarJson(chave: string, valor: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Armazenamento indisponível: a aplicação continua usando o estado em memória.
  }
}

export function lerRegrasGlobais(): RegrasOpcionais {
  const valor = lerJson(CHAVE_REGRAS_GLOBAL);
  return valor === null ? { ...REGRAS_OPCIONAIS_PADRAO } : validarRegrasOpcionais(valor);
}

export function salvarRegrasGlobais(regras: RegrasOpcionais): void {
  salvarJson(CHAVE_REGRAS_GLOBAL, validarRegrasOpcionais(regras));
}

export function lerOverrideRegrasFicha(fichaId: string): RegrasOpcionais | null {
  const valor = lerJson(obterChaveRegrasFicha(fichaId));
  return valor === null ? null : validarRegrasOpcionais(valor);
}

export function salvarOverrideRegrasFicha(fichaId: string, regras: RegrasOpcionais | null): void {
  if (typeof window === "undefined") return;
  try {
    const chave = obterChaveRegrasFicha(fichaId);
    if (regras === null) window.localStorage.removeItem(chave);
    else window.localStorage.setItem(chave, JSON.stringify(validarRegrasOpcionais(regras)));
  } catch {
    // Armazenamento indisponível: não interrompe a edição da ficha.
  }
}

export function carregarRegrasEfetivasFicha(fichaId: string): {
  globais: RegrasOpcionais;
  overrideFicha: RegrasOpcionais | null;
  efetivas: RegrasOpcionais;
} {
  const globais = lerRegrasGlobais();
  const overrideFicha = lerOverrideRegrasFicha(fichaId);
  return { globais, overrideFicha, efetivas: resolverRegrasOpcionaisEfetivas(globais, overrideFicha) };
}
