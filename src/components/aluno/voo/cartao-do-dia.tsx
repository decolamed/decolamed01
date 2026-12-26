"use client";

import { useState } from "react";
import type React from "react";
import { duracaoCurta, siglaDaMateria, type DiaDoVoo } from "@/lib/trilha/calendario-voo";
import { dataBR, diffDias, nomeDoDiaDaSemana } from "@/lib/site/data";
import { AVIAO, Brilho, botaoLaranja, Estrela, LARANJA, limpo, NOITE, OURO, Raios, Traco, type Cores } from "./pecas";

/** Uma linha da sequência do dia, no formato que decola-app.tsx já produzia. */
export interface PassoDoVoo {
  id: string;
  t: string;
  d: string;
  ia: boolean;
  extra?: boolean;
  done: boolean;
  act: () => void;
  toggle: (() => void) | null;
}

const PASSOS_VISIVEIS = 6;
const PONTO_FEITO = "#c9f5dd";

export function dataPorExtenso(iso: string, hoje: string): string {
  return (iso === hoje ? "hoje" : nomeDoDiaDaSemana(iso).replace("-feira", "").toLowerCase()) + ", " + dataBR(iso).slice(0, 5);
}

const cartao = (C: Cores): React.CSSProperties => ({
  position: "relative",
  background: C.card,
  border: "1px solid " + C.line,
  borderRadius: 20,
  overflow: "hidden",
  boxShadow: "0 6px 16px rgba(1,30,50,.08)"
});

function Picote({ C, fundo }: { C: Cores; fundo: string }) {
  const furo = (lado: "left" | "right"): React.CSSProperties => ({ position: "absolute", [lado]: -24, top: -11, width: 20, height: 20, borderRadius: 20, background: fundo });
  return (
    <div style={{ position: "relative", height: 0, borderTop: "2px dashed " + C.line, margin: "0 14px" }}>
      <span style={furo("left")} />
      <span style={furo("right")} />
    </div>
  );
}

/**
 * A rota do dia, como numa passagem aérea: uma matéria por parada.
 *
 * O avião avança conforme os passos que CONTAM são cumpridos e, no último,
 * pousa no destino.
 */
function RotaDoDia({ materias, fracao, pousou }: { materias: string[]; fracao: number; pousou: boolean }) {
  // Dias agrupados podem reunir muitas matérias; a passagem mostra até quatro
  // paradas e resume o resto, senão as siglas se atropelam no celular.
  const paradas = materias.length > 4 ? [...materias.slice(0, 3), "mais " + (materias.length - 3)] : materias;
  const sigla = (m: string) => (materias.length > 4 && m.startsWith("mais ") ? "+" + m.slice(5) : siglaDaMateria(m));
  const n = paradas.length;
  const largura = n === 1 ? 214 : n === 2 ? 136 : 318;
  const em = (u: number) => ({ x: 6 + (largura - 12) * u, y: (1 - u) * (1 - u) * 36 - 4 * u * (1 - u) + u * u * 36 });
  const folga = 20 / largura;
  const u = pousou ? 1 : folga + (1 - 2.4 * folga) * fracao;
  const p = em(u);
  const angulo = pousou ? 90 : Math.atan2(76 * (2 * u - 1), largura - 12) * 57.3 + 90;
  const arco = `M6 36Q${largura / 2} -2 ${largura - 6} 36`;
  const legenda = pousou ? "#d9f7e7" : "#b9d3e6";
  const pontos = n < 2 ? [0, 1] : paradas.map((_, i) => i / (n - 1));

  const ponta = (m: string, lado: "left" | "right") => (
    <div style={{ width: 86, textAlign: lado }}>
      <div style={{ fontSize: 31, fontWeight: 900, lineHeight: 1 }}>{sigla(m)}</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: legenda, marginTop: 4 }}>{m}</div>
    </div>
  );

  return (
    <div style={{ marginTop: 8, width: 318, maxWidth: "100%", marginLeft: "auto", marginRight: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {n < 3 ? ponta(paradas[0], "left") : null}
        <div style={{ position: "relative", width: largura, height: 46, flexShrink: 0 }}>
          <svg width={largura} height={46} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", maxWidth: "none" }}>
            <path d={arco} fill="none" stroke="#7fa9c8" strokeWidth={2.4} strokeDasharray="1 7" strokeLinecap="round" style={{ opacity: pousou ? 0 : 1 }} />
            <path d={arco} pathLength={100} fill="none" stroke={pousou ? PONTO_FEITO : LARANJA} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${Math.round(u * 100)} 200`} style={{ transition: "stroke-dasharray .8s, stroke .7s" }} />
            {pontos.map((t) => (
              <circle key={t} cx={em(t).x} cy={em(t).y} r={4.5} fill={pousou ? PONTO_FEITO : t <= u ? LARANJA : "#7fa9c8"} style={{ transition: "fill .5s" }} />
            ))}
          </svg>
          {pousou ? <span style={{ position: "absolute", left: largura - 24, top: 18, width: 36, height: 36, borderRadius: 36, background: "#fff", animation: "voo-pop .5s .35s ease-out backwards" }} /> : null}
          <img
            src={AVIAO}
            alt=""
            style={{ position: "absolute", left: 0, top: 0, width: 32, height: 32, maxWidth: "none", transform: `translate(${(p.x - 16).toFixed(1)}px, ${(p.y - 16).toFixed(1)}px) rotate(${angulo.toFixed(0)}deg) scale(${pousou ? 0.84 : 1})`, transition: "transform .8s" }}
          />
        </div>
        {n === 2 ? ponta(paradas[1], "right") : null}
      </div>
      {n > 2 ? (
        <div style={{ position: "relative", height: 48, marginTop: 12 }}>
          {paradas.map((m, i) => {
            const inicio = i === 0;
            const fim = i === n - 1;
            return (
              <div key={m} style={{ position: "absolute", top: 0, left: inicio ? 0 : fim ? largura : em(i / (n - 1)).x, transform: `translateX(${inicio ? "0" : fim ? "-100%" : "-50%"})`, textAlign: inicio ? "left" : fim ? "right" : "center" }}>
                <div style={{ fontSize: n > 3 ? 23 : 28, fontWeight: 900, lineHeight: 1 }}>{sigla(m)}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: legenda, marginTop: 4, whiteSpace: "nowrap" }}>{m}</div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function ListaDePassos({ C, passos, atual }: { C: Cores; passos: PassoDoVoo[]; atual: boolean }) {
  const [todos, setTodos] = useState(false);
  const proximo = passos.findIndex((p) => !p.done);
  // Há dias com 15, 20 tarefas. Recolhida, a lista mostra a janela que começa
  // logo antes da próxima pendente — e não os primeiros itens, já riscados.
  const longa = passos.length > PASSOS_VISIVEIS + 1;
  const inicio = !longa || todos ? 0 : Math.min(Math.max(0, proximo - 1), passos.length - PASSOS_VISIVEIS);
  const visiveis = !longa || todos ? passos : passos.slice(inicio, inicio + PASSOS_VISIVEIS);
  return (
    <>
      {visiveis.map((p, k) => {
        const i = inicio + k;
        const vez = atual && i === proximo;
        return (
          <div key={p.id} style={{ minHeight: 56, display: "flex", alignItems: "center", gap: 6, borderTop: "1px solid " + C.line }}>
            <button
              type="button"
              onClick={() => p.toggle?.()}
              disabled={!p.toggle}
              aria-label={(p.done ? "Desmarcar: " : "Marcar como concluído: ") + p.t}
              aria-pressed={p.done}
              style={{ ...limpo, cursor: p.toggle ? "pointer" : "default", width: 42, height: 48, marginLeft: -5, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
            >
              <span style={{ width: 32, height: 32, borderRadius: 32, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 900, background: p.done ? "#1fa565" : vez ? LARANJA : C.chip, color: p.done || vez ? "#fff" : C.sub }}>
                {p.done ? <Traco nome="certo" tamanho={15} peso={3.4} /> : i + 1}
              </span>
            </button>
            <button type="button" onClick={p.act} style={{ ...limpo, flex: 1, minWidth: 0, minHeight: 48, display: "flex", alignItems: "center", gap: 10, opacity: p.done ? 0.65 : 1 }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25, textDecoration: p.done ? "line-through" : "none", overflowWrap: "anywhere" }}>{p.t}</span>
                {p.d ? <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, marginTop: 1 }}>{p.d}</span> : null}
              </span>
              {p.ia || p.extra ? <span style={{ fontSize: 11, fontWeight: 800, color: C.orange, background: C.orangeSoft, padding: "3px 9px", borderRadius: 9 }}>{p.ia ? "Copiloto" : "Extra"}</span> : <Traco nome="direita" tamanho={15} cor={C.sub} peso={2.4} />}
            </button>
          </div>
        );
      })}
      {longa ? (
        <button type="button" onClick={() => setTodos(!todos)} aria-expanded={todos} style={{ ...limpo, width: "100%", minHeight: 44, borderTop: "1px solid " + C.line, textAlign: "center", fontSize: 13, fontWeight: 800, color: C.orange }}>
          {todos ? "Mostrar menos" : `Ver todos os ${passos.length} passos`}
        </button>
      ) : null}
    </>
  );
}

function Metas({ C, itens }: { C: Cores; itens: [string, string][] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))`, gap: 8, paddingBottom: 10 }}>
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.sub }}>{rotulo}</div>
          <div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.25 }}>{valor}</div>
        </div>
      ))}
    </div>
  );
}

const secundario = (C: Cores): React.CSSProperties => ({ ...limpo, width: "100%", minHeight: 46, marginTop: 10, borderRadius: 14, background: C.chip, textAlign: "center", fontSize: 13, fontWeight: 800, color: C.orange });

export function Carimbo({ animar }: { animar: boolean }) {
  return (
    <span style={{ flexShrink: 0, padding: "3px 10px 4px", border: "2.5px solid #fff", borderRadius: 9, color: "#fff", fontSize: 13, fontWeight: 900, whiteSpace: "nowrap", transform: "rotate(-5deg)", animation: animar ? "voo-carimbo .45s .5s ease-out backwards" : undefined }}>Voo completo</span>
  );
}

/** O véu verde que cobre o topo do cartão quando o voo do dia termina. */
export function VeuVerde({ aceso }: { aceso: boolean }) {
  return <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg,#1fa565 0%,#17855a 55%,#0f6243 100%)", opacity: aceso ? 1 : 0, transition: "opacity .7s" }} />;
}

export function CartaoDoDia({ C, fundo, dia, totalDeDias, atual, hoje, passos, irParaAtual }: { C: Cores; fundo: string; dia: DiaDoVoo; totalDeDias: number; atual: boolean; hoje: string; passos: PassoDoVoo[]; irParaAtual: { rotulo: string; ir: () => void } | null }) {
  const fim = dia.concluido;
  const proximo = passos.findIndex((p) => !p.done);
  const rota = dia.tipo === "estudo" && dia.materias.length > 0;
  const icone = dia.tipo === "simulado" ? "prova" : dia.tipo === "descanso" ? "lua" : dia.tipo === "revisao" ? "revisao" : "sol";
  return (
    <div style={cartao(C)}>
      <div style={{ position: "relative", padding: "15px 18px 18px", background: C.headGrad, color: "#fff" }}>
        <VeuVerde aceso={fim} />
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 30 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: fim ? "#d9f7e7" : "#b9d3e6" }}>
              Dia {dia.numero} de {totalDeDias}
              {dia.data ? " · " + dataPorExtenso(dia.data, hoje) : ""}
            </span>
            {fim ? <Carimbo animar /> : dia.total ? <span style={{ flexShrink: 0, fontSize: 13, fontWeight: 800, color: "#F8935A" }}>{atual || dia.feitos ? `${dia.feitos} de ${dia.total}` : "Previsto"}</span> : null}
          </div>
          {rota ? (
            <RotaDoDia materias={dia.materias} fracao={dia.total ? dia.feitos / dia.total : 0} pousou={fim} />
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 13, marginTop: 8 }}>
              <span style={{ flexShrink: 0, width: 48, height: 48, borderRadius: 15, background: "rgba(255,255,255,.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Traco nome={icone} tamanho={24} cor={fim ? "#fff" : "#F8935A"} peso={2.2} />
              </span>
              <span style={{ fontSize: 21, fontWeight: 900, lineHeight: 1.2 }}>{dia.titulo}</span>
            </div>
          )}
        </div>
      </div>
      <Picote C={C} fundo={fundo} />
      <div style={{ padding: "13px 18px 16px" }}>
        {dia.total ? <Metas C={C} itens={[["Passos", String(dia.total)], ["Tempo", duracaoCurta(dia.minutos)], ["Matérias", String(dia.materias.length || "–")]]} /> : null}
        {dia.tipo === "descanso" ? (
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>Nada de conteúdo novo hoje. Durma bem, separe documento e caneta e confira o local da prova.</p>
        ) : passos.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>Dia livre. Aproveite para revisar o que quiser.</p>
        ) : (
          <ListaDePassos key={dia.numero} C={C} passos={passos} atual={atual} />
        )}
        {atual && proximo >= 0 ? (
          <button type="button" onClick={passos[proximo].act} style={{ ...botaoLaranja, marginTop: 12 }}>
            Começar passo {proximo + 1}
          </button>
        ) : null}
        {irParaAtual ? (
          <button type="button" onClick={irParaAtual.ir} style={secundario(C)}>
            {irParaAtual.rotulo}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CartaoDiaLivre({ C, fundo, data, hoje, irParaAtual }: { C: Cores; fundo: string; data: string; hoje: string; irParaAtual: { rotulo: string; ir: () => void } | null }) {
  return (
    <div style={cartao(C)}>
      <div style={{ padding: "15px 18px 18px", background: C.headGrad, color: "#fff" }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#b9d3e6", minHeight: 30, display: "flex", alignItems: "center" }}>{dataPorExtenso(data, hoje)}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 13, marginTop: 8 }}>
          <span style={{ width: 48, height: 48, borderRadius: 15, background: "rgba(255,255,255,.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Traco nome="sol" tamanho={24} cor="#F8935A" peso={2.2} />
          </span>
          <span style={{ fontSize: 21, fontWeight: 900 }}>Dia livre</span>
        </div>
      </div>
      <Picote C={C} fundo={fundo} />
      <div style={{ padding: "13px 18px 16px" }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>Nenhuma missão marcada. Aproveite para descansar ou revisar o que quiser.</p>
        {irParaAtual ? (
          <button type="button" onClick={irParaAtual.ir} style={secundario(C)}>
            {irParaAtual.rotulo}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** O destino final: o dia para o qual toda a rota foi construída. */
export function CartaoDaProva({ C, fundo, titulo, prova, hoje, missoesRestantes, irParaAtual }: { C: Cores; fundo: string; titulo: string; prova: string; hoje: string; missoesRestantes: number | null; irParaAtual: { rotulo: string; ir: () => void } | null }) {
  const faltam = diffDias(hoje, prova);
  const lembretes: [string, string, string][] = [
    ["local", "Confira o local da prova", "Saiba o caminho e o horário"],
    ["lapis", "Separe documento e caneta", "Deixe tudo pronto na véspera"],
    ["lua", faltam === 0 ? "Respire e confie" : "Durma bem", "Chegue com calma e descansado"]
  ];
  return (
    <div style={cartao(C)}>
      <div style={{ position: "relative", padding: "18px 18px 22px", background: OURO, color: NOITE, overflow: "hidden", textAlign: "center" }}>
        <Raios cor="#fff6d6" opacidade={0.3} style={{ top: -292 }} />
        <div style={{ position: "relative" }}>
          <span style={{ display: "inline-block", padding: "5px 14px 6px", borderRadius: 20, background: NOITE, color: "#ffd76a", fontSize: 13, fontWeight: 800 }}>Destino final</span>
          <div style={{ position: "relative", width: 84, height: 84, margin: "14px auto 0", borderRadius: 84, background: NOITE, display: "flex", alignItems: "center", justifyContent: "center", animation: "voo-prova 1.8s ease-in-out infinite" }}>
            <Estrela tamanho={46} cor="#ffc94d" />
            <Brilho tamanho={24} atraso={0} style={{ right: -6, top: -4 }} />
            <Brilho tamanho={17} atraso={0.7} style={{ left: -10, top: 40 }} />
            <Brilho tamanho={14} atraso={1.2} style={{ right: -14, top: 58 }} />
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.12, marginTop: 14 }}>{titulo}</div>
          <div style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>{dataPorExtenso(prova, hoje)}</div>
        </div>
      </div>
      <Picote C={C} fundo={fundo} />
      <div style={{ padding: "13px 18px 16px" }}>
        {faltam > 0 ? <Metas C={C} itens={[["Faltam", faltam === 1 ? "1 dia" : faltam + " dias"], ...(missoesRestantes === null ? [] : [["Missões até lá", String(missoesRestantes)] as [string, string]])]} /> : null}
        {faltam === 0 ? <p style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 800, lineHeight: 1.45 }}>É hoje! Sem missões: você se preparou para este dia. Boa prova!</p> : null}
        {lembretes.map(([icone, t, d]) => (
          <div key={t} style={{ minHeight: 54, display: "flex", alignItems: "center", gap: 12, borderTop: "1px solid " + C.line }}>
            <span style={{ width: 32, height: 32, borderRadius: 32, background: "rgba(255,190,60,.2)", color: C.dark ? "#ffc94d" : "#8f6200", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Traco nome={icone} tamanho={16} />
            </span>
            <span>
              <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25 }}>{t}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.sub }}>{d}</span>
            </span>
          </div>
        ))}
        {irParaAtual ? (
          <button type="button" onClick={irParaAtual.ir} style={secundario(C)}>
            {irParaAtual.rotulo}
          </button>
        ) : null}
      </div>
    </div>
  );
}
