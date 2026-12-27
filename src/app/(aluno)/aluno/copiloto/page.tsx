import Link from "next/link";
import { requireAcessoAluno } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/admin/submit-button";
import { PaginaAluno } from "@/components/aluno/pagina-aluno";
import { RecadoDoCopiloto } from "@/components/aluno/recado-do-copiloto";
import { CheckinCard } from "@/components/aluno/checkin-card";
import { marcarRecomendacaoViaForm } from "@/app/(aluno)/aluno/copiloto/actions";

const ICONE_TIPO: Record<string, string> = {
  questoes: "🎯",
  flashcards: "🃏",
  simulado: "⏱️",
  aula: "🎬"
};

const LINK_TIPO: Record<string, (materia: string) => string> = {
  questoes: (m) => `/aluno/questoes?materia=${encodeURIComponent(m)}`,
  flashcards: (m) => `/aluno/flashcards?materia=${encodeURIComponent(m)}`,
  simulado: () => `/aluno?tela=simulados`,
  aula: () => `/aluno`
};

export default async function AlunoCopilotoPage() {
  const profile = await requireAcessoAluno();
  const supabase = createClient();

  const [{ data }, { data: checkins }] = await Promise.all([
    supabase
      .from("copiloto_recomendacoes")
      .select("*")
      .eq("aluno_id", profile.id)
      .eq("status", "pendente")
      .order("prioridade", { ascending: false })
      .order("gerado_em", { ascending: false }),
    supabase
      .from("copiloto_checkin")
      .select("id, pergunta, contexto, opcoes")
      .eq("aluno_id", profile.id)
      .eq("respondida", false)
      .order("created_at", { ascending: true })
      .limit(2) // máximo 2 perguntas simultâneas
  ]);

  const recs = data ?? [];
  const perguntasPendentes = checkins ?? [];

  return (
    <PaginaAluno
      titulo="Copiloto"
      descricao="O Copiloto acompanha seu estudo e sugere o que revisar em seguida, focando nos pontos que mais podem subir sua nota."
    >
      {recs.length === 0 && perguntasPendentes.length === 0 ? (
        <RecadoDoCopiloto pose="orgulhoso" titulo="Tudo em dia">
          <p className="mt-2 text-sm text-app-sub">
            Sem recomendações pendentes no momento. Continue estudando: quando o Copiloto identificar algo que vale a pena
            revisar, ele aparece aqui.
          </p>
        </RecadoDoCopiloto>
      ) : (
        <div className="space-y-3">
          {/* Check-ins aparecem primeiro */}
          {perguntasPendentes.map((c: any) => (
            <CheckinCard key={c.id} checkin={c} />
          ))}
          {recs.map((r: any) => {
            const marcarConcluida = marcarRecomendacaoViaForm.bind(null, r.id, "concluida" as const);
            const descartar = marcarRecomendacaoViaForm.bind(null, r.id, "descartada" as const);
            const linkAtividade = LINK_TIPO[r.tipo]?.(r.materia) ?? "/aluno";
            const icone = ICONE_TIPO[r.tipo] ?? "📌";
            const corPrioridade = r.prioridade >= 3 ? "border-app-red bg-app-red-soft" : r.prioridade >= 2 ? "border-orange bg-app-orange-soft" : "border-app-line bg-app-card";
            return (
              <div key={r.id} className={`rounded-2xl border-2 p-5 shadow-sm ${corPrioridade}`}>
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-app-chip text-xl">
                    {icone}
                  </span>
                  <div className="flex-1">
                    <p className="text-[13px] font-bold text-app-sub">
                      {r.materia}{r.assunto ? ` · ${r.assunto}` : ""}
                    </p>
                    <h2 className="mt-0.5 font-display font-bold text-app-txt">{r.titulo}</h2>
                    <p className="mt-1 text-sm text-app-sub">{r.motivo}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={linkAtividade}
                    className="rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-5 py-2 text-sm font-bold text-white hover:bg-orange-dark"
                  >
                    Fazer agora →
                  </Link>
                  <form action={marcarConcluida}>
                    <SubmitButton
                      pendingText="..."
                      className="rounded-2xl border border-app-line px-5 py-2 text-sm font-semibold text-app-txt hover:bg-app-chip"
                    >
                      Já revisei ✓
                    </SubmitButton>
                  </form>
                  <form action={descartar}>
                    <SubmitButton
                      pendingText="..."
                      className="rounded-full px-5 py-2 text-sm font-semibold text-app-sub hover:text-app-txt"
                    >
                      Dispensar
                    </SubmitButton>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PaginaAluno>
  );
}
