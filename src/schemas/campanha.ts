import { z } from "zod";

const uuidSchema = z.string().uuid({ message: "Deve ser um identificador UUID válido." });
const dataIsoSchema = z.string().datetime({ offset: true, message: "Deve ser uma data/hora ISO 8601 válida." });

export const papelCampanhaSchema = z.enum(["mestre", "jogador"]);

export const campanhaSchema = z.object({
  id: uuidSchema,
  mestreId: uuidSchema,
  nome: z.string().trim().min(1).max(100),
  criadoEm: dataIsoSchema,
});

export const membroCampanhaSchema = z.object({
  campanhaId: uuidSchema,
  usuarioId: uuidSchema,
  papel: papelCampanhaSchema,
});

export const atribuicaoCampanhaSchema = z.object({
  campanhaId: uuidSchema,
  agenteId: uuidSchema,
});

export const conviteCampanhaSchema = z.object({
  id: uuidSchema,
  campanhaId: uuidSchema,
  codigo: z.string().trim().min(12, { message: "O código do convite deve ter pelo menos 12 caracteres." }),
  ativo: z.boolean(),
  criadoPor: uuidSchema,
  criadoEm: dataIsoSchema,
});

export const codigoConviteSchema = z.string()
  .trim()
  .min(12, { message: "Informe um código de convite com pelo menos 12 caracteres." });

export const criarCampanhaSchema = z.object({
  nome: z.string()
    .trim()
    .min(1, { message: "Informe o nome da campanha." })
    .max(100, { message: "O nome da campanha deve ter no máximo 100 caracteres." }),
});

export type PapelCampanha = z.infer<typeof papelCampanhaSchema>;
export type Campanha = z.infer<typeof campanhaSchema>;
export type MembroCampanha = z.infer<typeof membroCampanhaSchema>;
export type AtribuicaoCampanha = z.infer<typeof atribuicaoCampanhaSchema>;
export type ConviteCampanha = z.infer<typeof conviteCampanhaSchema>;
export type CriarCampanha = z.infer<typeof criarCampanhaSchema>;
