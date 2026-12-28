/**
 * Munições (tabelas 3.3 e 3.5).
 *
 * A tabela 3.5 só permite **Dum Dum** (+1 multiplicador de crítico) e
 * **Explosiva** (+2d6 de dano) em **balas curtas e longas**; cada modificação
 * sobe I na categoria do item. Aqui ficam a leitura do tipo, o acúmulo e a
 * derivação — nada de dano automático na arma (a munição é um item à parte).
 *
 * Funções puras — sem DOM, store ou rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { modificacaoArma, type ModificacaoArmaId } from "@/lib/dados/armasModificacoes";
import { somarCategoria } from "./protecoes";

/** Modificações de munição da tabela 3.5. */
export type ModificacaoMunicaoId = "dum-dum" | "explosiva";

/** Tipos de munição da tabela 3.3. */
export const TIPOS_MUNICAO = [
  "flechas",
  "balas-curtas",
  "balas-longas",
  "cartuchos",
  "foguete",
  "combustivel",
] as const;

/** Tipo de munição. */
export type TipoMunicao = (typeof TIPOS_MUNICAO)[number];

/** Rótulo de leitura de cada tipo. */
export const ROTULOS_MUNICAO: Readonly<Record<TipoMunicao, string>> = {
  flechas: "Flechas",
  "balas-curtas": "Balas curtas",
  "balas-longas": "Balas longas",
  cartuchos: "Cartuchos",
  foguete: "Foguete",
  combustivel: "Combustível",
};

/** Tipos que aceitam Dum Dum e Explosiva. */
export const TIPOS_MUNICAO_COM_MODIFICACAO: readonly TipoMunicao[] = [
  "balas-curtas",
  "balas-longas",
];

/** Como a munição fica guardada no item do inventário. */
export interface DadosMunicaoInventario {
  tipo?: TipoMunicao;
  modificacoes?: readonly ModificacaoMunicaoId[];
}

/** Item mínimo para as regras de munição. */
export interface ItemComMunicao {
  nome: string;
  municao?: DadosMunicaoInventario;
}

/** Normaliza texto para comparar nomes (`Balas Longas` = `balas longas`). */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

/** Tipo pelo nome do item (`Balas curtas` → `balas-curtas`). */
export function tipoMunicaoPeloNome(nome: string): TipoMunicao | null {
  const alvo = normalizar(nome);
  const achado = TIPOS_MUNICAO.find(
    (tipo) => normalizar(ROTULOS_MUNICAO[tipo]) === alvo || tipo === alvo
  );
  return achado ?? null;
}

/** Tipo da munição: o gravado manda; senão, o nome do item. */
export function tipoMunicaoDoItem(item: ItemComMunicao): TipoMunicao | null {
  return item.municao?.tipo ?? tipoMunicaoPeloNome(item.nome);
}

/** `true` quando o tipo aceita as modificações de munição da tabela 3.5. */
export function aceitaModificacaoDeMunicao(tipo: TipoMunicao | null): boolean {
  return tipo !== null && TIPOS_MUNICAO_COM_MODIFICACAO.includes(tipo);
}

/** Modificações que cabem na munição. */
export function modificacoesDaMunicao(tipo: TipoMunicao | null): readonly ModificacaoMunicaoId[] {
  return aceitaModificacaoDeMunicao(tipo) ? ["dum-dum", "explosiva"] : [];
}

/** `true` quando a modificação pode entrar na munição. */
export function podeAplicarModificacaoMunicao(
  tipo: TipoMunicao | null,
  selecionadas: readonly ModificacaoMunicaoId[],
  id: ModificacaoMunicaoId
): boolean {
  return modificacoesDaMunicao(tipo).includes(id) && !selecionadas.includes(id);
}

/** Liga/desliga uma modificação de munição (sem acúmulo). */
export function alternarModificacaoMunicao(
  tipo: TipoMunicao | null,
  selecionadas: readonly ModificacaoMunicaoId[],
  id: ModificacaoMunicaoId
): ModificacaoMunicaoId[] {
  if (selecionadas.includes(id)) return selecionadas.filter((outra) => outra !== id);
  return podeAplicarModificacaoMunicao(tipo, selecionadas, id)
    ? [...selecionadas, id]
    : [...selecionadas];
}

/** Descarta o que o tipo não aceita. */
export function normalizarModificacoesMunicao(
  tipo: TipoMunicao | null,
  selecionadas: readonly ModificacaoMunicaoId[]
): ModificacaoMunicaoId[] {
  return selecionadas.reduce<ModificacaoMunicaoId[]>((validas, id) => {
    if (!podeAplicarModificacaoMunicao(tipo, validas, id)) return validas;
    return [...validas, id];
  }, []);
}

/** Efeitos da munição prontos para a ficha. */
export interface MunicaoDerivada {
  tipo: TipoMunicao | null;
  modificacoes: readonly ModificacaoMunicaoId[];
  quantidade: number;
  /** Multiplicador de crítico somado (Dum Dum = +1). */
  multiplicadorExtra: number;
  /** Dano fixo somado (Explosiva = `2d6`). */
  danoExtra: string | null;
}

/** Deriva os efeitos das modificações válidas. */
export function derivarMunicao(item: ItemComMunicao | undefined): MunicaoDerivada {
  const tipo = item ? tipoMunicaoDoItem(item) : null;
  const ids = normalizarModificacoesMunicao(tipo, item?.municao?.modificacoes ?? []);

  let multiplicadorExtra = 0;
  let danoExtra: string | null = null;
  for (const id of ids) {
    const modificacao = modificacaoArma(id);
    if (!modificacao) continue;
    multiplicadorExtra += modificacao.bonusMultiplicadorCritico;
    if (modificacao.danoExtra) danoExtra = modificacao.danoExtra;
  }

  return { tipo, modificacoes: ids, quantidade: ids.length, multiplicadorExtra, danoExtra };
}

/** Categoria final da munição: base + I por modificação. */
export function categoriaComMunicao(categoriaBase: string, derivada: MunicaoDerivada): string {
  return somarCategoria(categoriaBase, derivada.quantidade);
}

/** Desfaz a derivação para reabrir o formulário com a categoria de base. */
export function baseDaMunicao(item: {
  categoria: string;
  municao?: DadosMunicaoInventario;
  nome: string;
}): string {
  return somarCategoria(item.categoria, -derivarMunicao(item).quantidade);
}

/** Linha curta das modificações (`Dum Dum · +1 multiplicador`), ou `""`. */
export function resumoMunicao(item: ItemComMunicao | undefined): string {
  const derivada = derivarMunicao(item);
  const nomes = derivada.modificacoes
    .map((id) => modificacaoArma(id)?.nome)
    .filter((nome): nome is string => Boolean(nome));
  return nomes.length > 0 ? nomes.join(", ") : "";
}
