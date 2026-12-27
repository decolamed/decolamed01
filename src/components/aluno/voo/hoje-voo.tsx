"use client";

import type React from "react";
import { diasDeMissao, type DiaDoVoo } from "@/lib/trilha/calendario-voo";
import { dataBR, diaDaSemana, somarDias } from "@/lib/site/data";
import { Estrela, LARANJA, limpo, Traco, type Cores } from "./pecas";

const LETRAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const cartao = (C: Cores): React.CSSProperties => ({ background: C.card, border: "1px solid " + C.line, borderRadius: 20, boxShadow: "0 6px 16px rgba(1,30,50,.08)", color: C.txt });

/** Dias seguidos de estudo e a semana corrente, de domingo a sábado. */
export function CartaoSequencia({ C, sequencia, diasEstudados, hoje }: { C: Cores; sequencia: number; diasEstudados: Set<string>; hoje: string }) {
  const estudouHoje = diasEstudados.has(hoje);
  const domingo = somarDias(hoje, -diaDaSemana(hoje));
  const texto = estudouHoje ? (sequencia > 1 ? "Sequência mantida!" : "Boa! Volte amanhã") : sequencia > 0 ? `Estude hoje e chegue a ${sequencia + 1}` : "Estude hoje para começar";
  return (
    <div style={{ ...cartao(C), padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
      <svg width={36} height={42} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
        <path d="M12 22c4 0 7-2.7 7-7 0-3-2-5.5-3.5-7C14 6 13 4 13 2c-3 2-5 5-5 8-1-1-1.6-2-2-3.5C4.6 8.6 4 10.6 4 12.5 4 17.5 8 22 12 22z" fill={estudouHoje ? LARANJA : "#d9804f"} />
        <path d="M12 21c2.2 0 3.8-1.5 3.8-3.7 0-1.8-1.3-3-2.3-4.3-.7 1-1.3 1.3-2 1.2-.2 1-.9 1.5-1.7 2C8.9 17 8.3 17.3 8.3 18 8.5 20 10 21 12 21z" fill="#ffc94d" />
      </svg>
      <div style={{ flex: "0 1 104px", minWidth: 84 }}>
        <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.1 }}>
          {sequencia} {sequencia === 1 ? "dia" : "dias"}
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: C.sub, lineHeight: 1.25, marginTop: 2 }}>{texto}</div>
      </div>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 3 }}>
        {LETRAS.map((l, i) => {
          const data = somarDias(domingo, i);
          const feito = diasEstudados.has(data);
          const ehHoje = data === hoje;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: ehHoje ? C.orange : C.sub }}>{l}</span>
              <span role="img" aria-label={dataBR(data) + (feito ? ": estudou" : ehHoje ? ": hoje" : ": sem estudo")} style={{ width: "100%", maxWidth: 20, aspectRatio: "1", boxSizing: "border-box", borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", background: feito ? LARANJA : ehHoje ? "transparent" : C.chip, border: ehHoje || feito ? "2px solid " + LARANJA : "2px solid transparent" }}>
                {feito ? <Traco nome="certo" tamanho={11} cor="#fff" peso={4.5} /> : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** A próxima missão e quanto falta da rota. */
export function CartaoASeguir({ C, dias, diaAtual, prova, abrir }: { C: Cores; dias: DiaDoVoo[]; diaAtual: number | null; prova: string | null; abrir: () => void }) {
  const missoes = diasDeMissao(dias);
  if (missoes.length === 0) return null;
  const feitos = missoes.filter((d) => d.concluido).length;
  const proxima = missoes.find((d) => (diaAtual === null || d.numero > diaAtual) && !d.concluido) ?? null;
  const cima = proxima ? (proxima.data ? CURTOS[diaDaSemana(proxima.data)] : "dia") : prova ? CURTOS[diaDaSemana(prova)] : null;
  const numero = proxima ? (proxima.data ? Number(proxima.data.slice(8)) : proxima.numero) : prova ? Number(prova.slice(8)) : null;
  return (
    <button type="button" onClick={abrir} style={{ ...limpo, ...cartao(C), width: "100%", padding: "14px 16px", display: "block" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 13 }}>
        {cima ? (
          <span style={{ flexShrink: 0, width: 46, textAlign: "center", borderRadius: 13, padding: "6px 0 7px", background: C.chip }}>
            <span style={{ display: "block", fontSize: 11, fontWeight: 700, lineHeight: 1.2 }}>{cima}</span>
            <span style={{ display: "block", fontSize: 18, fontWeight: 900, lineHeight: 1.1 }}>{numero}</span>
          </span>
        ) : null}
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: C.sub }}>{proxima ? "A seguir" + (proxima.data ? " · dia " + proxima.numero : "") : "Sua rota"}</span>
          <span style={{ display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{proxima ? proxima.titulo : prova ? "Dia da prova" : "Ver o cronograma"}</span>
        </span>
        <Traco nome="direita" tamanho={15} cor={C.sub} peso={2.4} />
      </span>
      <span style={{ display: "block", height: 8, borderRadius: 8, background: C.chip, marginTop: 13, overflow: "hidden" }}>
        <span style={{ display: "block", width: (feitos / missoes.length) * 100 + "%", height: 8, borderRadius: 8, background: LARANJA }} />
      </span>
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, fontSize: 12, fontWeight: 600, color: C.sub }}>
        <span>
          {feitos} de {missoes.length} dias concluídos
        </span>
        {prova ? (
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <Estrela tamanho={13} /> Prova em {dataBR(prova).slice(0, 5)}
          </span>
        ) : null}
      </span>
    </button>
  );
}
