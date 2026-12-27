import type React from "react";
import { chaveMateria, materiaCanonica } from "@/lib/site/materia-canonica";

// Ícones, animações e cores compartilhados pelas telas do voo (Decola MED 3.0).

export const LARANJA = "#F36C21";
export const VERDE = "#1a8f57";
export const NOITE = "#06263f";
export const OURO = "linear-gradient(150deg,#ffe28a 0%,#ffc23d 45%,#f58a1f 100%)";
export const AVIAO = "/assets/voo/aviao-mapa.webp";

/** As cores do app, como `colors()` em decola-app.tsx as entrega. */
export interface Cores {
  dark: boolean;
  card: string;
  line: string;
  txt: string;
  sub: string;
  chip: string;
  green: string;
  greenSoft: string;
  yellow: string;
  red: string;
  orange: string;
  orangeSoft: string;
  headGrad: string;
}

const TRACOS: Record<string, string> = {
  certo: "M4 12.5 9.5 18 20 6.5",
  esquerda: "M15 5l-7 7 7 7",
  direita: "M9 5l7 7-7 7",
  prova: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5",
  agora: "M8 5v14l11-7z",
  revisao: "M21 12a9 9 0 1 1-2.6-6.3M21 3v6h-6",
  sol: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19",
  lua: "M21 13A9 9 0 0 1 11 3a7.5 7.5 0 1 0 10 10z",
  local: "M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.5C5 14.5 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z",
  lapis: "M17 3l4 4L8 20l-5 1 1-5z",
  alvo: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z",
  cartas: "M8 2h11a2 2 0 0 1 2 2v13M5 6h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z",
  trofeu: "M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0zM7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1",
  medalha: "M12 3a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM9 14.5 8 22l4-2.5L16 22l-1-7.5",
  calendario: "M3 10h18M8 3v4M16 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
  dna: "M6 3c0 6 12 6 12 12M18 3c0 6-12 6-12 12M6 15c0 3 2 6 6 6M18 15c0 3-2 6-6 6M8 7h8M8 17h8",
  frasco: "M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10",
  atomo: "M12 11a1 1 0 1 0 0 2a1 1 0 0 0 0-2zM12 8c6 0 10 1.8 10 4s-4 4-10 4S2 14.2 2 12s4-4 10-4zM8.5 14C5.5 8.8 5 4.4 7 3.3S12.5 4.8 15.5 10s3.5 9.6 1.5 10.7S11.5 19.2 8.5 14z",
  mate: "M6 4v6M3 7h6M15 7h6M4 15l4 4M8 15l-4 4M15 15h6M15 19h6",
  fala: "M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5",
  ingles: "M2.5 18 7 6l4.5 12M4 14h6M20.5 11.5V18M20.5 14.8a3 3.2 0 1 1-6 0a3 3.2 0 1 1 6 0",
  espanhol: "M6 20V9l12 11V9M8 4.8c1.3-1.4 2.7-1.4 4 0s2.7 1.4 4 0",
  coluna: "M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18",
  globo: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  livro: "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1c3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14",
  video: "M16 10.5 21 7.5v9l-5-3M5.5 6h8A2.5 2.5 0 0 1 16 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-8A2.5 2.5 0 0 1 3 15.5v-7A2.5 2.5 0 0 1 5.5 6z",
  elo: "M9 17H7a5 5 0 0 1 0-10h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8",
  pena: "M20 4C12 4 7 9 6 17l-2 4M6 17c7 0 12-4 14-13M9 13h6",
  erro: "M6 6l12 12M18 6 6 18",
  fogo: "M12 22c4 0 7-2.7 7-7 0-3-2-5.5-3.5-7C14 6 13 4 13 2c-3 2-5 5-5 8-1-1-1.6-2-2-3.5C4.6 8.6 4 10.6 4 12.5 4 17.5 8 22 12 22z",
  abaixo: "M5 9l7 7 7-7",
  acima: "M5 15l7-7 7 7"
};

export const ESTRELA = "M12 2.2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.4l-6.1 3.4 1.4-6.8L2.2 9.3l6.9-.8z";

export function Traco({ nome, tamanho = 18, cor = "currentColor", peso = 2.6 }: { nome: string; tamanho?: number; cor?: string; peso?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={peso} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={TRACOS[nome]} />
    </svg>
  );
}

export function Estrela({ tamanho = 18, cor = "#ffb52e" }: { tamanho?: number; cor?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={ESTRELA} fill={cor} />
    </svg>
  );
}

export function Brilho({ tamanho, atraso, style }: { tamanho: number; atraso: number; style: React.CSSProperties }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" style={{ position: "absolute", animation: `voo-brilho 1.8s ${atraso}s ease-in-out infinite backwards`, ...style }}>
      <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="#fff2c4" />
    </svg>
  );
}

/** Raios girando ao fundo (dia da prova e festa da semana). */
export function Raios({ cor, opacidade, quantos = 12, style }: { cor: string; opacidade: number; quantos?: number; style?: React.CSSProperties }) {
  const passo = (Math.PI * 2) / quantos;
  const d = Array.from({ length: quantos }, (_, i) => {
    const a = i * passo;
    const ponto = (x: number) => `${(Math.cos(x) * 400).toFixed(0)} ${(Math.sin(x) * 400).toFixed(0)}`;
    return `M0 0L${ponto(a - passo / 4.4)}L${ponto(a + passo / 4.4)}Z`;
  }).join("");
  return (
    <svg width={800} height={800} viewBox="-400 -400 800 800" aria-hidden="true" style={{ position: "absolute", left: "50%", marginLeft: -400, maxWidth: "none", opacity: opacidade, animation: "voo-gira 40s linear infinite", ...style }}>
      <path d={d} fill={cor} />
    </svg>
  );
}

/** Botão sem aparência de botão: o foco do teclado continua visível (globals.css). */
export const limpo: React.CSSProperties = {
  background: "none",
  border: 0,
  padding: 0,
  margin: 0,
  font: "inherit",
  color: "inherit",
  textAlign: "left",
  cursor: "pointer"
};

export const botaoLaranja: React.CSSProperties = {
  ...limpo,
  display: "block",
  width: "100%",
  minHeight: 50,
  borderRadius: 16,
  background: LARANJA,
  boxShadow: "0 4px 0 #b84a0e",
  color: "#fff",
  textAlign: "center",
  fontSize: 15,
  fontWeight: 800
};

/** Cartão padrão das telas do voo. */
export const cartaoVoo = (C: Cores): React.CSSProperties => ({ background: C.card, border: "1px solid " + C.line, borderRadius: 20, boxShadow: "0 6px 16px rgba(1,30,50,.08)", color: C.txt });

/** Barra de progresso; `pct` de 0 a 100. */
export function Barra({ C, pct, cor = LARANJA, altura = 8 }: { C: Cores; pct: number; cor?: string; altura?: number }) {
  return (
    <span aria-hidden="true" style={{ display: "block", flex: 1, height: altura, borderRadius: altura, background: C.chip, overflow: "hidden" }}>
      <span style={{ display: "block", height: altura, borderRadius: altura, width: Math.max(0, Math.min(100, pct)) + "%", background: cor }} />
    </span>
  );
}

/** Pílulas de escolha (abas pequenas). */
export function Pilulas<T extends string>({ C, opcoes, valor, escolher }: { C: Cores; opcoes: [T, string][]; valor: T; escolher: (v: T) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {opcoes.map(([v, rotulo]) => (
        <button key={v} type="button" aria-pressed={v === valor} onClick={() => escolher(v)} style={{ ...limpo, minHeight: 40, padding: "0 15px", borderRadius: 40, fontSize: 13, fontWeight: 800, background: v === valor ? LARANJA : C.chip, color: v === valor ? "#fff" : C.sub }}>
          {rotulo}
        </button>
      ))}
    </div>
  );
}

// ---- Matérias ----------------------------------------------------------------

/** Ícone e cores de cada matéria; `sombra` é a base do ícone em relevo. */
const VISUAL: Record<string, { icone: string; cor: string; sombra: string }> = {
  biologia: { icone: "dna", cor: "#17855a", sombra: "#0d5a3b" },
  quimica: { icone: "frasco", cor: "#c9520f", sombra: "#8d3806" },
  fisica: { icone: "atomo", cor: "#6a4fc4", sombra: "#49349a" },
  matematica: { icone: "mate", cor: "#1d6fa8", sombra: "#0d4a79" },
  linguagens: { icone: "fala", cor: "#b83a5e", sombra: "#832440" },
  ingles: { icone: "ingles", cor: "#2b4fae", sombra: "#1c3679" },
  espanhol: { icone: "espanhol", cor: "#97409c", sombra: "#692a6d" },
  historia: { icone: "coluna", cor: "#a34a2a", sombra: "#74301a" },
  geografia: { icone: "globo", cor: "#117a86", sombra: "#0a545d" }
};

export const visualDaMateria = (materia: string) => VISUAL[chaveMateria(materiaCanonica(materia))] ?? { icone: "livro", cor: "#3f6f93", sombra: "#28506f" };

export function IconeMateria({ materia, tamanho = 46 }: { materia: string; tamanho?: number }) {
  const v = visualDaMateria(materia);
  return (
    <span style={{ flexShrink: 0, width: tamanho, height: tamanho, borderRadius: tamanho * 0.33, background: v.cor, boxShadow: tamanho > 40 ? `0 4px 0 ${v.sombra}` : "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Traco nome={v.icone} tamanho={Math.round(tamanho * 0.53)} cor="#fff" peso={2.1} />
    </span>
  );
}
