import Link from "next/link";
import { PageHeader } from "@/components/admin/card";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/server";
import { getNomeVestibular } from "@/lib/site/marca";

export default async function AdminCopilotoPage() {
  await requireAdmin();
  const supabase = createAdminClient();

  const [{ data: eventos }, { data: recs }, nomeVestibular] = await Promise.all([
    supabase
      .from("copiloto_eventos")
      .select("*, profiles(nome)")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("copiloto_recomendacoes")
      .select("*, profiles(nome)")
      .order("gerado_em", { ascending: false })
      .limit(30),
    getNomeVestibular()
  ]);

  return (
    <div>
      <PageHeader title="Copiloto" subtitle="O que ele sugeriu aos alunos e por quê: erros seguidos, precisão baixa numa matéria, nota ruim em simulado." />

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/admin/copiloto/pesos" className="flex min-h-11 items-center rounded-xl bg-orange px-4 text-sm font-bold text-white">
          {`Configurar pesos do ${nomeVestibular} →`}
        </Link>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-navy-dark/10 bg-white p-4 sm:p-6">
          <h2 className="font-display font-bold text-navy-dark">Últimas recomendações criadas</h2>
          <ul className="mt-3 divide-y">
            {(recs ?? []).length === 0 && (
              <li className="py-4 text-sm text-navy-dark/70">Nenhuma recomendação criada ainda.</li>
            )}
            {(recs ?? []).map((r: any) => (
              <li key={r.id} className="py-3 text-sm">
                <p className="font-semibold text-navy-dark">
                  {r.profiles?.nome ?? "aluno"} · {r.titulo}
                </p>
                <p className="text-xs text-navy-dark/70">{r.motivo}</p>
                <p className="mt-0.5 text-xs text-navy-dark/70">
                  {new Date(r.gerado_em).toLocaleString("pt-BR")} · fonte: {r.fonte} · status: {r.status}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-navy-dark/10 bg-white p-4 sm:p-6">
          <h2 className="font-display font-bold text-navy-dark">Últimos gatilhos disparados</h2>
          <ul className="mt-3 divide-y">
            {(eventos ?? []).length === 0 && (
              <li className="py-4 text-sm text-navy-dark/70">Nenhum evento ainda.</li>
            )}
            {(eventos ?? []).map((e: any) => (
              <li key={e.id} className="py-3 text-sm">
                <p className="font-semibold text-navy-dark">
                  {e.profiles?.nome ?? "aluno"} · <span className="font-mono text-xs text-navy">{e.gatilho}</span>
                </p>
                <p className="text-xs text-navy-dark/70">
                  {e.materia}{e.assunto ? ` · ${e.assunto}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-navy-dark/70">
                  {new Date(e.created_at).toLocaleString("pt-BR")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
