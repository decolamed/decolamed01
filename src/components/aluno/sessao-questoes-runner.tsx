"use client";

import { RecadoDoCopiloto } from "@/components/aluno/recado-do-copiloto";
import { useState, useTransition } from "react";
import Link from "next/link";
import { registrarResposta, revisaoCriadaApos } from "@/app/(aluno)/aluno/questoes/actions";
import { alternarConclusaoItem } from "@/app/(aluno)/aluno/progresso-actions";
import { CartaoQuestao } from "./cartao-questao";
import { ResultadoDaResposta } from "./identificacao-questao";
import type { Questao } from "@/types/database";

// ============================================================================
// Executor da atividade diária: uma sessão FECHADA de N questões.
//
// Diferente do Banco de Questões de propósito. Lá o aluno navega o acervo;
// aqui ele tem 5 questões, vê "Questão 3 de 5" e termina na quinta. Não há
// como sair desta sessão para o resto do banco — era exatamente isso que
// acontecia antes, quando o item do cronograma era só um link com filtro.
//
// O registro de resposta é o MESMO `registrarResposta` do banco de questões:
// cada resposta continua indo para `respostas_aluno` e disparando o Copiloto.
// Nada do fluxo de desempenho muda.
// ============================================================================

export function SessaoQuestoesRunner({
  questoes,
  chave,
  materia,
  quantidadePedida,
  voltarPara
}: {
  questoes: Questao[];
  /** Chave do item no cronograma — é ela que marca a atividade como concluída. */
  chave: string;
  materia: string;
  quantidadePedida: number;
  voltarPara: string;
}) {
  const [indice, setIndice] = useState(0);
  const [escolha, setEscolha] = useState<string | null>(null);
  const [resultado, setResultado] = useState<
    { correta: boolean; respostaCorreta: string; explicacao: string | null } | null
  >(null);
  const [revisaoCriada, setRevisaoCriada] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [falhou, setFalhou] = useState(false);
  const [semMarca, setSemMarca] = useState(false);
  const [pending, startTransition] = useTransition();

  const total = questoes.length;
  const questao = questoes[indice];
  const terminou = indice >= total;

  // Marcar é reversível; responder não. O clique só destaca a alternativa —
  // quem envia é "Confirmar resposta". Vale mais aqui do que em qualquer
  // outro lugar: a atividade é fechada em N questões e cada resposta conta no
  // desempenho e no Copiloto.
  function escolher(alternativaId: string) {
    if (resultado || !questao) return;
    setEscolha(alternativaId);
  }

  function confirmar() {
    if (resultado || !questao || !escolha || pending) return;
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
      // Só avisa que o Copiloto criou revisão depois de confirmar no banco.
      setTimeout(() => {
        revisaoCriadaApos(resposta.materia, resposta.assunto, desde)
          .then(setRevisaoCriada)
          .catch(() => setRevisaoCriada(false));
      }, 1200);
    });
  }

  // As respostas já estão gravadas; falta a marca no cronograma. Uma oscilação
  // da rede não pode deixar a atividade como pendente para sempre.
  async function concluir(tentativa = 1) {
    const salvo = await alternarConclusaoItem(chave, true).then((r) => r.ok, () => false);
    if (salvo) return setSemMarca(false);
    if (tentativa < 3) setTimeout(() => concluir(tentativa + 1), 2000 * tentativa);
    else setSemMarca(true);
  }

  function proxima() {
    setEscolha(null);
    setResultado(null);
    setRevisaoCriada(false);
    const seguinte = indice + 1;
    setIndice(seguinte);
    // A atividade só conta como concluída depois da ÚLTIMA questão. Em 3/5
    // ela continua pendente no cronograma, como pede a regra.
    if (seguinte >= total) {
      concluir();
    }
  }

  if (total > 0 && terminou) {
    return (
      <RecadoDoCopiloto pose="orgulhoso" titulo="Atividade concluída!">
        <p className="mt-2 text-app-sub">
          Você acertou {acertos} de {total} {total === 1 ? "questão" : "questões"} de {materia}.
        </p>
        {semMarca && (
          <p role="alert" className="mt-3 rounded-2xl bg-app-red-soft px-4 py-3 text-sm font-semibold text-app-red">
            Suas respostas foram salvas, mas a atividade não foi marcada como concluída.{" "}
            <button onClick={() => concluir()} className="font-extrabold underline">
              Tentar de novo
            </button>
          </p>
        )}
        <p className="mt-2 text-sm text-app-sub">
          Na próxima atividade de {materia}, você recebe questões novas. Estas não se repetem.
        </p>
        {/* O rótulo tem de dizer para onde o botão VAI. Ele leva ao painel do
            aluno (`voltarPara`), não a uma tela de cronograma — dizer
            "cronograma" aqui era a mesma promessa quebrada do botão do topo. */}
        <Link
          href={voltarPara}
          className="mt-5 inline-block rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-3 font-display font-bold text-white hover:bg-orange-dark"
        >
          Voltar ao painel
        </Link>
      </RecadoDoCopiloto>
    );
  }

  if (!questao) {
    // Sem questões inéditas: a atividade não vira "o banco inteiro". O aluno
    // recebe a explicação e o caminho para revisar por conta própria.
    return (
      <RecadoDoCopiloto pose="comemorando" titulo={`Você já respondeu todas as questões de ${materia}`}>
        <p className="mt-2 text-app-sub">
          Não há questões inéditas para montar esta atividade. Você pode revisar as que já fez no Banco de Questões.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href={`/aluno/questoes?materia=${encodeURIComponent(materia)}`}
            className="rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-3 font-display font-bold text-white hover:bg-orange-dark"
          >
            Revisar no Banco de Questões
          </Link>
          <Link
            href={voltarPara}
            className="rounded-2xl border border-app-line bg-app-chip px-6 py-3 font-display font-bold text-app-txt"
          >
            Voltar ao painel
          </Link>
        </div>
      </RecadoDoCopiloto>
    );
  }

  return (
    <CartaoQuestao
      questao={questao}
      posicao={indice + 1}
      total={total}
      rotuloProgresso={`${indice + 1} de ${total} nesta atividade`}
      direita={<span>{acertos} acerto(s)</span>}
      escolhida={escolha}
      respostaCorreta={resultado?.respostaCorreta ?? null}
      correta={resultado?.correta}
      onEscolher={escolher}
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
            {indice + 1 >= total ? "Concluir atividade" : "Próxima questão →"}
          </button>
        </ResultadoDaResposta>
      )}
    </CartaoQuestao>
  );
}
