import type React from "react";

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
  lapis: "M17 3l4 4L8 20l-5 1 1-5z"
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
