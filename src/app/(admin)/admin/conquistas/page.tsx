import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/server";
import { falhaAoCarregar } from "@/lib/supabase/resultado";
import { lerTudo } from "@/lib/supabase/ler-tudo";
import { dataISO, hojeISO } from "@/lib/site/data";
import { brasoesDoAluno, precisaoGeral } from "@/lib/site/brasoes";
import { desafiosDaSemana, desafiosDeLongoPrazo, semanaDe, type Desafio } from "@/lib/site/desempenho-voo";
import { AdminAlert } from "@/components/admin/admin-alert";
import { PageHeader } from "@/components/admin/card";
import { Traco } from "@/components/aluno/voo/pecas";

// Quantos alunos já têm cada brasão e cumpriram cada desafio.
//
// As regras são as MESMAS do app do aluno (lib/site/brasoes.ts e
// lib/site/desempenho-voo.ts): esta tela só aplica a cada aluno e conta.

interface Atividade {
  questoes: number;
  acertos: number;
  /** O brasão conta só os lembrados; o desafio da semana, todos os revisados. */
  lembrados: number;
  simulados: number;
  semana: { dias: Set<string>; questoes: number; flashcards: number; simulados: number };
}

export default async function AdminConquistasPage() {
  await requireAdmin();
  const supabase = createAdminClient();

  const [respostas, revisoes, tentativas, itens, alunos, ranking] = await Promise.all([
    lerTudo<{ aluno_id: string; correta: boolean; created_at: string }>(() =>
      supabase.from("respostas_aluno").select("aluno_id, correta, created_at").order("id")
    ),
    lerTudo<{ aluno_id: string; lembrou: boolean; created_at: string }>(() =>
      supabase.from("flashcard_revisoes").select("aluno_id, lembrou, created_at").order("id")
    ),
    lerTudo<{ aluno_id: string; created_at: string }>(() =>
      supabase.from("simulado_tentativas").select("aluno_id, created_at").order("id")
    ),
    lerTudo<{ aluno_id: string; concluida_em: string | null }>(() =>
      supabase
        .from("aluno_progresso_itens")
        .select("aluno_id, concluida_em")
        .eq("concluida", true)
        .order("aluno_id")
        .order("chave")
    ),
    lerTudo<{ id: string }>(() => supabase.from("profiles").select("id").eq("role", "aluno").order("id")),
    // A mesma leitura do app do aluno: a view já vem ordenada por XP.
    supabase.from("ranking_geral").select("aluno_id, xp")
  ]);

  const falha = falhaAoCarregar({
    respostas,
    flashcards: revisoes,
    simulados: tentativas,
    "itens do cronograma": itens,
    alunos,
    ranking: { error: ranking.error }
  });

  const semana = semanaDe(hojeISO());
  const porAluno = new Map<string, Atividade>();
  const deQuem = (id: string) => {
    let a = porAluno.get(id);
    if (!a) {
      a = { questoes: 0, acertos: 0, lembrados: 0, simulados: 0, semana: { dias: new Set(), questoes: 0, flashcards: 0, simulados: 0 } };
      porAluno.set(id, a);
    }
    return a;
  };
  /** Marca o dia de estudo e diz se ele é desta semana. */
  const nestaSemana = (a: Atividade, instante: string | null) => {
    if (!instante) return false;
    const dia = dataISO(new Date(instante));
    if (!semana.has(dia)) return false;
    a.semana.dias.add(dia);
    return true;
  };

  (respostas.data ?? []).forEach((r) => {
    const a = deQuem(r.aluno_id);
    a.questoes++;
    if (r.correta) a.acertos++;
    if (nestaSemana(a, r.created_at)) a.semana.questoes++;
  });
  (revisoes.data ?? []).forEach((r) => {
    const a = deQuem(r.aluno_id);
    if (r.lembrou) a.lembrados++;
    if (nestaSemana(a, r.created_at)) a.semana.flashcards++;
  });
  (tentativas.data ?? []).forEach((t) => {
    const a = deQuem(t.aluno_id);
    a.simulados++;
    if (nestaSemana(a, t.created_at)) a.semana.simulados++;
  });
  (itens.data ?? []).forEach((i) => nestaSemana(deQuem(i.aluno_id), i.concluida_em));

  const linhasDoRanking = (ranking.data ?? []) as { aluno_id: string; xp: number }[];
  const posicaoDe = new Map(linhasDoRanking.map((r, i) => [r.aluno_id, Number(r.xp) > 0 ? i + 1 : null] as const));

  // Só contas de aluno: um teste feito com a conta de um parceiro não entra.
  const ativos = (alunos.data ?? []).filter((a) => porAluno.has(a.id));
  const total = ativos.length;

  const ganharam = new Map<string, number>();
  const cumpriram = new Map<string, number>();
  const somar = (mapa: Map<string, number>, id: string) => mapa.set(id, (mapa.get(id) ?? 0) + 1);
  ativos.forEach(({ id }) => {
    const a = porAluno.get(id)!;
    const posicao = posicaoDe.get(id) ?? null;
    brasoesDoAluno({ questoes: a.questoes, acertos: a.acertos, flashcards: a.lembrados, simulados: a.simulados, posicao })
      .filter((b) => b.conquistado)
      .forEach((b) => somar(ganharam, b.id));
    [
      ...desafiosDaSemana({
        diasEstudados: a.semana.dias.size,
        questoes: a.semana.questoes,
        flashcards: a.semana.flashcards,
        simulados: a.semana.simulados
      }),
      ...desafiosDeLongoPrazo({
        simulados: a.simulados,
        precisao: a.questoes ? precisaoGeral(a) : null,
        questoes: a.questoes,
        posicao
      })
    ]
      .filter((d) => d.feito >= d.meta)
      .forEach((d) => somar(cumpriram, d.id));
  });

  // O catálogo em si: os números não importam, só nome, regra e desenho.
  const brasoes = brasoesDoAluno({ questoes: 0, acertos: 0, flashcards: 0, simulados: 0, posicao: null });
  const daSemana = desafiosDaSemana({ diasEstudados: 0, questoes: 0, flashcards: 0, simulados: 0 });
  const longoPrazo = desafiosDeLongoPrazo({ simulados: 0, precisao: null, questoes: 0, posicao: null });

  return (
    <div>
      <PageHeader
        title="Conquistas"
        subtitle={`Os brasões e desafios que o aluno vê no app, e quantos já chegaram lá. ${total} aluno${total !== 1 ? "s" : ""} com atividade.`}
      />
      <AdminAlert erro={falha ?? undefined} />

      {!falha && (
        <>
          <h2 className="mt-2 font-display text-lg font-extrabold text-navy-dark">Brasões</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4">
            {brasoes.map((b) => (
              <div key={b.id} className="flex flex-col items-center rounded-2xl border border-navy-dark/10 bg-white p-3.5 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.imagem} alt="" className="h-20 w-full object-contain" />
                <p className="mt-2 text-sm font-extrabold leading-tight text-navy-dark">{b.titulo}</p>
                <p className="mt-1 text-[13px] font-medium leading-snug text-navy-dark/70">{b.como}</p>
                <div className="mt-auto w-full pt-3">
                  <Contagem quantos={ganharam.get(b.id) ?? 0} total={total} />
                </div>
              </div>
            ))}
          </div>

          <ListaDeDesafios titulo="Desafios da semana" nota="Renovam no domingo. Contagem desta semana." desafios={daSemana} cumpriram={cumpriram} total={total} />
          <ListaDeDesafios titulo="Desafios de longo prazo" desafios={longoPrazo} cumpriram={cumpriram} total={total} />
        </>
      )}
    </div>
  );
}

function Contagem({ quantos, total }: { quantos: number; total: number }) {
  const pct = total > 0 ? Math.round((quantos / total) * 100) : 0;
  return (
    <>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="font-bold text-navy-dark">
          {quantos} aluno{quantos !== 1 ? "s" : ""}
        </span>
        <span className="font-medium text-navy-dark/70">{pct}%</span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-navy/10">
        <div className="h-full rounded-full bg-orange" style={{ width: `${pct}%` }} />
      </div>
    </>
  );
}

function ListaDeDesafios({
  titulo,
  nota,
  desafios,
  cumpriram,
  total
}: {
  titulo: string;
  nota?: string;
  desafios: Desafio[];
  cumpriram: Map<string, number>;
  total: number;
}) {
  return (
    <section className="mt-7">
      <h2 className="font-display text-lg font-extrabold text-navy-dark">{titulo}</h2>
      {nota && <p className="mt-0.5 text-[13px] font-medium text-navy-dark/70">{nota}</p>}
      <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {desafios.map((d) => (
          <div key={d.id} className="flex items-center gap-3.5 rounded-2xl border border-navy-dark/10 bg-white p-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: d.cor }}>
              <Traco nome={d.icone} tamanho={24} cor="#fff" peso={2.3} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold leading-tight text-navy-dark">{d.titulo}</p>
              <p className="mb-2 mt-0.5 text-[13px] font-medium leading-snug text-navy-dark/70">{d.descricao}</p>
              <Contagem quantos={cumpriram.get(d.id) ?? 0} total={total} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
