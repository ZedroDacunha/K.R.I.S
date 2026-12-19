/**
 * Schema Zod do pacote Compêndio/Homebrew (importação/exportação JSON local).
 * Apenas campos estruturais + `referenciaPagina` opcional — nunca textos de livros.
 * Projeto de fã não oficial, gratuito e sem monetização; material gerado/assistido por IA.
 */
import { z } from "zod";

import { dataIsoSchema, elementoSchema, referenciaPaginaSchema } from "./ficha";

/** Origem criada pelo usuário. */
export const origemHomebrewSchema = z
  .object({
    id: z.string().min(1, { message: "origem: id é obrigatório" }),
    nome: z.string().min(1, { message: "origem: nome é obrigatório" }),
    descricao: z.string(),
    referenciaPagina: referenciaPaginaSchema.optional(),
  })
  .strict();

/** Habilidade criada pelo usuário. */
export const habilidadeHomebrewSchema = z
  .object({
    id: z.string().min(1, { message: "habilidade: id é obrigatório" }),
    nome: z.string().min(1, { message: "habilidade: nome é obrigatório" }),
    descricao: z.string(),
    custo: z
      .number()
      .int({ message: "habilidade.custo deve ser um número inteiro ou null" })
      .min(0, { message: "habilidade.custo deve ser maior ou igual a 0 ou null" })
      .nullable(),
    referenciaPagina: referenciaPaginaSchema.optional(),
  })
  .strict();

/** Ritual criado pelo usuário. */
export const ritualHomebrewSchema = z
  .object({
    id: z.string().min(1, { message: "ritual: id é obrigatório" }),
    nome: z.string().min(1, { message: "ritual: nome é obrigatório" }),
    elemento: elementoSchema,
    custoPe: z
      .number()
      .int({ message: "ritual.custoPe deve ser um número inteiro" })
      .min(0, { message: "ritual.custoPe deve ser maior ou igual a 0" }),
    descricao: z.string(),
    referenciaPagina: referenciaPaginaSchema.optional(),
  })
  .strict();

/** Item de compêndio criado pelo usuário. */
export const itemHomebrewSchema = z
  .object({
    id: z.string().min(1, { message: "item: id é obrigatório" }),
    nome: z.string().min(1, { message: "item: nome é obrigatório" }),
    espacos: z
      .number()
      .min(0, { message: "espacos deve ser um número maior ou igual a 0 (aceita 0 e 0.5)" })
      .default(1),
    categoria: z.string(),
    observacao: z.string(),
    referenciaPagina: referenciaPaginaSchema.optional(),
  })
  .strict();

/** Pacote Compêndio/Homebrew — formato `1.0.0`. */
export const pacoteHomebrewSchema = z
  .object({
    versaoSchema: z.literal("1.0.0", {
      message: 'versaoSchema deve ser "1.0.0"',
    }),
    edicaoId: z.string().min(1, { message: "edicaoId é obrigatório" }),
    id: z.string().min(1, { message: "id do pacote é obrigatório" }),
    nome: z.string().min(1, { message: "nome do pacote é obrigatório" }),
    autor: z.string(),
    criadoEm: dataIsoSchema,
    origens: z.array(origemHomebrewSchema),
    habilidades: z.array(habilidadeHomebrewSchema),
    rituais: z.array(ritualHomebrewSchema),
    itens: z.array(itemHomebrewSchema),
  })
  .strict();

export type OrigemHomebrew = z.infer<typeof origemHomebrewSchema>;
export type HabilidadeHomebrew = z.infer<typeof habilidadeHomebrewSchema>;
export type RitualHomebrew = z.infer<typeof ritualHomebrewSchema>;
export type ItemHomebrew = z.infer<typeof itemHomebrewSchema>;
export type PacoteHomebrew = z.infer<typeof pacoteHomebrewSchema>;
