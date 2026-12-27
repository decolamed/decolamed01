"use client";

import { useState } from "react";
import type React from "react";
import { duracaoCurta, siglaDaMateria, type DiaDoVoo } from "@/lib/trilha/calendario-voo";
import { tituloDaAula } from "@/lib/trilha/titulo-da-aula";
import { dataBR, diffDias, nomeDoDiaDaSemana } from "@/lib/site/data";
import { AVIAO, Brilho, botaoLaranja, Estrela, IconeMateria, LARANJA, limpo, NOITE, OURO, Raios, Traco, type Cores } from "./pecas";

/** Uma linha da sequência do dia, no formato que decola-app.tsx já produzia. */
export interface PassoDoVoo {
  id: string;
  t: string;
  d: string;
  tipo?: string;
  materia?: string | null;
  /** Só quando a duração é conhecida de verdade. */
  min?: number | null;
  ia: boolean;
  extra?: boolean;
  done: boolean;
  act: () => void;
  toggle: (() => void) | null;
}

const PASSOS_VISIVEIS = 5;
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
 *
 * O desenho todo escala com o cartão (viewBox). Com largura fixa em pixels,
 * quatro matérias passavam da borda nos celulares de 360 px e a última parada
 * aparecia cortada.
 */
function RotaDoDia({ materias, nome, fracao, pousou }: { materias: string[]; nome: string | null; fracao: number; pousou: boolean }) {
  // Dias agrupados podem reunir muitas matérias; a passagem mostra até quatro
  // paradas e resume o resto, senão as siglas se atropelam no celular.
  const paradas = materias.length > 4 ? [...materias.slice(0, 3), "mais " + (materias.length - 3)] : materias;
  const sigla = (m: string) => (materias.length > 4 && m.startsWith("mais ") ? "+" + m.slice(5) : siglaDaMateria(m));
  const n = paradas.length;
  const largura = n === 1 ? 214 : n === 2 ? 136 : 318;
  // Com três ou mais paradas, cada ponto fica no centro da coluna do nome.
  const margem = n > 2 ? largura / n / 2 : 6;
  const vao = largura - 2 * margem;
  const em = (u: number) => ({ x: margem + vao * u, y: (1 - u) * (1 - u) * 36 - 4 * u * (1 - u) + u * u * 36 });
  const folga = 20 / vao;
  const u = pousou ? 1 : folga + (1 - 2.4 * folga) * fracao;
  const p = em(u);
  const angulo = pousou ? 90 : Math.atan2(76 * (2 * u - 1), vao) * 57.3 + 90;
  const arco = `M${margem} 36Q${largura / 2} -2 ${largura - margem} 36`;
  const legenda = pousou ? "#d9f7e7" : "#b9d3e6";
  const pontos = n < 2 ? [0, 1] : paradas.map((_, i) => i / (n - 1));

  const ponta = (m: string, lado: "left" | "right") => (
    <div style={{ flexShrink: 0, minWidth: 62, textAlign: lado }}>
      <div style={{ fontSize: nome ? 24 : 31, fontWeight: 900, lineHeight: 1, whiteSpace: "nowrap" }}>{nome ?? sigla(m)}</div>
      {nome ? null : <div style={{ fontSize: 12, fontWeight: 600, color: legenda, marginTop: 4 }}>{m}</div>}
    </div>
  );

  return (
    <div style={{ marginTop: 8, maxWidth: 340, marginLeft: "auto", marginRight: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: n < 3 ? 6 : 0 }}>
        {n < 3 ? ponta(paradas[0], "left") : null}
        <svg viewBox={`0 0 ${largura} 46`} aria-hidden="true" style={{ flex: "1 1 0", minWidth: 0, width: "100%", maxWidth: n > 2 ? undefined : largura, overflow: "visible" }}>
          <path d={arco} fill="none" stroke="#7fa9c8" strokeWidth={2.4} strokeDasharray="1 7" strokeLinecap="round" style={{ opacity: pousou ? 0 : 1 }} />
          <path d={arco} pathLength={100} fill="none" stroke={pousou ? PONTO_FEITO : LARANJA} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${Math.round(u * 100)} 200`} style={{ transition: "stroke-dasharray .8s, stroke .7s" }} />
          {pontos.map((t) => (
            <circle key={t} cx={em(t).x} cy={em(t).y} r={4.5} fill={pousou ? PONTO_FEITO : t <= u ? LARANJA : "#7fa9c8"} style={{ transition: "fill .5s" }} />
          ))}
          {pousou ? <circle cx={em(1).x} cy={36} r={18} fill="#fff" style={{ transformBox: "fill-box", transformOrigin: "center", animation: "voo-pop .5s .35s ease-out backwards" }} /> : null}
          <image href={AVIAO} x={-16} y={-16} width={32} height={32} style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${angulo.toFixed(0)}deg) scale(${pousou ? 0.84 : 1})`, transition: "transform .8s" }} />
        </svg>
        {n === 2 ? ponta(paradas[1], "right") : null}
      </div>
      {n > 2 ? (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, marginTop: 12, textAlign: "center" }}>
          {paradas.map((m) => (
            <div key={m}>
              <div style={{ fontSize: n > 3 ? 22 : 28, fontWeight: 900, lineHeight: 1 }}>{sigla(m)}</div>
              <div style={{ fontSize: n > 3 ? 11 : 12, letterSpacing: n > 3 ? "-.2px" : undefined, fontWeight: 600, color: legenda, marginTop: 4, whiteSpace: "nowrap" }}>{m}</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const TIPOS: Record<string, [string, string]> = {
  aula: ["agora", "Aula"],
  pdf: ["prova", "PDF"],
  link: ["elo", "Link"],
  questoes: ["alvo", "Questões"],
  flashcards: ["cartas", "Flashcards"],
  simulado: ["prova", "Simulado"],
  atividade: ["lapis", "Atividade"],
  leitura: ["livro", "Leitura"],
  redacao: ["pena", "Redação"],
  revisao: ["revisao", "Revisão"],
  pagina: ["direita", "Página"],
  livre: ["sol", "Livre"]
};

/** Passos seguidos da mesma matéria ficam juntos; o reforço do Copiloto, à parte. */
function agrupar(passos: PassoDoVoo[]) {
  const grupos: { chave: string; nome: string; copiloto: boolean; passos: PassoDoVoo[] }[] = [];
  passos.forEach((p) => {
    const nome = p.ia ? "Reforço do Copiloto" : p.materia?.trim() || "Outros passos";
    const ultimo = grupos[grupos.length - 1];
    if (ultimo?.nome === nome) ultimo.passos.push(p);
    else grupos.push({ chave: p.id, nome, copiloto: p.ia, passos: [p] });
  });
  return grupos;
}

function Passo({ C, p, vez }: { C: Cores; p: PassoDoVoo; vez: boolean }) {
  const [icone, rotulo] = TIPOS[p.tipo ?? ""] ?? ["livro", ""];
  const titulo = p.tipo === "aula" ? tituloDaAula(p.t).titulo : p.t;
  const detalhe = p.ia && !p.min ? p.d : [rotulo, p.min ? duracaoCurta(p.min) : null, p.extra ? "extra" : null].filter(Boolean).join(" · ");
  return (
    <div style={{ display: "flex", alignItems: "center", margin: "0 -8px", borderRadius: 16, background: vez ? C.orangeSoft : "transparent" }}>
      <button type="button" onClick={p.act} style={{ ...limpo, flex: 1, minWidth: 0, minHeight: 58, padding: "8px 0 8px 8px", display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ flexShrink: 0, width: 38, height: 38, borderRadius: 13, display: "flex", alignItems: "center", justifyContent: "center", background: vez ? LARANJA : C.chip }}>
          <Traco nome={icone} tamanho={17} cor={vez ? "#fff" : C.sub} peso={2.3} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 14, fontWeight: 700, lineHeight: 1.3, color: p.done ? C.sub : C.txt }}>{titulo}</span>
          {detalhe ? <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, marginTop: 2 }}>{detalhe}</span> : null}
        </span>
      </button>
      <button
        type="button"
        onClick={() => p.toggle?.()}
        disabled={!p.toggle}
        aria-label={(p.done ? "Desmarcar: " : "Marcar como concluído: ") + titulo}
        aria-pressed={p.done}
        style={{ ...limpo, cursor: p.toggle ? "pointer" : "default", width: 48, height: 48, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <span style={{ width: 26, height: 26, borderRadius: 26, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", background: p.done ? "#1fa565" : "transparent", border: p.done ? 0 : "2px solid " + (vez ? LARANJA : C.dark ? "rgba(191,221,242,.32)" : "#b7c8d6") }}>
          {p.done ? <Traco nome="certo" tamanho={14} cor="#fff" peso={3.6} /> : null}
        </span>
      </button>
    </div>
  );
}

/** Texto do botão que abre o próximo passo. */
export const rotuloDeComecar = (passos: PassoDoVoo[]) => (passos.some((p) => p.done) ? "Continuar missão" : "Começar missão");

export function ListaDePassos({ C, passos, atual }: { C: Cores; passos: PassoDoVoo[]; atual: boolean }) {
  const [todos, setTodos] = useState(false);
  const proximo = passos.findIndex((p) => !p.done);
  // Há dias com 15, 20 tarefas. Recolhida, a lista mostra a janela que começa
  // logo antes da próxima pendente — e não os primeiros itens, já riscados.
  const longa = passos.length > PASSOS_VISIVEIS + 1;
  const inicio = !longa || todos ? 0 : Math.min(Math.max(0, proximo - 1), passos.length - PASSOS_VISIVEIS);
  const visiveis = !longa || todos ? passos : passos.slice(inicio, inicio + PASSOS_VISIVEIS);
  const grupos = agrupar(visiveis);
  // Com uma matéria só, o nome dela não separa nada: fica apenas o título do
  // reforço do Copiloto, quando houver.
  const variasMaterias = new Set(agrupar(passos).filter((g) => !g.copiloto).map((g) => g.nome)).size > 1;
  return (
    <div style={{ borderTop: "1px solid " + C.line, paddingTop: 6 }}>
      {grupos.map((g, k) => (
        <div key={g.chave} style={{ marginTop: k ? 10 : 0 }}>
          {g.copiloto || variasMaterias ? (
            <div style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 36 }}>
              {g.copiloto ? (
                <span style={{ width: 26, height: 26, borderRadius: 9, background: LARANJA, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Estrela tamanho={15} cor="#fff" />
                </span>
              ) : (
                <IconeMateria materia={g.nome} tamanho={26} />
              )}
              <span style={{ fontSize: 13, fontWeight: 800 }}>{g.nome}</span>
            </div>
          ) : null}
          {g.passos.map((p) => (
            <Passo key={p.id} C={C} p={p} vez={atual && passos[proximo]?.id === p.id} />
          ))}
        </div>
      ))}
      {longa ? (
        <button type="button" onClick={() => setTodos(!todos)} aria-expanded={todos} style={{ ...limpo, width: "100%", minHeight: 46, marginTop: 4, textAlign: "center", fontSize: 13, fontWeight: 800, color: C.orange }}>
          {todos ? "Mostrar menos" : `Ver todos os ${passos.length} passos`}
        </button>
      ) : null}
    </div>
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
  // No cronograma padrão, uma sigla sozinha diria que o dia é só daquela
  // matéria: entra o nome da missão no lugar dela.
  const semMateria = dia.data === null && dia.materias.length === 1 && dia.titulo === "Missão " + dia.numero;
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
            <RotaDoDia materias={dia.materias} nome={semMateria ? dia.titulo : null} fracao={dia.total ? dia.feitos / dia.total : 0} pousou={fim} />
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
        {dia.total ? <Metas C={C} itens={[["Passos", String(dia.total)], ["Tempo", duracaoCurta(dia.minutos)], ...(semMateria ? [] : [["Matérias", String(dia.materias.length || "–")] as [string, string]])]} /> : null}
        {dia.tipo === "descanso" ? (
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>Nada de conteúdo novo hoje. Durma bem, separe documento e caneta e confira o local da prova.</p>
        ) : passos.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>Dia livre. Aproveite para revisar o que quiser.</p>
        ) : (
          <ListaDePassos key={dia.numero} C={C} passos={passos} atual={atual} />
        )}
        {atual && proximo >= 0 ? (
          <button type="button" onClick={passos[proximo].act} style={{ ...botaoLaranja, marginTop: 12 }}>
            {rotuloDeComecar(passos)}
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
