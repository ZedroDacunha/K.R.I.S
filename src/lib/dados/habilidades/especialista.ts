/**
 * Habilidades e marcos de **Especialista**.
 *
 * Fonte: material de referência do autor (Tabela 1.4 e descrição das
 * habilidades), usado aqui em modo pessoal — ver `AGENTS.md` §4.2/§4.3.
 *
 * `Eclético`, `Perito` e `Engenhosidade` têm texto próprio; os demais marcos da
 * tabela (habilidade de trilha, poder de especialista, aumento de atributo…)
 * são escolhas ou progressões automáticas e ficam apenas como referência em
 * `MARCOS_ESPECIALISTA`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { DefinicaoHabilidade, MarcoDeClasse } from "./tipos";

/** Habilidades prontas do Especialista, na ordem de liberação por NEX. */
export const HABILIDADES_ESPECIALISTA: readonly DefinicaoHabilidade[] = [
  {
    chave: "ecletico",
    grupo: "especialista",
    nome: "Eclético",
    descricao:
      "Quando faz um teste de uma perícia, você pode gastar 2 PE para receber os benefícios de ser treinado nesta perícia.",
    custoPe: 2,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.4",
  },
  {
    chave: "perito",
    grupo: "especialista",
    nome: "Perito",
    descricao:
      "Escolha duas perícias nas quais você é treinado (exceto Luta e Pontaria). Quando faz um teste de uma dessas perícias, você pode gastar 2 PE para somar +1d6 no resultado do teste. Conforme avança de NEX, você pode gastar +1 PE para aumentar o dado de bônus (veja a Tabela 1.4). Por exemplo, em NEX 55%, pode gastar 4 PE para receber +1d10 no teste.",
    custoPe: 2,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.4",
    degraus: [
      { nex: 5, custoPe: 2, bonus: "+1d6" },
      { nex: 25, custoPe: 3, bonus: "+1d8" },
      { nex: 55, custoPe: 4, bonus: "+1d10" },
      { nex: 85, custoPe: 5, bonus: "+1d12" },
    ],
  },
  {
    chave: "engenhosidade",
    grupo: "especialista",
    nome: "Engenhosidade",
    descricao:
      "Em NEX 40%, quando usa sua habilidade Eclético, você pode gastar 2 PE adicionais para receber os benefícios de ser veterano na perícia. Em NEX 75%, pode gastar 4 PE adicionais para receber os benefícios de ser expert na perícia.",
    // `custoPe` aqui é o **adicional** sobre os 2 PE do Eclético, e não um gasto
    // isolado: os degraus guardam exatamente o que a tabela 1.4 traz.
    custoPe: 2,
    nexMinimo: 40,
    referenciaPagina: "Tabela 1.4",
    degraus: [
      { nex: 40, custoPe: 2, bonus: "veterano" },
      { nex: 75, custoPe: 4, bonus: "expert" },
    ],
  },
];

/**
 * Tabela 1.4 — O Especialista, linha por linha.
 *
 * Só nomes, NEX e o detalhe que a própria tabela traz (PE/dado de bônus ou o
 * grau de Engenhosidade). O texto de cada marco fica no material do autor.
 */
export const MARCOS_ESPECIALISTA: readonly MarcoDeClasse[] = [
  { nex: 5, nome: "Eclético", detalhe: "2 PE", chave: "ecletico" },
  { nex: 5, nome: "Perito", detalhe: "2 PE, +1d6", chave: "perito" },
  { nex: 10, nome: "Habilidade de trilha" },
  { nex: 15, nome: "Poder de especialista" },
  { nex: 20, nome: "Aumento de atributo" },
  { nex: 25, nome: "Perito", detalhe: "3 PE, +1d8", chave: "perito" },
  { nex: 30, nome: "Poder de especialista" },
  { nex: 35, nome: "Grau de treinamento" },
  { nex: 40, nome: "Engenhosidade", detalhe: "2 PE, veterano", chave: "engenhosidade" },
  { nex: 40, nome: "Habilidade de trilha" },
  { nex: 45, nome: "Poder de especialista" },
  { nex: 50, nome: "Aumento de atributo" },
  { nex: 50, nome: "Versatilidade" },
  { nex: 55, nome: "Perito", detalhe: "4 PE, +1d10", chave: "perito" },
  { nex: 60, nome: "Poder de especialista" },
  { nex: 65, nome: "Habilidade de trilha" },
  { nex: 70, nome: "Grau de treinamento" },
  { nex: 75, nome: "Engenhosidade", detalhe: "4 PE, expert", chave: "engenhosidade" },
  { nex: 75, nome: "Poder de especialista" },
  { nex: 80, nome: "Aumento de atributo" },
  { nex: 85, nome: "Perito", detalhe: "5 PE, +1d12", chave: "perito" },
  { nex: 90, nome: "Poder de especialista" },
  { nex: 95, nome: "Aumento de atributo" },
  { nex: 99, nome: "Habilidade de trilha" },
];
