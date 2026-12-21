import { fichaSchema } from "@/schemas/ficha";
import type { Ficha } from "@/schemas/ficha";
import { recalcularFicha } from "@/lib/regras/motor";
import { executarComUsuario, erroDeResposta } from "@/lib/supabase/resultado";

/**
 * Envia uma cópia validada da ficha para a nuvem. A persistência local deve
 * acontecer antes desta função e nunca depende do sucesso remoto.
 */
export async function enviarFichaParaNuvem(ficha: Ficha) {
  const validacao = fichaSchema.safeParse(ficha);
  if (!validacao.success) {
    return { ok: false as const, erro: "A ficha local não passou pela validação antes do envio." };
  }

  let recalculada: Ficha;
  try {
    recalculada = recalcularFicha(validacao.data);
  } catch {
    return { ok: false as const, erro: "Não foi possível recalcular a ficha antes do envio." };
  }

  return executarComUsuario(async (supabase, usuario) => {
    const { error } = await supabase.from("agentes").upsert({
      id: recalculada.id,
      dono_id: usuario.id,
      dados: recalculada,
      versao_schema: recalculada.versaoSchema,
      edicao_id: recalculada.edicaoId,
    }, { onConflict: "id" });
    if (error) throw new Error(erroDeResposta(error, "Não foi possível enviar a ficha para a nuvem."));
    return recalculada;
  });
}
