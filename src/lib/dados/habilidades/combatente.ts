/**
 * Habilidades e marcos de **Combatente**.
 *
 * Fonte: material de referência do autor (Tabela 1.3 e descrição da
 * habilidade), usado aqui em modo pessoal — ver `AGENTS.md` §4.2/§4.3.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { DefinicaoHabilidade, MarcoDeClasse } from "./tipos";

/** Habilidades prontas do Combatente, na ordem de liberação por NEX. */
export const HABILIDADES_COMBATENTE: readonly DefinicaoHabilidade[] = [
  {
    chave: "ataque_especial",
    grupo: "combatente",
    nome: "Ataque Especial",
    descricao:
      "Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou na rolagem de dano. Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5 (veja a Tabela 1.3). Você pode aplicar cada bônus de +5 em ataque ou dano. Por exemplo, em NEX 55%, você pode gastar 4 PE para receber +5 no teste de ataque e +10 na rolagem de dano.",
    custoPe: 2,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.3",
    degraus: [
      { nex: 5, custoPe: 2, bonus: "+5" },
      { nex: 25, custoPe: 3, bonus: "+10" },
      { nex: 55, custoPe: 4, bonus: "+15" },
      { nex: 85, custoPe: 5, bonus: "+20" },
    ],
  },
];

/**
 * Tabela 1.3 — O Combatente, linha por linha.
 *
 * Só nomes e NEX (com o detalhe de PE/bônus que a própria tabela traz): o texto
 * de cada marco fica no material do autor. Os marcos são automáticos ou de
 * escolha (trilha, poder de combate), por isso não entram como habilidade da
 * ficha — servem de referência de progressão.
 */
export const MARCOS_COMBATENTE: readonly MarcoDeClasse[] = [
  { nex: 5, nome: "Ataque especial", detalhe: "2 PE, +5", chave: "ataque_especial" },
  { nex: 10, nome: "Habilidade de trilha" },
  { nex: 15, nome: "Poder de combate" },
  { nex: 20, nome: "Aumento de atributo" },
  { nex: 25, nome: "Ataque especial", detalhe: "3 PE, +10", chave: "ataque_especial" },
  { nex: 30, nome: "Poder de combate" },
  { nex: 35, nome: "Grau de treinamento" },
  { nex: 40, nome: "Habilidade de trilha" },
  { nex: 45, nome: "Poder de combate" },
  { nex: 50, nome: "Aumento de atributo" },
  { nex: 50, nome: "Versatilidade" },
  { nex: 55, nome: "Ataque especial", detalhe: "4 PE, +15", chave: "ataque_especial" },
  { nex: 60, nome: "Poder de combate" },
  { nex: 65, nome: "Habilidade de trilha" },
  { nex: 70, nome: "Grau de treinamento" },
  { nex: 75, nome: "Poder de combate" },
  { nex: 80, nome: "Aumento de atributo" },
  { nex: 85, nome: "Ataque especial", detalhe: "5 PE, +20", chave: "ataque_especial" },
  { nex: 90, nome: "Poder de combate" },
  { nex: 95, nome: "Aumento de atributo" },
  { nex: 99, nome: "Habilidade de trilha" },
];
