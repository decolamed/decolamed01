"use client";

import { useEffect, useRef } from "react";
import type { Desafio } from "@/lib/site/desempenho-voo";
import { Barra, botaoLaranja, cartaoVoo, limpo, Raios, Traco, VERDE, type Cores } from "./pecas";

// Conquistas (Decola MED 3.0). As regras de cada brasão continuam em
// badgesReais() (decola-app.tsx); aqui é só o desenho.

export interface Brasao {
  id: string;
  titulo: string;
  imagem: string;
  conquistado: boolean;
  /** Ex.: "34/100". */
  progresso: string;
  pct: number;
}

export function BrasaoEmDestaque({ C, brasao, conquistados, total, rever }: { C: Cores; brasao: Brasao | null; conquistados: number; total: number; rever: () => void }) {
  const fundo = (
    <>
      <svg width="100%" height="178" viewBox="0 0 354 178" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
        <path d="M250 92L354 20V70ZM250 92L354 116V166ZM250 92L300 196H240ZM250 92L190 196H130ZM250 92L130 90V40ZM250 92L190 0H240ZM250 92L280 0H330Z" fill="#125a90" opacity={0.45} />
      </svg>
      <img src={brasao?.imagem ?? "/assets/voo/copiloto-comemorando.webp"} alt="" style={{ position: "absolute", right: 14, top: 10, width: 158, height: 158, objectFit: "contain", animation: "voo-boia 4s ease-in-out infinite" }} />
      <span style={{ position: "absolute", left: 16, top: 18, width: "calc(100% - 200px)", minWidth: 110 }}>
        <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#a9cfe8" }}>
          {conquistados} de {total} brasões
        </span>
        <span style={{ display: "block", fontSize: 20, fontWeight: 900, lineHeight: 1.15, marginTop: 4 }}>{brasao?.titulo ?? "O primeiro está perto"}</span>
        <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#bfe0f3", marginTop: 8, lineHeight: 1.3 }}>{brasao ? "Toque para comemorar" : "Responda 10 questões para ganhar"}</span>
      </span>
    </>
  );
  const estilo = { position: "relative" as const, display: "block", width: "100%", height: 178, borderRadius: 20, background: "linear-gradient(160deg,#0d4a79 0%,#01395E 100%)", color: "#fff", overflow: "hidden", border: "1px solid " + C.line };
  return brasao ? (
    <button type="button" onClick={rever} style={{ ...limpo, ...estilo }}>
      {fundo}
    </button>
  ) : (
    <div style={estilo}>{fundo}</div>
  );
}

export function GradeDeBrasoes({ C, brasoes, tocar }: { C: Cores; brasoes: Brasao[]; tocar: (b: Brasao) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
      {brasoes.map((b) => (
        <button key={b.id} type="button" onClick={() => tocar(b)} style={{ ...limpo, ...cartaoVoo(C), padding: "10px 6px 12px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <img src={b.imagem} alt="" style={{ width: "100%", maxWidth: 92, height: 82, objectFit: "contain", filter: b.conquistado ? "none" : "grayscale(1)", opacity: b.conquistado ? 1 : 0.5 }} />
          <span style={{ fontSize: 12, fontWeight: 800, lineHeight: 1.25, marginTop: 4, minHeight: 30, display: "flex", alignItems: "center" }}>{b.titulo}</span>
          <span style={{ fontSize: 12, fontWeight: 700, marginTop: 3, color: b.conquistado ? (C.dark ? C.green : "#12794a") : C.sub }}>{b.conquistado ? "Conquistado" : b.progresso}</span>
          <span style={{ display: "flex", width: "78%", marginTop: 6 }}>
            <Barra C={C} pct={b.pct} cor={b.conquistado ? C.green : undefined} altura={7} />
          </span>
        </button>
      ))}
    </div>
  );
}

export function ListaDeDesafios({ C, titulo, nota, desafios, abrir }: { C: Cores; titulo: string; nota?: string; desafios: Desafio[]; abrir: (d: Desafio) => void }) {
  return (
    <section>
      <h2 style={{ margin: "6px 0 0", fontSize: 16, fontWeight: 800 }}>{titulo}</h2>
      {nota ? <p style={{ margin: "2px 0 0", fontSize: 13, fontWeight: 600, color: C.sub }}>{nota}</p> : null}
      <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
        {desafios.map((d) => {
          const completo = d.feito >= d.meta;
          return (
            <button key={d.id} type="button" onClick={() => abrir(d)} style={{ ...limpo, ...cartaoVoo(C), padding: 14, display: "flex", gap: 13, alignItems: "center" }}>
              <span style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 18, background: completo ? VERDE : d.cor, boxShadow: `0 4px 0 ${completo ? "#0f6039" : d.sombra}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Traco nome={completo ? "certo" : d.icone} tamanho={28} cor="#fff" peso={completo ? 3.4 : 2.3} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 900, lineHeight: 1.2 }}>{d.titulo}</span>
                <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: C.sub, marginTop: 2, lineHeight: 1.35 }}>{d.descricao}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 8 }}>
                  <Barra C={C} pct={(d.feito / d.meta) * 100} cor={completo ? C.green : d.cor} altura={12} />
                  <span style={{ fontSize: 12, fontWeight: 800, whiteSpace: "nowrap" }}>{completo ? "Feito!" : `${d.feito}/${d.meta}`}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function FestaDoBrasao({ brasao, fechar }: { brasao: Brasao; fechar: () => void }) {
  const f = useRef(fechar);
  f.current = fechar;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && f.current();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);
  const CORES = ["#ffc94d", "#F36C21", "#3dd68c", "#8fd3f2", "#ffffff", "#ff7fa3"];
  return (
    <div role="dialog" aria-modal="true" aria-label={"Brasão " + brasao.titulo} style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(3,26,45,.95)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 26px", overflow: "hidden" }}>
      <Raios cor="#0d4a79" opacidade={0.5} quantos={14} style={{ top: "50%", marginTop: -520 }} />
      {Array.from({ length: 24 }, (_, i) => (
        <span key={i} aria-hidden="true" style={{ position: "absolute", left: `${(i * 37) % 100}%`, top: `${(i * 23) % 92}%`, width: 7 + (i % 3) * 3, height: 8 + (i % 2) * 5, borderRadius: 3, background: CORES[i % CORES.length], transform: `rotate(${(i * 47) % 90}deg)`, animation: `voo-cai ${1.2 + (i % 5) * 0.25}s ${(i % 7) * 0.08}s ease-out backwards` }} />
      ))}
      <img src={brasao.imagem} alt="" style={{ position: "relative", width: 230, height: 230, objectFit: "contain", animation: "voo-pop .6s ease-out backwards" }} />
      <div style={{ position: "relative", marginTop: 14, fontSize: 15, fontWeight: 800, color: "#ffb27f" }}>Brasão conquistado</div>
      <h2 style={{ position: "relative", margin: "4px 0 0", fontSize: 29, fontWeight: 900, lineHeight: 1.12 }}>{brasao.titulo}</h2>
      <button type="button" autoFocus onClick={fechar} style={{ ...botaoLaranja, position: "relative", maxWidth: 380, marginTop: 26 }}>
        Continuar
      </button>
    </div>
  );
}
