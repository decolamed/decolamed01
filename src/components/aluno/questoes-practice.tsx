"use client";

import { RecadoDoCopiloto } from "@/components/aluno/recado-do-copiloto";
import { useState, useTransition } from "react";
import { registrarResposta, revisaoCriadaApos } from "@/app/(aluno)/aluno/questoes/actions";
import { CartaoQuestao } from "./cartao-questao";
import { ResultadoDaResposta } from "./identificacao-questao";
import type { Questao } from "@/types/database";

export function QuestoesPractice({ questoes }: { questoes: Questao[] }) {
  const [indice, setIndice] = useState(0);
  const [escolha, setEscolha] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ correta: boolean; respostaCorreta: string; explicacao: string | null } | null>(null);
  const [revisaoCriada, setRevisaoCriada] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [falhou, setFalhou] = useState(false);
  const [pending, startTransition] = useTransition();

  const questao = questoes[indice];

  if (questoes.length === 0) {
    return (
      <div className="rounded-2xl border border-app-line bg-app-card p-8 text-center">
        <p className="text-app-sub">Nenhuma questão disponível com esse filtro no momento.</p>
      </div>
    );
  }

  // Marcar NÃO é responder. Antes, o clique na alternativa chamava
  // `registrarResposta` na hora: um toque acidental virava resposta
  // definitiva, contava no desempenho e disparava o Copiloto. Agora o clique
  // só destaca a alternativa em laranja, e o aluno pode trocar à vontade
  // até apertar "Confirmar resposta".
  function escolher(alternativaId: string) {
    if (resultado) return; // já corrigida: a escolha está fechada
    setEscolha(alternativaId);
  }

  function confirmar() {
    if (resultado || !escolha || pending) return;
    const desde = new Date().toISOString();
    startTransition(async () => {
      const resposta = await registrarResposta(questao.id, escolha).catch(() => null);
      setFalhou(!resposta?.ok);
      if (!resposta?.ok) return;
      setResultado(resposta);
      if (resposta.correta) {
        setAcertos((a) => a + 1);
        return;
      }
      // O Copiloto roda em segundo plano; a resposta do aluno não espera por
      // ele. Passado um instante, pergunta ao banco se a revisão existe mesmo
      // — e só então mostra o aviso. Se ainda não estiver gravada, o aviso
      // simplesmente não aparece, que é melhor do que prometer o que não há.
      setTimeout(() => {
        revisaoCriadaApos(resposta.materia, resposta.assunto, desde)
          .then(setRevisaoCriada)
          .catch(() => setRevisaoCriada(false));
      }, 1200);
    });
  }

  function proxima() {
    setEscolha(null);
    setResultado(null);
    setRevisaoCriada(false);
    setIndice((i) => i + 1);
  }

  const terminou = indice >= questoes.length;

  if (terminou) {
    return (
      <RecadoDoCopiloto pose="orgulhoso" titulo="Rodada concluída!">
        <p className="mt-2 text-app-sub">
          Você acertou {acertos} de {questoes.length} questões.
        </p>
        <button
          onClick={() => {
            setIndice(0);
            setAcertos(0);
            setEscolha(null);
            setResultado(null);
          }}
          className="mt-5 rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-3 font-display font-bold text-white hover:bg-orange-dark"
        >
          Praticar de novo
        </button>
      </RecadoDoCopiloto>
    );
  }

  return (
    <CartaoQuestao
      questao={questao}
      posicao={indice + 1}
      total={questoes.length}
      rotuloProgresso={`${indice + 1} de ${questoes.length} nesta rodada`}
      direita={<span>{acertos} acerto(s)</span>}
      escolhida={escolha}
      respostaCorreta={resultado?.respostaCorreta ?? null}
      correta={resultado?.correta}
      onEscolher={escolher}
      // Só trava depois de corrigida: até lá o aluno troca de alternativa.
      desabilitado={pending || !!resultado}
      onConfirmar={confirmar}
      confirmando={pending}
      aviso={falhou ? "Sua resposta não foi enviada. Confira a internet e confirme de novo." : null}
    >
      {resultado && (
        <ResultadoDaResposta
          correta={resultado.correta}
          respostaCorreta={resultado.respostaCorreta}
          explicacao={resultado.explicacao}
          revisaoCriada={revisaoCriada}
        >
          <button
            onClick={proxima}
            className="w-full rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-3 font-display font-bold text-white hover:bg-orange-dark"
          >
            {indice + 1 >= questoes.length ? "Concluir rodada" : "Próxima questão →"}
          </button>
        </ResultadoDaResposta>
      )}
    </CartaoQuestao>
  );
}
