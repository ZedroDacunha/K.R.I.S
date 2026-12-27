/**
 * Tabela 3.10 — **Itens Paranormais** (transcrita do material).
 *
 * A tabela só traz nome, categoria e espaços. Os itens que dependem de elemento
 * aparecem com `(elemento)` no nome, como no material.
 *
 * Módulo puro de dados: sem DOM, sem store, sem rede.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */

/** Uma linha da tabela 3.10. */
export interface ItemParanormal {
  nome: string;
  categoria: string;
  espacos: number;
}

/** Tabela 3.10 transcrita, na ordem do material. */
export const ITENS_PARANORMAIS: readonly ItemParanormal[] = [
  { nome: "Amarras de (elemento)", categoria: "II", espacos: 1 },
  { nome: "Câmera de aura paranormal", categoria: "II", espacos: 1 },
  { nome: "Componentes ritualísticos de (elemento)", categoria: "0", espacos: 1 },
  { nome: "Emissor de pulsos paranormais", categoria: "II", espacos: 1 },
  { nome: "Escuta de ruídos paranormais", categoria: "II", espacos: 1 },
  { nome: "Medidor de estabilidade da membrana", categoria: "II", espacos: 1 },
  { nome: "Scanner de manifestação paranormal de (elemento)", categoria: "II", espacos: 1 },
];
