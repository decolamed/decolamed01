// ============================================================================
// OS BRASÕES — a regra, num lugar só
//
// O app do aluno e a tela Conquistas do administrador leem daqui. Eram duas
// listas escritas à mão, com nomes, ordem e contas próprias: quando os brasões
// do aluno mudaram, a do administrador ficou para trás.
//
// Mudou um brasão? Mude aqui. O desenho dele mora em
// `public/assets/voo/medalhas/<id>.svg`.
// ============================================================================

export interface NumerosDoAluno {
  questoes: number;
  acertos: number;
  /** Só os lembrados. */
  flashcards: number;
  simulados: number;
  /** Posição no ranking, ou null para quem ainda não tem ponto. */
  posicao: number | null;
}

export interface BrasaoCalculado {
  id: string;
  titulo: string;
  como: string;
  imagem: string;
  conquistado: boolean;
  /** "34/100", "78%", "4º lugar". */
  progresso: string;
  /** 0 a 100. */
  pct: number;
}

export function precisaoGeral(d: Pick<NumerosDoAluno, "questoes" | "acertos">): number {
  return d.questoes > 0 ? Math.round((d.acertos / d.questoes) * 100) : 0;
}

export function brasoesDoAluno(d: NumerosDoAluno): BrasaoCalculado[] {
  const ate = (n: number, meta: number) => Math.min(100, Math.round((n / meta) * 100));
  const contagem = (n: number, meta: number) => ({ conquistado: n >= meta, progresso: `${Math.min(n, meta)}/${meta}`, pct: ate(n, meta) });
  const precisao = precisaoGeral(d);
  const vale = d.questoes >= 20;

  return [
    { id: "questoes10", titulo: "Primeiras 10 Questões", como: "Responda 10 questões.", ...contagem(d.questoes, 10) },
    { id: "questoes100", titulo: "100 Questões", como: "Responda 100 questões.", ...contagem(d.questoes, 100) },
    { id: "revisor", titulo: "Revisor Dedicado", como: "Lembre 50 flashcards.", ...contagem(d.flashcards, 50) },
    { id: "simulado", titulo: "Primeiro Simulado", como: "Conclua um simulado.", ...contagem(d.simulados, 1) },
    {
      id: "precisao",
      titulo: "Precisão 90%+",
      como: "Chegue a 90% de acertos com 20 questões ou mais.",
      conquistado: vale && precisao >= 90,
      progresso: vale ? `${precisao}%` : `${d.questoes}/20`,
      pct: vale ? ate(precisao, 90) : 0
    },
    { id: "expert", titulo: "Simulado Expert", como: "Conclua 3 simulados.", ...contagem(d.simulados, 3) },
    {
      id: "top10",
      titulo: "Top 10 Ranking",
      como: "Entre nos 10 primeiros do ranking.",
      conquistado: d.posicao !== null && d.posicao <= 10,
      progresso: d.posicao !== null ? `${d.posicao}º lugar` : "sem pontos",
      pct: d.posicao !== null ? ate(10, d.posicao) : 0
    }
  ].map((b) => ({ ...b, imagem: `/assets/voo/medalhas/${b.id}.svg` }));
}
