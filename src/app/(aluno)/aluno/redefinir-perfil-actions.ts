"use server";

import { revalidatePath } from "next/cache";
import { requireAcessoAluno } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { gravarSimuladosFeitos, lerSimuladosFeitos } from "@/lib/trilha/simulados-feitos";
import { somarVolta } from "@/lib/trilha/simulados-da-rota";

/**
 * Zera a jornada do aluno e o devolve ao estado de conta recém-criada.
 *
 * Apaga: respostas, revisões de flashcards, tentativas de simulado e de
 * atividade, progresso de itens, missões, tudo que o Copiloto tinha
 * adaptado (recomendações, eventos, check-ins, produções de IA), a ROTA
 * personalizada (aluno_rota_dias) e o próprio briefing.
 *
 * A rota entrou nessa lista porque sem ela o reset era parcial de um jeito
 * bem visível: o aluno zerava tudo e continuava vendo o mesmo cronograma,
 * com as mesmas datas — a rota gravada sobrevivia ao briefing que a gerou.
 *
 * Preserva: cadastro e autenticação, matrícula, plano e créditos de redação
 * — o item 19 é explícito em manter a conta.
 *
 * Fica também QUAIS simulados ele já fez (só o id, sem nota nem respostas),
 * para a volta seguinte abrir os extras em vez de repetir a mesma prova. Ver
 * lib/trilha/simulados-feitos.ts.
 *
 * A remoção acontece dentro de uma função no banco (redefinir_perfil_aluno)
 * para ser atômica: apagar metade das tabelas deixaria o aluno num estado
 * pior do que o de antes.
 *
 * O Copiloto NÃO é executado aqui, de propósito. Ele rodava logo após a
 * limpeza e, com o briefing ainda preservado, reconstruía missões e
 * recomendações na mesma hora: a página recarregava e o aluno via a jornada
 * de volta, com toda a aparência de que o reset não tinha funcionado. A nova
 * rota nasce quando o aluno responde o briefing de novo (ver
 * briefing/actions.ts → reprojetarJornada), e aí sem nenhuma influência do
 * histórico antigo, como pede o item 19.6.
 */
export async function redefinirPerfilAluno(): Promise<{ ok: true } | { ok: false; erro: string }> {
  const profile = await requireAcessoAluno();
  const supabase = createClient();

  const falhou = { ok: false as const, erro: "Não foi possível redefinir seu perfil. Tente de novo." };

  // Guarda ANTES de apagar: depois, as tentativas não existem mais e não há
  // como saber. Se não der para guardar, nada é apagado.
  let memoriaAnterior: Record<string, number> | null = null;
  try {
    const { data: tentativas, error: erroTentativas } = await supabase
      .from("simulado_tentativas")
      .select("simulado_id")
      .eq("aluno_id", profile.id);
    if (erroTentativas) throw new Error(erroTentativas.message);
    const feitos = ((tentativas as { simulado_id: string | null }[]) ?? [])
      .map((t) => t.simulado_id)
      .filter((id): id is string => Boolean(id));
    if (feitos.length > 0) {
      const anterior = await lerSimuladosFeitos(profile.id);
      await gravarSimuladosFeitos(profile.id, somarVolta(anterior, feitos));
      memoriaAnterior = anterior;
    }
  } catch (e) {
    console.error("Redefinir perfil: falha ao guardar os simulados já feitos:", profile.id, e);
    return falhou;
  }

  const { error } = await supabase.rpc("redefinir_perfil_aluno", { p_aluno_id: profile.id });

  if (error) {
    console.error("Falha ao redefinir perfil do aluno:", error.message);
    // Nada foi apagado, então esta volta não pode contar como encerrada.
    if (memoriaAnterior) {
      const voltar = memoriaAnterior;
      await gravarSimuladosFeitos(profile.id, voltar).catch((e) =>
        console.error("Redefinir perfil: falha ao desfazer a memória de simulados:", profile.id, e)
      );
    }
    return falhou;
  }

  revalidatePath("/aluno");
  revalidatePath("/aluno/cronograma");
  revalidatePath("/aluno/copiloto");
  revalidatePath("/aluno/briefing");
  return { ok: true };
}
