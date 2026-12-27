import { lerTudo } from "@/lib/supabase/ler-tudo";
import { createAdminClient } from "@/lib/supabase/server";
import { gerarTextoGemini } from "@/lib/gemini/client";
import { produzirMaterialSobDemanda } from "@/lib/copiloto/producao-sob-demanda";
import { hojeISO, somarDias, diaDaSemana, diffDias } from "@/lib/site/data";
import { chaveDeAula, chaveDeItemTrilha, minutosDoItem, itemReagendavel } from "@/lib/trilha/progresso";
import {
  distribuirPendencias, selecionarPendencias, importanciaDe, motivoRemarcacao, chaveDoMotivo,
  type Pendencia, type DiaAlvo
} from "@/lib/copiloto/pendencias";
import { calcularDiaTrilha } from "@/lib/trilha/dia";
import { alunoTemCopiloto } from "@/lib/copiloto/permissao";
import { diaAtualDaRota, gerarRota, parametrosDoBriefing } from "@/lib/trilha/rota";
import { chaveMateria, mesmaMateria } from "@/lib/site/materia-canonica";
import { carregarConfigCopiloto, type ConfigCopiloto } from "@/lib/copiloto/configuracao";
import { montarAgenda, type AgendaDoAluno } from "@/lib/copiloto/agenda";
import {
  escolherReforco,
  atingiuLimiteDeReforco,
  MAX_REFORCOS_PENDENTES_POR_MATERIA,
  type TipoReforco
} from "@/lib/copiloto/reforco";
import type { TrilhaDia, TrilhaItem } from "@/types/database";
import { listaOuVazio } from "@/lib/supabase/resultado";

// ============================================================================
// COPILOTO DECOLA MED — Motor Adaptativo v5 (cenários completos)
//
// CENÁRIOS DE CRONOGRAMA:
//
//   CENÁRIO 1 — Dias livres sobrando
//     → Preenche os dias vazios com missões baseadas em erros/GEN
//     → Modo GENEROSO
//
//   CENÁRIO 2 — Sem dias livres, mas existe espaço na rotina diária
//     → Adiciona missões extras aos dias que ainda cabem dentro do
//       tempo disponível do aluno (horas_por_dia do briefing)
//     → Ou substitui missões de baixo GEN por missões de alto GEN
//     → Modo EQUILIBRADO
//
//   CENÁRIO 3 — Menos dias disponíveis do que o cronograma padrão
//     → Compacta: remove missões de baixo GEN/matéria dominada
//     → Mantém as de maior impacto na nota
//     → Reorganiza para caber nos dias restantes
//     → Continua adaptando ao longo do tempo
//     → Modo CIRÚRGICO
//
// CHECK-IN CONVERSACIONAL:
//   O Copiloto faz perguntas com opções prontas quando o contexto justifica.
//   As respostas são salvas e aplicadas automaticamente no cronograma.
//   Nunca faz a mesma pergunta duas vezes sem necessidade.
// ============================================================================

// ---- Tipos -----------------------------------------------------------------

export interface ContextoAluno {
  alunoId: string;
  ultimaAcao?: "questao" | "flashcard" | "simulado";
  ultimaResposta?: {
    questaoId: string;
    materia: string;
    assunto: string | null;
    correta: boolean;
  };
}

type ModoAdaptativo = "generoso" | "equilibrado" | "cirurgico";

interface MateriaMeta {
  materia: string;
  peso: number;
  qtdQuestoes: number;
  pontosPotenciais: number;
  relevancia: number;
}

interface MissaoAgendada {
  id: string;
  data: string;
  titulo: string;
  materia: string;
  assunto: string | null;
  tipo: string;
  /** Conteúdo real que a missão abre — usado para não repetir a mesma aula. */
  ref_id: string | null;
  duracao_minutos: number;
  duracao_estimada_min: number;
  prioridade: number;
  origem: string;
  concluida: boolean;
}

interface DadosAluno {
  alunoId: string;
  ctx: ContextoAluno;
  respostas: Array<{ correta: boolean; materia: string; assunto: string | null; createdAt: string }>;
  revisoes: Array<{ lembrou: boolean; materia: string; assunto: string | null; createdAt: string }>;
  materias: Map<string, MateriaMeta>;
  briefing: {
    dataProva: string | null;
    sentimentos: Record<string, string>;
    diasEstuda: string[];
    horasPorDia: number; // horas de estudo por dia da semana
  } | null;
  modo: ModoAdaptativo;
  diasRestantes: number | null;
  diasLivres: number;
  diasOcupados: number;
  totalMissoesPadrao: number;    // missões admin agendadas no futuro
  missoesAgendadas: MissaoAgendada[]; // missões futuras para análise
  // Respostas de check-in não aplicadas ainda
  checkinsNaoAplicados: Array<{
    id: string; resposta_valor: string; resposta_acao: Record<string, unknown>;
  }>;
  // Chaves de `aluno_progresso_itens` já concluídas. Governa duas coisas:
  // não remarcar pendência cumprida e não recomendar conteúdo já feito.
  concluidas: Set<string>;
  // Quanto conteúdo ATIVO existe por matéria. Sem isso o Copiloto criava
  // missão de "Flashcards de Português" contando as revisões que o aluno já
  // tinha feito — o que não diz nada sobre os flashcards ainda existirem. O
  // aluno abria a missão e via "Não há flashcards disponíveis".
  inventario: Map<string, InventarioMateria>;
  // Em que dia do cronograma o aluno está hoje. É o que separa o passado —
  // onde moram as pendências — do futuro, onde elas podem ser reagendadas.
  diaTrilhaHoje: number | null;
  // O cronograma DESTE aluno, já resolvido em datas de calendário. O
  // Copiloto lia `trilha_dias` direto e convertia data ↔ dia com
  // `diaTrilhaHoje + offset`, o que só valeria se o aluno estudasse todos os
  // dias sem falhar um, desde a matrícula. Na prática ele contava carga do
  // dia errado e tratava dias do template que o aluno nunca teve como
  // "pendências atrasadas".
  cronograma: CronogramaDoAluno;
  // Orçamento diário de estudo. TODO ponto que cria missão pergunta a ela se
  // cabe e reserva o tempo — ver lib/copiloto/agenda.ts.
  agenda: AgendaDoAluno;
  // Parâmetros do algoritmo vindos de `configuracoes` (ver configuracao.ts).
  config: ConfigCopiloto;
}

// ---- Configurações por modo ------------------------------------------------

/** Aula real disponível para virar missão (id é o que amarra o vínculo). */
interface AulaDoInventario {
  id: string;
  titulo: string;
  materia: string | null;
  assunto: string | null;
  url: string | null;
}

interface InventarioMateria {
  questoes: number;
  flashcards: number;
  aulas: AulaDoInventario[];
}

// `gemini` e `producao` eram o MESMO booleano, e por isso desligar o texto
// motivacional no modo cirúrgico desligava junto a produção sob demanda —
// flashcards gerados e a busca de vídeo-aula real. `copiloto_producoes_ia`
// tinha zero linhas: a função nunca chegou a rodar para um aluno em reta
// final, que é exatamente quando ele mais precisa de material dirigido.
//
// São coisas diferentes: o texto é enfeite e custa uma chamada por
// recomendação; a produção é conteúdo e só dispara quando falta material.
const CFG = {
  generoso:    { maxRec: 8,  errosMinGatilho: 1, genMin: 0.5,  gemini: true,  producao: true },
  equilibrado: { maxRec: 5,  errosMinGatilho: 2, genMin: 2.0,  gemini: true,  producao: true },
  cirurgico:   { maxRec: 3,  errosMinGatilho: 2, genMin: 4.0,  gemini: false, producao: true },
} as const;

// Não existe mais um ciclo de tipos por MODO. O formato do reforço sai do
// erro do aluno (lib/copiloto/reforco.ts), não da fase do cronograma — era o
// ciclo `cirurgico: ["questoes","questoes","questoes"]` que tornava flashcard
// e aula impossíveis de aparecer na reta final.

// Padrão de duração por tipo. O valor efetivo vem de dados.config
// (configuracoes → copiloto.duracao.*); isto aqui é só o fallback.
const DURACAO_TIPO: Record<string, number> = { questoes:40, flashcards:25, revisao:30, aula:45, simulado:90 };

// ============================================================================
// CARGA DE DADOS
// ============================================================================

async function carregarDados(ctx: ContextoAluno): Promise<DadosAluno> {
  const supabase = createAdminClient();

  // Fuso da plataforma, não UTC — ver lib/site/data.ts. Em UTC, o motor
  // datava as missões geradas à noite no dia seguinte.
  const hojeStr = hojeISO();

  // `simulado_tentativas` não é mais lido aqui: o desempenho por questão vem
  // todo de `respostas_aluno`, inclusive o das questões de simulado. Manter a
  // consulta seria uma ida ao banco por execução para alimentar uma soma que
  // hoje duplicaria o que já está contado.
  const [respostasR, revisoesR, pesosR, briefingR, checkinsR, progressoR] = await Promise.all([
    supabase.from("respostas_aluno")
      .select("correta, created_at, questoes(materia, assunto)")
      .eq("aluno_id", ctx.alunoId)
      .order("created_at", { ascending: false }).limit(400),
    supabase.from("flashcard_revisoes")
      .select("lembrou, created_at, flashcards(materia, assunto)")
      .eq("aluno_id", ctx.alunoId)
      .order("created_at", { ascending: false }).limit(150),
    supabase.from("materias_peso").select("materia, peso, qtd_questoes").gt("qtd_questoes", 0),
    supabase.from("aluno_briefing")
      .select("data_prova, sentimentos, dias_estuda, horas_por_dia_semana")
      .eq("aluno_id", ctx.alunoId).maybeSingle(),
    supabase.from("copiloto_checkin")
      .select("id, resposta_valor, resposta_acao")
      .eq("aluno_id", ctx.alunoId)
      .eq("respondida", true)
      .eq("aplicada", false),
    // O que o aluno JÁ concluiu. Sem isto o Copiloto recomendava de volta a
    // aula que ele acabou de assistir — "evitando repetir atividades
    // desnecessariamente" só valia para as pendências, não para o conteúdo
    // novo.
    lerTudo(() => supabase.from("aluno_progresso_itens")
      .select("chave")
      .eq("aluno_id", ctx.alunoId)
      .eq("concluida", true)
      .order("chave")),
  ]);

  const pesosLista = (pesosR.data ?? []) as { materia: string; peso: number; qtd_questoes: number }[];
  const totalPontos = pesosLista.reduce((s, p) => s + p.peso * p.qtd_questoes, 0);
  const materias = new Map<string, MateriaMeta>();
  pesosLista.forEach(({ materia, peso, qtd_questoes: q }) => {
    const pp = peso * q;
    materias.set(materia, {
      materia, peso, qtdQuestoes: q, pontosPotenciais: pp,
      relevancia: totalPontos > 0 ? (pp / totalPontos) * 100 : 0,
    });
  });

  const respostas = (respostasR.data ?? []).map((r: any) => ({
    correta: r.correta, materia: r.questoes?.materia ?? "",
    assunto: r.questoes?.assunto ?? null, createdAt: r.created_at,
  })).filter((r) => r.materia);

  const revisoes = (revisoesR.data ?? []).map((r: any) => ({
    lembrou: r.lembrou, materia: r.flashcards?.materia ?? "",
    assunto: r.flashcards?.assunto ?? null, createdAt: r.created_at,
  })).filter((r) => r.materia);

  const b = briefingR.data;
  const briefing = b ? {
    dataProva: b.data_prova ?? null,
    // Re-indexado pela chave canônica: briefings antigos gravaram
    // "Português" e o motor procura por "Linguagens" — sem isto a
    // autoavaliação do aluno era descartada em silêncio e todo mundo virava
    // "Atenção".
    sentimentos: reindexarSentimentos(b.sentimentos),
    diasEstuda: b.dias_estuda ?? [],
    horasPorDia: Number(b.horas_por_dia_semana) || 2,
  } : null;

  // Missões futuras
  let missoesAgendadas: MissaoAgendada[] = [];
  let diasLivres = 0;
  let diasOcupados = 0;
  let totalMissoesPadrao = 0;
  let diasRestantes: number | null = null;

  if (briefing?.dataProva) {
    // Dias até a prova contados de calendário a calendário, no fuso da
    // plataforma — antes a conta misturava o instante atual em UTC com a
    // meia-noite da data da prova, e virava um dia a menos toda noite.
    diasRestantes = diffDias(hojeISO(), briefing.dataProva.slice(0, 10));

    const missoes = listaOuVazio(await supabase
      .from("aluno_missoes")
      .select("id, data, titulo, materia, assunto, tipo, ref_id, duracao_minutos, duracao_estimada_min, prioridade, origem, concluida")
      .eq("aluno_id", ctx.alunoId)
      .gte("data", hojeStr)
      .lte("data", briefing.dataProva)
      .eq("concluida", false)
      .order("data"), "motor do Copiloto — missoe");

    missoesAgendadas = (missoes ?? []) as MissaoAgendada[];
    diasOcupados = new Set(missoesAgendadas.map((m) => m.data)).size;
    totalMissoesPadrao = missoesAgendadas.filter((m) => m.origem === "admin").length;

  }

  const config = await carregarConfigCopiloto();
  const cronograma = await carregarCronogramaDoAluno(ctx.alunoId);

  // A agenda vem ANTES da detecção de modo de propósito: é ela que sabe
  // quanto tempo cada dia ainda tem, e "dias livres" passou a significar
  // dias com folga real — não dias sem missão. Ver contarDiasComFolga().
  const agenda = montarAgenda({
    minutosPorDia: (briefing?.horasPorDia ?? 2) * 60,
    cargaDoCronograma: cronograma.cargaPorData,
    missoes: missoesAgendadas.map((m) => ({
      data: m.data,
      minutos: m.duracao_estimada_min || m.duracao_minutos
    })),
    bloqueadas: cronograma.datasBloqueadas
  });

  diasLivres = contarDiasComFolga({ diasRestantes, briefing, agenda } as DadosAluno);
  const modo = detectarModo(diasRestantes, diasLivres, diasOcupados, totalMissoesPadrao, config);
  const checkinsNaoAplicados = (checkinsR.data ?? []).map((c: any) => ({
    id: c.id,
    resposta_valor: c.resposta_valor as string,
    resposta_acao: c.resposta_acao as Record<string, unknown>,
  }));

  return {
    alunoId: ctx.alunoId, ctx, respostas, revisoes,
    materias, briefing, modo, diasRestantes, diasLivres, diasOcupados,
    totalMissoesPadrao, missoesAgendadas, checkinsNaoAplicados,
    inventario: await carregarInventario(),
    concluidas: new Set(((progressoR.data ?? []) as { chave: string }[]).map((p) => p.chave)),
    diaTrilhaHoje: cronograma.diaHoje,
    cronograma,
    agenda,
    config,
  };
}

// Sentimentos do briefing indexados pela chave canônica da matéria, para a
// busca funcionar independente do nome que o aluno respondeu na época.
function reindexarSentimentos(bruto: unknown): Record<string, string> {
  const saida: Record<string, string> = {};
  Object.entries((bruto ?? {}) as Record<string, string>).forEach(([materia, valor]) => {
    const k = chaveMateria(materia);
    if (k) saida[k] = valor;
  });
  return saida;
}

// Conta o conteúdo ativo por matéria. É a checagem que faltava antes de
// prometer uma missão ao aluno: só se cria missão de um tipo que realmente
// tem conteúdo disponível para aquela matéria.
async function carregarInventario(): Promise<Map<string, InventarioMateria>> {
  const supabase = createAdminClient();
  const [{ data: qs }, { data: fs }, { data: aulas }] = await Promise.all([
    lerTudo(() => supabase.from("questoes").select("materia").eq("ativo", true).order("id")),
    lerTudo(() => supabase.from("flashcards").select("materia").eq("ativo", true).order("id")),
    // As aulas entram com id e título, não só contadas: é o id que amarra a
    // missão ao conteúdo real. Sem ele a missão "Aula de Física" abria com
    // "Esta aula não está mais disponível" — ver resolverConteudoMissao().
    supabase
      .from("conteudos_biblioteca")
      .select("id, titulo, materia, assunto, url")
      .eq("ativo", true)
      .in("tipo", ["aula", "video_externo"])
      .not("url", "is", null),
  ]);

  // Indexado pela chave canônica: uma missão de "Linguagens" precisa achar
  // as questões mesmo se alguma linha antiga tiver ficado como "Português".
  const mapa = new Map<string, InventarioMateria>();
  const daMateria = (materia: string | null): InventarioMateria | null => {
    const m = chaveMateria(materia);
    if (!m) return null;
    const atual = mapa.get(m) ?? { questoes: 0, flashcards: 0, aulas: [] };
    mapa.set(m, atual);
    return atual;
  };

  (qs ?? []).forEach((r: { materia: string | null }) => {
    const inv = daMateria(r.materia);
    if (inv) inv.questoes += 1;
  });
  (fs ?? []).forEach((r: { materia: string | null }) => {
    const inv = daMateria(r.materia);
    if (inv) inv.flashcards += 1;
  });
  (aulas ?? []).forEach((r: AulaDoInventario) => {
    const inv = daMateria(r.materia);
    if (inv) inv.aulas.push(r);
  });

  return mapa;
}

/**
 * O cronograma do aluno já resolvido em datas — a mesma rota que ele vê na
 * tela, para o Copiloto raciocinar sobre o mesmo calendário.
 */
interface CronogramaDoAluno {
  /** Dia de hoje: routeDay no Voo Guiado, dia do template no Decolando. */
  diaHoje: number | null;
  /** Minutos que o cronograma já ocupa em cada data (YYYY-MM-DD). */
  cargaPorData: Map<string, number>;
  /** Dias cuja data já passou, com os itens exatamente como a tela os numera. */
  diasVencidos: { dia: number; itens: TrilhaItem[] }[];
  /**
   * Datas em que o Copiloto não pode agendar nada: o dia da prova e a
   * véspera reservada para descanso. Encher esses dias de missão desfaria a
   * própria regra da rota — o aluno veria "descanso" e três missões embaixo.
   */
  datasBloqueadas: Set<string>;
}

const CRONOGRAMA_VAZIO: CronogramaDoAluno = {
  diaHoje: null,
  cargaPorData: new Map(),
  diasVencidos: [],
  datasBloqueadas: new Set()
};

async function carregarCronogramaDoAluno(alunoId: string): Promise<CronogramaDoAluno> {
  const supabase = createAdminClient();
  const hoje = hojeISO();

  const [{ data: trilha }, { data: briefing }, { data: matricula }] = await Promise.all([
    supabase.from("trilha_dias").select("*").order("dia_numero"),
    supabase
      .from("aluno_briefing")
      .select("data_prova, inicio_estudos, dias_estuda, horas_por_dia_semana")
      .eq("aluno_id", alunoId)
      .maybeSingle(),
    supabase
      .from("matriculas")
      .select("acesso_liberado_em")
      .eq("aluno_id", alunoId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
  ]);

  const template = ((trilha as TrilhaDia[]) ?? []).sort((a, b) => a.dia_numero - b.dia_numero);
  if (template.length === 0) return CRONOGRAMA_VAZIO;

  // ---- Voo Guiado: a rota real do aluno -------------------------------
  const parametros = parametrosDoBriefing(briefing as any, hoje);
  if (parametros) {
    const rota = gerarRota(template, parametros);
    if (rota.dias.length > 0) {
      const cargaPorData = new Map<string, number>();
      rota.dias.forEach((d) => cargaPorData.set(d.scheduledDate, d.minutos));
      return {
        diaHoje: diaAtualDaRota(rota.dias, hoje)?.routeDay ?? null,
        cargaPorData,
        // Dia de prova, véspera de descanso — e dia de SIMULADO. Um simulado
        // já ocupa o dia inteiro do aluno; empilhar "Questões · Biologia — 40
        // min" em cima dele não é adaptação, é excesso. O aluno viu reforço
        // do Copiloto colado em dia de simulado justamente porque só os dois
        // primeiros tipos eram considerados intocáveis.
        datasBloqueadas: new Set(
          rota.dias
            .filter(
              (d) =>
                d.tipo === "prova" ||
                d.tipo === "descanso" ||
                (d.itens ?? []).some((it) => it.tipo === "simulado")
            )
            .map((d) => d.scheduledDate)
        ),
        // A numeração e a ordem dos itens são as MESMAS que a tela usa, então
        // as chaves de progresso (`trilha:<dia>:<índice>`) batem. Se
        // divergissem, o Copiloto remarcaria conteúdo já concluído.
        diasVencidos: rota.dias
          .filter((d) => d.scheduledDate < hoje)
          .map((d) => ({ dia: d.routeDay, itens: d.itens }))
      };
    }
  }

  // ---- Plano Decolando: régua linear ancorada na matrícula ------------
  const liberado = (matricula as { acesso_liberado_em: string | null } | null)?.acesso_liberado_em;
  if (!liberado) return CRONOGRAMA_VAZIO;

  const diaHoje = calcularDiaTrilha(liberado);
  const cargaPorData = new Map<string, number>();
  const comSimulado = new Set<string>();
  template.forEach((d) => {
    if (d.dia_numero < diaHoje) return;
    const data = somarDias(hoje, d.dia_numero - diaHoje);
    cargaPorData.set(data, (d.itens ?? []).reduce((s, it) => s + minutosDoItem(it), 0));
    if ((d.itens ?? []).some((it) => it.tipo === "simulado")) comSimulado.add(data);
  });

  return {
    diaHoje,
    cargaPorData,
    // Sem briefing não há data de prova conhecida aqui; o que dá para
    // proteger é o dia de simulado, que já ocupa o dia inteiro.
    datasBloqueadas: comSimulado,
    diasVencidos: template
      .filter((d) => d.dia_numero < diaHoje)
      .map((d) => ({ dia: d.dia_numero, itens: d.itens ?? [] }))
  };
}

const INVENTARIO_VAZIO: InventarioMateria = { questoes: 0, flashcards: 0, aulas: [] };

/** Acertos/erros/total da matéria, contando questões avulsas E simulados. */
function desempenhoNaMateria(dados: DadosAluno, materia: string): { a: number; e: number; t: number } {
  let a = 0, e = 0, t = 0;
  dados.respostas
    .filter((r) => mesmaMateria(r.materia, materia))
    .forEach((r) => { t++; if (r.correta) a++; else e++; });

  // O agregado de `simulado_tentativas` NÃO entra aqui.
  //
  // Ele entrava, e fazia falta, enquanto o simulado não gravava
  // `respostas_aluno`. Agora grava (ver simulados/[id]/actions.ts): cada
  // questão do simulado já está contada linha a linha acima, e somar o
  // agregado de novo contaria o mesmo acerto e o mesmo erro duas vezes —
  // inflando o GEN da matéria e puxando o aluno para o modo cirúrgico antes
  // da hora.
  //
  // A divisão passa a ser: `respostas_aluno` responde "como o aluno vai nas
  // questões", `simulado_tentativas` responde "como o aluno vai nos
  // simulados" (nota, média, quantidade). Uma origem por pergunta.

  return { a, e, t };
}

/**
 * Que reforços do Copiloto já estão pendentes para esta matéria.
 *
 * É esta lista que impede a repetição: um formato já agendado vai para o fim
 * da fila em `escolherReforco`, e a contagem alimenta o teto por matéria.
 */
function reforcosPendentes(dados: DadosAluno, materia: string): TipoReforco[] {
  return dados.missoesAgendadas
    .filter((m) => m.origem === "copiloto" && !m.concluida && mesmaMateria(m.materia, materia))
    .map((m) => m.tipo)
    .filter((t): t is TipoReforco => t === "questoes" || t === "flashcards" || t === "aula");
}

/**
 * Devolve um tipo de missão que REALMENTE tem conteúdo para a matéria e que
 * faz sentido para o erro do aluno — ou null quando não há material nenhum.
 *
 * Antes esta função era o desvio universal: depois de conferir o tipo
 * preferido, fazia `if (inv.questoes > 0) return "questoes"` ANTES de tentar
 * os outros formatos. "Prefiro aula, esta matéria não tem aula" virava
 * questões, pulando os flashcards que existiam.
 */
function tipoComConteudo(
  dados: DadosAluno,
  materia: string,
  pendentesExtras: TipoReforco[] = []
): TipoReforco | null {
  const inv = dados.inventario.get(chaveMateria(materia)) ?? INVENTARIO_VAZIO;
  const d = desempenhoNaMateria(dados, materia);
  return escolherReforco(
    {
      erros: d.e,
      precisao: d.t > 0 ? (d.a / d.t) * 100 : 50,
      respostas: d.t,
      jaPendentes: [...reforcosPendentes(dados, materia), ...pendentesExtras]
    },
    { questoes: inv.questoes, flashcards: inv.flashcards, aulas: inv.aulas.length }
  );
}

/** A matéria já acumulou reforço pendente demais? */
function reforcoSaturado(dados: DadosAluno, materia: string, extras = 0): boolean {
  return atingiuLimiteDeReforco(reforcosPendentes(dados, materia).length + extras);
}

/**
 * Índice estável a partir de um texto — substitui `Math.random()` onde a
 * escolha precisa ser reproduzível entre execuções.
 */
function indiceEstavel(semente: string, tamanho: number): number {
  if (tamanho <= 0) return 0;
  let h = 0;
  for (let i = 0; i < semente.length; i++) h = (h * 31 + semente.charCodeAt(i)) >>> 0;
  return h % tamanho;
}

/**
 * Resolve o conteúdo concreto de uma missão: título e, quando o tipo exige,
 * o `ref_id` do registro real.
 *
 * É aqui que a cadeia "matéria identificada → título → conteúdo aberto"
 * passa a ficar amarrada. Antes a missão gravava só matéria e tipo; para
 * `aula` o app procurava `conteudos.find(c => c.id === m.ref_id)` com
 * `ref_id` sempre nulo e caía direto na mensagem "Esta aula não está mais
 * disponível" — todas as 11 missões de aula do banco estavam assim.
 *
 * Devolve null quando não existe conteúdo para a matéria; nesse caso a
 * missão não deve ser criada.
 */
function resolverConteudoMissao(
  dados: DadosAluno,
  materia: string,
  pendentesExtras: TipoReforco[] = []
): { tipo: TipoReforco; titulo: string; refId: string | null; assunto: string | null } | null {
  // O tipo não é mais escolhido por quem chama. Todos os pontos que criavam
  // missão passavam "questoes" fixo aqui — cenário 2, check-in de foco,
  // check-in de tempo, redistribuição —, e o resultado era o cronograma que o
  // aluno viu: oito sessões de questões de Biologia e nada mais.
  const tipo = tipoComConteudo(dados, materia, pendentesExtras);
  if (!tipo) return null;

  if (tipo === "aula") {
    const inv = dados.inventario.get(chaveMateria(materia)) ?? INVENTARIO_VAZIO;

    // Fora as que o aluno já concluiu e as que já estão agendadas para ele.
    // A escolha era `Math.random()` sobre a lista inteira: o Copiloto podia
    // mandar de volta a aula assistida ontem, ou a mesma aula duas vezes na
    // mesma execução — e, por ser aleatória, duas rodadas seguidas com os
    // mesmos dados produziam missões diferentes.
    const jaAgendadas = new Set(
      dados.missoesAgendadas.filter((m) => m.tipo === "aula" && m.ref_id).map((m) => m.ref_id as string)
    );
    const candidatas = inv.aulas.filter((a) => {
      if (jaAgendadas.has(a.id)) return false;
      const chave = chaveDeAula(a.id, a.url);
      return !chave || !dados.concluidas.has(chave);
    });
    // Todas já vistas: melhor reapresentar do que não ter missão nenhuma —
    // rever uma aula é uma revisão legítima.
    const pool = candidatas.length > 0 ? candidatas : inv.aulas;
    // Determinístico: a mesma entrada produz sempre a mesma saída, o que
    // torna a rodada do motor reproduzível e depurável.
    const escolhida = pool[indiceEstavel(dados.alunoId + "|" + materia, pool.length)];
    if (!escolhida) return null;
    return {
      tipo: "aula",
      // O título é o da aula de verdade: o aluno lê o mesmo nome que vai
      // encontrar em Estudos.
      titulo: `Aula · ${escolhida.titulo}`,
      refId: escolhida.id,
      assunto: escolhida.assunto ?? null
    };
  }

  const rotulo = tipo === "flashcards" ? "Flashcards" : "Questões";
  return { tipo, titulo: `${rotulo} · ${materia}`, refId: null, assunto: null };
}

// ---- Detecção de modo ------------------------------------------------------

function detectarModo(
  diasRestantes: number | null,
  diasLivres: number,
  diasOcupados: number,
  totalMissoesPadrao: number,
  config: ConfigCopiloto
): ModoAdaptativo {
  if (diasRestantes === null) return "equilibrado";
  // Prova iminente ou missões sobrando muito além dos dias disponíveis
  if (diasRestantes <= config.diasParaModoCirurgico || diasLivres < config.diasLivresMinimos) {
    // Cenário 3: cronograma maior que dias restantes
    if (totalMissoesPadrao > diasRestantes * 1.2) return "cirurgico";
    return "cirurgico";
  }
  const total = diasLivres + diasOcupados;
  const ratio = total > 0 ? diasLivres / total : 0;
  if (diasRestantes >= 40 && ratio >= 0.35 && diasLivres >= 15) return "generoso";
  return "equilibrado";
}

// ============================================================================
// CÁLCULO DE GEN
// ============================================================================

function fatorErros(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1.0;
  if (n === 2) return 2.5;
  if (n === 3) return 5.0;
  return Math.min(10.0, 5.0 + (n - 3) * 1.5);
}

function fatorUrgencia(dias: number | null): number {
  if (!dias || dias <= 0) return 1.0;
  return 1.0 + Math.sqrt(30 / Math.max(dias, 1));
}

function fatorSentimento(s: string): number {
  return s === "Turbulência" ? 2.0 : s === "Atenção" ? 1.3 : 0.7;
}

function calcularGEN(p: {
  relevancia: number; precisao: number; qtdErros: number;
  diasRestantes: number | null; sentimento: string;
}): number {
  const margem = Math.max(0, (100 - p.precisao) / 100);
  return Math.round(
    p.relevancia * margem * fatorErros(p.qtdErros)
    * fatorUrgencia(p.diasRestantes)
    * fatorSentimento(p.sentimento) * 100
  ) / 100;
}

function genMateria(materia: string, dados: DadosAluno): number {
  const m = dados.materias.get(materia);
  if (!m) return 0;

  // Mesma leitura usada para escolher o formato do reforço — o desempenho da
  // matéria é uma conta só. O que o aluno respondeu num simulado entra por
  // `respostas_aluno`, como qualquer outra questão.
  const { a, e, t } = desempenhoNaMateria(dados, materia);

  const precisao = t > 0 ? (a / t) * 100 : 50;
  const sentimento = dados.briefing?.sentimentos[chaveMateria(materia)] ?? "Atenção";
  return calcularGEN({ relevancia: m.relevancia, precisao, qtdErros: e, diasRestantes: dados.diasRestantes, sentimento });
}

// ============================================================================
// CENÁRIO 1 — preencher dias livres
// ============================================================================

async function preencherDiasLivres(dados: DadosAluno): Promise<number> {
  if (dados.diasLivres === 0) return 0;
  const supabase = createAdminClient();

  const scores = [...dados.materias.keys()]
    .map((mat) => ({ mat, gen: genMateria(mat, dados) }))
    .filter((x) => x.gen > 0)
    .sort((a, b) => b.gen - a.gen);

  if (scores.length === 0) return 0;

  // Construir lista de dias livres ordenados
  const MAPA_DIA: Record<number, string> = { 0:"dom",1:"seg",2:"ter",3:"qua",4:"qui",5:"sex",6:"sab" };
  const diasEstudaSet = new Set(dados.briefing?.diasEstuda ?? []);
  const diasLivresOrdenados: string[] = [];
  const dr = dados.diasRestantes ?? 0;
  for (let d = 1; d <= dr; d++) {
    const iso = somarDias(hojeISO(), d);
    if (diasEstudaSet.size > 0 && !diasEstudaSet.has(MAPA_DIA[diaDaSemana(iso)])) continue;
    // Mesma definição usada em contarDiasComFolga: dia livre é dia com tempo
    // sobrando, não dia sem missão. Um dia sem missão mas com o cronograma
    // cheio não tem espaço nenhum a oferecer.
    if (dados.agenda.livreEm(iso) >= 25) diasLivresOrdenados.push(iso);
  }

  if (diasLivresOrdenados.length === 0) return 0;

  // Capacidade real de cada dia livre. Antes o Copiloto colocava UMA missão
  // por dia e pulava pro dia seguinte — terça questões, quarta flashcards,
  // quinta revisão — mesmo sobrando horas em cada um deles. Agora ele enche
  // o dia até o limite de estudo do aluno antes de abrir o próximo.
  // O dia do cronograma já ocupa parte do tempo, mesmo num dia "livre" de
  // missões — desconta, senão o Copiloto estoura a rotina do aluno. A carga
  // é indexada por DATA: converter data em dia do cronograma por offset
  // (`diaTrilhaHoje + dias`) supunha estudo ininterrupto desde a matrícula e
  // fazia o desconto cair no dia errado.
  const capacidade = diasLivresOrdenados
    .filter((data) => !dados.agenda.bloqueada(data))
    .map((data) => ({ data, livre: dados.agenda.livreEm(data) }));
  const minutosDisponiveis = capacidade.reduce((s, d) => s + d.livre, 0);
  if (minutosDisponiveis <= 0) return 0;

  // Quantas missões cabem no tempo total (não mais "uma por dia"). A média
  // é dos TRÊS formatos que existem, porque qualquer um deles pode sair —
  // antes ela vinha do ciclo do modo, que no cirúrgico só tinha questões.
  const duracaoMedia =
    (["questoes", "flashcards", "aula"] as const).reduce(
      (s, t) => s + (dados.config.duracaoPorTipo[t] ?? DURACAO_TIPO[t] ?? 40),
      0
    ) / 3;
  const totalMissoes = Math.max(1, Math.floor(minutosDisponiveis / duracaoMedia));

  const totalGen = scores.reduce((s, x) => s + Math.max(x.gen, 0.1), 0);
  const slots: Record<string, number> = {};
  scores.forEach(({ mat, gen }) => {
    // O teto por matéria entra JÁ na distribuição das vagas. Sem ele, uma
    // matéria com GEN 729 contra 100 das outras levava quase todas — foi o
    // que produziu oito "Questões · Biologia" em dias consecutivos.
    const proporcional = Math.max(1, Math.round((Math.max(gen, 0.1) / totalGen) * totalMissoes));
    const cabeAinda = Math.max(0, MAX_REFORCOS_PENDENTES_POR_MATERIA - reforcosPendentes(dados, mat).length);
    slots[mat] = Math.min(proporcional, cabeAinda);
  });
  let soma = Object.values(slots).reduce((s, n) => s + n, 0);
  for (let i = scores.length - 1; i >= 0 && soma > totalMissoes; i--) {
    const m = scores[i].mat;
    const red = Math.min(soma - totalMissoes, Math.max(0, slots[m] - 1));
    slots[m] -= red; soma -= red;
  }

  // A sequência carrega só a MATÉRIA. O formato de cada missão é decidido na
  // hora, pelo erro do aluno e pelo que já foi agendado para aquela matéria
  // nesta mesma execução — é isso que faz a segunda missão de Biologia sair
  // diferente da primeira em vez de ser a mesma coisa outra vez.
  const sequencia: { materia: string }[] = [];
  for (const { mat } of scores) {
    for (let i = 0; i < (slots[mat] ?? 0); i++) sequencia.push({ materia: mat });
  }

  // Intercalar
  const buckets = scores.map(({ mat }) => sequencia.filter((s) => mesmaMateria(s.materia, mat)));
  const intercalada: typeof sequencia = [];
  let rodada = 0;
  while (intercalada.length < sequencia.length) {
    for (const b of buckets) { if (b[rodada]) intercalada.push(b[rodada]); }
    rodada++;
  }

  // Empacota na ordem: enche o primeiro dia até o limite, depois o segundo.
  // Só abre um dia novo quando a missão realmente não cabe no atual — e quem
  // decide isso é a agenda, que já conta o conteúdo do cronograma daquele dia
  // e o que foi criado antes nesta mesma execução.
  const datasDisponiveis = capacidade.map((d) => d.data);
  // matéria+tipo já colocados em cada data, para não duplicar no mesmo dia.
  const jaNoDia = new Map<string, Set<string>>();
  dados.missoesAgendadas.forEach((m) => {
    if (!jaNoDia.has(m.data)) jaNoDia.set(m.data, new Set());
    jaNoDia.get(m.data)!.add(`${chaveMateria(m.materia)}|${m.tipo}`);
  });
  // Formatos já criados NESTA execução, por matéria. Como o insert só
  // acontece no fim, sem isto a decisão do reforço enxergaria o banco antigo
  // e escolheria o mesmo formato todas as vezes.
  const criadosNaExecucao = new Map<string, TipoReforco[]>();
  const missoes: Record<string, unknown>[] = [];
  for (const item of intercalada) {
    const chave = chaveMateria(item.materia);
    const extras = criadosNaExecucao.get(chave) ?? [];
    if (reforcoSaturado(dados, item.materia, extras.length)) continue;

    // Resolve o conteúdo ANTES de reservar o tempo do dia: uma matéria sem
    // material nenhum não deve consumir capacidade de um dia livre.
    const conteudo = resolverConteudoMissao(dados, item.materia, extras);
    if (!conteudo) continue;

    const min = dados.config.duracaoPorTipo[conteudo.tipo] ?? DURACAO_TIPO[conteudo.tipo] ?? 40;
    // Não cabe hoje → vai para o próximo dia com espaço. Nunca estoura o dia.
    // Também não repete a mesma matéria+tipo no mesmo dia: "Questões de
    // Biologia" duas vezes na terça é ruído, não reforço — quando isso
    // acontece, a missão vai para o próximo dia disponível.
    const marca = `${chave}|${conteudo.tipo}`;
    const candidatas = datasDisponiveis.filter((d) => !jaNoDia.get(d)?.has(marca));
    const data = dados.agenda.primeiraDataComEspaco(candidatas, min);
    if (!data) break; // acabou a capacidade da janela até a prova
    dados.agenda.reservar(data, min);
    if (!jaNoDia.has(data)) jaNoDia.set(data, new Set());
    jaNoDia.get(data)!.add(marca);
    criadosNaExecucao.set(chave, [...extras, conteudo.tipo]);
    const dia = { data };
    const sc = scores.find((x) => mesmaMateria(x.mat, item.materia))!;
    missoes.push({
      aluno_id: dados.alunoId,
      data: dia.data,
      titulo: `${conteudo.titulo} — Copiloto`,
      materia: item.materia,
      assunto: conteudo.assunto,
      tipo: conteudo.tipo,
      // Para aula, aponta o registro real em conteudos_biblioteca. É o que
      // faz o clique abrir o player em vez de "aula não disponível".
      ref_id: conteudo.refId,
      duracao_minutos: min,
      duracao_estimada_min: min,
      prioridade: sc.gen > 10 ? 2 : 1,
      origem: "copiloto" as const,
      motivo_copiloto: `[cenário1/${dados.modo}] GEN=${sc.gen.toFixed(1)}`,
    });
  }

  if (missoes.length > 0) await inserirMissoesUnicas(missoes);
  return missoes.length;
}

/**
 * Grava missões do Copiloto tolerando a colisão do índice único
 * `aluno_missoes_reforco_unico` (migração 056).
 *
 * Duas execuções do motor a 1,9 s de distância criaram missões idênticas —
 * mesma data, mesma matéria, mesmo GEN — porque a guarda em memória é uma
 * leitura anterior à escrita e `rodarCopiloto` dispara de vários pontos ao
 * mesmo tempo. Perder essa corrida não é erro: significa que a outra execução
 * já criou a missão, e a única coisa errada seria criar a segunda.
 */
async function inserirMissoesUnicas(missoes: Record<string, unknown>[]): Promise<number> {
  const supabase = createAdminClient();
  let gravadas = 0;
  // Uma a uma: num insert em lote, a colisão de UMA linha derruba o lote
  // inteiro e o aluno ficaria sem nenhuma das missões novas.
  for (const m of missoes) {
    const { error } = await supabase.from("aluno_missoes").insert(m);
    if (!error) gravadas++;
    else if (error.code !== "23505") console.error("[copiloto] falha ao gravar missão:", error.message);
  }
  return gravadas;
}

// ============================================================================
// CENÁRIO 2 — modificar dias ocupados (sem dias livres)
// ============================================================================

async function modificarDiasOcupados(dados: DadosAluno): Promise<number> {
  if (dados.diasLivres > 0) return 0; // cenário 1 já cuida
  if (!dados.briefing?.dataProva) return 0;
  const supabase = createAdminClient();

  // Agrupa missões por data
  const porData = new Map<string, MissaoAgendada[]>();
  dados.missoesAgendadas.forEach((m) => {
    const lista = porData.get(m.data) ?? [];
    lista.push(m);
    porData.set(m.data, lista);
  });

  let acoes = 0;

  // Calcula GEN das matérias
  const scoresMateria = [...dados.materias.keys()]
    .map((mat) => ({ mat, gen: genMateria(mat, dados) }))
    .sort((a, b) => b.gen - a.gen);

  const maisUrgente = scoresMateria[0];
  if (!maisUrgente || maisUrgente.gen < CFG[dados.modo].genMin) return 0;

  for (const [data, missoesDoDia] of porData) {
    if (acoes >= dados.config.maxDiasModificadosPorExecucao) break; // limite configurável no admin

    // --- OPÇÃO A: adicionar missão extra se couber no tempo disponível ---
    //
    // O teste era `missões do dia + extra <= limite`, contando SÓ as missões.
    // O conteúdo do cronograma daquele dia ficava de fora, então um dia com
    // 3h de rota e 1h de missão parecia ter 2h livres num limite de 3h — e o
    // aluno terminava com 4h de tarefa. A agenda conta os dois.
    // Sem tipo fixo: o formato sai do erro. E a matéria satura — um dia
    // ocupado não é motivo para furar o teto de reforço por matéria.
    const conteudoExtra = reforcoSaturado(dados, maisUrgente.mat)
      ? null
      : resolverConteudoMissao(dados, maisUrgente.mat);
    const minExtra = conteudoExtra
      ? dados.config.duracaoPorTipo[conteudoExtra.tipo] ?? DURACAO_TIPO[conteudoExtra.tipo] ?? 40
      : 0;
    if (conteudoExtra && dados.agenda.cabe(data, minExtra)) {
      const jaTemMateria = missoesDoDia.some((m) => mesmaMateria(m.materia, maisUrgente.mat));
      if (!jaTemMateria) {
        await supabase.from("aluno_missoes").insert({
          aluno_id: dados.alunoId, data,
          titulo: `${conteudoExtra.titulo} — Copiloto (extra)`,
          materia: maisUrgente.mat,
          assunto: conteudoExtra.assunto,
          tipo: conteudoExtra.tipo,
          ref_id: conteudoExtra.refId,
          duracao_minutos: minExtra,
          duracao_estimada_min: minExtra,
          prioridade: 2,
          origem: "copiloto",
          motivo_copiloto: `[cenário2] GEN=${maisUrgente.gen.toFixed(1)} | adicionado em dia ocupado`,
        });
        dados.agenda.reservar(data, minExtra);
        acoes++;
        continue;
      }
    }

    // --- OPÇÃO B: substituir missão de baixo GEN por missão de alto GEN ---
    // Encontrar a missão de menor impacto no dia
    const candidataSubstituir = missoesDoDia
      .filter((m) => m.origem === "admin" && !m.concluida)
      .map((m) => ({ m, gen: genMateria(m.materia, dados) }))
      .sort((a, b) => a.gen - b.gen)[0]; // menor GEN

    if (!candidataSubstituir) continue;

    // Só substitui se a matéria urgente tem GEN significativamente maior
    const genSubst = candidataSubstituir.gen;
    if (maisUrgente.gen < genSubst * 1.8) continue; // não vale a troca

    // Substituir: cria a nova missão do Copiloto e remove a antiga. A troca
    // só pode acontecer se a nova tiver conteúdo — trocar uma missão válida
    // por uma vazia deixaria o aluno com menos do que tinha antes.
    const conteudoSubst = resolverConteudoMissao(dados, maisUrgente.mat);
    if (!conteudoSubst) continue;

    // A missão nova entra com a duração REAL do seu tipo, não com a da que
    // saiu. Herdar a duração antiga mantinha o total do dia bonito na conta e
    // errado na prática: 40 min de questões anunciados como os 90 min do
    // simulado que foi removido, ou o contrário.
    const minSubst = dados.config.duracaoPorTipo[conteudoSubst.tipo] ?? DURACAO_TIPO[conteudoSubst.tipo] ?? 40;
    const minLiberados = candidataSubstituir.m.duracao_estimada_min || candidataSubstituir.m.duracao_minutos;
    dados.agenda.liberar(data, minLiberados);
    // Se a nova não couber no espaço que a antiga deixou, a troca não
    // acontece — devolver o tempo e desistir é melhor do que estourar o dia.
    if (!dados.agenda.cabe(data, minSubst)) {
      dados.agenda.reservar(data, minLiberados);
      continue;
    }

    await supabase.from("aluno_missoes").delete().eq("id", candidataSubstituir.m.id);
    await supabase.from("aluno_missoes").insert({
      aluno_id: dados.alunoId, data,
      titulo: `${conteudoSubst.titulo} — Copiloto (substituiu ${candidataSubstituir.m.materia})`,
      materia: maisUrgente.mat,
      assunto: conteudoSubst.assunto,
      tipo: conteudoSubst.tipo,
      ref_id: conteudoSubst.refId,
      duracao_minutos: minSubst,
      duracao_estimada_min: minSubst,
      prioridade: 2,
      origem: "copiloto",
      motivo_copiloto: `[cenário2] substituiu "${candidataSubstituir.m.titulo}" (GEN=${genSubst.toFixed(1)}) por ${maisUrgente.mat} (GEN=${maisUrgente.gen.toFixed(1)})`,
    });
    dados.agenda.reservar(data, minSubst);

    await registrarEvento(dados.alunoId, "substituicao_missao", maisUrgente.mat, null, {
      substituida: candidataSubstituir.m.materia,
      gen_antes: genSubst, gen_depois: maisUrgente.gen, data,
    });
    acoes++;
  }

  return acoes;
}

// ============================================================================
// PENDÊNCIAS — conteúdo que passou da data e não foi concluído
//
// Antes, um dia que passava em branco simplesmente ficava para trás: o
// cronograma seguia em frente e o conteúdo se perdia sem ninguém notar. Aqui
// o Copiloto recupera o que ficou pendente e reagenda com critério.
//
// Três regras guiam a decisão:
//
//  1. "Marcar como concluído" é a palavra final. O aluno pode ter assistido
//     a aula no YouTube, feito as questões no caderno ou estudado por outro
//     meio — se marcou, está feito, e nunca volta como pendência.
//  2. Só reagenda o que vale a pena. A importância vem do GEN da matéria
//     (relevância na prova × desempenho do aluno × urgência) somada ao peso
//     do próprio tipo de conteúdo. Item pouco relevante com prova longe não
//     ocupa espaço no cronograma.
//  3. Dia livre primeiro. Quem tem 40 dias de cronograma e 80 até a prova
//     tem folga de sobra: o pendente vai para os dias vazios antes de somar
//     carga em qualquer dia que já tem conteúdo. Só quando os livres acabam
//     é que a distribuição passa a completar os dias parcialmente ocupados,
//     sempre respeitando a carga horária que o aluno informou.
// ============================================================================

async function reagendarPendencias(dados: DadosAluno): Promise<number> {
  const supabase = createAdminClient();
  const hoje = hojeISO();
  if (dados.diaTrilhaHoje == null) return 0;

  // 1. O que o aluno já concluiu — inclusive o que ele marcou à mão.
  //
  // Falha aqui ABORTA a rodada, e não é excesso de zelo: este bloco decide o
  // que remarcar como pendência. Um `concluidas` vazio por falha de consulta
  // faz o motor concluir que o aluno não fez NADA e encher o cronograma dele
  // de missões de recuperação de coisas que ele já entregou. Diferente das
  // telas, aqui a leitura errada vira ESCRITA errada — e desfazer isso é
  // trabalho manual. Não rodar hoje é reversível; poluir o cronograma não.
  const { data: progresso, error: erroProgresso } = await supabase
    .from("aluno_progresso_itens")
    .select("chave, concluida")
    .eq("aluno_id", dados.alunoId)
    .eq("concluida", true);

  if (erroProgresso) {
    console.error(
      "Copiloto: progresso ilegível, rodada de pendências abortada para não recriar o que já foi feito:",
      dados.alunoId,
      erroProgresso.message
    );
    return 0;
  }
  const concluidas = new Set((progresso ?? []).map((p: { chave: string }) => p.chave));

  // 2. O que já foi remarcado antes. Cada remarcação carimba
  // `[pendencia:<chave>]` no motivo, e é esse carimbo que evita a mesma
  // atividade ser recriada toda vez que o motor roda. Três destinos
  // diferentes conforme o estado da missão:
  const jaReagendadas = listaOuVazio(await supabase
    .from("aluno_missoes")
    .select("id, data, concluida, motivo_copiloto")
    .eq("aluno_id", dados.alunoId)
    .eq("origem", "copiloto")
    // Filtrar o carimbo no PostgREST exigiria um LIKE com `[` e `:`, que são
    // caracteres delicados na sintaxe de filtro. O regex resolve com
    // segurança e o volume por aluno é pequeno.
    .not("motivo_copiloto", "is", null), "motor do Copiloto — ja reagendada");

  const chavesReagendadas = new Set<string>();
  const paraRemover: string[] = [];
  (jaReagendadas ?? []).forEach((m: { id: string; data: string; concluida: boolean; motivo_copiloto: string | null }) => {
    const chave = chaveDoMotivo(m.motivo_copiloto);
    if (!chave) return;
    if (m.concluida) {
      // Concluída como missão vale como concluída, ponto. O aluno não precisa
      // marcar de novo no item original do cronograma.
      concluidas.add(chave);
    } else if (concluidas.has(chave)) {
      // O aluno voltou ao dia original e marcou o item como concluído depois
      // que a recuperação já tinha sido criada. A missão de recuperação perdeu
      // o motivo de existir — some, em vez de ficar cobrando algo já feito.
      paraRemover.push(m.id);
    } else if (m.data >= hoje) {
      // Já está agendada para hoje ou para frente: nada a fazer.
      chavesReagendadas.add(chave);
    } else {
      // Remarcada, a data passou e continua pendente. A linha antiga sai para
      // a atividade poder ser remarcada de novo — sem isso ela duplicaria a
      // cada rodada ou ficaria presa num dia que já passou.
      paraRemover.push(m.id);
    }
  });
  if (paraRemover.length > 0) {
    await supabase.from("aluno_missoes").delete().in("id", paraRemover);
    // O que saiu do banco também precisa sair da cópia em memória, senão os
    // cenários seguintes contam carga que não existe mais.
    const removidos = new Set(paraRemover);
    dados.missoesAgendadas = dados.missoesAgendadas.filter((m) => !removidos.has(m.id));
    recontarOcupacao(dados);
  }

  // 3. Levantar as pendências dos dias que já passaram.
  //
  // "Já passou" é uma pergunta sobre o CALENDÁRIO DO ALUNO, não sobre o
  // template. Antes eram todos os dias com `dia_numero < diaTrilhaHoje`, e
  // como `diaTrilhaHoje` contava da matrícula, quem se matriculou 21 dias
  // antes de começar a estudar tinha 21 dias de template tratados como
  // atrasados — conteúdo que nunca lhe foi apresentado voltava como
  // "pendência" logo no primeiro dia.
  const pendencias: Pendencia[] = [];
  dados.cronograma.diasVencidos.forEach((dia) => {
    (dia.itens ?? []).forEach((item, i) => {
      if (!itemReagendavel(item)) return;
      const chave = chaveDeItemTrilha(dia.dia, i, item);
      if (!chave || concluidas.has(chave) || chavesReagendadas.has(chave)) return;
      const gen = item.materia ? genMateria(item.materia, dados) : 0;
      pendencias.push({
        chave,
        titulo: item.titulo,
        materia: item.materia,
        tipo: item.tipo,
        minutos: minutosDoItem(item),
        importancia: importanciaDe(gen, item.tipo),
        diaOrigem: dia.dia
      });
    });
  });

  const aReagendar = selecionarPendencias(pendencias);
  if (aReagendar.length === 0) return 0;

  // 4. Montar a capacidade dos próximos dias.
  const maxMinPorDia = dados.agenda.minutosPorDia;
  const limite = dados.diasRestantes && dados.diasRestantes > 0 ? Math.min(dados.diasRestantes, 60) : 30;
  const diasEstuda = new Set(dados.briefing?.diasEstuda ?? []);
  const MAPA_DIA: Record<number, string> = { 0: "dom", 1: "seg", 2: "ter", 3: "qua", 4: "qui", 5: "sex", 6: "sab" };

  const alvos: DiaAlvo[] = [];
  for (let d = 1; d <= limite; d++) {
    const iso = somarDias(hoje, d);
    if (diasEstuda.size > 0 && !diasEstuda.has(MAPA_DIA[diaDaSemana(iso)])) continue;
    // Dia da prova e véspera de descanso não recebem missão nenhuma.
    if (dados.agenda.bloqueada(iso)) continue;
    // `ocupadoEm` já soma o conteúdo do cronograma daquele dia e as missões
    // agendadas — antes a conta usava só as missões.
    alvos.push({ data: iso, usados: dados.agenda.ocupadoEm(iso) });
  }

  // 5. Decidir (puro, testável em lib/copiloto/pendencias.ts) e gravar.
  const { alocacoes } = distribuirPendencias(aReagendar, alvos, maxMinPorDia);
  if (alocacoes.length === 0) return 0;

  let reagendadas = 0;
  for (const a of alocacoes) {
    const p = a.pendencia;
    const { error } = await supabase.from("aluno_missoes").insert({
      aluno_id: dados.alunoId,
      data: a.data,
      titulo: p.titulo,
      materia: p.materia,
      assunto: null,
      tipo: p.tipo,
      duracao_minutos: p.minutos,
      duracao_estimada_min: p.minutos,
      prioridade: p.importancia >= 15 ? 3 : 2,
      origem: "copiloto",
      motivo_copiloto: motivoRemarcacao(a)
    });
    if (error) continue;
    reagendadas++;
    dados.agenda.reservar(a.data, p.minutos);

    // A pendência remarcada passa a contar como carga já existente. Sem isso,
    // `preencherDiasLivres` continuaria enxergando o dia como vazio e
    // empilharia mais uma missão em cima — o oposto de "sem aumentar a carga
    // dos demais dias".
    dados.missoesAgendadas.push({
      id: `pendencia:${p.chave}`,
      data: a.data,
      titulo: p.titulo,
      materia: p.materia ?? "",
      assunto: null,
      tipo: p.tipo,
      ref_id: null,
      duracao_minutos: p.minutos,
      duracao_estimada_min: p.minutos,
      prioridade: p.importancia >= 15 ? 3 : 2,
      origem: "copiloto",
      concluida: false
    });
  }

  if (reagendadas > 0) {
    recontarOcupacao(dados);
    await registrarEvento(dados.alunoId, "pendencias_reagendadas", null, null, {
      total_pendentes: pendencias.length,
      reagendadas,
      descartadas_por_baixa_importancia: pendencias.length - aReagendar.length
    });
  }
  return reagendadas;
}

// Recalcula dias livres/ocupados. Roda de novo depois que o reagendamento de
// pendências ocupa dias que antes estavam vazios — é isso que decide qual
// cenário o motor executa em seguida.
//
// "Dia livre" passou a significar DIA COM FOLGA REAL, e não "dia sem missão".
// A conta antiga olhava só `aluno_missoes`: um aluno cujo cronograma preenche
// todas as tardes até o limite de horas aparecia com 19 dias livres, o motor
// entrava em modo generoso e tentava encher dias que já estavam cheios. Além
// de errar o modo, isso mascarava o cenário 2, que é o que deveria rodar.
function recontarOcupacao(dados: DadosAluno): void {
  const datasComMissao = new Set(dados.missoesAgendadas.map((m) => m.data));
  dados.diasOcupados = datasComMissao.size;
  dados.diasLivres = contarDiasComFolga(dados);
}

/** Dias de estudo, daqui até a prova, que ainda têm tempo sobrando. */
function contarDiasComFolga(dados: DadosAluno): number {
  if (!dados.diasRestantes || dados.diasRestantes <= 0) return 0;
  const MAPA_DIA: Record<number, string> = { 0: "dom", 1: "seg", 2: "ter", 3: "qua", 4: "qui", 5: "sex", 6: "sab" };
  const diasEstudaSet = new Set(dados.briefing?.diasEstuda ?? []);
  const hoje = hojeISO();
  let livres = 0;
  for (let d = 1; d <= dados.diasRestantes; d++) {
    const iso = somarDias(hoje, d);
    if (diasEstudaSet.size > 0 && !diasEstudaSet.has(MAPA_DIA[diaDaSemana(iso)])) continue;
    // A menor missão que o motor cria tem ~25 min; um resto menor que isso
    // não é folga utilizável.
    if (dados.agenda.livreEm(iso) >= 25) livres++;
  }
  return livres;
}

// ============================================================================
// CENÁRIO 3 — compactar cronograma (mais missões que dias restantes)
// ============================================================================

async function compactarCronograma(dados: DadosAluno): Promise<number> {
  if (dados.modo !== "cirurgico") return 0;
  if (!dados.briefing?.dataProva || !dados.diasRestantes) return 0;

  // Só compacta quando o cronograma padrão tem mais missões que dias restantes
  const ratio = dados.totalMissoesPadrao / Math.max(dados.diasRestantes, 1);
  if (ratio < 1.3) return 0; // cronograma ainda cabe

  const supabase = createAdminClient();

  // Score de todas as missões admin futuras
  const admMissoes = dados.missoesAgendadas.filter((m) => m.origem === "admin");
  if (admMissoes.length === 0) return 0;

  const scoredMissoes = admMissoes.map((m) => ({
    m, gen: genMateria(m.materia, dados),
  })).sort((a, b) => b.gen - a.gen);

  // Quantas missões cabem nos dias restantes (considerando horas por dia)?
  const horasPorDia = dados.briefing.horasPorDia;
  const maxMinPorDia = horasPorDia * 60;
  const missoesPorDia = Math.max(1, Math.floor(maxMinPorDia / 45)); // ~45 min por missão
  const maxMissoes = dados.diasRestantes * missoesPorDia;

  // Quantas precisam ser removidas?
  const remover = Math.max(0, admMissoes.length - maxMissoes);
  if (remover === 0) return 0;

  // Remove as de menor GEN (final da lista ordenada)
  const paraRemover = scoredMissoes.slice(-remover).map((x) => x.m.id);
  if (paraRemover.length === 0) return 0;

  await supabase.from("aluno_missoes")
    .delete()
    .in("id", paraRemover);

  await registrarEvento(dados.alunoId, "compactacao_cronograma", null, null, {
    total_antes: admMissoes.length,
    removidas: paraRemover.length,
    dias_restantes: dados.diasRestantes,
    ratio_original: ratio.toFixed(2),
  });

  // Verificar se, após compactar, sobrou espaço para reorganizar por prioridade
  // (reagendar as missões restantes distribuídas uniformemente)
  const missoesRestantes = listaOuVazio(await supabase
    .from("aluno_missoes")
    .select("id, materia, tipo, duracao_minutos")
    .eq("aluno_id", dados.alunoId)
    .eq("origem", "admin")
    .eq("concluida", false)
    .gte("data", hojeISO()), "motor do Copiloto — missoes restante");

  if ((missoesRestantes?.length ?? 0) > 0) {
    // Reordenar: colocar as de maior GEN nos primeiros dias
    // (não altera datas — garante que o aluno estuda o mais importante primeiro)
    const ordenadas = (missoesRestantes ?? [])
      .map((m: any) => ({ id: m.id, gen: genMateria(m.materia, dados) }))
      .sort((a, b) => b.gen - a.gen);

    // Atualiza prioridade para refletir a ordem de importância
    for (let i = 0; i < ordenadas.length; i++) {
      const prioridade = i < Math.ceil(ordenadas.length * 0.3) ? 3
        : i < Math.ceil(ordenadas.length * 0.6) ? 2 : 1;
      await supabase.from("aluno_missoes")
        .update({ prioridade })
        .eq("id", ordenadas[i].id);
    }
  }

  return paraRemover.length;
}

// ============================================================================
// CHECK-IN CONVERSACIONAL
// ============================================================================

interface PerguntaCheckin {
  pergunta: string;
  contexto: string;
  opcoes: Array<{ label: string; valor: string; descricao: string; acao_tipo: string; acao_payload: Record<string, unknown> }>;
  gatilho: string;
}

async function jaFezPerguntaRecentemente(alunoId: string, gatilho: string, diasJanela = 7): Promise<boolean> {
  const supabase = createAdminClient();
  const desde = new Date(Date.now() - diasJanela * 86400000).toISOString();
  const { data } = await supabase.from("copiloto_checkin")
    .select("id")
    .eq("aluno_id", alunoId)
    .eq("gatilho", gatilho)
    .gte("created_at", desde)
    .maybeSingle();
  return !!data;
}

async function criarCheckin(alunoId: string, p: PerguntaCheckin): Promise<void> {
  const supabase = createAdminClient();
  await supabase.from("copiloto_checkin").insert({
    aluno_id: alunoId,
    pergunta: p.pergunta,
    contexto: p.contexto,
    opcoes: p.opcoes,
    gatilho: p.gatilho,
  });
}

async function gerarCheckinsContextuais(dados: DadosAluno): Promise<void> {
  const { alunoId, diasRestantes, briefing, modo } = dados;

  // --- PERGUNTA 1: aumentar tempo de estudo (prova <30 dias) ---
  if (
    diasRestantes !== null && diasRestantes <= 30 && diasRestantes > 7 &&
    briefing && briefing.horasPorDia < 4 &&
    !(await jaFezPerguntaRecentemente(alunoId, "aumentar_tempo"))
  ) {
    const novasHoras = Math.min(briefing.horasPorDia + 0.5, 5);
    await criarCheckin(alunoId, {
      gatilho: "aumentar_tempo",
      pergunta: `Faltam ${diasRestantes} dias e você ainda tem conteúdos importantes pra cobrir. Posso aumentar seu tempo de estudo diário de ${briefing.horasPorDia}h para ${novasHoras}h?`,
      contexto: `Com mais ${(novasHoras - briefing.horasPorDia) * 60} minutos por dia você consegue cobrir ${Math.round((novasHoras - briefing.horasPorDia) * 60 / 45)} missões extras diárias na reta final.`,
      opcoes: [
        { label: "Sim, pode aumentar", valor: "sim", descricao: `Vou adicionar mais ${Math.round((novasHoras - briefing.horasPorDia) * 60)} min de conteúdo por dia`, acao_tipo: "aumentar_tempo_estudo", acao_payload: { horas_novas: novasHoras } },
        { label: "Não, manter como está", valor: "nao", descricao: "Vou manter o cronograma atual", acao_tipo: "nenhuma", acao_payload: {} },
      ],
    });
  }

  // --- PERGUNTA 2: compactar cronograma (prova iminente) ---
  if (
    diasRestantes !== null && diasRestantes <= 21 && dados.totalMissoesPadrao > diasRestantes * 1.5 &&
    !(await jaFezPerguntaRecentemente(alunoId, "compactar_cronograma", 14))
  ) {
    await criarCheckin(alunoId, {
      gatilho: "compactar_cronograma",
      pergunta: `Faltam ${diasRestantes} dias e ainda há ${dados.totalMissoesPadrao} atividades no cronograma. Não vai dar pra fazer tudo. Posso reorganizar priorizando os conteúdos com maior impacto na sua nota?`,
      contexto: "Vou manter as matérias de maior peso e remover as menos urgentes para você focar no que realmente muda sua nota.",
      opcoes: [
        { label: "Sim, reorganiza pra mim", valor: "sim", descricao: "Vou compactar e priorizar pelo GEN de cada matéria", acao_tipo: "compactar_cronograma", acao_payload: { forcado: true } },
        { label: "Não, quero manter tudo", valor: "nao", descricao: "Vou manter o cronograma original", acao_tipo: "nenhuma", acao_payload: {} },
      ],
    });
  }

  // --- PERGUNTA 3: focar em matéria de turbulência com baixa precisão ---
  const materiasCriticas = [...dados.materias.entries()]
    .map(([mat, m]) => {
      const sentimento = briefing?.sentimentos[chaveMateria(mat)] ?? "Atenção";
      if (sentimento !== "Turbulência") return null;
      const d = dados.respostas.filter((r) => mesmaMateria(r.materia, mat));
      if (d.length < 5) return null;
      const precisao = d.filter((r) => r.correta).length / d.length * 100;
      if (precisao >= 50) return null;
      return { mat, precisao: Math.round(precisao), relevancia: Math.round(m.relevancia) };
    })
    .filter(Boolean)
    .sort((a, b) => b!.relevancia - a!.relevancia);

  const topCritica = materiasCriticas[0];
  if (
    topCritica &&
    !(await jaFezPerguntaRecentemente(alunoId, `focar_${topCritica.mat}`, 10))
  ) {
    await criarCheckin(alunoId, {
      gatilho: `focar_${topCritica.mat}`,
      pergunta: `Você tem ${topCritica.precisao}% de acerto em ${topCritica.mat} (${topCritica.relevancia}% da prova). Posso priorizar ${topCritica.mat} no seu cronograma desta semana?`,
      contexto: `${topCritica.mat} representa ${topCritica.relevancia}% da sua nota. Com sua precisão atual, focar aqui é a intervenção de maior impacto.`,
      opcoes: [
        { label: `Sim, prioriza ${topCritica.mat}`, valor: "sim", descricao: `Vou adicionar sessões extras de ${topCritica.mat} nos próximos 7 dias`, acao_tipo: "focar_materia", acao_payload: { materia: topCritica.mat, dias: 7 } },
        { label: "Não, distribuir normalmente", valor: "nao", descricao: "Vou manter o cronograma distribuído", acao_tipo: "nenhuma", acao_payload: {} },
      ],
    });
  }

  // --- PERGUNTA 4: usar tempo de domínio para treinar matéria difícil ---
  if (
    modo === "cirurgico" &&
    !(await jaFezPerguntaRecentemente(alunoId, "trocar_dominio", 14))
  ) {
    const materiaDominada = [...dados.materias.entries()].find(([mat]) => {
      const s = briefing?.sentimentos[chaveMateria(mat)] ?? "Atenção";
      if (s !== "Domínio") return false;
      const d = dados.respostas.filter((r) => mesmaMateria(r.materia, mat));
      if (d.length < 5) return false;
      return d.filter((r) => r.correta).length / d.length >= 0.75;
    });
    const materiaDificil = materiasCriticas[0];

    if (materiaDominada && materiaDificil) {
      const [mat] = materiaDominada;
      await criarCheckin(alunoId, {
        gatilho: "trocar_dominio",
        pergunta: `Você já domina ${mat} (tempo apertado). Posso reduzir as sessões de ${mat} e usar esse tempo para reforçar ${materiaDificil.mat}?`,
        contexto: `${mat} já está bem — ${materiaDificil.mat} precisa mais da sua atenção agora.`,
        opcoes: [
          { label: "Sim, faz sentido", valor: "sim", descricao: `Vou redistribuir o tempo de ${mat} para ${materiaDificil.mat}`, acao_tipo: "redistribuir_tempo", acao_payload: { de: mat, para: materiaDificil.mat } },
          { label: "Prefiro manter tudo", valor: "nao", descricao: "Vou manter as sessões de ambas", acao_tipo: "nenhuma", acao_payload: {} },
        ],
      });
    }
  }
}

// ---- Aplicar respostas do check-in ----------------------------------------

async function aplicarCheckinsRespondidos(dados: DadosAluno): Promise<void> {
  if (dados.checkinsNaoAplicados.length === 0) return;
  const supabase = createAdminClient();

  for (const checkin of dados.checkinsNaoAplicados) {
    const { acao_tipo, acao_payload } = checkin.resposta_acao as {
      acao_tipo: string; acao_payload: Record<string, unknown>;
    };
    const val = checkin.resposta_valor;

    if (val !== "sim" || acao_tipo === "nenhuma") {
      // Marcar como aplicado sem fazer nada
      await supabase.from("copiloto_checkin")
        .update({ aplicada: true, aplicada_em: new Date().toISOString() })
        .eq("id", checkin.id);
      continue;
    }

    try {
      // --- aumentar_tempo_estudo ---
      if (acao_tipo === "aumentar_tempo_estudo") {
        const horasNovas = Number(acao_payload.horas_novas ?? dados.briefing?.horasPorDia ?? 2);
        await supabase.from("aluno_briefing")
          .update({ horas_por_dia_semana: horasNovas, horas_por_dia_fim_semana: horasNovas })
          .eq("aluno_id", dados.alunoId);

        // O aluno acabou de AUMENTAR o próprio limite — a agenda precisa
        // passar a valer o novo teto, senão o Copiloto continuaria medindo
        // pelo antigo e o "sim" do check-in não teria efeito nenhum.
        // Reconstruída a partir do estado atual, com o novo teto.
        dados.agenda = montarAgenda({
          minutosPorDia: horasNovas * 60,
          cargaDoCronograma: dados.cronograma.cargaPorData,
          missoes: dados.missoesAgendadas.map((m) => ({
            data: m.data,
            minutos: m.duracao_estimada_min || m.duracao_minutos
          })),
          bloqueadas: dados.cronograma.datasBloqueadas
        });
        if (dados.briefing) dados.briefing.horasPorDia = horasNovas;

        // Adicionar missões extras nos próximos 7 dias que tiverem espaço
        for (let d = 1; d <= 7; d++) {
          const iso = somarDias(hojeISO(), d);
          if (dados.agenda.cabe(iso, 40)) {
            // Só considera matérias que têm conteúdo — antes bastava ter GEN
            // alto, e o aluno ganhava uma missão que não abria nada.
            const mat = [...dados.materias.keys()]
              .filter((m) => !reforcoSaturado(dados, m) && tipoComConteudo(dados, m) !== null)
              .sort((a, b) => genMateria(b, dados) - genMateria(a, dados))[0];
            const conteudoTempo = mat ? resolverConteudoMissao(dados, mat) : null;
            if (mat && conteudoTempo) {
              await supabase.from("aluno_missoes").insert({
                aluno_id: dados.alunoId, data: iso,
                titulo: `${conteudoTempo.titulo} — Copiloto (+tempo)`,
                materia: mat, assunto: conteudoTempo.assunto, tipo: conteudoTempo.tipo,
                ref_id: conteudoTempo.refId,
                duracao_minutos: 40, duracao_estimada_min: 40,
                prioridade: 2, origem: "copiloto",
                motivo_copiloto: `[checkin] aluno aceitou aumentar tempo de estudo`,
              });
              dados.agenda.reservar(iso, 40);
            }
          }
        }
      }

      // --- focar_materia ---
      if (acao_tipo === "focar_materia") {
        const mat = acao_payload.materia as string;
        const dias = Number(acao_payload.dias ?? 7);
        let adicionados = 0;
        const tiposCriadosNoFoco: TipoReforco[] = [];
        for (let d = 1; d <= Math.min(dias, dados.diasRestantes ?? dias) && adicionados < 5; d++) {
          const iso = somarDias(hojeISO(), d);
          const missoesNoDia = dados.missoesAgendadas.filter((m) => m.data === iso);
          const jaTemMateria = missoesNoDia.some((m) => mesmaMateria(m.materia, mat));
          if (jaTemMateria) continue;
          // Foco pedido pelo aluno também varia de formato: cinco sessões
          // iguais de questões não são um plano de reforço.
          const jaCriados = adicionados;
          if (reforcoSaturado(dados, mat, jaCriados)) break;
          const conteudoFoco = resolverConteudoMissao(dados, mat, tiposCriadosNoFoco);
          if (!conteudoFoco) break; // matéria pedida no check-in não tem conteúdo
          // Foco pedido pelo aluno não é licença para estourar o dia dele:
          // se não couber aqui, o laço tenta o dia seguinte.
          if (dados.agenda.cabe(iso, 40)) {
            await supabase.from("aluno_missoes").insert({
              aluno_id: dados.alunoId, data: iso,
              titulo: `${conteudoFoco.titulo} — Copiloto (foco)`,
              materia: mat, assunto: conteudoFoco.assunto, tipo: conteudoFoco.tipo,
              ref_id: conteudoFoco.refId,
              duracao_minutos: 40, duracao_estimada_min: 40,
              prioridade: 3, origem: "copiloto",
              motivo_copiloto: `[checkin] aluno pediu foco em ${mat}`,
            });
            dados.agenda.reservar(iso, 40);
            tiposCriadosNoFoco.push(conteudoFoco.tipo);
            adicionados++;
          }
        }
      }

      // --- redistribuir_tempo ---
      if (acao_tipo === "redistribuir_tempo") {
        const de = acao_payload.de as string;
        const para = acao_payload.para as string;
        // Encontrar 2-3 missões futuras de 'de' e substituir por missões de 'para'
        const missoesParaSubstituir = dados.missoesAgendadas
          .filter((m) => mesmaMateria(m.materia, de) && m.origem === "admin" && !m.concluida)
          .slice(0, 3);
        // Redistribuir apaga missões existentes: se a matéria de destino não
        // tem conteúdo, o aluno terminaria com menos missões válidas do que
        // começou.
        const conteudoPara = resolverConteudoMissao(dados, para);
        // Troca 1-para-1 na mesma data e com a mesma duração: o total do dia
        // não muda, então o limite continua respeitado por construção.
        for (const m of conteudoPara ? missoesParaSubstituir : []) {
          await supabase.from("aluno_missoes").delete().eq("id", m.id);
          await supabase.from("aluno_missoes").insert({
            aluno_id: dados.alunoId, data: m.data,
            titulo: `${conteudoPara!.titulo} — Copiloto (redistribuído)`,
            materia: para, assunto: conteudoPara!.assunto, tipo: conteudoPara!.tipo,
            ref_id: conteudoPara!.refId,
            duracao_minutos: m.duracao_minutos, duracao_estimada_min: m.duracao_estimada_min,
            prioridade: 2, origem: "copiloto",
            motivo_copiloto: `[checkin] redistribuído de ${de} para ${para}`,
          });
        }
      }

      // --- compactar_cronograma (forçado pelo checkin) ---
      if (acao_tipo === "compactar_cronograma") {
        await compactarCronograma({ ...dados, modo: "cirurgico" });
      }

    } catch (e) {
      console.error(`[copiloto] erro aplicando checkin ${checkin.id}:`, e);
    }

    await supabase.from("copiloto_checkin")
      .update({ aplicada: true, aplicada_em: new Date().toISOString() })
      .eq("id", checkin.id);
  }
}

// ============================================================================
// ENGINE DE RECOMENDAÇÕES (engine de GEN — sem alterações no cronograma)
// ============================================================================

interface Intervencao {
  materia: string;
  assunto: string | null;
  gen: number;
  precisaoAtual: number;
  qtdErros: number;
  qtdTotal: number;
  relevancia: number;
  tipoRecomendado: "questoes" | "flashcards" | "aula" | "revisao";
  urgencia: 1 | 2 | 3;
  descricao: string;
}

function calcularIntervencoes(dados: DadosAluno): Intervencao[] {
  const cfg = CFG[dados.modo];
  const lista: Intervencao[] = [];

  // Por assunto
  const porAssunto = new Map<string, { a: number; e: number; t: number; mat: string }>();
  dados.respostas.forEach((r) => {
    if (!r.assunto) return;
    const k = `${r.materia}||${r.assunto}`;
    const c = porAssunto.get(k) ?? { a: 0, e: 0, t: 0, mat: r.materia };
    c.t++; if (r.correta) c.a++; else c.e++; porAssunto.set(k, c);
  });
  for (const [k, d] of porAssunto) {
    if (d.e < cfg.errosMinGatilho) continue;
    const [materia, assunto] = k.split("||");
    const m = dados.materias.get(materia); if (!m) continue;
    const precisao = (d.a / d.t) * 100;
    const sentimento = dados.briefing?.sentimentos[chaveMateria(materia)] ?? "Atenção";
    const gen = calcularGEN({ relevancia: m.relevancia, precisao, qtdErros: d.e, diasRestantes: dados.diasRestantes, sentimento });
    if (gen < cfg.genMin) continue;
    // Escolha do formato da revisão.
    //
    // A condição de flashcards era `precisao < 35 && flashPorMat > 0`, e
    // `flashPorMat` conta REVISÕES JÁ FEITAS pelo aluno — não os flashcards
    // que existem. Para quem nunca revisou nada (o caso de todo aluno novo),
    // esse contador é zero e a condição nunca era verdadeira: o Copiloto
    // simplesmente não gerava revisão em flashcard, que é o que foi relatado.
    //
    // Agora quem responde é o inventário real (dados.inventario, via
    // tipoComConteudo) e o limiar de precisão sobe para 60: flashcard é a
    // ferramenta certa justamente para lacuna de memorização — erro por não
    // lembrar, não por não saber resolver. Erro em volume (>=3) continua
    // pedindo questões, que é treino de aplicação.
    // O modo NÃO decide mais o formato. `dados.modo === "cirurgico" ?
    // "questoes"` era o segundo dos três portões que faziam toda recomendação
    // virar questões na reta final.
    const tipo = tipoComConteudo(dados, materia);
    if (!tipo) continue; // sem conteúdo para essa matéria: nada a recomendar
    lista.push({ materia, assunto, gen, precisaoAtual: precisao, qtdErros: d.e, qtdTotal: d.t, relevancia: m.relevancia, tipoRecomendado: tipo, urgencia: gen > 15 ? 3 : gen > 6 ? 2 : 1, descricao: gerarDescricao({ assunto, materia, qtdErros: d.e, total: d.t, precisao, relevancia: m.relevancia, diasRestantes: dados.diasRestantes }) });
  }

  // Por matéria — questões avulsas, atividades E simulados.
  //
  // A recomendação de matéria olhava só `respostas_aluno`. Um aluno com
  // desempenho ruim num simulado inteiro de Química não gerava recomendação
  // nenhuma se não tivesse respondido questões avulsas dessa matéria.
  const porMat = new Map<string, { a: number; e: number; t: number }>();
  const somarMateria = (materia: string, acertos: number, total: number) => {
    if (!materia || total <= 0) return;
    const c = porMat.get(materia) ?? { a: 0, e: 0, t: 0 };
    c.t += total;
    c.a += acertos;
    c.e += Math.max(0, total - acertos);
    porMat.set(materia, c);
  };
  // Só `respostas_aluno`: as questões do simulado já estão aqui desde que
  // `submeterSimulado` passou a gravá-las. Somar o agregado da tentativa por
  // cima contaria cada uma duas vezes.
  dados.respostas.forEach((r) => somarMateria(r.materia, r.correta ? 1 : 0, 1));
  for (const [materia, d] of porMat) {
    if (d.t < 10 || d.e < cfg.errosMinGatilho) continue;
    const m = dados.materias.get(materia); if (!m) continue;
    const precisao = (d.a / d.t) * 100;
    if (precisao >= 65) continue;
    const sentimento = dados.briefing?.sentimentos[chaveMateria(materia)] ?? "Atenção";
    const gen = calcularGEN({ relevancia: m.relevancia, precisao, qtdErros: d.e, diasRestantes: dados.diasRestantes, sentimento }) * 0.7;
    if (gen < cfg.genMin) continue;
    const tipoMat = tipoComConteudo(dados, materia);
    if (!tipoMat) continue; // sem questões nem flashcards: não vira missão
    lista.push({ materia, assunto: null, gen, precisaoAtual: precisao, qtdErros: d.e, qtdTotal: d.t, relevancia: m.relevancia, tipoRecomendado: tipoMat, urgencia: gen > 12 ? 3 : gen > 5 ? 2 : 1, descricao: gerarDescricao({ assunto: null, materia, qtdErros: d.e, total: d.t, precisao, relevancia: m.relevancia, diasRestantes: dados.diasRestantes }) });
  }

  return lista.sort((a, b) => b.gen - a.gen);
}

function gerarDescricao(p: { assunto: string | null; materia: string; qtdErros: number; total: number; precisao: number; relevancia: number; diasRestantes: number | null }): string {
  const topico = p.assunto ? `${p.assunto} (${p.materia})` : p.materia;
  const rel = `${Math.round(p.relevancia)}% da prova`;
  const erroStr = p.qtdErros === 1 ? "uma questão" : p.qtdErros === 2 ? "duas questões" : `${p.qtdErros} questões`;
  const precStr = p.total >= 5 ? ` — precisão: ${Math.round(p.precisao)}%` : "";
  if (p.qtdErros === 1) return `Você errou ${erroStr} de ${topico}${precStr}. Essa matéria representa ${rel} — hora de revisar enquanto ainda está fresco.`;
  if (p.qtdErros <= 3) return `Você errou ${erroStr} de ${topico}${precStr}. Com ${rel}, cada questão certa aqui aumenta sua nota.`;
  return `${topico}: ${p.qtdErros} erros${precStr}. Representa ${rel}${p.diasRestantes ? ` — ${p.diasRestantes} dias para a prova` : ""}. Intervenção de alto impacto.`;
}

async function criarRecomendacoes(dados: DadosAluno, intervencoes: Intervencao[]): Promise<void> {
  const cfg = CFG[dados.modo];
  const supabase = createAdminClient();
  const { count } = await supabase.from("copiloto_recomendacoes").select("id", { count: "exact", head: true }).eq("aluno_id", dados.alunoId).eq("status", "pendente");
  // maxRec vem do admin (configuracoes → copiloto.max_recomendacoes.*).
  const vagas = dados.config.maxRecomendacoes[dados.modo] - (count ?? 0);
  if (vagas <= 0) return;
  let criadas = 0;
  for (const iv of intervencoes) {
    if (criadas >= vagas) break;
    // Já existe recomendação para esta matéria/assunto — pendente OU já
    // respondida?
    //
    // Antes esta checagem filtrava `status = 'pendente'`. Consequência: no
    // instante em que o aluno tocava em "Já revisei", a recomendação saía do
    // conjunto verificado e a rodada seguinte do Copiloto recriava uma
    // idêntica. O aluno via o cartão sumir, recarregava a página e ele
    // estava lá de novo — parecia que a conclusão não tinha sido salva,
    // quando na verdade tinha: o que voltava era uma recomendação NOVA.
    let q = supabase
      .from("copiloto_recomendacoes")
      .select("id, status, concluida_em, gerado_em")
      .eq("aluno_id", dados.alunoId)
      .eq("materia", iv.materia)
      .order("gerado_em", { ascending: false })
      .limit(1);
    if (iv.assunto) q = q.eq("assunto", iv.assunto); else q = q.is("assunto", null);
    const anteriores = listaOuVazio(await q, "motor do Copiloto — anteriore");
    const anterior = (anteriores ?? [])[0] as
      | { id: string; status: string; concluida_em: string | null; gerado_em: string | null }
      | undefined;

    if (anterior) {
      // Pendente: o aluno ainda não respondeu, não faz sentido duplicar.
      if (anterior.status === "pendente") continue;

      // Já respondida: só volta a ser recomendada se houver ERRO NOVO no
      // assunto depois da resposta. É a diferença entre revisão estratégica
      // e repetição — o aluno que revisou e passou a acertar não recebe a
      // mesma tarefa de novo, mas quem voltou a errar recebe.
      const desde = anterior.concluida_em ?? anterior.gerado_em;
      const houveErroNovo = dados.respostas.some(
        (r) =>
          !r.correta &&
          mesmaMateria(r.materia, iv.materia) &&
          (iv.assunto ? r.assunto === iv.assunto : true) &&
          (!desde || r.createdAt > desde)
      );
      if (!houveErroNovo) continue;
    }
    let motivo = iv.descricao;
    if (cfg.gemini && iv.gen > 12) {
      const r = await gerarTextoGemini(`Copiloto Decola: 2 frases motivadoras para o aluno revisar agora. Contexto: ${iv.descricao}. Sem saudação, português informal.`);
      if (r) motivo = r;
    }

    // --- PRODUÇÃO SOB DEMANDA ---
    // Quando o assunto é específico, o GEN é alto o suficiente para
    // justificar o custo de chamadas externas, e o modo permite IA
    // (desativada no cirúrgico por velocidade), checa se a plataforma
    // tem material suficiente — se não tiver, gera flashcards via
    // Gemini e busca uma vídeo-aula REAL (nunca inventada) via YouTube
    // Data API antes de criar a recomendação.
    let payloadExtra: Record<string, unknown> = {};
    // O tipo da recomendação é decidido ANTES da produção, a partir do
    // inventário carregado no início da execução. Quando a produção encontra
    // uma vídeo-aula, o tipo precisa acompanhar — senão a aula é buscada,
    // validada, gravada em `conteudos_biblioteca`... e a recomendação
    // continua sendo de flashcards, com o vídeo mencionado só numa frase do
    // motivo. Era por isso que não existia UMA recomendação de tipo "aula" no
    // banco: as revisões em vídeo eram produzidas e descartadas na última
    // linha.
    let tipoFinal: string = iv.tipoRecomendado;
    if (cfg.producao && iv.assunto && iv.gen > 8) {
      try {
        const producao = await produzirMaterialSobDemanda(
          dados.alunoId, iv.materia, iv.assunto,
          `GEN=${iv.gen.toFixed(1)} | ${iv.qtdErros} erro(s) registrado(s)`
        );
        if (producao.produziu) {
          payloadExtra = {
            material_gerado_ia: true,
            flashcards_gerados: producao.flashcardsGerados,
            video_url: producao.videoUrl,
            video_titulo: producao.videoTitulo,
            // É este id que a tela de revisão usa para abrir a aula.
            video_conteudo_id: producao.videoConteudoId
          };
          if (producao.videoUrl && producao.videoConteudoId) {
            tipoFinal = "aula";
            motivo += ` Preparei uma vídeo-aula completa sobre esse assunto especialmente pra você.`;
          } else if (producao.flashcardsGerados > 0) {
            motivo += ` Criei novos flashcards sobre esse assunto pra reforçar.`;
          }
        }
      } catch (e) {
        console.error("[copiloto] falha na produção sob demanda:", e);
      }
    }

    const titulo = iv.qtdErros === 0 ? `Iniciar: ${iv.assunto ?? iv.materia}` : iv.qtdErros === 1 ? `Revisar: ${iv.assunto ?? iv.materia}` : iv.qtdErros <= 3 ? `Reforçar: ${iv.assunto ?? iv.materia} (${iv.qtdErros} erros)` : `Urgente: ${iv.assunto ?? iv.materia} (${iv.qtdErros} erros)`;
    // `ignoreDuplicates`: o índice único parcial
    // (aluno, matéria, assunto) WHERE status='pendente' é quem garante de
    // verdade a unicidade — a checagem acima é uma leitura anterior à
    // escrita, e `rodarCopiloto` roda em paralelo a partir de vários pontos.
    // Perder a corrida aqui não é erro: significa que outra execução já
    // criou a mesma recomendação.
    const { error: erroInsercao } = await supabase
      .from("copiloto_recomendacoes")
      .insert({ aluno_id: dados.alunoId, tipo: tipoFinal, materia: iv.materia, assunto: iv.assunto, titulo, motivo, prioridade: iv.urgencia, payload: { modo: dados.modo, gen: iv.gen, qtd_erros: iv.qtdErros, precisao: Math.round(iv.precisaoAtual), relevancia: Math.round(iv.relevancia), ...payloadExtra }, fonte: "gatilho" });

    // 23505 = violação do índice único parcial. Não é erro: significa que
    // outra execução simultânea já criou esta mesma recomendação. `ON
    // CONFLICT` não serve aqui porque o índice é sobre uma expressão
    // (`coalesce(assunto,'')`) e parcial (`WHERE status='pendente'`) — o
    // Postgres não aceita esse alvo. Deixar o insert falhar e ignorar a
    // colisão é o caminho correto.
    if (erroInsercao) {
      if ((erroInsercao as { code?: string }).code !== "23505") {
        console.error("[copiloto] falha ao criar recomendação:", erroInsercao.message);
      }
      continue;
    }
    await registrarEvento(dados.alunoId, "gen_recomendacao", iv.materia, iv.assunto, { gen: iv.gen, modo: dados.modo, tipo: tipoFinal });
    criadas++;
  }
}

// ---- Utilitários -----------------------------------------------------------

async function registrarEvento(alunoId: string, gatilho: string, materia?: string | null, assunto?: string | null, detalhes: Record<string, unknown> = {}) {
  const supabase = createAdminClient();
  // .then(onFulfilled, onRejected) em vez de .then().catch(): o retorno do
  // query builder do Supabase é só PromiseLike (não Promise de verdade), que
  // não tem .catch() — mas aceita o segundo argumento de .then() pra tratar
  // erro sem precisar encadear.
  await supabase.from("copiloto_eventos").insert({ aluno_id: alunoId, gatilho, materia, assunto, detalhes }).then(
    () => {},
    () => {}
  );
}

// ============================================================================
// PONTO DE ENTRADA PÚBLICO
// ============================================================================

export async function rodarCopiloto(ctx: ContextoAluno): Promise<void> {
  // O COPILOTO NÃO EXISTE PARA O DECOLANDO.
  //
  // A guarda mora aqui, e não em quem chama, porque são quatro pontos de
  // entrada (questão, simulado, flashcard, atividade) e nenhum deles
  // checava nada: o motor rodava para QUALQUER aluno que respondesse
  // alguma coisa. Na prática o Decolando — que vende um cronograma fixo —
  // ganhava missões criadas por IA, recomendações de revisão e reagendamento
  // automático, tudo em cima de um plano que não deveria se adaptar a nada.
  //
  // Uma quinta chamada aparecerá algum dia. Com a regra num lugar só, ela
  // nasce correta.
  if (!(await alunoTemCopiloto(ctx.alunoId))) return;

  let dados: DadosAluno;
  try {
    dados = await carregarDados(ctx);
  } catch (e) {
    console.error("[copiloto] falha ao carregar dados:", e);
    return;
  }

  await registrarEvento(dados.alunoId, `modo_${dados.modo}`, null, null, {
    dias_restantes: dados.diasRestantes, dias_livres: dados.diasLivres,
    dias_ocupados: dados.diasOcupados, acao: ctx.ultimaAcao,
  });

  try {
    // 0. Aplicar respostas de check-in pendentes (antes de qualquer outra coisa)
    await aplicarCheckinsRespondidos(dados);

    // 0.5. Recuperar o que ficou para trás. Vem ANTES dos cenários porque
    // pendência tem prioridade sobre conteúdo novo: de nada adianta o
    // Copiloto encher os dias livres de missão inédita se o aluno ainda deve
    // a aula da semana passada. Rodando aqui, os dias que a recuperação
    // ocupar já entram como carga na hora de decidir o cenário.
    await reagendarPendencias(dados);

    // 1. Ajustes no cronograma segundo o cenário
    if (dados.diasLivres > 0) {
      // Cenário 1: dias livres → preencher
      await preencherDiasLivres(dados);
    } else if (dados.diasRestantes !== null && dados.totalMissoesPadrao > dados.diasRestantes * 1.3) {
      // Cenário 3: cronograma maior que dias restantes → compactar
      await compactarCronograma(dados);
    } else {
      // Cenário 2: sem dias livres, cronograma encaixa → modificar dias ocupados
      await modificarDiasOcupados(dados);
    }

    // 2. Criar recomendações (painéis de "Fazer agora")
    const intervencoes = calcularIntervencoes(dados);
    await criarRecomendacoes(dados, intervencoes);

    // 3. Check-ins contextuais (perguntas com opções)
    await gerarCheckinsContextuais(dados);

  } catch (e) {
    console.error("[copiloto] erro no motor:", e);
  }
}

// ---- Cronograma adaptativo (chamado separadamente pelo admin/sistema) -------

export interface ResultadoCronograma {
  modo: ModoAdaptativo;
  diasLivres: number;
  missoesGeradas: number;
  missoesIgnoradas: number;
  pendenciasRecuperadas: number;
  distribuicao: Record<string, number>;
  log: string[];
}

export async function gerarCronogramaAdaptativo(alunoId: string): Promise<ResultadoCronograma> {
  const dados = await carregarDados({ alunoId });
  const log: string[] = [];
  log.push(`Modo: ${dados.modo} | Dias restantes: ${dados.diasRestantes ?? "??"} | Livres: ${dados.diasLivres} | Ocupados: ${dados.diasOcupados}`);
  if (!dados.briefing?.dataProva) return { modo: dados.modo, diasLivres: 0, missoesGeradas: 0, missoesIgnoradas: 0, pendenciasRecuperadas: 0, distribuicao: {}, log: ["Sem data de prova."] };
  if ((dados.diasRestantes ?? 0) <= 0) return { modo: dados.modo, diasLivres: 0, missoesGeradas: 0, missoesIgnoradas: 0, pendenciasRecuperadas: 0, distribuicao: {}, log: ["Prova já passou."] };

  const recuperadas = await reagendarPendencias(dados);
  if (recuperadas > 0) log.push(`Recuperação: ${recuperadas} atividades pendentes remarcadas (dias livres primeiro).`);

  let geradas = 0;
  if (dados.diasLivres > 0) {
    geradas = await preencherDiasLivres(dados);
    log.push(`Cenário 1: ${geradas} missões adicionadas aos dias livres.`);
  } else if (dados.totalMissoesPadrao > (dados.diasRestantes ?? 0) * 1.3) {
    const rem = await compactarCronograma(dados);
    log.push(`Cenário 3: ${rem} missões removidas para compactar o cronograma.`);
  } else {
    const mod = await modificarDiasOcupados(dados);
    log.push(`Cenário 2: ${mod} dias modificados (extra ou substituição).`);
  }

  const mis = listaOuVazio(await createAdminClient().from("aluno_missoes").select("materia").eq("aluno_id", alunoId).eq("origem", "copiloto"), "motor do Copiloto — mi");
  const dist: Record<string, number> = {};
  (mis ?? []).forEach((m: any) => { dist[m.materia] = (dist[m.materia] ?? 0) + 1; });

  return { modo: dados.modo, diasLivres: dados.diasLivres, missoesGeradas: geradas, missoesIgnoradas: dados.diasOcupados, pendenciasRecuperadas: recuperadas, distribuicao: dist, log };
}
