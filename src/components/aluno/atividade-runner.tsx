"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { corrigirQuestaoAtividade, submeterAtividade, type ResultadoAtividade } from "@/app/(aluno)/aluno/atividades/[id]/actions";
import { ImagensQuestao } from "./imagens-questao";
import { CartaoQuestao, AlternativaDoGabarito } from "./cartao-questao";
import { ResultadoDaResposta } from "./identificacao-questao";
import { codigoDaQuestao, provaDaQuestao } from "@/lib/site/questao-identidade";

interface QuestaoAtividade {
  id: string;
  enunciado: string;
  alternativas: { id: string; texto: string }[];
  imagens: { url: string; legenda: string | null; ordem: number }[];
  // Origem da questão. Sem isto o aluno não tem como dizer QUAL questão tem
  // problema: "questão 3 da atividade" não localiza nada no banco.
  materia?: string | null;
  prova_nome?: string | null;
  modalidade?: string | null;
  ano?: number | null;
  semestre?: number | null;
  numero_questao?: number | null;
  fonte?: string | null;
  anulada?: boolean | null;
}

export function AtividadeRunner({
  atividadeId,
  titulo,
  gabaritoModo,
  tempoLimiteMinutos,
  questoes
}: {
  atividadeId: string;
  titulo: string;
  gabaritoModo: "imediato" | "apos_envio";
  tempoLimiteMinutos: number | null;
  questoes: QuestaoAtividade[];
}) {
  const [indice, setIndice] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [segundosRestantes, setSegundosRestantes] = useState(tempoLimiteMinutos ? tempoLimiteMinutos * 60 : null);
  const [enviando, setEnviando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAtividade | null>(null);
  const [feedbackImediato, setFeedbackImediato] = useState<Record<string, { correta: boolean; respostaCorreta: string; explicacao: string | null }>>({});
  const [corrigindo, setCorrigindo] = useState(false);

  const questao = questoes[indice];
  const respondidas = Object.keys(respostas).length;

  async function enviar() {
    if (enviando || resultado) return;
    setEnviando(true);
    setFalhou(false);
    try {
      setResultado(await submeterAtividade(atividadeId, respostas));
    } catch (e) {
      console.error("Falha ao enviar:", e);
      setFalhou(true);
    }
    setEnviando(false);
  }

  // Marcar a alternativa NÃO corrige mais nada. No modo de gabarito imediato
  // o clique disparava `corrigirQuestaoAtividade` na hora — um toque
  // acidental fechava a questão com a resposta errada e não havia volta.
  // Agora a marcação é só marcação, nos dois modos.
  function responder(altId: string) {
    if (gabaritoModo === "imediato" && feedbackImediato[questao.id]) return; // já corrigida
    setRespostas((r) => ({ ...r, [questao.id]: altId }));
  }

  // Só existe no modo imediato: é ele que corrige questão a questão. No modo
  // "gabarito após o envio" a confirmação da prova inteira é o botão
  // "Enviar atividade", e marcar continua reversível até lá.
  async function confirmarQuestao() {
    if (gabaritoModo !== "imediato" || corrigindo) return;
    const escolhida = respostas[questao.id];
    if (!escolhida || feedbackImediato[questao.id]) return;
    setCorrigindo(true);
    const res = await corrigirQuestaoAtividade(questao.id, escolhida);
    setCorrigindo(false);
    if (res.ok) {
      setFeedbackImediato((f) => ({
        ...f,
        [questao.id]: { correta: res.correta, respostaCorreta: res.respostaCorreta, explicacao: res.explicacao }
      }));
    }
  }

  // Cronômetro regressivo (só quando há tempo limite) — envia sozinho ao zerar.
  useEffect(() => {
    if (resultado || segundosRestantes === null) return;
    if (segundosRestantes <= 0) {
      enviar();
      return;
    }
    const t = setTimeout(() => setSegundosRestantes((s) => (s !== null ? s - 1 : s)), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segundosRestantes, resultado]);

  const tempoFormatado = useMemo(() => {
    if (segundosRestantes === null) return null;
    const m = Math.floor(segundosRestantes / 60);
    const s = segundosRestantes % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [segundosRestantes]);

  if (resultado) {
    return (
      <div>
        <div className="rounded-2xl border border-app-line bg-app-card p-8 text-center">
          <span className="mx-auto block h-1 w-10 rounded-full bg-orange" />
          <h1 className="mt-2 font-display text-2xl font-bold text-app-txt">Atividade concluída!</h1>
          <p className="mt-2 text-app-sub">Você acertou {resultado.acertos} de {resultado.total} questões.</p>
          <div className="mt-4 flex flex-col items-center gap-1">
            <p className="font-display text-5xl font-extrabold text-orange">{resultado.nota}%</p>
            {resultado.pesoFacape !== 1 && (
              <p className="text-xs text-app-faint">Peso {resultado.pesoFacape}x na nota ponderada</p>
            )}
          </div>
          {/* A correção é feita em memória, então o resultado aparece mesmo
              quando a gravação da tentativa falha. Sem este aviso, o aluno
              acharia que ficou tudo registrado e só notaria a ausência
              depois, ao procurar a atividade no histórico. */}
          {!resultado.salvo && (
            <p className="mt-4 rounded-xl border border-app-red bg-app-red-soft px-4 py-3 text-sm font-semibold text-app-red">
              Não conseguimos salvar esta tentativa. O resultado acima está correto, mas não entrou no seu
              histórico nem no seu XP — refaça a atividade quando a conexão estiver estável.
            </p>
          )}
          <Link
            href="/aluno/atividades"
            className="mt-6 inline-block rounded-2xl border border-app-line bg-app-chip px-6 py-3 font-display font-semibold text-app-txt"
          >
            Voltar às atividades
          </Link>
        </div>

        <div className="mt-6 space-y-4">
          {resultado.gabarito.map((item, i) => (
            <div key={item.questaoId} className="rounded-2xl border border-app-line bg-app-card p-5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="text-xs font-semibold text-app-sub">
                  {provaDaQuestao(questoes[i] ?? { id: item.questaoId }) || `Questão ${i + 1}`}
                </p>
                <span className="ml-auto select-all font-mono text-[10px] font-bold text-app-faint">
                  {codigoDaQuestao(item.questaoId)}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-line font-display font-semibold text-app-txt">{item.enunciado}</p>
              <ImagensQuestao imagens={item.imagens} />
              <div className="mt-3 space-y-1.5">
                {item.alternativas.map((alt) => (
                  <AlternativaDoGabarito
                    key={alt.id}
                    alt={alt}
                    correta={alt.id === item.respostaCorreta}
                    escolhidaErrada={alt.id === item.escolhida && !item.correta}
                  />
                ))}
              </div>
              {item.explicacao && (
                <p className="mt-3 rounded-xl border border-app-line bg-app-bg p-3 text-sm text-app-sub">
                  {item.explicacao}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const feedback = gabaritoModo === "imediato" ? feedbackImediato[questao.id] : undefined;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-app-line bg-app-card p-4">
        <div>
          <p className="font-display font-bold text-app-txt">{titulo}</p>
          <p className="text-xs text-app-sub">{respondidas} de {questoes.length} respondidas</p>
        </div>
        {tempoFormatado && (
          <span
            className={`rounded-full px-4 py-2 font-display text-lg font-bold ${
              segundosRestantes! < 60 ? "bg-app-red-soft text-app-red" : "bg-app-chip text-app-txt"
            }`}
          >
            {tempoFormatado}
          </span>
        )}
      </div>

      {falhou && (
        <p role="alert" className="mt-4 rounded-2xl bg-app-red-soft px-4 py-3 text-sm font-semibold text-app-red">
          Não foi possível enviar agora. Suas respostas continuam aqui: confira a internet e toque em enviar de novo.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {questoes.map((q, i) => (
          <button
            key={q.id}
            onClick={() => setIndice(i)}
            aria-current={i === indice ? "true" : undefined}
            className={`h-9 w-9 rounded-lg border text-sm font-bold ${
              i === indice
                ? "border-orange bg-orange text-white"
                : respostas[q.id]
                ? "border-app-green bg-app-green-soft text-app-green-deep"
                : "border-app-line bg-app-card text-app-sub"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="mt-4">
      <CartaoQuestao
        questao={questao}
        posicao={indice + 1}
        total={questoes.length}
        rotuloProgresso={`${indice + 1} de ${questoes.length} nesta atividade`}
        direita={<span>{respondidas} respondida(s)</span>}
        escolhida={respostas[questao.id] ?? null}
        respostaCorreta={feedback?.respostaCorreta ?? null}
        correta={feedback?.correta}
        onEscolher={responder}
        desabilitado={!!feedback || corrigindo}
        // No modo "após o envio" não há botão de confirmar por questão: a
        // resposta só é enviada com a atividade inteira.
        onConfirmar={gabaritoModo === "imediato" ? confirmarQuestao : undefined}
        confirmando={corrigindo}
      >
        {feedback && (
          <ResultadoDaResposta
            correta={feedback.correta}
            respostaCorreta={feedback.respostaCorreta}
            explicacao={feedback.explicacao}
          />
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            onClick={() => setIndice((i) => Math.max(0, i - 1))}
            disabled={indice === 0}
            className="rounded-2xl border border-app-line px-5 py-2.5 font-semibold text-app-sub disabled:opacity-30"
          >
            ← Anterior
          </button>

          {indice < questoes.length - 1 ? (
            // Ação principal da tela: sai do azul discreto e passa a ter o
            // mesmo peso do "Próxima questão" do Banco de Questões.
            <button
              onClick={() => setIndice((i) => i + 1)}
              className="rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-2.5 font-display font-bold text-white hover:bg-orange-dark"
            >
              Próxima questão →
            </button>
          ) : (
            <button
              onClick={() => {
                if (confirm(`Enviar a atividade? Você respondeu ${respondidas} de ${questoes.length} questões.`)) enviar();
              }}
              disabled={enviando}
              className="rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-2.5 font-display font-bold text-white hover:bg-orange-dark disabled:opacity-60"
            >
              {enviando ? "Enviando..." : "Enviar atividade"}
            </button>
          )}
        </div>
      </CartaoQuestao>
      </div>
    </div>
  );
}
