"use client";

import { useState, useTransition } from "react";
import { responderCheckin } from "@/app/(aluno)/aluno/copiloto/checkin-actions";

interface Opcao {
  label: string;
  valor: string;
  descricao: string;
  acao_tipo: string;
  acao_payload: Record<string, unknown>;
}

interface Checkin {
  id: string;
  pergunta: string;
  contexto: string | null;
  opcoes: Opcao[];
}

export function CheckinCard({ checkin }: { checkin: Checkin }) {
  const [pending, start] = useTransition();
  const [erro, setErro] = useState(false);

  function responder(opcao: Opcao) {
    setErro(false);
    start(async () => {
      const res = await responderCheckin(checkin.id, opcao.valor, opcao.acao_tipo, opcao.acao_payload).catch(
        () => ({ ok: false })
      );
      if (!res.ok) setErro(true);
    });
  }

  return (
    <div className="rounded-2xl border-[1.5px] border-orange bg-app-chip p-5 shadow-sm">
      {/* Ícone + pergunta */}
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-xl">
          🤖
        </span>
        <div className="flex-1">
          <p className="text-[13px] font-bold text-app-sub">
            O Copiloto precisa da sua resposta
          </p>
          <p className="mt-1 font-display text-base font-bold leading-snug text-app-txt">
            {checkin.pergunta}
          </p>
          {checkin.contexto && (
            <p className="mt-1.5 text-sm text-app-sub">{checkin.contexto}</p>
          )}
        </div>
      </div>

      {/* Opções de resposta */}
      <div className="mt-4 flex flex-col gap-2">
        {checkin.opcoes.map((opcao) => (
          <button
            key={opcao.valor}
            onClick={() => responder(opcao)}
            disabled={pending}
            className={`flex flex-col items-start rounded-xl border-2 p-3 text-left transition ${
              opcao.valor === "sim"
                ? "border-orange bg-app-orange-soft"
                : "border-app-line bg-app-card hover:bg-app-chip"
            } disabled:opacity-60`}
          >
            <span className={`font-display font-bold ${opcao.valor === "sim" ? "text-app-orange-txt" : "text-app-txt"}`}>
              {pending ? "Aplicando..." : opcao.label}
            </span>
            <span className="text-xs text-app-sub">{opcao.descricao}</span>
          </button>
        ))}
      </div>
      {erro && (
        <p className="mt-3 rounded-xl bg-app-red-soft px-4 py-3 text-sm font-semibold text-app-red">
          Não foi possível registrar sua resposta. Verifique sua conexão e tente de novo.
        </p>
      )}
    </div>
  );
}
