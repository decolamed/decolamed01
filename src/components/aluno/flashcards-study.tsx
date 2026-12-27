"use client";

import { RecadoDoCopiloto } from "@/components/aluno/recado-do-copiloto";
import { useState, useTransition } from "react";
import { registrarRevisao } from "@/app/(aluno)/aluno/flashcards/actions";
import type { Flashcard } from "@/types/database";

export function FlashcardsStudy({ cards }: { cards: Flashcard[] }) {
  const [indice, setIndice] = useState(0);
  const [virado, setVirado] = useState(false);
  const [lembrados, setLembrados] = useState(0);
  const [falhou, setFalhou] = useState(false);
  const [, startTransition] = useTransition();

  const card = cards[indice];

  if (cards.length === 0) {
    return (
      <div className="rounded-[20px] border border-app-line bg-app-card p-8 text-center">
        <p className="text-app-sub">Nenhum flashcard disponível com esse filtro no momento.</p>
      </div>
    );
  }

  function marcar(lembrou: boolean) {
    startTransition(async () => {
      const salvo = await registrarRevisao(card.id, lembrou).then((r) => Boolean(r?.ok), () => false);
      setFalhou(!salvo);
    });
    if (lembrou) setLembrados((n) => n + 1);
    setVirado(false);
    setIndice((i) => i + 1);
  }

  const terminou = indice >= cards.length;

  if (terminou) {
    return (
      <RecadoDoCopiloto pose="orgulhoso" titulo="Revisão concluída!">
        <p className="mt-2 text-app-sub">
          Você lembrou {lembrados} de {cards.length} flashcards.
        </p>
        <button
          onClick={() => {
            setIndice(0);
            setLembrados(0);
            setVirado(false);
          }}
          className="mt-5 rounded-2xl bg-orange shadow-[0_4px_0_#b84a0e] px-6 py-3 font-display font-bold text-white hover:bg-orange-dark"
        >
          Revisar de novo
        </button>
      </RecadoDoCopiloto>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between text-sm font-semibold text-app-sub">
        <span>
          Cartão {indice + 1} de {cards.length}
        </span>
        <span className="rounded-full bg-app-chip px-3 py-1 font-semibold">{card.materia}</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-app-chip">
        <div className="h-full bg-orange transition-all" style={{ width: `${(indice / cards.length) * 100}%` }} />
      </div>

      <button
        onClick={() => setVirado((v) => !v)}
        className="mt-6 flex min-h-[220px] w-full flex-col items-center justify-center rounded-[20px] border border-app-line bg-app-card p-8 text-center transition"
      >
        <span className="text-[13px] font-bold text-app-sub">
          {virado ? "Resposta" : "Pergunta. Toque para virar"}
        </span>
        <p className="mt-3 font-display text-xl font-bold text-app-txt">
          {virado ? card.verso : card.frente}
        </p>
      </button>

      {falhou && (
        <p role="alert" className="mt-3 rounded-2xl bg-app-red-soft px-4 py-3 text-sm font-semibold text-app-red">
          A última revisão não foi salva. Confira sua internet para não perder o progresso.
        </p>
      )}

      {virado && (
        <div className="mt-5 flex gap-3">
          <button
            onClick={() => marcar(false)}
            className="flex-1 rounded-2xl border-2 border-app-red px-6 py-3 font-display font-bold text-app-red"
          >
            Errei
          </button>
          <button
            onClick={() => marcar(true)}
            className="flex-1 rounded-2xl bg-[#14804d] px-6 py-3 font-display font-bold text-white"
          >
            Acertei ✓
          </button>
        </div>
      )}
    </div>
  );
}
