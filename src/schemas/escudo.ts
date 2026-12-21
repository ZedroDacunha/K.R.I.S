import { z } from "zod";

import type { RegistroRolagem } from "@/store/rolagemStore";

const uuidSchema = z.string().uuid({ message: "Deve ser um identificador UUID válido." });
const dataIsoSchema = z.string().datetime({ offset: true, message: "Deve ser uma data/hora ISO 8601 válida." });

export const tipoParticipanteIniciativaSchema = z.enum(["agente", "ameaca", "outro"]);

export const itemIniciativaSchema = z.object({
  id: uuidSchema,
  nome: z.string().trim().min(1, { message: "Informe o nome do participante." }),
  tipo: tipoParticipanteIniciativaSchema,
  referenciaId: uuidSchema.nullable(),
  valor: z.number().int({ message: "A iniciativa deve ser um número inteiro." }),
  observacao: z.string().default(""),
});

export const sessaoEscudoSchema = z.object({
  id: uuidSchema,
  campanhaId: uuidSchema,
  nome: z.string().trim().min(1, { message: "Informe o nome da sessão." }),
  ativa: z.boolean(),
  rodadaAtual: z.number().int().min(1, { message: "A rodada deve ser no mínimo 1." }),
  turnoAtual: z.number().int().min(0, { message: "O turno não pode ser negativo." }),
  iniciativa: z.array(itemIniciativaSchema),
  criadoEm: dataIsoSchema,
  atualizadoEm: dataIsoSchema,
});

export const ataqueAmeacaSchema = z.object({
  id: z.string().trim().min(1, { message: "O ataque precisa de um identificador." }),
  nome: z.string().trim().min(1, { message: "Informe o nome do ataque." }),
  dano: z.string(),
  observacao: z.string(),
});

export const dadosAmeacaSchema = z.object({
  nome: z.string().trim().min(1, { message: "Informe o nome da ameaça." }),
  descricao: z.string(),
  pvAtual: z.number().int().min(0),
  pvMax: z.number().int().min(0),
  defesa: z.number().int().min(0),
  deslocamento: z.number().min(0),
  notas: z.string(),
  ataques: z.array(ataqueAmeacaSchema),
  referenciaPagina: z.string().nullable().optional(),
});

export const ameacaSchema = z.object({
  id: uuidSchema,
  campanhaId: uuidSchema,
  donoId: uuidSchema,
  dados: dadosAmeacaSchema,
  visivelJogadores: z.boolean(),
  criadoEm: dataIsoSchema,
  atualizadoEm: dataIsoSchema,
});

const registroRolagemSchema = z.custom<RegistroRolagem>((valor) => {
  if (typeof valor !== "object" || valor === null) return false;
  const registro = valor as Record<string, unknown>;
  return (
    (registro.tipo === "teste" || registro.tipo === "expressao") &&
    typeof registro.id === "string" &&
    typeof registro.criadoEm === "string" &&
    typeof registro.titulo === "string"
  );
}, { message: "O resultado da rolagem deve ser um registro de rolagem válido." });

export const rolagemSessaoSchema = z.object({
  id: uuidSchema,
  campanhaId: uuidSchema,
  usuarioId: uuidSchema,
  agenteId: uuidSchema.nullable(),
  titulo: z.string(),
  resultado: registroRolagemSchema,
  ocultaMestre: z.boolean(),
  criadoEm: dataIsoSchema,
});

export type TipoParticipanteIniciativa = z.infer<typeof tipoParticipanteIniciativaSchema>;
export type ItemIniciativa = z.infer<typeof itemIniciativaSchema>;
export type SessaoEscudo = z.infer<typeof sessaoEscudoSchema>;
export type AtaqueAmeaca = z.infer<typeof ataqueAmeacaSchema>;
export type DadosAmeaca = z.infer<typeof dadosAmeacaSchema>;
export type Ameaca = z.infer<typeof ameacaSchema>;
export type RolagemSessao = z.infer<typeof rolagemSessaoSchema>;
