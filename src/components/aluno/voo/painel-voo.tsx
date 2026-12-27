"use client";

import { useState } from "react";
import type React from "react";
import { altitude, assuntosCriticos, NIVEIS, ordenarPorFoco, ordenarPorNota, type DesempenhoDaMateria } from "@/lib/site/desempenho-voo";
import { AVIAO, Barra, botaoLaranja, cartaoVoo, IconeMateria, LARANJA, limpo, Pilulas, Traco, type Cores } from "./pecas";

// Painel de Bordo (Decola MED 3.0). Só desenha: todos os números chegam
// prontos de decola-app.tsx, calculados do histórico real do aluno.

const titulo: React.CSSProperties = { margin: 0, fontSize: 16, fontWeight: 900 };
const milhar = (n: number) => n.toLocaleString("pt-BR");

/** Domínio, atenção ou turbulência — os mesmos nomes da legenda. */
export function corDaNota(C: Cores, pct: number) {
  if (pct >= 70) return { texto: C.dark ? C.green : "#12794a", barra: C.green };
  if (pct >= 50) return { texto: C.dark ? C.yellow : "#8a5d00", barra: C.yellow };
  return { texto: C.dark ? "#ff8a80" : "#c23a2e", barra: C.red };
}

// ---- Altitude ----------------------------------------------------------------
// A curva nunca desce: quanto mais XP, mais alto o avião.
const px = (t: number) => 30 + 288 * t;
const py = (t: number) => 186 - 132 * Math.pow(t, 1.35);
const trecho = (a: number, b: number) =>
  Array.from({ length: 41 }, (_, i) => {
    const t = a + ((b - a) * i) / 40;
    return `${i ? "L" : "M"}${px(t).toFixed(1)} ${py(t).toFixed(1)}`;
  }).join("");

export function CartaoAltitude({ C, xp, iniciais, nome, plano }: { C: Cores; xp: number; iniciais: string; nome: string; plano: string }) {
  const a = altitude(xp);
  const t = a.posicao;
  const giro = 90 - (Math.atan((132 * 1.35 * Math.pow(t, 0.35)) / 288) * 180) / Math.PI;
  return (
    <div style={{ borderRadius: 20, background: C.headGrad, border: "1px solid " + C.line, color: "#fff", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px 0" }}>
        <span aria-hidden="true" style={{ flexShrink: 0, width: 44, height: 44, borderRadius: 44, background: "#F8935A", border: "2px solid rgba(255,255,255,.75)", color: "#01395E", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 900 }}>
          {iniciais}
        </span>
        <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 900, lineHeight: 1.2, overflowWrap: "anywhere" }}>{nome}</span>
        <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 800, background: "rgba(255,255,255,.16)", padding: "5px 11px", borderRadius: 20 }}>{plano}</span>
      </div>
      <div style={{ position: "relative", height: 236 }}>
        <svg width="100%" height="236" viewBox="0 0 354 236" preserveAspectRatio="xMidYMax meet" role="img" aria-label={`Nível ${a.nivel} de ${NIVEIS.length}: ${a.nome}`} style={{ position: "absolute", inset: 0 }}>
          <path d={trecho(0, t) + `V186H30Z`} fill={LARANJA} opacity={0.16} />
          <path d="M20 186H334" stroke="rgba(255,255,255,.2)" strokeWidth={2} />
          <path d={trecho(t, 1)} fill="none" stroke="rgba(255,255,255,.38)" strokeWidth={3} strokeDasharray="1 8" strokeLinecap="round" />
          <path d={trecho(0, t)} fill="none" stroke={LARANJA} strokeWidth={5} strokeLinecap="round" />
          {NIVEIS.map((n, i) => {
            const x = i / (NIVEIS.length - 1);
            return <circle key={n.nome} cx={px(x)} cy={py(x)} r={7} fill={x <= t ? LARANJA : "#0d4a79"} stroke="#fff" strokeWidth={2.5} />;
          })}
          <image href={AVIAO} x={-21} y={-21} width={42} height={42} transform={`translate(${px(t).toFixed(1)} ${py(t).toFixed(1)}) rotate(${giro.toFixed(0)})`} />
        </svg>
        <div style={{ position: "absolute", left: 16, top: 12, maxWidth: 190 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#b9d3e6" }}>
            Nível {a.nivel} de {NIVEIS.length}
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, lineHeight: 1.2 }}>{a.nome}</div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#ffb27f", marginTop: 2 }}>{milhar(xp)} XP</div>
        </div>
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 14, fontSize: 13, fontWeight: 700 }}>{a.proximo ? `Faltam ${milhar(a.faltam)} XP para ${a.proximo}` : "Você chegou ao topo. Agora é manter!"}</div>
      </div>
    </div>
  );
}

// ---- Números -----------------------------------------------------------------
export interface Metrica {
  valor: string;
  titulo: string;
  detalhe: string;
  icone: string;
  cor: string;
  fundo: string;
  abrir?: () => void;
}

export function GradeDeMetricas({ C, metricas }: { C: Cores; metricas: Metrica[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
      {metricas.map((m) => {
        const dentro = (
          <>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 12, background: m.fundo, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Traco nome={m.icone} tamanho={19} cor={m.cor} peso={2.3} />
              </span>
              <span style={{ fontSize: 21, fontWeight: 900, lineHeight: 1.1, whiteSpace: "nowrap" }}>{m.valor}</span>
            </span>
            <span style={{ display: "block", fontSize: 13, fontWeight: 700, marginTop: 8, lineHeight: 1.25 }}>{m.titulo}</span>
            <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, lineHeight: 1.3, marginTop: 1 }}>{m.detalhe}</span>
          </>
        );
        const estilo: React.CSSProperties = { ...cartaoVoo(C), padding: 13, minWidth: 0 };
        return m.abrir ? (
          <button key={m.titulo} type="button" onClick={m.abrir} style={{ ...limpo, ...estilo, display: "flex", flexDirection: "column", justifyContent: "flex-start" }}>
            {dentro}
          </button>
        ) : (
          <div key={m.titulo} style={estilo}>
            {dentro}
          </div>
        );
      })}
    </div>
  );
}

// ---- Precisão da semana ------------------------------------------------------
export function PrecisaoDaSemana({ C, dias }: { C: Cores; dias: { label: string; pct: number | null }[] }) {
  const com = dias.filter((d): d is { label: string; pct: number } => d.pct !== null);
  const ganho = com.length > 1 ? com[com.length - 1].pct - com[0].pct : 0;
  return (
    <div style={{ ...cartaoVoo(C), padding: 16 }}>
      <h2 style={titulo}>{ganho > 0 ? `Sua precisão subiu ${ganho} ${ganho === 1 ? "ponto" : "pontos"} na semana` : "Sua precisão na semana"}</h2>
      {com.length === 0 ? (
        <p style={{ margin: "10px 0 4px", fontSize: 14, fontWeight: 600, color: C.sub, lineHeight: 1.45 }}>Você ainda não respondeu questões nos últimos 7 dias. Responda algumas e veja sua evolução aqui.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8, height: 150, marginTop: 12 }}>
          {dias.map((d, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: d.pct === null ? C.sub : C.txt }}>{d.pct === null ? "–" : d.pct + "%"}</span>
              <span style={{ width: "100%", height: d.pct === null ? 5 : Math.max(5, d.pct), borderRadius: 9, background: d.pct === null ? C.chip : i === 6 ? LARANJA : "#2f88bf" }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: i === 6 ? C.orange : C.sub }}>{d.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Por matéria -------------------------------------------------------------
export function DesempenhoPorMateria({ C, materias, treinar }: { C: Cores; materias: DesempenhoDaMateria[]; treinar: (m: string) => void }) {
  const [ordem, setOrdem] = useState<"foco" | "nota">("foco");
  const [aberta, setAberta] = useState<string | null>(null);
  const [todos, setTodos] = useState(false);
  const lista = ordem === "foco" ? ordenarPorFoco(materias) : ordenarPorNota(materias);
  return (
    <div style={{ ...cartaoVoo(C), padding: 16 }}>
      <h2 style={titulo}>Desempenho por matéria</h2>
      <p style={{ margin: "3px 0 12px", fontSize: 12, fontWeight: 600, color: C.sub, lineHeight: 1.4 }}>Toque em uma matéria para ver os assuntos.</p>
      <Pilulas
        C={C}
        opcoes={[
          ["foco", "Onde focar"],
          ["nota", "Maiores notas"]
        ]}
        valor={ordem}
        escolher={setOrdem}
      />
      <div style={{ marginTop: 6 }}>
        {lista.map((m, i) => {
          const cor = m.precisao === null ? null : corDaNota(C, m.precisao);
          const abertaAqui = aberta === m.materia;
          return (
            <div key={m.materia} style={{ borderTop: i ? "1px solid " + C.line : "none" }}>
              <button
                type="button"
                aria-expanded={abertaAqui}
                onClick={() => {
                  setAberta(abertaAqui ? null : m.materia);
                  setTodos(false);
                }}
                style={{ ...limpo, width: "100%", minHeight: 62, display: "flex", alignItems: "center", gap: 11 }}
              >
                <IconeMateria materia={m.materia} tamanho={36} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>{m.materia}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: C.sub, background: C.chip, padding: "1px 7px", borderRadius: 8, whiteSpace: "nowrap" }}>peso {String(m.peso).replace(".", ",")}</span>
                    <span style={{ flex: 1, textAlign: "right", fontSize: 14, fontWeight: 900, color: cor?.texto ?? C.sub }}>{m.precisao === null ? "–" : m.precisao + "%"}</span>
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 6 }}>
                    <Barra C={C} pct={m.precisao ?? 0} cor={cor?.barra} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: C.sub, whiteSpace: "nowrap" }}>{m.total ? `${m.acertos}/${m.total}` : "sem respostas"}</span>
                  </span>
                </span>
                <Traco nome={abertaAqui ? "acima" : "abaixo"} tamanho={15} cor={C.sub} />
              </button>
              {abertaAqui ? (
                <div style={{ margin: "0 0 12px 47px", padding: "8px 12px", borderRadius: 14, background: C.chip }}>
                  {m.assuntos.length === 0 ? <p style={{ margin: "4px 0", fontSize: 13, fontWeight: 600, color: C.sub, lineHeight: 1.4 }}>{m.total ? "As questões que você respondeu ainda não têm assunto marcado." : "Responda questões dessa matéria para ver seus assuntos aqui."}</p> : null}
                  {(todos ? m.assuntos : m.assuntos.slice(0, 5)).map((a) => (
                    <div key={a.assunto} style={{ display: "flex", justifyContent: "space-between", gap: 10, minHeight: 30, padding: "3px 0", alignItems: "center", fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>
                      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{a.assunto}</span>
                      <span style={{ flexShrink: 0, fontWeight: 800, color: corDaNota(C, a.precisao).texto }}>
                        {a.acertos} de {a.total}
                      </span>
                    </div>
                  ))}
                  {!todos && m.assuntos.length > 5 ? (
                    <button type="button" onClick={() => setTodos(true)} style={{ ...limpo, minHeight: 38, fontSize: 13, fontWeight: 800, color: C.sub, display: "block" }}>
                      Ver todos os {m.assuntos.length} assuntos
                    </button>
                  ) : null}
                  <button type="button" onClick={() => treinar(m.materia)} style={{ ...limpo, minHeight: 40, fontSize: 13, fontWeight: 800, color: C.dark ? "#ff9a5f" : "#c04a08" }}>
                    Treinar {m.materia} →
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", paddingTop: 12, borderTop: "1px solid " + C.line, fontSize: 12, fontWeight: 700, color: C.sub }}>
        {[
          [C.green, "Domínio, 70% ou mais"],
          [C.yellow, "Atenção, 50 a 69%"],
          [C.red, "Turbulência, até 49%"]
        ].map(([c, t]) => (
          <span key={t} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 9, height: 9, borderRadius: 9, background: c }} />
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---- Rota de maior ganho -----------------------------------------------------
export function RotaDeMaiorGanho({ C, materias, treinar }: { C: Cores; materias: DesempenhoDaMateria[]; treinar: (m: string) => void }) {
  const lista = ordenarPorFoco(materias)
    .filter((m) => m.precisao !== null && m.precisao < 100)
    .slice(0, 4);
  if (lista.length === 0) return null;
  return (
    <div style={{ ...cartaoVoo(C), padding: 16, border: "2px solid " + LARANJA }}>
      <h2 style={titulo}>Rota de maior ganho</h2>
      <p style={{ margin: "3px 0 6px", fontSize: 12, fontWeight: 600, color: C.sub, lineHeight: 1.4 }}>Onde estudar rende mais nota, pelo peso da matéria e pelos seus erros.</p>
      {lista.map((m, i) => (
        <div key={m.materia} style={{ minHeight: 56, display: "flex", alignItems: "center", gap: 11, borderTop: i ? "1px solid " + C.line : "none" }}>
          <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 9, background: i ? C.chip : LARANJA, color: i ? C.sub : "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 900 }}>{i + 1}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25 }}>{m.materia}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.sub }}>
              peso {String(m.peso).replace(".", ",")}, {100 - (m.precisao ?? 0)}% a melhorar
            </span>
          </span>
          <span style={{ fontSize: 13, fontWeight: 900, whiteSpace: "nowrap", color: i ? C.sub : C.dark ? "#ff9a5f" : "#c04a08" }}>+{(((100 - (m.precisao ?? 0)) * m.peso) / 10).toFixed(1).replace(".", ",")} pts/h</span>
        </div>
      ))}
      <button type="button" onClick={() => treinar(lista[0].materia)} style={{ ...botaoLaranja, marginTop: 8 }}>
        Treinar {lista[0].materia}
      </button>
    </div>
  );
}

function VerMais({ C, aberto, quantos, alternar }: { C: Cores; aberto: boolean; quantos: number; alternar: () => void }) {
  return (
    <button type="button" aria-expanded={aberto} onClick={alternar} style={{ ...limpo, width: "100%", minHeight: 44, marginTop: 4, textAlign: "center", fontSize: 13, fontWeight: 800, color: C.sub }}>
      {aberto ? "Ver menos" : `Ver mais ${quantos}`}
    </button>
  );
}

export function AssuntosCriticos({ C, materias }: { C: Cores; materias: DesempenhoDaMateria[] }) {
  const [todos, setTodos] = useState(false);
  const lista = assuntosCriticos(materias);
  if (lista.length === 0) return null;
  return (
    <div style={{ ...cartaoVoo(C), padding: 16 }}>
      <h2 style={titulo}>Assuntos mais críticos</h2>
      <p style={{ margin: "3px 0 10px", fontSize: 12, fontWeight: 600, color: C.sub, lineHeight: 1.4 }}>Onde você tem mais espaço para crescer.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {(todos ? lista : lista.slice(0, 5)).map((a) => (
          <div key={a.materia + a.assunto} style={{ minHeight: 52, borderRadius: 14, background: C.chip, padding: "7px 12px", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{a.assunto}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.sub }}>
                {a.materia}, {a.acertos} de {a.total} {a.total === 1 ? "certa" : "certas"}
              </span>
            </span>
            <span style={{ fontSize: 13, fontWeight: 900, color: corDaNota(C, a.precisao).texto }}>{a.precisao}%</span>
          </div>
        ))}
      </div>
      {lista.length > 5 ? <VerMais C={C} aberto={todos} quantos={lista.length - 5} alternar={() => setTodos(!todos)} /> : null}
    </div>
  );
}

export function SimuladosDoPainel({ C, media, historico, abrir }: { C: Cores; media: number | null; historico: { id: string; t: string; d: string; v: number }[]; abrir: () => void }) {
  const [todos, setTodos] = useState(false);
  return (
    <div style={{ ...cartaoVoo(C), padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div>
          <h2 style={titulo}>Simulados</h2>
          <p style={{ margin: "3px 0 0", fontSize: 12, fontWeight: 600, color: C.sub, lineHeight: 1.4 }}>{media === null ? "Você ainda não concluiu nenhum." : "Média de todos os que você fez"}</p>
        </div>
        {media === null ? null : <span style={{ fontSize: 26, fontWeight: 900, lineHeight: 1, color: corDaNota(C, media).texto }}>{media}%</span>}
      </div>
      {(todos ? historico : historico.slice(0, 3)).map((s, i) => (
        <div key={s.id} style={{ minHeight: 54, marginTop: i ? 0 : 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, borderTop: "1px solid " + C.line }}>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{s.t}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.sub }}>{s.d}</span>
          </span>
          <span style={{ fontSize: 17, fontWeight: 900 }}>{s.v}%</span>
        </div>
      ))}
      {historico.length > 3 ? <VerMais C={C} aberto={todos} quantos={historico.length - 3} alternar={() => setTodos(!todos)} /> : null}
      <button type="button" onClick={abrir} style={{ ...limpo, minHeight: 42, marginTop: 4, fontSize: 13, fontWeight: 800, color: C.dark ? "#ff9a5f" : "#c04a08" }}>
        {media === null ? "Fazer um simulado →" : "Ver simulados →"}
      </button>
    </div>
  );
}
