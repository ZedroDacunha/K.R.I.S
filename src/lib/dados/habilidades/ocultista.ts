/**
 * Habilidades e marcos de **Ocultista**.
 *
 * Fonte: material de referência do autor (Tabela 1.5 e descrição da
 * habilidade), usado aqui em modo pessoal — ver `AGENTS.md` §4.2/§4.3.
 *
 * `Escolhido pelo Outro Lado`, `Camuflar Ocultismo`, `Criar Selo` e `Envolto em
 * Mistério` são as quatro **habilidades de classe** (vêm com o Ocultista no
 * NEX 5%); o resto da tabela (habilidade de trilha, poder de ocultista, aumento
 * de atributo…) é escolha ou progressão automática e fica apenas como
 * referência em `MARCOS_OCULTISTA`. Os poderes escolhidos em vaga moram em
 * `./poderesOcultista.ts` (`poder_ocu:`).
 *
 * Escolhido pelo Outro Lado **não custa PE**: ela libera círculos de ritual
 * (1º no NEX 5%, 2º no 25%, 3º no 55% e 4º no 85%). Por isso a definição vai com
 * `custoPe: null` e sem degraus de PE — quem controla a progressão de círculos
 * são os marcos abaixo, e os rituais em si ficam na aba Rituais.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type { DefinicaoHabilidade, MarcoDeClasse } from "./tipos";

/** Habilidades prontas do Ocultista, na ordem de liberação por NEX. */
export const HABILIDADES_OCULTISTA: readonly DefinicaoHabilidade[] = [
  {
    chave: "escolhido_pelo_outro_lado",
    grupo: "ocultista",
    nome: "Escolhido pelo Outro Lado",
    descricao:
      "Você teve uma experiência paranormal e foi marcado pelo Outro Lado, absorvendo o conhecimento e poder necessários para realizar rituais. Você pode lançar rituais de 1º círculo. À medida que aumenta seu NEX, pode lançar rituais de círculos maiores (2º círculo em NEX 25%, 3º círculo em NEX 55% e 4º círculo em NEX 85%). Você começa com três rituais de 1º círculo. Sempre que avança de NEX, aprende um ritual de qualquer círculo que possa lançar. Esses rituais não contam no seu limite de rituais conhecidos. Veja o Capítulo 5 para as regras de rituais.",
    custoPe: null,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.5",
  },
  {
    chave: "camuflar_ocultismo",
    grupo: "ocultista",
    nome: "Camuflar Ocultismo",
    descricao:
      "Você pode gastar uma ação livre para esconder símbolos e sigilos que estejam desenhados ou gravados em objetos ou em sua pele, tornando-os invisíveis para outras pessoas além de você mesmo. Além disso, quando lança um ritual, pode gastar +2 PE para lançá-lo sem usar componentes ritualísticos e sem gesticular (o que permite conjurar um ritual com as mãos presas), usando apenas concentração. Outros seres só perceberão que você lançou um ritual se passarem num teste de Ocultismo (DT 25).",
    custoPe: 2,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.5",
  },
  {
    chave: "criar_selo",
    grupo: "ocultista",
    nome: "Criar Selo",
    descricao:
      "Você sabe fabricar selos paranormais de rituais que conheça. Fabricar um selo gasta uma ação de interlúdio e um número de PE iguais ao custo de conjurar o ritual. Você pode ter um número máximo de selos criados ao mesmo tempo igual à sua Presença.",
    custoPe: null,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.5",
  },
  {
    chave: "envolto_em_misterio",
    grupo: "ocultista",
    nome: "Envolto em Mistério",
    descricao:
      "Sua aparência e postura assombrosas o permitem manipular e assustar pessoas ignorantes ou supersticiosas. O mestre define o que exatamente você pode fazer e quem se encaixa nessa descrição. Como regra geral, você recebe +5 em Enganação e Intimidação contra pessoas não treinadas em Ocultismo.",
    custoPe: null,
    nexMinimo: 5,
    referenciaPagina: "Tabela 1.5",
  },
];

/**
 * Tabela 1.5 — O Ocultista, linha por linha.
 *
 * O detalhe das quatro linhas de `Escolhido pelo Outro Lado` é o círculo que a
 * habilidade libera naquele NEX; o resto é nome de marco, sem texto próprio —
 * as quatro habilidades de classe chegam todas no NEX 5% e não têm linha
 * própria além da primeira.
 */
export const MARCOS_OCULTISTA: readonly MarcoDeClasse[] = [
  { nex: 5, nome: "Escolhido pelo Outro Lado", detalhe: "1º círculo", chave: "escolhido_pelo_outro_lado" },
  { nex: 10, nome: "Habilidade de trilha" },
  { nex: 15, nome: "Poder de ocultista" },
  { nex: 20, nome: "Aumento de atributo" },
  { nex: 25, nome: "Escolhido pelo Outro Lado", detalhe: "2º círculo", chave: "escolhido_pelo_outro_lado" },
  { nex: 30, nome: "Poder de ocultista" },
  { nex: 35, nome: "Grau de treinamento" },
  { nex: 40, nome: "Habilidade de trilha" },
  { nex: 45, nome: "Poder de ocultista" },
  { nex: 50, nome: "Aumento de atributo" },
  { nex: 50, nome: "Versatilidade" },
  { nex: 55, nome: "Escolhido pelo Outro Lado", detalhe: "3º círculo", chave: "escolhido_pelo_outro_lado" },
  { nex: 60, nome: "Poder de ocultista" },
  { nex: 65, nome: "Habilidade de trilha" },
  { nex: 70, nome: "Grau de treinamento" },
  { nex: 75, nome: "Poder de ocultista" },
  { nex: 80, nome: "Aumento de atributo" },
  { nex: 85, nome: "Escolhido pelo Outro Lado", detalhe: "4º círculo", chave: "escolhido_pelo_outro_lado" },
  { nex: 90, nome: "Poder de ocultista" },
  { nex: 95, nome: "Aumento de atributo" },
  { nex: 99, nome: "Habilidade de trilha" },
];
