import { chaveMateria, ehMateriaIdioma, materiaCanonica, mesmaMateria } from "@/lib/site/materia-canonica";
import { diaDaSemana, somarDias } from "@/lib/site/data";

// ============================================================================
// Contas do Painel, da tela de Questões e das Conquistas (Decola MED 3.0).
//
// Só leitura e só agregação: recebem as respostas que o app já carregava e
// devolvem números prontos para desenhar. Nada aqui dá pontos nem grava.
// ============================================================================

export interface RespostaResumida {
  correta: boolean;
  created_at: string;
  questao_id?: string | null;
  questoes: { materia: string; assunto: string | null } | null;
}

export interface DesempenhoDaMateria {
  materia: string;
  peso: number;
  acertos: number;
  total: number;
  /** null = o aluno ainda não respondeu nada dessa matéria. */
  precisao: number | null;
  assuntos: { assunto: string; acertos: number; total: number; precisao: number }[];
}

const pct = (a: number, t: number) => Math.round((a / t) * 100);

/**
 * Uma linha por matéria que cai na prova, na grafia oficial, mesmo as que o
 * aluno ainda não treinou. Da língua estrangeira só entra a que o aluno
 * estuda: `materiasDoAluno` já vem filtrada pelo idioma dele (aluno/page.tsx).
 */
export function desempenhoPorMateria(respostas: RespostaResumida[], pesos: { materia: string; peso: number | string }[], materiasDoAluno: string[]): DesempenhoDaMateria[] {
  const linhas = new Map<string, DesempenhoDaMateria>();
  const garantir = (nome: string) => {
    const materia = materiaCanonica(nome);
    const chave = chaveMateria(materia);
    if (!chave) return null;
    let linha = linhas.get(chave);
    if (!linha) {
      const p = pesos.find((x) => mesmaMateria(x.materia, materia));
      linha = { materia, peso: p ? Number(p.peso) : 1, acertos: 0, total: 0, precisao: null, assuntos: [] };
      linhas.set(chave, linha);
    }
    return linha;
  };
  pesos.forEach((p) => {
    if (ehMateriaIdioma(p.materia) && !materiasDoAluno.some((m) => mesmaMateria(m, p.materia))) return;
    garantir(p.materia);
  });
  respostas.forEach((r) => {
    if (!r.questoes?.materia) return;
    const linha = garantir(r.questoes.materia);
    if (!linha) return;
    linha.total++;
    if (r.correta) linha.acertos++;
    const nome = r.questoes.assunto?.trim();
    if (!nome) return;
    let a = linha.assuntos.find((x) => x.assunto === nome);
    if (!a) linha.assuntos.push((a = { assunto: nome, acertos: 0, total: 0, precisao: 0 }));
    a.total++;
    if (r.correta) a.acertos++;
  });
  linhas.forEach((l) => {
    l.precisao = l.total ? pct(l.acertos, l.total) : null;
    l.assuntos.forEach((a) => (a.precisao = pct(a.acertos, a.total)));
    l.assuntos.sort((a, b) => a.precisao - b.precisao || b.total - a.total);
  });
  return Array.from(linhas.values());
}

/** Precisão baixa × peso alto primeiro — a prioridade que o Raio-X usava. */
export function ordenarPorFoco(lista: DesempenhoDaMateria[]): DesempenhoDaMateria[] {
  const foco = (d: DesempenhoDaMateria) => (d.precisao === null ? -1 : (100 - d.precisao) * d.peso);
  return [...lista].sort((a, b) => foco(b) - foco(a) || b.peso - a.peso || a.materia.localeCompare(b.materia, "pt-BR"));
}

export function ordenarPorNota(lista: DesempenhoDaMateria[]): DesempenhoDaMateria[] {
  return [...lista].sort((a, b) => (b.precisao ?? -1) - (a.precisao ?? -1) || a.materia.localeCompare(b.materia, "pt-BR"));
}

/**
 * Onde o aluno mais errou: quantidade de erros × peso da matéria. O banco tem
 * quase uma questão por assunto, então exigir várias respostas esvaziaria a
 * lista; por isso a tela mostra a conta ("0 de 1") ao lado do nome.
 */
export function assuntosCriticos(lista: DesempenhoDaMateria[], quantos = 10) {
  return lista
    .flatMap((d) => d.assuntos.map((a) => ({ ...a, materia: d.materia, peso: d.peso })))
    .filter((a) => a.precisao < 70)
    .sort((a, b) => (b.total - b.acertos) * b.peso - (a.total - a.acertos) * a.peso || a.precisao - b.precisao || a.assunto.localeCompare(b.assunto, "pt-BR"))
    .slice(0, quantos);
}

// ---- Níveis de altitude ------------------------------------------------------
//
// Só uma leitura do XP que já existia (view ranking_geral). O nível não dá nem
// tira ponto, e por isso não precisa ser guardado.
export const NIVEIS: { xp: number; nome: string }[] = [
  { xp: 0, nome: "Na pista" },
  { xp: 500, nome: "Primeira decolagem" },
  { xp: 1500, nome: "Ganhando altitude" },
  { xp: 3000, nome: "Em pleno voo" },
  { xp: 5000, nome: "Alto desempenho" }
];

export function altitude(xp: number) {
  let i = NIVEIS.length - 1;
  while (i > 0 && xp < NIVEIS[i].xp) i--;
  const proximo = NIVEIS[i + 1] ?? null;
  const parte = proximo ? (xp - NIVEIS[i].xp) / (proximo.xp - NIVEIS[i].xp) : 0;
  return {
    nivel: i + 1,
    nome: NIVEIS[i].nome,
    proximo: proximo?.nome ?? null,
    faltam: proximo ? proximo.xp - xp : 0,
    /** 0 a 1: posição na subida inteira. */
    posicao: Math.min(1, (i + parte) / (NIVEIS.length - 1))
  };
}

// ---- Desafios ----------------------------------------------------------------

export interface Desafio {
  id: string;
  titulo: string;
  descricao: string;
  icone: string;
  cor: string;
  sombra: string;
  feito: number;
  meta: number;
  destino: "questoes" | "flashcards-select" | "simulados" | "plano" | "ranking";
}

/** Domingo a sábado da semana de `hoje`. */
export function semanaDe(hoje: string): Set<string> {
  const domingo = somarDias(hoje, -diaDaSemana(hoje));
  return new Set(Array.from({ length: 7 }, (_, i) => somarDias(domingo, i)));
}

/**
 * Metas calculadas do que o aluno já fez. Não prometem XP: hoje só acerto,
 * flashcard lembrado e simulado pontuam no ranking.
 */
export function desafiosDaSemana(d: { diasEstudados: number; questoes: number; flashcards: number; simulados: number }): Desafio[] {
  return [
    { id: "dias", titulo: "Estudante dedicado", descricao: "Estude em 5 dias diferentes.", icone: "calendario", cor: "#17855a", sombra: "#0d5a3b", feito: d.diasEstudados, meta: 5, destino: "plano" },
    { id: "questoes", titulo: "Maratona de plantão", descricao: "Responda 100 questões na semana.", icone: "alvo", cor: "#F36C21", sombra: "#b84a0e", feito: d.questoes, meta: 100, destino: "questoes" },
    { id: "cartas", titulo: "Revisão relâmpago", descricao: "Revise 50 flashcards na semana.", icone: "cartas", cor: "#6a4fc4", sombra: "#49349a", feito: d.flashcards, meta: 50, destino: "flashcards-select" },
    { id: "simulado", titulo: "Prova de fogo", descricao: "Conclua um simulado.", icone: "prova", cor: "#b83a5e", sombra: "#832440", feito: d.simulados, meta: 1, destino: "simulados" }
  ];
}

export function desafiosDeLongoPrazo(d: { simulados: number; precisao: number | null; questoes: number; posicao: number | null }): Desafio[] {
  // Precisão só vale depois de 20 questões, como no brasão "Precisão 90%+".
  const precisao = d.questoes >= 20 ? d.precisao ?? 0 : 0;
  return [
    { id: "expert", titulo: "Simulado expert", descricao: "Conclua 3 simulados.", icone: "trofeu", cor: "#b5790a", sombra: "#7c5204", feito: d.simulados, meta: 3, destino: "simulados" },
    { id: "precisao", titulo: "Precisão cirúrgica", descricao: "Chegue a 90% de precisão geral.", icone: "dna", cor: "#1d6fa8", sombra: "#0d4a79", feito: precisao, meta: 90, destino: "questoes" },
    { id: "elite", titulo: "Elite do ranking", descricao: d.posicao === null ? "Entre no top 10 do ranking." : d.posicao <= 10 ? `Você está em ${d.posicao}º. Segure essa posição!` : `Entre no top 10. Você está em ${d.posicao}º.`, icone: "medalha", cor: "#6a4fc4", sombra: "#49349a", feito: d.posicao !== null && d.posicao <= 10 ? 1 : 0, meta: 1, destino: "ranking" }
  ];
}
