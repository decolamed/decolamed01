"use client";

import { useEffect, useRef } from "react";
import type React from "react";
import { AVIAO, botaoLaranja, NOITE, Raios, Traco } from "./pecas";

// ============================================================================
// COMEMORAÇÕES DA ROTA (Decola MED 3.0)
//
// FestaDaSemana — todas as missões da semana cumpridas.
// FestaDaRota   — o cronograma inteiro cumprido. É de propósito a maior
//                 comemoração da plataforma: decolagem, clarão, confete e
//                 fogos em tela cheia.
//
// Quem decide quando mostrar (e garante que cada uma aparece uma vez só) é
// decola-app.tsx. Com "reduzir movimento" ligado no aparelho, as duas mostram
// direto a tela final, parada.
// ============================================================================

const semMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useFecharComEsc(fechar: () => void) {
  const f = useRef(fechar);
  f.current = fechar;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && f.current();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);
}

const CORES = ["#ffc94d", "#ffe39a", "#F36C21", "#3dd68c", "#8fd3f2", "#ffffff", "#ff7fa3"];

export function FestaDaSemana({ titulo, dias, proxima, fechar }: { titulo: string; dias: string[]; proxima: string | null; fechar: () => void }) {
  useFecharComEsc(fechar);
  return (
    <div role="dialog" aria-modal="true" aria-label="Semana completa" style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(3,26,45,.95)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 26px", overflow: "hidden" }}>
      <Raios cor="#0d4a79" opacidade={0.45} quantos={14} style={{ top: "50%", marginTop: -520 }} />
      {Array.from({ length: 26 }, (_, i) => (
        <span key={i} aria-hidden="true" style={{ position: "absolute", left: `${(i * 37) % 100}%`, top: `${(i * 23) % 92}%`, width: 7 + (i % 3) * 3, height: 8 + (i % 2) * 5, borderRadius: 3, background: CORES[i % CORES.length], transform: `rotate(${(i * 47) % 90}deg)`, animation: `voo-cai ${1.2 + (i % 5) * 0.25}s ${(i % 7) * 0.08}s ease-out backwards` }} />
      ))}
      <div style={{ position: "relative", display: "flex", gap: 8, marginBottom: 18 }}>
        {dias.map((d, i) => (
          <span key={i} style={{ animation: `voo-pop .45s ${0.15 + i * 0.12}s ease-out backwards` }}>
            <span style={{ width: 42, height: 42, borderRadius: 14, background: "#1fa565", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Traco nome="certo" tamanho={22} peso={3.6} cor="#fff" />
            </span>
            <span style={{ display: "block", marginTop: 6, fontSize: 12, fontWeight: 700, color: "#b9d3e6" }}>{d}</span>
          </span>
        ))}
      </div>
      <div style={{ position: "relative", fontSize: 15, fontWeight: 800, color: "#ffb27f" }}>{titulo}</div>
      <h2 style={{ position: "relative", margin: "4px 0 0", fontSize: 31, fontWeight: 900, lineHeight: 1.1 }}>Semana completa!</h2>
      <p style={{ position: "relative", margin: "10px 0 0", maxWidth: 340, fontSize: 15, fontWeight: 600, lineHeight: 1.45, color: "#cfe6f5" }}>{proxima ? "Próxima missão: " + proxima + "." : "Todas as missões cumpridas. Continue assim!"}</p>
      <img src="/assets/voo/copiloto-pulando.webp" alt="" style={{ position: "relative", height: 118, marginTop: 18 }} />
      <button type="button" autoFocus onClick={fechar} style={{ ...botaoLaranja, position: "relative", maxWidth: 380, marginTop: 18 }}>
        Continuar
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const solta = (x: number) => 1 - Math.pow(1 - x, 3);
const suave = (x: number) => x * x * (3 - 2 * x);
const mola = (x: number, c = 1.7) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
const entre = (a: number, b: number) => a + Math.random() * (b - a);
const cor = () => CORES[Math.floor(Math.random() * CORES.length)];

// A cena é desenhada num palco de 390×844 e ampliada para caber na tela; o
// canvas cobre a tela inteira, inclusive o que sobra em volta do palco.
const LARGURA = 390;
const ALTURA = 844;
const CX = 195;
const CY = 226;
const CLARAO = 1650;
const FIM = 19000;

interface Particula {
  tipo: "papel" | "faisca" | "rastro";
  c: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dura: number;
  w: number;
  h: number;
  r: number;
  vr: number;
  fase: number;
}

function animarFesta(r: Record<string, HTMLElement | SVGElement | null>, canvas: HTMLCanvasElement, totalDeDias: number): () => void {
  const g = canvas.getContext("2d");
  const st = (k: string, tr: string | null, op: number | null) => {
    const e = r[k];
    if (!e) return;
    if (tr !== null) e.style.transform = tr;
    if (op !== null) e.style.opacity = String(op);
  };
  const quadroFinal = () => {
    st("pre", null, 0);
    ["disco", "tit", "sub", "chips", "bot", "bt"].forEach((k) => st(k, "none", 1));
    r.anel?.setAttribute("stroke-dasharray", "100 200");
    if (r.num) r.num.textContent = String(totalDeDias);
    st("aviao", `translate(${CX + 70.7 - 32}px, ${CY - 70.7 - 32}px) rotate(135deg)`, 1);
  };
  if (!g) {
    quadroFinal();
    return () => undefined;
  }

  let escala = 1;
  let ox = 0;
  let oy = 0;
  const medir = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Mais que 2× não aparece a olho nu e custa caro em celular simples.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    escala = Math.min(w / LARGURA, h / ALTURA);
    ox = (w - LARGURA * escala) / 2;
    oy = (h - ALTURA * escala) / 2;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr * escala, 0, 0, dpr * escala, dpr * ox, dpr * oy);
    const palco = r.palco;
    if (palco) palco.style.transform = `translate(-50%, -50%) scale(${escala})`;
  };
  medir();
  const encher = () => g.fillRect(-ox / escala, -oy / escala, window.innerWidth / escala, window.innerHeight / escala);
  const esq = () => -ox / escala;
  const dir = () => LARGURA + ox / escala;

  const fundo = (t: number) => {
    const k = Math.min(1, (t - CLARAO) / 700);
    const b = g.createRadialGradient(CX, CY, 10, CX, CY, 700);
    b.addColorStop(0, `rgba(255,190,70,${0.62 * k})`);
    b.addColorStop(0.3, `rgba(18,86,140,${0.95 * k})`);
    b.addColorStop(0.7, `rgba(5,44,78,${k})`);
    b.addColorStop(1, `rgba(3,24,42,${k})`);
    g.fillStyle = b;
    encher();
    g.save();
    g.translate(CX, CY);
    g.rotate(t / 5200);
    const raio = g.createRadialGradient(0, 0, 60, 0, 0, 640);
    raio.addColorStop(0, `rgba(255,220,130,${0.42 * k})`);
    raio.addColorStop(0.45, `rgba(150,205,245,${0.13 * k})`);
    raio.addColorStop(1, `rgba(120,190,240,${0.06 * k})`);
    g.fillStyle = raio;
    for (let z = 0; z < 16; z++) {
      const a = z * 0.3927;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a - 0.09) * 1800, Math.sin(a - 0.09) * 1800);
      g.lineTo(Math.cos(a + 0.09) * 1800, Math.sin(a + 0.09) * 1800);
      g.fill();
    }
    g.restore();
  };

  if (semMovimento()) {
    const parado = () => {
      medir();
      g.fillStyle = "#03182a";
      encher();
      fundo(CLARAO + 700);
    };
    parado();
    quadroFinal();
    window.addEventListener("resize", parado);
    return () => window.removeEventListener("resize", parado);
  }

  const P: Particula[] = [];
  const aneis: { x: number; y: number; t: number; c: string }[] = [];
  const estrelas = Array.from({ length: 80 }, () => ({ x: entre(esq(), dir()), y: entre(0, ALTURA), z: entre(0.3, 1) }));
  const nova = (p: Partial<Particula> & Pick<Particula, "tipo" | "x" | "y" | "vx" | "vy" | "dura">) => {
    P.push({ c: cor(), t: 0, w: entre(5, 11), h: entre(4, 8), r: entre(0, 6), vr: entre(-0.25, 0.25), fase: entre(0, 6), ...p });
  };
  const papel = (x: number, y: number, n: number, angulo: number, abre: number, f0: number, f1: number) => {
    for (let k = 0; k < n; k++) {
      const a = angulo + entre(-abre, abre);
      const v = entre(f0, f1);
      nova({ tipo: "papel", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dura: 260 });
    }
  };
  const fogo = (x: number, y: number, f: number) => {
    const c1 = cor();
    const c2 = cor();
    aneis.push({ x, y, t: 0, c: c1 });
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * 6.283 + entre(-0.05, 0.05);
      const v = (k % 4 ? entre(0.82, 1) : entre(0.35, 0.6)) * 6.4 * f;
      nova({ tipo: "faisca", c: k % 2 ? c1 : c2, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dura: entre(62, 100) });
    }
  };
  const canhoes = (n: number, y: number) => {
    papel(esq() - 8, y, n, -1.05, 0.33, 11, 21);
    papel(dir() + 8, y, n, -2.09, 0.33, 11, 21);
  };

  const eventos: [number, () => void][] = [
    [CLARAO, () => { papel(CX, CY, 150, -1.57, 3.14, 4, 15); fogo(CX, CY, 1.5); }],
    [2150, () => canhoes(60, 640)],
    [3600, () => canhoes(45, 700)],
    [5400, () => canhoes(45, 700)],
    [8200, () => canhoes(45, 700)]
  ];
  const lugares = [[62, 120], [330, 96], [48, 560], [342, 590], [195, 62], [70, 330], [326, 340], [110, 690], [290, 700]];
  for (let k = 0; k < 26; k++) {
    eventos.push([2300 + k * 400 + k * k * 6, () => {
      const l = lugares[(k * 4) % 9];
      // Nas laterais livres de uma tela larga os fogos também aparecem.
      const lado = ox > 60 && k % 2 ? (k % 4 === 1 ? -1 : 1) * entre(0.2, 0.9) * (ox / escala) : 0;
      fogo(l[0] + lado + entre(-22, 22), l[1] + entre(-22, 22), entre(0.8, 1.2));
    }]);
  }
  eventos.sort((a, b) => a[0] - b[0]);

  let raf = 0;
  let t0 = 0;
  let anterior = 0;
  let chuva = 0;
  const passo = (agora: number) => {
    if (!t0) t0 = anterior = agora;
    const t = agora - t0;
    const dt = Math.min(3, (agora - anterior) / 16.7);
    anterior = agora;
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#03182a";
    encher();
    g.lineCap = "round";

    if (t < CLARAO + 260) {
      const v = 1 + 46 * Math.pow(Math.min(1, t / CLARAO), 2.6);
      estrelas.forEach((e) => {
        e.y += v * e.z * dt;
        if (e.y > 870) {
          e.y = -30;
          e.x = entre(esq(), dir());
        }
        g.strokeStyle = `rgba(200,228,246,${0.25 + 0.6 * e.z})`;
        g.lineWidth = 1.8 * e.z;
        g.beginPath();
        g.moveTo(e.x, e.y);
        g.lineTo(e.x, e.y - 1 - v * e.z * 1.9);
        g.stroke();
      });
    }
    if (t >= CLARAO) fundo(t);

    // O avião acelera, some no clarão e volta para fechar o círculo.
    const orbita = seg(t, CLARAO + 150, CLARAO + 1650);
    if (t < CLARAO + 150) {
      const a = seg(t, 0, 1150);
      const b = Math.pow(seg(t, 1150, CLARAO), 2.4);
      const y = 900 - 440 * solta(a) - 640 * b;
      const x = CX + Math.sin(t / 26) * (1.5 + 2.5 * seg(t, 500, CLARAO));
      const z = 1.1 + 1.15 * suave(a) - 0.5 * b;
      st("aviao", `translate(${(x - 32).toFixed(1)}px, ${(y - 32).toFixed(1)}px) scale(${z.toFixed(3)})`, 1);
      for (let k = 0; k < 3; k++) nova({ tipo: "rastro", c: k % 2 ? "#ffc94d" : "#F36C21", x: x + entre(-7, 7), y: y + 30 * z, vx: entre(-0.8, 0.8), vy: entre(5, 11), dura: entre(16, 30) });
    } else {
      const e = suave(orbita);
      const a = -1.571 + e * 7.069;
      const x = CX + Math.cos(a) * 100;
      const y = CY + Math.sin(a) * 100;
      st("aviao", `translate(${(x - 32).toFixed(1)}px, ${(y - 32).toFixed(1)}px) rotate(${(a * 57.3 + 180).toFixed(1)}deg) scale(${(1 + 0.25 * Math.sin(Math.PI * orbita)).toFixed(3)})`, 1);
      r.anel?.setAttribute("stroke-dasharray", Math.min(100, e * 112.5).toFixed(1) + " 200");
      if (r.num) r.num.textContent = String(Math.round(totalDeDias * solta(orbita)));
      if (orbita > 0 && orbita < 1) for (let k = 0; k < 2; k++) nova({ tipo: "rastro", c: "#ffe39a", x, y, vx: entre(-1.5, 1.5), vy: entre(-1.5, 1.5), dura: entre(20, 40) });
    }

    while (eventos.length && t >= eventos[0][0]) (eventos.shift() as [number, () => void])[1]();
    if (t > CLARAO + 900 && t < 15000) {
      chuva += dt * 0.32;
      while (chuva > 1) {
        chuva--;
        nova({ tipo: "papel", x: entre(esq(), dir()), y: -12 - oy / escala, vx: entre(-0.6, 0.6), vy: entre(1, 2.5), dura: 420 });
      }
    }

    for (let k = aneis.length - 1; k >= 0; k--) {
      const a = aneis[k];
      a.t += dt;
      if (a.t > 34) {
        aneis.splice(k, 1);
        continue;
      }
      g.globalAlpha = 0.55 * (1 - a.t / 34);
      g.strokeStyle = a.c;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(a.x, a.y, 6 + a.t * 4.2, 0, 6.283);
      g.stroke();
    }
    for (let k = P.length - 1; k >= 0; k--) {
      const o = P[k];
      o.t += dt;
      if (o.t > o.dura || o.y > 900 + oy / escala) {
        P.splice(k, 1);
        continue;
      }
      const freio = Math.pow(o.tipo === "papel" ? 0.972 : 0.955, dt);
      const vx0 = o.vx;
      const vy0 = o.vy;
      o.vx *= freio;
      o.vy = o.vy * freio + (o.tipo === "faisca" ? 0.055 : o.tipo === "rastro" ? 0 : 0.15) * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      g.globalAlpha = Math.min(1, (o.dura - o.t) / (o.tipo === "papel" ? 40 : 22));
      if (o.tipo === "papel") {
        o.r += o.vr * dt;
        o.x += Math.sin(o.t / 14 + o.fase) * 0.5 * dt;
        g.save();
        g.translate(o.x, o.y);
        g.rotate(o.r);
        g.scale(1, Math.cos(o.t / 7 + o.fase));
        g.fillStyle = o.c;
        g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
        g.restore();
      } else {
        const cauda = o.tipo === "faisca" ? 5 : 3;
        g.strokeStyle = o.c;
        g.lineWidth = o.tipo === "faisca" ? 2.6 : 3.4;
        g.beginPath();
        g.moveTo(o.x, o.y);
        g.lineTo(o.x - vx0 * cauda, o.y - vy0 * cauda);
        g.stroke();
      }
    }
    g.globalAlpha = 1;

    const clarao = t < CLARAO ? Math.pow(seg(t, CLARAO - 220, CLARAO), 2) : 1 - seg(t, CLARAO, CLARAO + 620);
    if (clarao > 0) {
      g.globalCompositeOperation = "lighter";
      g.fillStyle = `rgba(255,240,200,${clarao.toFixed(3)})`;
      encher();
    }

    st("pre", `translateY(${(20 - 20 * solta(seg(t, 150, 600))).toFixed(1)}px)`, seg(t, 150, 500) * (1 - seg(t, 1050, 1300)));
    const pular = (k: string, a: number, dura: number, dy: number) => {
      const u = seg(t, a, a + dura);
      st(k, `translateY(${(dy * (1 - solta(u))).toFixed(1)}px) scale(${(u <= 0 ? 0.5 : Math.max(0.5, 0.5 + 0.5 * mola(u, 2.2))).toFixed(3)})`, Math.min(1, u * 3));
    };
    const di = seg(t, CLARAO + 60, CLARAO + 560);
    st("disco", `scale(${(di <= 0 ? 0.3 : 0.3 + 0.7 * mola(di)).toFixed(3)})`, Math.min(1, di * 3));
    const ti = seg(t, 2900, 3350);
    st("tit", `scale(${(ti <= 0 ? 2.6 : 2.6 - 1.6 * mola(ti, 1.1)).toFixed(3)})`, Math.min(1, ti * 2));
    pular("sub", 3350, 450, 14);
    pular("chips", 3650, 550, 30);
    const bo = seg(t, 4000, 4900);
    st("bot", `translateY(${(bo <= 0 ? 300 : 300 * (1 - mola(bo, 2.4))).toFixed(1)}px)`, bo > 0 ? 1 : 0);
    pular("bt", 4700, 450, 40);
    // Passados os fogos, a tela fica parada: nada de animação eterna gastando
    // a bateria de quem deixou o celular na mesa.
    if (t < FIM || P.length) raf = requestAnimationFrame(passo);
  };
  raf = requestAnimationFrame(passo);
  window.addEventListener("resize", medir);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", medir);
  };
}

export function FestaDaRota({ totalDeDias, numeros, texto, rotuloBotao, fechar }: { totalDeDias: number; numeros: [string, string][]; texto: string; rotuloBotao: string; fechar: () => void }) {
  const r = useRef<Record<string, HTMLElement | SVGElement | null>>({});
  const tela = useRef<HTMLCanvasElement>(null);
  const ref = (k: string) => (e: HTMLElement | SVGElement | null) => {
    r.current[k] = e;
  };
  useFecharComEsc(fechar);
  useEffect(() => (tela.current ? animarFesta(r.current, tela.current, totalDeDias) : undefined), [totalDeDias]);
  const solto = (top: number, extra?: React.CSSProperties): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top, opacity: 0, ...extra });

  return (
    <div role="dialog" aria-modal="true" aria-label={`Cronograma completo: ${totalDeDias} dias de missão. ${texto}`} style={{ position: "fixed", inset: 0, zIndex: 9000, background: "#03182a", color: "#fff", overflow: "hidden", textAlign: "center" }}>
      <canvas ref={tela} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <div ref={ref("palco")} style={{ position: "absolute", left: "50%", top: "50%", width: LARGURA, height: ALTURA, transform: "translate(-50%, -50%)" }}>
        <div ref={ref("pre")} style={solto(214, { fontSize: 25, fontWeight: 900, lineHeight: 1.2 })}>
          Último voo
          <br />
          da sua rota
        </div>
        <div ref={ref("disco")} style={{ position: "absolute", left: 75, top: 106, width: 240, height: 240, opacity: 0 }}>
          <svg width={240} height={240} viewBox="0 0 240 240" aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", maxWidth: "none" }}>
            <circle cx={120} cy={120} r={100} fill={NOITE} stroke="rgba(255,201,77,.25)" strokeWidth={10} />
            <circle ref={ref("anel")} cx={120} cy={120} r={100} pathLength={100} fill="none" stroke="#ffc94d" strokeWidth={10} strokeLinecap="round" strokeDasharray="0 200" transform="rotate(-90 120 120)" />
          </svg>
          <div style={{ position: "absolute", left: 0, right: 0, top: 62 }}>
            <div ref={ref("num")} style={{ fontSize: 82, fontWeight: 900, lineHeight: 1, letterSpacing: "-3px", color: "#ffd76a" }}>
              0
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>dias de missão</div>
          </div>
        </div>
        <img ref={ref("aviao")} src={AVIAO} alt="" style={{ position: "absolute", left: 0, top: 0, width: 64, height: 64, maxWidth: "none", transform: "translate(163px, 900px)" }} />
        <h2 ref={ref("tit")} style={solto(372, { left: 14, right: 14, margin: 0, fontSize: 39, fontWeight: 900, lineHeight: 1.05, textShadow: "0 3px 0 rgba(3,24,42,.55), 0 0 22px #03182a" })}>
          Cronograma
          <br />
          completo!
        </h2>
        <div ref={ref("sub")} style={solto(468, { left: 30, right: 30, fontSize: 16, fontWeight: 700, lineHeight: 1.4, color: "#fff1cc", textShadow: "0 0 6px #03182a, 0 0 14px #03182a, 0 0 14px #03182a" })}>
          {texto}
        </div>
        <div ref={ref("chips")} style={solto(530, { left: 20, right: 20, display: "grid", gridTemplateColumns: `repeat(${numeros.length}, minmax(0, 1fr))`, gap: 9 })}>
          {numeros.map(([v, t]) => (
            <div key={t} style={{ borderRadius: 16, background: "rgba(6,38,63,.95)", border: "1.5px solid rgba(255,201,77,.5)", padding: "9px 4px 10px" }}>
              <div style={{ fontSize: 21, fontWeight: 900, lineHeight: 1.15 }}>{v}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#cfe6f5" }}>{t}</div>
            </div>
          ))}
        </div>
        <div ref={ref("bot")} style={{ position: "absolute", left: 130, top: 606, width: 130, height: 140, opacity: 0 }}>
          <img src="/assets/voo/copiloto-pulando.webp" alt="" style={{ width: 130, height: 140, objectFit: "contain", animation: "voo-boia 1.3s ease-in-out infinite" }} />
        </div>
        <div ref={ref("bt")} style={solto(762, { left: 26, right: 26 })}>
          <button type="button" onClick={fechar} style={{ ...botaoLaranja, background: "#ffc94d", color: NOITE, boxShadow: "0 4px 0 #c98a0c" }}>
            {rotuloBotao}
          </button>
        </div>
      </div>
    </div>
  );
}
