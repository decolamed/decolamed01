"use client";

import { useMemo, useRef, useState } from "react";
import type React from "react";
import { listar, diasDeMissao, paginasDaSemana, paginasDoMes, rotaTemDatas, type CelulaDoCalendario, type DiaDoVoo, type PaginaDoCalendario } from "@/lib/trilha/calendario-voo";
import { dataBR, diaDaSemana } from "@/lib/site/data";
import { CartaoDaProva, CartaoDiaLivre, CartaoDoDia, dataPorExtenso, type PassoDoVoo } from "./cartao-do-dia";
import { Brilho, Estrela, LARANJA, limpo, NOITE, OURO, Traco, VERDE, type Cores } from "./pecas";

// ============================================================================
// CRONOGRAMA (Decola MED 3.0)
//
// Calendário por semana ou por mês e, embaixo, o cartão do dia escolhido. O
// calendário só organiza: abrir e marcar os passos continua sendo feito pelas
// funções de decola-app.tsx, recebidas prontas em `passosDoDia`.
// ============================================================================

type Escolha = { tipo: "dia"; numero: number } | { tipo: "livre"; data: string } | { tipo: "prova" };

export interface CronogramaVooProps {
  C: Cores;
  /** Cor do fundo da página, para o picote do cartão parecer recortado. */
  fundo: string;
  dias: DiaDoVoo[];
  /** Dia em que o aluno está; null quando não dá para saber. */
  diaAtual: number | null;
  prova: string | null;
  tituloProva: string;
  hoje: string;
  /** Duas colunas (computador). */
  largo: boolean;
  passosDoDia: (numero: number) => PassoDoVoo[];
}

const LETRAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export function CronogramaVoo({ C, fundo, dias, diaAtual, prova: provaInformada, tituloProva, hoje, largo, passosDoDia }: CronogramaVooProps) {
  const comDatas = useMemo(() => rotaTemDatas(dias), [dias]);
  // Sem datas na rota não há como posicionar a prova no calendário.
  const prova = comDatas ? provaInformada : null;
  const semanas = useMemo(() => paginasDaSemana(dias, prova), [dias, prova]);
  const meses = useMemo(() => paginasDoMes(dias, prova), [dias, prova]);
  const missoes = useMemo(() => diasDeMissao(dias), [dias]);

  const inicial: Escolha = prova && (prova === hoje || missoes.every((d) => d.concluido)) ? { tipo: "prova" } : { tipo: "dia", numero: diaAtual ?? dias[0]?.numero ?? 1 };
  const [vista, setVista] = useState<"semana" | "mes">("semana");
  const [escolha, setEscolha] = useState<Escolha>(inicial);
  const [quantos, setQuantos] = useState(4);
  const topo = useRef<HTMLDivElement>(null);

  if (dias.length === 0) return null;

  const paginas = vista === "semana" ? semanas : meses;
  const contem = (p: PaginaDoCalendario, e: Escolha) => (e.tipo === "prova" ? p.temProva : e.tipo === "livre" ? p.celulas.some((c) => c.data === e.data) : p.dias.some((d) => d.numero === e.numero));
  const indice = Math.max(0, paginas.findIndex((p) => contem(p, escolha)));
  const pagina = paginas[indice];
  const semCabecalho = !comDatas;

  // Ao virar a página, o cartão acompanha: vai para o dia atual, se ele
  // estiver nela, ou para a primeira missão — nunca fica mostrando um dia que
  // o calendário acima não mostra mais.
  const virar = (passo: number) => {
    const p = paginas[indice + passo];
    if (!p) return;
    const atual = p.dias.find((d) => d.numero === diaAtual);
    const primeiro = atual ?? diasDeMissao(p.dias)[0] ?? p.dias[0];
    const livre = p.celulas.find((c) => c.livre);
    setEscolha(primeiro ? { tipo: "dia", numero: primeiro.numero } : p.temProva || !livre?.data ? { tipo: "prova" } : { tipo: "livre", data: livre.data });
  };

  const abrir = (e: Escolha) => {
    setEscolha(e);
    topo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const escolhido = escolha.tipo === "dia" ? dias.find((d) => d.numero === escolha.numero) ?? null : null;
  const noAtual = escolha.tipo === "dia" && escolha.numero === diaAtual;
  const irParaAtual = noAtual || diaAtual === null ? null : { rotulo: "Ir para o dia " + diaAtual, ir: () => setEscolha({ tipo: "dia", numero: diaAtual }) };
  const feitos = missoes.filter((d) => d.concluido).length;
  const seguintes = missoes.filter((d) => (diaAtual === null || d.numero > diaAtual) && !d.concluido);

  const navegar = (passo: number, nome: string, rotulo: string) => {
    const pode = Boolean(paginas[indice + passo]);
    return (
      <button type="button" onClick={() => virar(passo)} disabled={!pode} aria-label={rotulo} style={{ ...limpo, flexShrink: 0, width: 44, height: 44, borderRadius: 13, background: C.chip, display: "flex", alignItems: "center", justifyContent: "center", opacity: pode ? 1 : 0.35, cursor: pode ? "pointer" : "default" }}>
        <Traco nome={nome} tamanho={17} peso={3} />
      </button>
    );
  };

  const calendario = (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, background: C.chip, borderRadius: 14, padding: 4 }}>
        {(["semana", "mes"] as const).map((v) => (
          <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v} style={{ ...limpo, minHeight: 42, borderRadius: 11, textAlign: "center", fontSize: 14, fontWeight: 800, background: vista === v ? LARANJA : "transparent", color: vista === v ? "#fff" : C.sub }}>
            {v === "semana" ? "Semana" : comDatas ? "Mês" : "Todos os dias"}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 12, padding: "12px 13px 14px", background: C.card, border: "1px solid " + C.line, borderRadius: 20, boxShadow: "0 6px 16px rgba(1,30,50,.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {navegar(-1, "esquerda", "Anterior")}
          <div style={{ flex: 1, textAlign: "center" }} aria-live="polite">
            <div style={{ fontSize: 16, fontWeight: 900, lineHeight: 1.2 }}>{pagina.titulo}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.sub, marginTop: 1 }}>{pagina.resumo}</div>
          </div>
          {navegar(1, "direita", "Próximo")}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5, marginTop: 12 }}>
          {semCabecalho ? null : LETRAS.map((l, i) => (
            <span key={i} aria-hidden="true" style={{ textAlign: "center", fontSize: 11, fontWeight: 700, color: C.sub, lineHeight: 1.3 }}>
              {l}
            </span>
          ))}
          {pagina.celulas.map((c) => (
            <Celula key={c.chave} C={C} c={c} altura={vista === "semana" ? 54 : 46} atual={c.dia !== null && c.dia.numero === diaAtual} hoje={hoje} escolhida={c.prova ? escolha.tipo === "prova" : c.livre ? escolha.tipo === "livre" && escolha.data === c.data : escolha.tipo === "dia" && c.dia?.numero === escolha.numero} escolher={setEscolha} />
          ))}
        </div>
        {vista === "mes" ? <Legenda C={C} comDatas={comDatas} comProva={prova !== null} /> : null}
      </div>
    </div>
  );

  const detalhe =
    escolha.tipo === "prova" && prova ? (
      <CartaoDaProva C={C} fundo={fundo} titulo={tituloProva} prova={prova} hoje={hoje} missoesRestantes={missoes.length - feitos} irParaAtual={irParaAtual} />
    ) : escolha.tipo === "livre" ? (
      <CartaoDiaLivre C={C} fundo={fundo} data={escolha.data} hoje={hoje} irParaAtual={irParaAtual} />
    ) : escolhido ? (
      <CartaoDoDia C={C} fundo={fundo} dia={escolhido} totalDeDias={dias.filter((d) => d.tipo !== "prova").length} atual={noAtual} hoje={hoje} passos={passosDoDia(escolhido.numero)} irParaAtual={irParaAtual} />
    ) : null;

  const progresso = (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, fontWeight: 700, minHeight: 36 }}>
        <span>
          {feitos} de {missoes.length} dias concluídos
        </span>
        {prova ? (
          <button type="button" onClick={() => abrir({ tipo: "prova" })} style={{ ...limpo, minHeight: 36, display: "flex", alignItems: "center", gap: 6, color: C.orange, fontSize: 13, fontWeight: 800 }}>
            <Estrela tamanho={15} /> Prova em {dataBR(prova).slice(0, 5)}
          </button>
        ) : null}
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={missoes.length} aria-valuenow={feitos} style={{ height: 9, borderRadius: 9, background: C.chip, marginTop: 4, overflow: "hidden" }}>
        <div style={{ width: (missoes.length ? (feitos / missoes.length) * 100 : 0) + "%", height: 9, borderRadius: 9, background: LARANJA, transition: "width .5s" }} />
      </div>
    </div>
  );

  const aSeguir = seguintes.length ? (
    <div>
      <h2 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 900 }}>A seguir</h2>
      <div style={{ background: C.card, border: "1px solid " + C.line, borderRadius: 20, padding: "2px 14px" }}>
        {seguintes.slice(0, quantos).map((d, i) => (
          <button key={d.numero} type="button" onClick={() => abrir({ tipo: "dia", numero: d.numero })} style={{ ...limpo, width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 13, borderTop: i ? "1px solid " + C.line : 0 }}>
            <span style={{ flexShrink: 0, width: 44, textAlign: "center", borderRadius: 13, padding: "5px 0 6px", background: C.chip }}>
              <span style={{ display: "block", fontSize: 11, fontWeight: 700, lineHeight: 1.2 }}>{d.data ? CURTOS[diaDaSemana(d.data)] : "dia"}</span>
              <span style={{ display: "block", fontSize: 17, fontWeight: 900, lineHeight: 1.1 }}>{d.data ? Number(d.data.slice(8)) : d.numero}</span>
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: C.sub }}>
                {d.data ? "Dia " + d.numero + " · " : ""}
                {d.total} {d.total === 1 ? "passo" : "passos"}
                {/* "Missão 2" não diz o que cai no dia; as matérias vêm aqui. */}
                {!d.data && d.materias.length > 1 ? " · " + listar(d.materias) : ""}
              </span>
              <span style={{ display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{d.titulo}</span>
            </span>
            <Traco nome="direita" tamanho={15} cor={C.sub} peso={2.4} />
          </button>
        ))}
      </div>
      {seguintes.length > quantos ? (
        <button type="button" onClick={() => setQuantos(quantos + 7)} style={{ ...limpo, width: "100%", minHeight: 46, marginTop: 10, borderRadius: 14, background: C.chip, textAlign: "center", fontSize: 13, fontWeight: 800, color: C.orange }}>
          Mostrar mais dias
        </button>
      ) : null}
    </div>
  ) : null;

  const colunas: React.CSSProperties = largo ? { display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 16, alignItems: "start" } : { display: "flex", flexDirection: "column", gap: 12 };
  const pilha: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 14, minWidth: 0 };
  return (
    <div ref={topo} style={{ ...colunas, color: C.txt, scrollMarginTop: 12 }}>
      {largo ? (
        <>
          <div style={pilha}>
            {calendario}
            {progresso}
            {aSeguir}
          </div>
          {detalhe}
        </>
      ) : (
        <>
          {calendario}
          {detalhe}
          {progresso}
          {aSeguir}
        </>
      )}
    </div>
  );
}

function Celula({ C, c, altura, atual, hoje, escolhida, escolher }: { C: Cores; c: CelulaDoCalendario; altura: number; atual: boolean; hoje: string; escolhida: boolean; escolher: (e: Escolha) => void }) {
  const base: React.CSSProperties = { ...limpo, height: altura, borderRadius: 13, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontSize: 15, fontWeight: 800, lineHeight: 1.1, position: "relative", transition: "background .35s" };
  const borda = "2px solid " + (escolhida ? C.txt : "transparent");
  const quando = c.data ? dataPorExtenso(c.data, hoje) + ", " : "";

  if (c.prova) {
    return (
      <button type="button" onClick={() => escolher({ tipo: "prova" })} aria-pressed={escolhida} aria-label={quando + "dia da prova"} style={{ ...base, zIndex: 2, background: OURO, color: NOITE, border: borda, transform: "scale(1.1)", animation: "voo-prova 1.8s ease-in-out infinite" }}>
        {c.texto}
        <Estrela tamanho={17} cor={NOITE} />
        <Brilho tamanho={17} atraso={0} style={{ right: -9, top: -9 }} />
        <Brilho tamanho={12} atraso={0.9} style={{ left: -7, bottom: -5 }} />
      </button>
    );
  }
  if (c.livre) {
    return (
      <button type="button" onClick={() => escolher({ tipo: "livre", data: c.data as string })} aria-pressed={escolhida} aria-label={quando + "dia livre"} style={{ ...base, color: C.sub, border: escolhida ? borda : "1.5px dashed " + (C.dark ? "rgba(169,198,220,.45)" : "#9dbad0") }}>
        {c.texto}
      </button>
    );
  }
  const d = c.dia;
  if (!d) return <span aria-hidden="true" style={{ ...base, cursor: "default", color: C.sub, opacity: 0.45 }}>{c.texto}</span>;

  // Missão de um dia que já passou e ficou por fazer: fica marcada, para o
  // aluno achar o que deve sem abrir dia por dia.
  const atrasado = !d.concluido && !atual && d.total > 0 && d.data !== null && d.data < hoje;
  const icone = d.concluido ? "certo" : d.tipo === "simulado" ? "prova" : d.tipo === "revisao" ? "revisao" : d.tipo === "descanso" ? "lua" : null;
  const situacao = d.concluido ? ", concluído" : atual ? ", dia atual" : atrasado ? ", pendente" : "";
  return (
    <button
      type="button"
      onClick={() => escolher({ tipo: "dia", numero: d.numero })}
      aria-pressed={escolhida}
      aria-label={`Dia ${d.numero}, ${quando}${d.titulo}${situacao}`}
      style={{ ...base, background: d.concluido ? VERDE : atual ? LARANJA : planejado(C), color: d.concluido || atual ? "#fff" : C.txt, border: atrasado && !escolhida ? "2px solid " + LARANJA : borda }}
    >
      {c.texto}
      {icone ? (
        <Traco nome={icone} tamanho={12} peso={3.4} />
      ) : (
        <span style={{ display: "flex", gap: 3, height: 9, alignItems: "center" }}>
          {(d.materias.length ? d.materias.slice(0, 5) : [""]).map((m) => (
            <span key={m} style={{ width: 5, height: 5, borderRadius: 5, background: atual ? "#fff" : C.orange }} />
          ))}
        </span>
      )}
    </button>
  );
}

const planejado = (C: Cores) => (C.dark ? "rgba(143,205,242,.2)" : "#cfe2f1");

function Legenda({ C, comDatas, comProva }: { C: Cores; comDatas: boolean; comProva: boolean }) {
  const ponto = <span style={{ width: 5, height: 5, borderRadius: 5, background: C.orange }} />;
  const itens: [string, React.CSSProperties, React.ReactNode][] = [
    ["Missão, 1 ponto por matéria", { background: planejado(C) }, ponto],
    ["Feito", { background: VERDE, color: "#fff" }, <Traco key="i" nome="certo" tamanho={11} peso={3.4} />],
    ["Agora", { background: LARANJA, color: "#fff" }, <Traco key="i" nome="agora" tamanho={10} peso={3.4} />],
    ["Simulado", { background: planejado(C) }, <Traco key="i" nome="prova" tamanho={11} peso={3} />]
  ];
  if (comDatas) {
    itens.push(["Pendente", { background: planejado(C), border: "2px solid " + LARANJA }, null]);
    itens.push(["Livre", { border: "1.5px dashed " + C.sub }, null]);
  }
  if (comProva) itens.push(["Prova", { background: OURO }, <Estrela key="i" tamanho={13} cor={NOITE} />]);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 12, fontSize: 12, fontWeight: 700, color: C.sub }}>
      {itens.map(([t, estilo, dentro]) => (
        <span key={t} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 20, height: 20, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", color: C.txt, ...estilo }}>{dentro}</span>
          {t}
        </span>
      ))}
    </div>
  );
}
