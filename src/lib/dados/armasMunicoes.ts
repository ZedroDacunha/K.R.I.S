/**
 * Que munição cada arma da tabela 3.3 consome.
 *
 * A tabela lista a munição junto da arma; aqui o vínculo é transcrito por nome.
 * Armas digitadas à mão caem na inferência por palavra-chave de
 * `municaoDaArma`.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Munição exigida por cada arma do catálogo (nome normalizado). */
export const MUNICAO_POR_ARMA: Readonly<Record<string, string>> = {
  arco: "flechas",
  "arco composto": "flechas",
  besta: "flechas",
  balestra: "flechas",
  pistola: "balas-curtas",
  revolver: "balas-curtas",
  submetralhadora: "balas-curtas",
  "fuzil de caca": "balas-longas",
  "fuzil de assalto": "balas-longas",
  "fuzil de precisao": "balas-longas",
  espingarda: "cartuchos",
  bazuca: "foguete",
  "lanca chamas": "combustivel",
};

/** Palavras-chave para armas digitadas à mão. */
export const PALAVRAS_MUNICAO: ReadonlyArray<{ trecho: string; municao: string }> = [
  { trecho: "submetralhadora", municao: "balas-curtas" },
  { trecho: "metralhadora", municao: "balas-longas" },
  { trecho: "fuzil", municao: "balas-longas" },
  { trecho: "espingarda", municao: "cartuchos" },
  { trecho: "pistola", municao: "balas-curtas" },
  { trecho: "revolver", municao: "balas-curtas" },
  { trecho: "bazuca", municao: "foguete" },
  { trecho: "lanca chamas", municao: "combustivel" },
  { trecho: "lanca foguetes", municao: "foguete" },
  { trecho: "besta", municao: "flechas" },
  { trecho: "balestra", municao: "flechas" },
  { trecho: "arco", municao: "flechas" },
];
