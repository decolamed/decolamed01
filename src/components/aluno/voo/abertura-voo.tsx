"use client";

import { useEffect, useRef } from "react";
import type React from "react";

// ============================================================================
// ABERTURA DO APP (Decola MED 3.0)
//
// O Copiloto salta, flutua e acena; o avião cruza a tela desenhando o rastro
// da logo. Dura 2,6 s e pode ser pulada com um toque.
//
// Quem decide QUANDO ela aparece é components/splash-screen.tsx (uma vez por
// sessão, só na área do aluno e no login). Este arquivo só anima.
//
// A cena é desenhada num palco fixo de 390×844 e ampliada para caber na tela.
// As peças do Copiloto são imagens separadas (public/assets/voo) para que
// braços, pernas, cabeça e antenas se mexam de verdade.
// ============================================================================

const FIM = 2600;
const LARGURA = 390;
const ALTURA = 844;
const IMG = "/assets/voo/";

// Contorno do rastro da logo: [x, y, meia-largura].
const AVX = 291.5;
const AVY = 540.9;
const SWOOSH: [number, number, number][] = [[217.05, 612.09, 0.59], [218.98, 612.31, 0.77], [220.91, 612.54, 0.94], [222.86, 612.76, 1.03], [224.8, 612.97, 1.1], [226.77, 613.16, 1.17], [228.75, 613.31, 1.3], [230.73, 613.37, 1.4], [232.74, 613.42, 1.48], [234.75, 613.39, 1.56], [236.79, 613.37, 1.61], [238.84, 613.28, 1.73], [240.92, 613.2, 1.83], [243.01, 613.03, 1.91], [245.14, 612.84, 2.01], [247.25, 612.53, 2.09], [249.36, 612.13, 2.15], [251.51, 611.74, 2.24], [253.67, 611.25, 2.28], [255.82, 610.67, 2.36], [257.98, 610.04, 2.4], [260.13, 609.31, 2.44], [262.27, 608.5, 2.49], [264.37, 607.55, 2.53], [266.47, 606.55, 2.6], [268.51, 605.39, 2.67], [270.49, 604.15, 2.68], [272.45, 602.84, 2.71], [274.31, 601.38, 2.69], [276.07, 599.81, 2.65], [277.8, 598.16, 2.64], [279.45, 596.43, 2.65], [281.0, 594.62, 2.65], [282.46, 592.72, 2.65], [283.84, 590.75, 2.67], [285.08, 588.69, 2.65], [286.21, 586.56, 2.65], [287.22, 584.39, 2.64], [288.11, 582.15, 2.63], [288.87, 579.86, 2.67], [289.5, 577.53, 2.69], [290.02, 575.19, 2.74], [290.35, 572.82, 2.89], [290.71, 570.45, 2.91], [291.06, 568.09, 2.53]];

type Ponto = [number, number, number];

const ROTA = (() => {
  const a = SWOOSH[0];
  const P = [[-60, 676], [50, 720], [a[0] - 74, a[1] + 16], a];
  const entrada: Ponto[] = [];
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const m = 1 - t;
    const w = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
    entrada.push([w.reduce((s, v, k) => s + v * P[k][0], 0), w.reduce((s, v, k) => s + v * P[k][1], 0), 1.6 - t]);
  }
  const p = entrada.concat(SWOOSH);
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const f = p[p.length - 1];
  return { p, L, ini: L[entrada.length], fim: L[L.length - 1], sobra: Math.hypot(AVX - f[0], AVY - f[1]) };
})();

function emRota(s: number): Ponto {
  const { p, L, fim, sobra } = ROTA;
  if (s >= fim) {
    const f = p[p.length - 1];
    const u = Math.min(1, (s - fim) / sobra);
    return [f[0] + (AVX - f[0]) * u, f[1] + (AVY - f[1]) * u, f[2]];
  }
  let i = 1;
  while (L[i] < s) i++;
  const u = (s - L[i - 1]) / (L[i] - L[i - 1]);
  const a = p[i - 1];
  const b = p[i];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function fita(a: number, b: number) {
  if (b - a < 1) return { d: "M0 0", x: "-50", y: "0", r: "0" };
  const pts: number[][] = [];
  const n = Math.max(6, Math.ceil((b - a) / 4));
  for (let i = 0; i <= n; i++) {
    const s = a + ((b - a) * i) / n;
    const q = emRota(s);
    const o = emRota(Math.max(0, s - 1));
    const e = emRota(Math.min(ROTA.fim, s + 1));
    const h = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1;
    const w = q[2] * (a < ROTA.ini - 1 ? Math.min(1, (s - a) / 70) : 1);
    pts.push([q[0], q[1], (-(e[1] - o[1]) / h) * w, ((e[0] - o[0]) / h) * w, w]);
  }
  const f = pts[n];
  const g = (v: number) => v.toFixed(1);
  const ida = pts.map((q) => g(q[0] + q[2]) + " " + g(q[1] + q[3])).join("L");
  const volta = pts.reverse().map((q) => g(q[0] - q[2]) + " " + g(q[1] - q[3])).join("L");
  return { d: "M" + ida + "L" + volta + "Z", x: g(f[0]), y: g(f[1]), r: g(f[4]) };
}

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const solta = (x: number) => 1 - Math.pow(1 - x, 3);
const suave = (x: number) => x * x * (3 - 2 * x);

type Pecas = Record<string, HTMLElement | SVGElement | null>;

function quadro(r: Pecas, t: number) {
  const tr = (k: string, v: string) => {
    const e = r[k];
    if (e) e.style.transform = v;
  };
  const op = (k: string, v: number) => {
    const e = r[k];
    if (e) e.style.opacity = String(v);
  };
  const S = Math.sin;
  const sobe = seg(t, 40, 980), alto = 1 - Math.pow(1 - sobe, 3.4), vel = Math.pow(1 - sobe, 2.4), leve = suave(seg(t, 620, 1250)), voo = seg(t, 1130, 2060);
  tr('bot', 'translateY(' + (640 * (1 - alto) - S(Math.PI * Math.pow(seg(t, 260, 1300), .8)) * 30 - S((t - 1000) / 430) * 9 * suave(seg(t, 1000, 1500))).toFixed(1) + 'px) rotate(' + (9 * vel - S((t - 500) / 560) * 4.5 * leve).toFixed(2) + 'deg) scale(' + (1 - .07 * vel).toFixed(3) + ',' + (1 + .09 * vel).toFixed(3) + ')');
  const s = (1 - Math.pow(1 - voo, 1.75)) * (ROTA.fim + ROTA.sobra), q = emRota(s), o = emRota(Math.max(0, s - 2)), e = emRota(s + 2);
  const chega = suave(seg(s, ROTA.fim - 24, ROTA.fim + ROTA.sobra)), ang = (Math.atan2(e[1] - o[1], e[0] - o[0]) * 57.2958 + 90) * (1 - chega), z = 1.6 - .6 * suave(voo);
  tr('aviao', 'translate(' + (q[0] - 18.5).toFixed(1) + 'px,' + (q[1] - 20.9).toFixed(1) + 'px) rotate(' + (voo >= 1 ? 0 : ang).toFixed(1) + 'deg) scale(' + z.toFixed(3) + ')');
  const b = Math.max(0, s - ROTA.sobra), cauda = Math.min(ROTA.ini, Math.max(0, b - (170 - (170 - (ROTA.fim - ROTA.ini)) * suave(voo)))), f = fita(voo >= 1 ? ROTA.ini : cauda, b);
  if (r.rastro) r.rastro.setAttribute('d', f.d); if (r.ponta) { r.ponta.setAttribute('cx', f.x); r.ponta.setAttribute('cy', f.y); r.ponta.setAttribute('r', f.r); }
  const atento = suave(seg(t, 1120, 1320)) * (1 - suave(seg(t, 2040, 2200))), lx = Math.max(-1, Math.min(1, (q[0] - 185) / 130)) * atento;
  const aceno = suave(seg(t, 780, 940)) * (1 - suave(seg(t, 1880, 2080))), inercia = S(seg(t, 380, 1000) * Math.PI) * 9;
  tr('bracoD', 'rotate(' + (24 * vel - inercia + (6 - Math.cos((t - 780) / 57) * 13) * aceno + S(t / 400) * 3 * leve).toFixed(1) + 'deg)');
  tr('bracoE', 'rotate(' + (-24 * vel + inercia - 13 * leve + S(t / 380 + 1) * 4 * leve).toFixed(1) + 'deg)');
  tr('pernaE', 'rotate(' + (-12 * vel + S(t / 330) * 7 * leve).toFixed(1) + 'deg)'); tr('pernaD', 'rotate(' + (9 * vel + S(t / 330 + 2.2) * 6 * leve).toFixed(1) + 'deg)');
  tr('cabeca', 'translateY(' + (5 * vel + 2 * atento).toFixed(1) + 'px) rotate(' + (-5 * vel + lx * 6 + S((t - 700) / 380) * 2.5 * leve * (1 - atento)).toFixed(2) + 'deg)');
  const treme = -6 * vel + S(t / 210) * 2 * leve; tr('antE', 'rotate(' + treme.toFixed(1) + 'deg)'); tr('antD', 'rotate(' + treme.toFixed(1) + 'deg)');
  const aberto = t > 1080 && t < 2080; op('olhos', aberto ? 1 : 0); op('feliz', aberto ? 0 : 1);
  if (r.olhar) r.olhar.setAttribute('transform', 'translate(' + (lx * 34).toFixed(1) + ' ' + (20 * atento).toFixed(1) + ')');
  const pis = Math.max(S(seg(t, 1080, 1190) * Math.PI / 2 + Math.PI / 2), S(seg(t, 1560, 1690) * Math.PI)), pc = Math.max(.08, 1 - pis); if (r.pisca) r.pisca.setAttribute('transform', 'translate(0 ' + (285 * (1 - pc)).toFixed(1) + ') scale(1 ' + pc.toFixed(3) + ')');
  const lg = solta(seg(t, 860, 1220)); tr('texto', 'translateY(' + (26 * (1 - lg)).toFixed(1) + 'px) scale(' + (.9 + .1 * lg).toFixed(3) + ')'); op('texto', lg); op('by', .8 * lg);
}

const peca = (left: number, top: number, w: number, h: number, origem?: string): React.CSSProperties => ({
  position: "absolute",
  left,
  top,
  width: w,
  height: h,
  maxWidth: "none",
  transformOrigin: origem
});

/** `onFim` é chamado uma única vez: no fim da cena, no toque ou se ela não puder rodar. */
export function AberturaVoo({ onFim }: { onFim: () => void }) {
  const pecas = useRef<Pecas>({});
  const fim = useRef(onFim);
  fim.current = onFim;
  const ref = (k: string) => (e: HTMLElement | SVGElement | null) => {
    pecas.current[k] = e;
  };

  useEffect(() => {
    let vivo = true;
    let raf = 0;
    let ajuste = 0;
    const acabar = () => {
      if (!vivo) return;
      vivo = false;
      fim.current();
    };
    const palco = pecas.current.palco;
    const caber = () => {
      if (!palco) return;
      const escala = Math.min(window.innerWidth / LARGURA, window.innerHeight / ALTURA);
      palco.style.transform = `translate(-50%, -50%) scale(${escala})`;
    };
    caber();
    window.addEventListener("resize", caber);
    quadro(pecas.current, 0);

    // Espera as peças carregarem para o Copiloto não aparecer em pedaços — mas
    // nunca mais que 1,2 s: numa rede ruim é melhor entrar no app.
    const imagens = Array.from(palco?.querySelectorAll("img") ?? []) as HTMLImageElement[];
    const prontas = Promise.all(imagens.map((m) => (m.decode ? m.decode() : Promise.resolve()))).then(() => true, () => false);
    const limite = new Promise<boolean>((ok) => {
      ajuste = window.setTimeout(() => ok(false), 1200);
    });
    Promise.race([prontas, limite]).then((ok) => {
      if (!vivo) return;
      if (!ok) return acabar();
      let t0 = 0;
      const passo = (agora: number) => {
        if (!vivo) return;
        if (!t0) t0 = agora;
        const t = Math.min(agora - t0, FIM);
        quadro(pecas.current, t);
        if (t < FIM) raf = requestAnimationFrame(passo);
        else acabar();
      };
      raf = requestAnimationFrame(passo);
    });
    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      clearTimeout(ajuste);
      window.removeEventListener("resize", caber);
    };
  }, []);

  return (
    <div onClick={() => fim.current()} style={{ position: "absolute", inset: 0, overflow: "hidden", cursor: "pointer" }}>
      <div ref={ref("palco")} style={{ position: "absolute", left: "50%", top: "50%", width: LARGURA, height: ALTURA, transform: "translate(-50%, -50%)" }}>
        <div ref={ref("bot")} style={{ ...peca(48.6, 150, 286.7, 305, "50% 55%"), transform: "translateY(700px)" }}>
          <img ref={ref("pernaE")} src={IMG + "perna-e.webp"} alt="" style={peca(45.4, 220.8, 83, 66.8, "56.7px 6.4px")} />
          <img ref={ref("pernaD")} src={IMG + "perna-d.webp"} alt="" style={peca(139.7, 223, 65.9, 82, "40.3px 7.3px")} />
          <img src={IMG + "corpo.webp"} alt="" style={peca(86.9, 144.9, 110.1, 114.7)} />
          <div ref={ref("cabeca")} style={peca(0, 0, 286.7, 305, "147.9px 158.6px")}>
            <img ref={ref("antE")} src={IMG + "ant-e.webp"} alt="" style={peca(57, 0, 20.7, 47.6, "5.8px 57.9px")} />
            <img ref={ref("antD")} src={IMG + "ant-d.webp"} alt="" style={peca(217.8, 9.8, 19.8, 37.8, "9.5px 52.8px")} />
            <img src={IMG + "cabeca.webp"} alt="" style={peca(38.7, 4, 206.2, 157.7)} />
            <img ref={ref("feliz")} src={IMG + "feliz.webp"} alt="" style={peca(112.2, 73.5, 87.5, 52.2)} />
            <svg ref={ref("olhos")} width="286.7" height="305" viewBox="0 0 940 1000" style={{ position: "absolute", left: 0, top: 0, opacity: 0, maxWidth: "none" }}>
              <g ref={ref("olhar")}>
                <g ref={ref("pisca")}>
                  <ellipse cx="418" cy="282" rx="32" ry="44" fill="#14c4ff" />
                  <ellipse cx="606" cy="288" rx="31" ry="43" fill="#14c4ff" />
                  <circle cx="430" cy="264" r="10" fill="#d6f6ff" />
                  <circle cx="617" cy="270" r="10" fill="#d6f6ff" />
                </g>
                <path d="M474 372Q510 386 546 374Q540 408 509 407Q479 406 474 372Z" fill="#14a5ff" />
              </g>
            </svg>
          </div>
          <img ref={ref("bracoE")} src={IMG + "braco-e.webp"} alt="" style={peca(0, 83.9, 104.3, 107.4, "95.2px 85.4px")} />
          <img ref={ref("bracoD")} src={IMG + "braco-d.webp"} alt="" style={peca(183, 93.3, 103.7, 96.1, "8.5px 76.9px")} />
        </div>
        <img ref={ref("texto")} src={IMG + "texto.webp"} alt="" style={{ ...peca(80, 520, 230, 95.2), opacity: 0 }} />
        <svg width={LARGURA} height={ALTURA} viewBox="0 0 390 844" style={{ position: "absolute", inset: 0, overflow: "visible", maxWidth: "none" }}>
          <path ref={ref("rastro")} d="M0 0" fill="#fff" />
          <circle ref={ref("ponta")} cx={-50} cy={0} r={0} fill="#fff" />
        </svg>
        <img ref={ref("aviao")} src={IMG + "aviao.webp"} alt="" style={{ ...peca(0, 0, 37, 41.8), transform: "translate(-120px, 700px)" }} />
        <img ref={ref("by")} src={IMG + "by-decola.webp"} alt="" style={{ position: "absolute", left: 145, bottom: 54, width: 100, opacity: 0, maxWidth: "none" }} />
      </div>
    </div>
  );
}
