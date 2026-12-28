"use server";

import { requireAcessoAluno } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/server";
import { gerarTextoGemini } from "@/lib/gemini/client";
import { buscarVideoAulas, estadoDosVideos } from "@/lib/youtube/client";
import { assuntoSemIA, BUSCAS_POR_ALUNO, BUSCAS_POR_DIA, escolherSemIA, lerAssunto, lerEscolha, limparTermo, MOTIVO_DA_BUSCA, promptDaEscolha, promptDoAssunto } from "@/lib/site/aula-por-busca";
import type { ConteudoBiblioteca } from "@/types/database";

export type AulaDaBusca = { ok: true; aula: ConteudoBiblioteca } | { ok: false; mensagem: string };

const falha = (mensagem: string): AulaDaBusca => ({ ok: false, mensagem });
const SEM_AULA = "Não achei uma aula boa o suficiente sobre isso. Tente escrever o assunto de outro jeito.";
const FORA_DO_AR = "Não consegui procurar agora. Tente de novo em alguns minutos.";

// A página inteira tem 60 segundos (maxDuration em page.tsx). A IA fica com no
// máximo metade disso; o resto é do YouTube e do banco.
const PRAZO_DA_IA_MS = 28_000;
const PRAZO_POR_PERGUNTA_MS = 14_000;
const LIMITE_PARA_NOVA_RODADA_MS = 35_000;

/**
 * Procura no YouTube uma aula que a plataforma ainda não tem e a cadastra na
 * biblioteca, visível para todos os alunos e para o admin (Cursos e Aulas).
 *
 * Usa o cliente administrativo porque o aluno não pode — nem deve — gravar em
 * `conteudos_biblioteca`. Por isso tudo que entra é validado antes: matéria
 * oficial, assunto normalizado e um vídeo que existe, é público e pode tocar
 * dentro da plataforma.
 */
export async function procurarAulaNova(termoDigitado: string): Promise<AulaDaBusca> {
  const profile = await requireAcessoAluno();
  const termo = limparTermo(termoDigitado);
  if (!termo) return falha("Escreva o assunto com pelo menos 3 letras.");

  const inicio = Date.now();
  let gastoComIA = 0;
  const perguntar = async (prompt: string): Promise<string | null> => {
    const resta = Math.min(PRAZO_POR_PERGUNTA_MS, PRAZO_DA_IA_MS - gastoComIA);
    if (resta < 3000) return null;
    const antes = Date.now();
    const resposta = await gerarTextoGemini(prompt, 0.1, resta);
    gastoComIA += Date.now() - antes;
    return resposta;
  };

  try {
    const supabase = createAdminClient();
    const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const contar = () => supabase.from("copiloto_producoes_ia").select("id", { count: "exact", head: true }).like("motivo", MOTIVO_DA_BUSCA + "%").gte("created_at", desde);
    const [doAluno, deTodos] = await Promise.all([contar().eq("aluno_id", profile.id), contar()]);
    // Sem conseguir contar não há como respeitar o limite: melhor não buscar.
    if (doAluno.error || deTodos.error) return falha(FORA_DO_AR);
    if ((doAluno.count ?? 0) >= BUSCAS_POR_ALUNO) return falha(`Você já pediu ${BUSCAS_POR_ALUNO} aulas nas últimas 24 horas. Volte amanhã para pedir outra.`);
    if ((deTodos.count ?? 0) >= BUSCAS_POR_DIA) return falha("O limite de buscas de hoje foi atingido. Tente amanhã.");

    // A tentativa é registrada ANTES de gastar cota, senão quem clicasse várias
    // vezes seguidas passaria pelo limite.
    const { data: registro, error: erroDoRegistro } = await supabase
      .from("copiloto_producoes_ia")
      .insert({ aluno_id: profile.id, materia: "A definir", assunto: termo, motivo: `${MOTIVO_DA_BUSCA}: ${termo}` })
      .select("id")
      .single();
    if (erroDoRegistro || !registro) return falha(FORA_DO_AR);

    const lido = lerAssunto(await perguntar(promptDoAssunto(termo)));
    if (lido === "invalido") return falha("Não reconheci isso como um assunto de estudo. Confira a escrita e tente de novo.");

    // Com a IA fora do ar, a busca segue com o que o aluno escreveu e escolhe o
    // vídeo por critérios fixos (ver "Sem a IA" em aula-por-busca.ts).
    const alvo = lido ?? assuntoSemIA(termo);
    if (!lido) console.warn("[busca] seguindo sem a IA.");

    const concluir = async (aula: ConteudoBiblioteca): Promise<AulaDaBusca> => {
      await supabase.from("copiloto_producoes_ia").update({ materia: aula.materia, assunto: alvo.assunto, video_encontrado: true }).eq("id", registro.id);
      return { ok: true, aula };
    };
    const jaCadastrada = async (materia: string | null) => {
      if (!materia) return null;
      const { data } = await supabase
        .from("conteudos_biblioteca")
        .select("*")
        .eq("materia", materia)
        .eq("assunto", alvo.assunto)
        .in("tipo", ["aula", "video_externo"])
        .eq("ativo", true)
        .not("url", "is", null)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      return data as ConteudoBiblioteca | null;
    };

    // Outro aluno pode ter pedido o mesmo assunto com outra palavra.
    const existente = await jaCadastrada(alvo.materia);
    if (existente) return await concluir(existente);

    for (const duracao of ["long", "medium"] as const) {
      if (Date.now() - inicio > LIMITE_PARA_NOVA_RODADA_MS) break;
      const achados = await buscarVideoAulas(alvo.assunto, alvo.materia ?? "", duracao);
      if (achados.length === 0) continue;

      const [{ estados, erro }, { data: conhecidos, error: erroDosConhecidos }] = await Promise.all([
        estadoDosVideos(achados.map((v) => v.videoId)),
        supabase
          .from("conteudos_biblioteca")
          .select("*")
          // O "_" de um id vale como curinga aqui; o filtro exato é o `doVideo`.
          .or(achados.map((v) => `url.ilike.%${v.videoId}%`).join(","))
      ]);
      if (erro || erroDosConhecidos) return falha(FORA_DO_AR);

      const doVideo = (id: string) => ((conhecidos ?? []) as ConteudoBiblioteca[]).filter((c) => c.url?.includes(id));
      const candidatos = achados.filter((v) => {
        const e = estados.get(v.videoId);
        const iguais = doVideo(v.videoId);
        // Vídeo que o admin desativou não volta pela busca.
        return !!e?.disponivel && e.incorporavel && (iguais.length === 0 || iguais.some((c) => c.ativo));
      });
      if (candidatos.length === 0) continue;

      const resposta = lido ? await perguntar(promptDaEscolha(candidatos, lido)) : null;
      let escolhido, materia: string;
      if (lido && resposta !== null) {
        escolhido = lerEscolha(resposta, candidatos);
        materia = lido.materia;
      } else {
        const seguro = escolherSemIA(candidatos, [termo, alvo.assunto], alvo.materia);
        if (!seguro) continue;
        escolhido = seguro.video;
        materia = seguro.materia;
      }
      if (!escolhido) continue;

      const repetida = doVideo(escolhido.videoId).find((c) => c.ativo);
      if (repetida) return await concluir(repetida);

      const { data: nova, error } = await supabase
        .from("conteudos_biblioteca")
        .insert({
          tipo: "aula",
          titulo: estados.get(escolhido.videoId)?.titulo ?? escolhido.titulo,
          materia,
          assunto: alvo.assunto,
          url: escolhido.url,
          duracao_minutos: Math.max(1, Math.round(escolhido.duracaoSegundos / 60)),
          duracao_confirmada: true,
          descricao: `Canal: ${escolhido.canal} · Aula encontrada pela busca de um aluno`,
          ativo: true,
          gerado_por_ia: true,
          metadados_youtube: {
            canal: escolhido.canal,
            canal_id: escolhido.canalId,
            inscritos: escolhido.inscritosCanal,
            visualizacoes: escolhido.visualizacoes,
            video_id: escolhido.videoId,
            origem: "busca"
          }
        })
        .select("*")
        .single();
      if (nova) return await concluir(nova as ConteudoBiblioteca);

      // Dois alunos pediram o mesmo assunto no mesmo instante: vale a que ficou
      // (`conteudo_ia_unico_por_assunto`, migração 051).
      const vencedora = error?.code === "23505" ? await jaCadastrada(materia) : null;
      if (vencedora) return await concluir(vencedora);
      console.error("[busca] aula não cadastrada:", error?.code, error?.message);
      return falha(FORA_DO_AR);
    }
    return falha(SEM_AULA);
  } catch (e) {
    console.error("[busca] falha ao procurar aula:", e instanceof Error ? e.message : e);
    return falha(FORA_DO_AR);
  }
}
