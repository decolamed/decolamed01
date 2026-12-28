"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { andamentoDaBusca, ESPERA_MAXIMA_S } from "@/lib/site/aula-por-busca";
import { Barra, botaoLaranja, cartaoVoo, IconeMateria, LARANJA, limpo, Traco, visualDaMateria, type Cores } from "./pecas";

// Estudos, Disciplina e a página de Questões (Decola MED 3.0).

const secao: React.CSSProperties = { margin: "8px 0 10px", fontSize: 16, fontWeight: 800 };
const laranjaTexto = (C: Cores) => (C.dark ? "#ff9a5f" : "#c04a08");
const grade = (minimo: number): React.CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(min(${minimo}px, calc(50% - 5px)), 1fr))`, gap: 10 });

export function CartaoDeAula({ C, rotulo, titulo, materia, detalhe, pct, abrir }: { C: Cores; rotulo: string; titulo: string; materia: string | null; detalhe: string; pct: number | null; abrir: () => void }) {
  return (
    <button type="button" onClick={abrir} style={{ ...limpo, ...cartaoVoo(C), width: "100%", overflow: "hidden", display: "flex", alignItems: "stretch" }}>
      <span style={{ flexShrink: 0, width: 92, minHeight: 104, background: C.headGrad, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Traco nome={materia ? visualDaMateria(materia).icone : "video"} tamanho={42} cor="#fff" peso={1.9} />
      </span>
      <span style={{ flex: 1, minWidth: 0, padding: "12px", alignSelf: "center" }}>
        <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: C.sub }}>{rotulo}</span>
        <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 15, fontWeight: 900, lineHeight: 1.2, marginTop: 2 }}>{titulo}</span>
        {pct === null ? null : (
          <span style={{ display: "flex", margin: "9px 0 0" }}>
            <Barra C={C} pct={pct} altura={7} />
          </span>
        )}
        <span style={{ display: "block", marginTop: 5, fontSize: 12, fontWeight: 700, color: C.sub }}>{detalhe}</span>
      </span>
      <span style={{ flexShrink: 0, alignSelf: "center", width: 42, height: 42, borderRadius: 42, background: LARANJA, boxShadow: "0 3px 0 #b84a0e", display: "flex", alignItems: "center", justifyContent: "center", marginRight: 14 }}>
        <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 4v16l13-8z" fill="#fff" />
        </svg>
      </span>
    </button>
  );
}

export function Atalhos({ C, itens }: { C: Cores; itens: { titulo: string; icone: string; selo?: string; abrir: () => void }[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))`, gap: 8 }}>
      {itens.map((a) => (
        <button key={a.titulo} type="button" onClick={a.abrir} style={{ ...limpo, position: "relative", minHeight: 80, borderRadius: 16, background: C.chip, color: C.txt, padding: "8px 2px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 12, fontWeight: 700, lineHeight: 1.2, textAlign: "center" }}>
          <Traco nome={a.icone} tamanho={23} cor={LARANJA} peso={2.2} />
          {a.titulo}
          {a.selo ? <span style={{ position: "absolute", top: -5, right: -2, minWidth: 22, height: 22, padding: "0 6px", borderRadius: 22, background: LARANJA, color: "#fff", fontSize: 12, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.selo}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** Botões que o admin cadastra em /admin/estudos. */
export function MaisRecursos({ C, itens }: { C: Cores; itens: { id: string; titulo: string; icone: React.ReactNode; abrir: () => void }[] }) {
  if (itens.length === 0) return null;
  return (
    <section>
      <h2 style={secao}>Mais recursos</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        {itens.map((r, i) => (
          <button key={r.id} type="button" onClick={r.abrir} style={{ ...limpo, ...cartaoVoo(C), gridColumn: i === itens.length - 1 && i % 2 === 0 ? "1 / -1" : undefined, minHeight: 68, padding: "11px 10px", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ flexShrink: 0, width: 40, height: 40, borderRadius: 14, background: i % 2 ? C.orangeSoft : C.chip, display: "flex", alignItems: "center", justifyContent: "center" }}>{r.icone}</span>
            <span style={{ minWidth: 0, fontSize: 13, fontWeight: 800, lineHeight: 1.25, overflowWrap: "break-word", hyphens: "auto" }} lang="pt-BR">
              {r.titulo}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export interface ResumoDaDisciplina {
  materia: string;
  /** Aulas concluídas de aulas; sem aulas, questões respondidas de questões. */
  feito: number;
  total: number;
  unidade: "aulas" | "questões";
}

export const pctDaDisciplina = (d: ResumoDaDisciplina) => (d.total ? Math.floor((d.feito / d.total) * 100) : 0);

export function Disciplinas({ C, itens, abrir }: { C: Cores; itens: ResumoDaDisciplina[]; abrir: (m: string) => void }) {
  if (itens.length === 0) return null;
  return (
    <section>
      <h2 style={secao}>Disciplinas</h2>
      <div style={grade(170)}>
        {itens.map((d) => (
          <button key={d.materia} type="button" onClick={() => abrir(d.materia)} style={{ ...limpo, ...cartaoVoo(C), padding: 14, display: "block" }}>
            <span style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <IconeMateria materia={d.materia} />
              <span style={{ fontSize: 13, fontWeight: 900, color: laranjaTexto(C) }}>{pctDaDisciplina(d)}%</span>
            </span>
            <span style={{ display: "block", fontSize: 15, fontWeight: 800, marginTop: 13 }}>{d.materia}</span>
            <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, margin: "1px 0 8px" }}>
              {d.feito} de {d.total} {d.unidade}
            </span>
            <Barra C={C} pct={pctDaDisciplina(d)} cor={visualDaMateria(d.materia).cor} altura={7} />
          </button>
        ))}
      </div>
    </section>
  );
}

export function Biblioteca({ C, itens }: { C: Cores; itens: { titulo: string; detalhe: string; icone: string; abrir: () => void }[] }) {
  return (
    <section>
      <h2 style={secao}>Biblioteca</h2>
      <div style={{ ...cartaoVoo(C), padding: "2px 14px" }}>
        {itens.map((b, i) => (
          <button key={b.titulo} type="button" onClick={b.abrir} style={{ ...limpo, width: "100%", minHeight: 58, display: "flex", alignItems: "center", gap: 12, borderTop: i ? "1px solid " + C.line : 0 }}>
            <span style={{ flexShrink: 0, width: 38, height: 38, borderRadius: 12, background: C.chip, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Traco nome={b.icone} tamanho={19} cor={LARANJA} peso={2.1} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25 }}>{b.titulo}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.sub }}>{b.detalhe}</span>
            </span>
            <Traco nome="direita" tamanho={15} cor={C.sub} peso={2.4} />
          </button>
        ))}
      </div>
    </section>
  );
}

// ---- Disciplina --------------------------------------------------------------
export function CapaDaDisciplina({ C, resumo }: { C: Cores; resumo: ResumoDaDisciplina }) {
  const pct = pctDaDisciplina(resumo);
  const v = visualDaMateria(resumo.materia);
  return (
    <div style={{ position: "relative", borderRadius: 20, padding: "18px 16px", overflow: "hidden", background: C.headGrad, border: "1px solid " + C.line, color: "#fff" }}>
      <span style={{ position: "absolute", right: -18, top: -14, opacity: 0.13 }}>
        <Traco nome={v.icone} tamanho={140} cor="#fff" peso={1.4} />
      </span>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 14 }}>
        <IconeMateria materia={resumo.materia} tamanho={58} />
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.1 }}>{pct}%</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#cfe6f5", marginTop: 3 }}>
            {resumo.feito} de {resumo.total} {resumo.unidade === "aulas" ? "aulas concluídas" : "questões respondidas"}
          </div>
        </div>
      </div>
      <div style={{ position: "relative", height: 10, borderRadius: 10, background: "rgba(255,255,255,.18)", marginTop: 16, overflow: "hidden" }}>
        <div style={{ width: pct + "%", height: 10, borderRadius: 10, background: "#F8935A" }} />
      </div>
    </div>
  );
}

export function ListaDeAulas({ C, aulas, mostrarTodas, verTodas }: { C: Cores; aulas: { chave: string; titulo: string; detalhe: string; feita: boolean; abrir: () => void }[]; mostrarTodas: boolean; verTodas: () => void }) {
  const vez = aulas.findIndex((a) => !a.feita);
  // Com 100 aulas a lista abre perto da aula da vez, não na primeira.
  const inicio = mostrarTodas ? 0 : Math.max(0, Math.min((vez < 0 ? 0 : vez) - 2, aulas.length - 10));
  const visiveis = mostrarTodas ? aulas : aulas.slice(inicio, inicio + 10);
  return (
    <section>
      <h2 style={secao}>Aulas</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {visiveis.map((a, i) => {
          const daVez = inicio + i === vez;
          return (
            <button key={a.chave} type="button" onClick={a.abrir} style={{ ...limpo, minHeight: 68, borderRadius: 18, padding: "10px 14px", display: "flex", alignItems: "center", gap: 12, color: C.txt, background: daVez ? C.orangeSoft : C.card, border: "1px solid " + (daVez ? LARANJA : C.line) }}>
              <span style={{ flexShrink: 0, width: 40, height: 40, borderRadius: 40, display: "flex", alignItems: "center", justifyContent: "center", background: a.feita ? "#1a8f57" : daVez ? LARANJA : C.chip }}>
                <Traco nome={a.feita ? "certo" : "agora"} tamanho={18} cor={a.feita || daVez ? "#fff" : C.sub} peso={3.2} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{a.titulo}</span>
                <span style={{ display: "block", fontSize: 12, fontWeight: 700, marginTop: 2, color: daVez ? laranjaTexto(C) : C.sub }}>{a.feita ? "Concluída" : daVez ? "Sua próxima aula" : a.detalhe}</span>
              </span>
            </button>
          );
        })}
      </div>
      {visiveis.length < aulas.length ? (
        <button type="button" onClick={verTodas} style={{ ...limpo, width: "100%", minHeight: 48, marginTop: 6, textAlign: "center", fontSize: 14, fontWeight: 800, color: laranjaTexto(C) }}>
          Ver todas as {aulas.length} aulas
        </button>
      ) : null}
    </section>
  );
}

// ---- Questões ----------------------------------------------------------------
export function ResumoDeQuestoes({ C, respondidas, acertos, abrir }: { C: Cores; respondidas: number; acertos: number; abrir: () => void }) {
  const pct = respondidas ? Math.round((acertos / respondidas) * 100) : 0;
  const volta = 2 * Math.PI * 36;
  return (
    <div style={{ ...cartaoVoo(C), padding: 16, display: "flex", alignItems: "center", gap: 16 }}>
      <svg width={86} height={86} viewBox="0 0 86 86" role="img" aria-label={pct + "% de acertos"} style={{ flexShrink: 0 }}>
        <circle cx={43} cy={43} r={36} fill="none" stroke={C.chip} strokeWidth={10} />
        {pct ? <circle cx={43} cy={43} r={36} fill="none" stroke={C.green} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${(volta * pct) / 100} ${volta}`} transform="rotate(-90 43 43)" /> : null}
        <text x={43} y={49} textAnchor="middle" fontSize={18} fontWeight={900} fill={C.txt}>
          {pct}%
        </text>
      </svg>
      <div>
        <div style={{ fontSize: 15, fontWeight: 800, lineHeight: 1.25 }}>
          {respondidas} {respondidas === 1 ? "questão respondida" : "questões respondidas"}
        </div>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.sub, marginTop: 3 }}>
          {acertos} {acertos === 1 ? "acerto" : "acertos"}, {respondidas - acertos} {respondidas - acertos === 1 ? "erro" : "erros"}
        </div>
        <button type="button" onClick={abrir} style={{ ...limpo, minHeight: 36, fontSize: 13, fontWeight: 800, color: laranjaTexto(C) }}>
          Ver relatório completo →
        </button>
      </div>
    </div>
  );
}

export function ContinuarQuestoes({ C, materia, novas, continuar }: { C: Cores; materia: string | null; novas: number; continuar: () => void }) {
  return (
    <div style={{ position: "relative", borderRadius: 20, padding: 16, overflow: "hidden", background: C.headGrad, border: "1px solid " + C.line, color: "#fff" }}>
      <img src="/assets/voo/copiloto-comemorando.webp" alt="" style={{ position: "absolute", right: 8, top: 8, height: 88 }} />
      <div style={{ paddingRight: 92 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#b9d3e6" }}>{materia ? "Continue de onde parou" : "Pronto para começar?"}</div>
        <div style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.2, marginTop: 2 }}>{materia ?? "Suas primeiras questões"}</div>
        <div style={{ fontSize: 13, fontWeight: 600, margin: "4px 0 18px" }}>{novas ? `${novas} ${novas === 1 ? "questão nova" : "questões novas"} para você` : "Você já respondeu todas. Hora de revisar!"}</div>
      </div>
      <button type="button" onClick={continuar} style={{ ...limpo, position: "relative", width: "100%", minHeight: 50, borderRadius: 16, background: LARANJA, boxShadow: "0 4px 0 #b84a0e", color: "#fff", textAlign: "center", fontSize: 15, fontWeight: 800 }}>
        {materia ? "Continuar →" : "Começar →"}
      </button>
    </div>
  );
}

export function QuestoesPorDisciplina({ C, itens, abrir }: { C: Cores; itens: { materia: string; total: number; respondidas: number; precisao: number | null }[]; abrir: (m: string) => void }) {
  return (
    <section>
      <h2 style={secao}>Por disciplina</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {itens.map((d) => (
          <button key={d.materia} type="button" onClick={() => abrir(d.materia)} style={{ ...limpo, ...cartaoVoo(C), padding: "12px 14px 14px", display: "flex", alignItems: "center", gap: 13 }}>
            <IconeMateria materia={d.materia} tamanho={48} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 900 }}>{d.materia}</span>
                <span style={{ fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" }}>{d.precisao === null ? "" : d.precisao + "% de acertos"}</span>
              </span>
              <span style={{ display: "flex", margin: "7px 0 5px" }}>
                <Barra C={C} pct={(d.respondidas / d.total) * 100} cor={visualDaMateria(d.materia).cor} altura={9} />
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: C.sub }}>
                {d.respondidas} de {d.total} questões respondidas
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

// ---- Busca -------------------------------------------------------------------
/** A espera com começo, meio e fim: etapa, barra que anda e segundos contados. */
function EsperaDaBusca({ C, inicio }: { C: Cores; inicio: number }) {
  const passou = () => Math.max(0, Math.floor((Date.now() - inicio) / 1000));
  const [segundos, setSegundos] = useState(passou);
  useEffect(() => {
    const relogio = setInterval(() => setSegundos(passou()), 500);
    return () => clearInterval(relogio);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `passou` só depende de `inicio`
  }, [inicio]);
  const { pct, etapa } = andamentoDaBusca(segundos);
  return (
    <>
      <p role="status" style={{ margin: "6px auto 0", maxWidth: 300, minHeight: 41, fontSize: 14, fontWeight: 600, lineHeight: 1.45, color: C.sub }}>{etapa}</p>
      <div role="progressbar" aria-label="Procurando a aula" style={{ height: 12, marginTop: 10, borderRadius: 12, background: C.chip, overflow: "hidden" }}>
        <div className="barra-da-espera" style={{ width: pct + "%", height: "100%", borderRadius: 12, backgroundColor: LARANJA, transition: "width .6s linear" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 9, fontSize: 13, fontWeight: 600, color: C.sub, fontVariantNumeric: "tabular-nums" }}>
        <span style={{ fontWeight: 900, color: C.txt }}>{Math.min(segundos, ESPERA_MAXIMA_S)} s</span>
        <span>no máximo {ESPERA_MAXIMA_S} s</span>
      </div>
    </>
  );
}

export function PedirAula({ C, termo, procurando, inicio, erro, pedir }: { C: Cores; termo: string; procurando: boolean; inicio: number; erro: string | null; pedir: () => void }) {
  return (
    <div style={{ ...cartaoVoo(C), padding: "18px 18px 20px", textAlign: "center" }}>
      <img src={procurando ? "/assets/voo/copiloto-laptop.webp" : "/assets/voo/copiloto-ideia.webp"} alt="" style={{ height: 112, margin: "0 auto", display: "block", animation: procurando ? "voo-boia 1.6s ease-in-out infinite" : undefined }} />
      <div role={procurando ? undefined : "status"}>
        <h2 style={{ margin: "12px 0 0", fontSize: 17, fontWeight: 900, lineHeight: 1.25, overflowWrap: "anywhere" }}>{procurando ? "Procurando uma boa aula…" : erro ? "Não deu dessa vez" : `Ainda não temos aula sobre “${termo}”`}</h2>
        {procurando ? <EsperaDaBusca C={C} inicio={inicio} /> : <p style={{ margin: "6px auto 0", maxWidth: 300, fontSize: 14, fontWeight: 600, lineHeight: 1.45, color: C.sub }}>{erro ?? "O Copiloto procura uma e deixa pronta aqui para você."}</p>}
      </div>
      {procurando ? null : (
        <button type="button" onClick={pedir} style={{ ...botaoLaranja, marginTop: 16 }}>
          {erro ? "Tentar de novo" : "Procurar aula"}
        </button>
      )}
    </div>
  );
}

export function AulaEncontrada({ C, titulo, materia, detalhe, abrir }: { C: Cores; titulo: string; materia: string; detalhe: string; abrir: () => void }) {
  return (
    <section>
      <h2 role="status" style={{ ...secao, marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 24, height: 24, borderRadius: 24, background: "#1fa565", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Traco nome="certo" tamanho={13} cor="#fff" peso={3.6} />
        </span>
        Encontrei uma aula
      </h2>
      <CartaoDeAula C={C} rotulo={materia} titulo={titulo} materia={materia} pct={null} detalhe={detalhe} abrir={abrir} />
      <p style={{ margin: "10px 2px 0", fontSize: 13, fontWeight: 600, lineHeight: 1.45, color: C.sub }}>Ela já está guardada nas aulas de {materia}.</p>
    </section>
  );
}

export function ListaDeResultados({ C, itens }: { C: Cores; itens: { chave: string; icone: string; titulo: string; detalhe: string; abrir: () => void }[] }) {
  return (
    <div style={{ ...cartaoVoo(C), padding: "4px 14px" }}>
      {itens.map((r) => (
        <button key={r.chave} type="button" onClick={r.abrir} style={{ ...limpo, width: "100%", minHeight: 58, padding: "7px 0", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ flexShrink: 0, width: 38, height: 38, borderRadius: 13, background: C.chip, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Traco nome={r.icone} tamanho={17} cor={C.sub} peso={2.3} />
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>{r.titulo}</span>
            <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, marginTop: 2 }}>{r.detalhe}</span>
          </span>
          <Traco nome="direita" tamanho={15} cor={C.sub} peso={2.4} />
        </button>
      ))}
    </div>
  );
}
