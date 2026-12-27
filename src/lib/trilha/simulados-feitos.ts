import { createAdminClient } from "@/lib/supabase/server";

// ============================================================================
// O QUE SOBREVIVE A UM "REDEFINIR PERFIL": quais simulados o aluno já fez
//
// A redefinição apaga `simulado_tentativas` (é o que ela promete), e junto ia
// a única pista de que ele já tinha feito o Simulado 1. Aqui fica só isso, o
// id do simulado e em quantas voltas ele o fez. Nota e respostas não.
//
// Mora no `app_metadata` da conta, e não numa tabela nova: não exige mudança
// no banco, só o servidor escreve (o aluno não consegue alterar pelo
// navegador) e some junto quando a conta é excluída.
// ============================================================================

const CAMPO = "simulados_feitos";

function limpar(valor: unknown): Record<string, number> {
  const saida: Record<string, number> = {};
  if (valor && typeof valor === "object" && !Array.isArray(valor)) {
    Object.entries(valor as Record<string, unknown>).forEach(([id, n]) => {
      if (typeof n === "number" && Number.isFinite(n) && n > 0) saida[id] = Math.floor(n);
    });
  }
  return saida;
}

/** Lança em caso de falha: quem chama decide o que fazer sem a resposta. */
export async function lerSimuladosFeitos(alunoId: string): Promise<Record<string, number>> {
  const { data, error } = await createAdminClient().auth.admin.getUserById(alunoId);
  if (error || !data?.user) throw new Error(error?.message ?? "conta não encontrada");
  return limpar((data.user.app_metadata as Record<string, unknown> | undefined)?.[CAMPO]);
}

export async function gravarSimuladosFeitos(alunoId: string, feitos: Record<string, number>): Promise<void> {
  // O Supabase mescla `app_metadata` por chave: os outros campos ficam.
  const { error } = await createAdminClient().auth.admin.updateUserById(alunoId, { app_metadata: { [CAMPO]: feitos } });
  if (error) throw new Error(error.message);
}
