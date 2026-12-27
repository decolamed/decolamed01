import type { SimuladoDisponivel } from "./rota";

// ============================================================================
// QUAIS SIMULADOS A ROTA DO VOO GUIADO USA
//
// Antes: os dois simulados mais antigos da tabela, por `created_at`. O
// administrador não escolhia nada — cadastrar um simulado novo não dava jeito
// de usá-lo, e a ordem dependia de um campo que não foi criado para isso.
// Pior: com um único simulado utilizável, o fallback `simulados[ordem - 1] ??
// simulados[0]` fazia os DOIS dias abrirem o mesmo simulado, sem avisar
// ninguém.
//
// Agora quem escolhe é o admin, em /admin/configuracoes, sob as chaves
// `voo_guiado.simulado_1_id` e `voo_guiado.simulado_2_id`. O prefixo ficou por
// história: a escolha vale para os DOIS planos. No Decolando ela preenche os
// dias de simulado do cronograma padrão (ver `comSimuladosDecididos`).
//
// O POSICIONAMENTO não muda: `posicionarSimulados` continua decidindo em que
// dia cada um cai. Aqui só se decide QUAL simulado é.
//
// ─── A regra difícil: o aluno que já tem rota ────────────────────────────
//
// A rota é regerada a cada leitura da tela (ver rota-persistencia.ts). Se a
// escolha viesse direto da configuração, trocar o simulado no painel trocaria
// o simulado de todo mundo no meio do caminho — inclusive de quem já o fez.
//
// Por isso a atribuição é FIXADA por aluno, em `aluno_simulados_rota`, na
// primeira vez que a rota dele é gerada. Daí em diante:
//
//   • simulado já REALIZADO      → fica, para sempre. Nunca é substituído,
//                                  nem se for desativado no painel.
//   • fixado e ainda utilizável  → fica. Mudar a configuração vale para os
//                                  próximos alunos, não para este.
//   • fixado e inutilizável, sem → substitui pelo que está configurado hoje.
//     tentativa                    É a ÚNICA regra de substituição: sem ela o
//                                  dia ficaria apontando para um simulado
//                                  apagado ou vazio.
//   • sem nada fixado            → usa a configuração atual e fixa.
//
// ─── Quem recomeça do zero ───────────────────────────────────────────────
//
// "Redefinir perfil" apaga as tentativas e o vínculo, então a segunda volta
// voltava a abrir os mesmos dois simulados. Agora a redefinição guarda quais
// ele já fez (ver simulados-feitos.ts) e `escolherParaNovaVolta` monta a nova
// dupla com os padrões mais os EXTRAS cadastrados no painel:
//
//   • inéditos primeiro, na ordem do painel;
//   • faltando inédito, repete o que ele fez menos vezes e, no empate, o
//     último da lista. Com 1, 2 e um extra 3: a segunda volta é 3 e 2.
//
// Vale para os dois planos. Na primeira volta nada muda.
//
// Módulo puro de propósito: esta é a parte que precisa de teste, e ela não
// depende de banco nenhum. Quem lê e grava é `rota-persistencia.ts`.
// ============================================================================

/** As duas posições de simulado que toda rota tem. */
export const ORDENS_DE_SIMULADO = [1, 2] as const;

/** Chave em `configuracoes` do simulado de uma das posições. */
export function chaveDoSimulado(ordem: number): string {
  return `voo_guiado.simulado_${ordem}_id`;
}

/** As duas chaves, na ordem — para ler tudo numa consulta só. */
export const CHAVES_DOS_SIMULADOS: string[] = ORDENS_DE_SIMULADO.map(chaveDoSimulado);

/** Chave em `configuracoes` dos simulados extras: ids separados por vírgula. */
export const CHAVE_DOS_EXTRAS = "voo_guiado.simulados_extras";

/** Um simulado do catálogo, como a decisão precisa vê-lo. */
export interface SimuladoDoCatalogo {
  id: string;
  titulo: string;
  /** Ativo E com questões (ou redação) — a mesma régua da aba Atividades. */
  utilizavel: boolean;
  /** `simulados.tempo_minutos`: a duração real da prova, para o dia da rota. */
  duracaoMinutos?: number | null;
}

export interface EntradaDaDecisao {
  /** O que o admin escolheu, por ordem. Ausente/vazio = não configurado. */
  configurados: Record<number, string | null>;
  /** O que já está fixado para ESTE aluno, por ordem. */
  fixados: Record<number, string | null>;
  /** Todos os simulados, inclusive os desativados — indexados por id. */
  catalogo: Map<string, SimuladoDoCatalogo>;
  /** Ids de simulado que este aluno já realizou (simulado_tentativas). */
  realizados: Set<string>;
  /** Simulados extras do painel, na ordem em que devem entrar. */
  extras?: string[];
  /**
   * Quantas vezes ele fez cada simulado em voltas ANTERIORES, já apagadas pela
   * redefinição. Vazio = primeira volta, e aí os extras não entram.
   */
  feitosAntes?: Record<string, number>;
}

export type MotivoDaEscolha =
  | "fixado-realizado"
  | "fixado"
  | "substituido"
  | "novo"
  | "sem-configuracao";

export interface EscolhaDeSimulado {
  ordem: number;
  simulado: SimuladoDisponivel | null;
  motivo: MotivoDaEscolha;
}

export interface DecisaoDosSimulados {
  /** Índice 0 = ordem 1, índice 1 = ordem 2. Pode conter null. */
  simulados: (SimuladoDisponivel | null)[];
  /** O que precisa ser gravado em `aluno_simulados_rota`. */
  aFixar: { ordem: number; simuladoId: string }[];
  /** Uma linha por ordem, para log e para a tela do admin. */
  escolhas: EscolhaDeSimulado[];
}

function comoDisponivel(s: SimuladoDoCatalogo): SimuladoDisponivel {
  return { id: s.id, titulo: s.titulo, duracaoMinutos: s.duracaoMinutos ?? null };
}

/**
 * Os simulados de quem está recomeçando. `ordem` traz só os utilizáveis,
 * padrões primeiro e extras depois. Devolve até `quantos`, sem repetir entre si.
 */
export function escolherParaNovaVolta(ordem: string[], feitosAntes: Record<string, number>, quantos: number): string[] {
  const lista = [...new Set(ordem)];
  const vezes = (id: string) => feitosAntes[id] ?? 0;
  const ineditos = lista.filter((id) => vezes(id) === 0).slice(0, quantos);
  const repetidos = lista
    .filter((id) => vezes(id) > 0)
    .sort((a, b) => vezes(a) - vezes(b) || lista.indexOf(b) - lista.indexOf(a))
    .slice(0, quantos - ineditos.length)
    .sort((a, b) => lista.indexOf(a) - lista.indexOf(b));
  return [...ineditos, ...repetidos];
}

/** Soma à memória os simulados desta volta: cada um conta uma vez por volta. */
export function somarVolta(memoria: Record<string, number>, feitosNestaVolta: string[]): Record<string, number> {
  const nova = { ...memoria };
  new Set(feitosNestaVolta).forEach((id) => {
    nova[id] = (nova[id] ?? 0) + 1;
  });
  return nova;
}

/**
 * Põe os simulados decididos nos dias do cronograma padrão (Decolando). O
 * primeiro item de simulado é a posição 1, o segundo é a 2. Sem decisão para a
 * posição, o item fica como o admin deixou no cronograma. A posição do item no
 * dia não muda, então o progresso continua batendo.
 */
export function comSimuladosDecididos<I extends { tipo: string; titulo: string; ref_id: string | null }, D extends { dia_numero: number; itens: I[] | null }>(
  dias: D[],
  simulados: (SimuladoDisponivel | null)[]
): D[] {
  let posicao = 0;
  return [...dias]
    .sort((a, b) => a.dia_numero - b.dia_numero)
    .map((dia) => {
      if (!(dia.itens ?? []).some((i) => i.tipo === "simulado")) return dia;
      return {
        ...dia,
        itens: (dia.itens ?? []).map((item) => {
          if (item.tipo !== "simulado") return item;
          const escolhido = simulados[posicao++] ?? null;
          if (!escolhido) return item;
          return { ...item, ref_id: escolhido.id, titulo: escolhido.titulo };
        })
      };
    });
}

/**
 * Decide qual simulado vai em cada uma das duas posições da rota.
 *
 * Determinístico e sem efeito colateral: a gravação dos novos vínculos sai
 * em `aFixar`, para quem chamou decidir quando escrever.
 *
 * Nunca repete um simulado por acidente. Se a posição 2 não tiver simulado
 * configurado, ela volta `null` — o dia continua existindo e leva o aluno à
 * lista de simulados, em vez de repetir silenciosamente o da posição 1.
 * (Se o admin escolher o MESMO simulado nas duas posições, aí é escolha
 * explícita dele e é respeitada; a tela do admin avisa.)
 */
export function decidirSimuladosDaRota(entrada: EntradaDaDecisao): DecisaoDosSimulados {
  const { configurados, fixados, catalogo, realizados } = entrada;
  const escolhas: EscolhaDeSimulado[] = [];
  const aFixar: { ordem: number; simuladoId: string }[] = [];

  const feitosAntes = entrada.feitosAntes ?? {};
  const padroesEExtras = [...ORDENS_DE_SIMULADO.map((o) => configurados[o] ?? null), ...(entrada.extras ?? [])].filter(
    (id): id is string => Boolean(id && catalogo.get(id)?.utilizavel)
  );
  // Só conta como recomeço se ele fez algum dos simulados que estão em jogo.
  const recomecou = padroesEExtras.some((id) => (feitosAntes[id] ?? 0) > 0);
  const vinculoServe = (ordem: number) => {
    const s = fixados[ordem] ? catalogo.get(fixados[ordem] as string) : null;
    return Boolean(s && (s.utilizavel || realizados.has(s.id)));
  };
  const presos = ORDENS_DE_SIMULADO.filter(vinculoServe).map((o) => fixados[o] as string);
  const daNovaVolta = recomecou
    ? escolherParaNovaVolta(
        padroesEExtras.filter((id) => !presos.includes(id)),
        feitosAntes,
        ORDENS_DE_SIMULADO.length - presos.length
      )
    : [];

  ORDENS_DE_SIMULADO.forEach((ordem) => {
    const fixado = fixados[ordem] ?? null;
    const doCatalogo = fixado ? catalogo.get(fixado) ?? null : null;

    // 1. Já realizado: intocável. Vale mesmo se o simulado tiver sido
    //    desativado depois — o aluno fez AQUELE, e o cronograma dele tem de
    //    continuar dizendo a verdade sobre o que ele fez.
    if (fixado && realizados.has(fixado) && doCatalogo) {
      escolhas.push({ ordem, simulado: comoDisponivel(doCatalogo), motivo: "fixado-realizado" });
      return;
    }

    // 2. Fixado e ainda utilizável: fica. Trocar a configuração no painel
    //    não mexe em cronograma que já está rodando.
    if (doCatalogo?.utilizavel) {
      escolhas.push({ ordem, simulado: comoDisponivel(doCatalogo), motivo: "fixado" });
      return;
    }

    // 3. Sem vínculo aproveitável — cai para a configuração atual. Só entra
    //    o que o aluno consegue de fato abrir: reservar o dia para um
    //    simulado vazio o mandaria a uma tela sem questões justamente no dia
    //    marcado para fazer a prova.
    const configurado = recomecou ? daNovaVolta.shift() ?? null : configurados[ordem] ?? null;
    const novo = configurado ? catalogo.get(configurado) ?? null : null;
    if (!novo?.utilizavel) {
      escolhas.push({ ordem, simulado: null, motivo: "sem-configuracao" });
      return;
    }

    aFixar.push({ ordem, simuladoId: novo.id });
    escolhas.push({
      ordem,
      simulado: comoDisponivel(novo),
      // "substituido" quando havia um vínculo que deixou de servir — é o
      // único caso em que a rota de um aluno troca de simulado sozinha, e
      // por isso ele é nomeado à parte.
      motivo: fixado ? "substituido" : "novo"
    });
  });

  return {
    simulados: escolhas.map((e) => e.simulado),
    aFixar,
    escolhas
  };
}

/** Lê a lista de extras, na ordem do painel e sem repetição. */
export function lerSimuladosExtras(valor: string | null | undefined): string[] {
  return [...new Set((valor ?? "").split(",").map((id) => id.trim()).filter(Boolean))];
}

/** Lê os ids configurados a partir das linhas de `configuracoes`. */
export function lerSimuladosConfigurados(
  linhas: { chave: string; valor: unknown }[] | null | undefined,
  desembrulhar: (valor: unknown) => string
): Record<number, string | null> {
  const escolhidos: Record<number, string | null> = {};
  ORDENS_DE_SIMULADO.forEach((ordem) => {
    escolhidos[ordem] = null;
  });
  (linhas ?? []).forEach(({ chave, valor }) => {
    const m = /^voo_guiado\.simulado_(\d+)_id$/.exec(chave);
    if (!m) return;
    const ordem = Number(m[1]);
    if (!ORDENS_DE_SIMULADO.includes(ordem as 1 | 2)) return;
    const texto = desembrulhar(valor).trim();
    escolhidos[ordem] = texto || null;
  });
  return escolhidos;
}
