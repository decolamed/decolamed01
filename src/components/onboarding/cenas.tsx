import type React from "react";
import { AVIAO, LARANJA } from "@/components/aluno/voo/pecas";

// Ilustrações do carrossel de entrada. Tudo em SVG com o mesmo quadro
// (320 × 300): a cena encolhe inteira no celular pequeno, sem recorte.

const AZUL = "#0d4a79";
const CLARO = "#F2F7FB";
const NAVY = "#01395E";
const VERDE = "#1fa565";
const fonte = { fontFamily: "inherit" } as const;

const boia = (seg: number, atraso = 0): React.CSSProperties => ({ animation: `voo-boia ${seg}s ${atraso}s ease-in-out infinite` });
const entra = (atraso: number): React.CSSProperties => ({ transformBox: "fill-box", transformOrigin: "center", animation: `voo-pop .5s ${atraso}s ease-out backwards` });

function Quadro({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 320 300" role="img" aria-label={rotulo} style={{ ...fonte, width: "100%", height: "100%", overflow: "visible" }}>
      {children}
    </svg>
  );
}

const Nuvem = ({ x, y, s, o, seg }: { x: number; y: number; s: number; o: number; seg: number }) => (
  <g style={boia(seg)}>
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M14 40a14 14 0 0 1 2-28a20 20 0 0 1 37-5a16 16 0 0 1 21 14a10 10 0 0 1-1 19z" fill="#fff" opacity={o} />
  </g>
);

const Certo = ({ x, y, cor = "#fff", s = 1 }: { x: number; y: number; cor?: string; s?: number }) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M-5 0.5L-1.5 4L5.5 -4" fill="none" stroke={cor} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />;

function CenaBoasVindas() {
  return (
    <Quadro rotulo="O Copiloto dando as boas-vindas">
      <circle cx={160} cy={156} r={128} fill={AZUL} opacity={0.35} />
      <circle cx={160} cy={156} r={98} fill={AZUL} />
      <Nuvem x={14} y={176} s={1.05} o={0.95} seg={5} />
      <Nuvem x={232} y={118} s={0.8} o={0.55} seg={6} />
      <path d="M28 244C70 300 268 292 292 140" fill="none" stroke="#7fa9c8" strokeWidth={3} strokeDasharray="1 9" strokeLinecap="round" />
      <path d="M28 244C70 300 268 292 292 140" pathLength={100} fill="none" stroke={LARANJA} strokeWidth={4} strokeLinecap="round" strokeDasharray="100 200" style={{ animation: "voo-traca 1.3s ease-out backwards" }} />
      <image href={AVIAO} x={264} y={82} width={58} height={58} transform="rotate(8 293 111)" />
      <g style={entra(0.1)}>
        <image href="/assets/voo/copiloto-pulando.webp" x={72} y={36} width={176} height={220} style={boia(3.4)} />
      </g>
      <Nuvem x={196} y={226} s={1.15} o={1} seg={4.4} />
    </Quadro>
  );
}

function CenaCronograma() {
  const dias = ["S", "T", "Q", "Q", "S", "S", "D"];
  return (
    <Quadro rotulo="Uma semana do cronograma e o cartão da missão do dia">
      <circle cx={160} cy={150} r={128} fill={AZUL} opacity={0.35} />
      <g style={entra(0)}>
        <rect x={20} y={28} width={280} height={82} rx={20} fill="#fff" />
        <text x={38} y={54} fontSize={13} fontWeight={800} fill={NAVY}>
          Sua semana
        </text>
        {dias.map((d, i) => {
          const x = 45 + i * 38.4;
          const feito = i < 3;
          return (
            <g key={i} style={entra(0.15 + i * 0.07)}>
              <rect x={x - 15} y={64} width={30} height={34} rx={11} fill={feito ? VERDE : i === 3 ? LARANJA : i > 4 ? "#fff" : "#e4eef6"} stroke={i > 4 ? "#c9d8e4" : "none"} strokeWidth={1.6} strokeDasharray="3 3" />
              {feito ? <Certo x={x} y={81} /> : <text x={x} y={86} textAnchor="middle" fontSize={13} fontWeight={800} fill={i === 3 ? "#fff" : "#5f7f98"}>{d}</text>}
            </g>
          );
        })}
      </g>
      <g transform="rotate(-3 150 200)">
        <g style={entra(0.35)}>
          <rect x={14} y={126} width={258} height={146} rx={20} fill="#fff" />
          <path d="M14 146a20 20 0 0 1 20-20h218a20 20 0 0 1 20 20v62H14z" fill={AZUL} />
          <text x={32} y={150} fontSize={11.5} fontWeight={700} fill="#b9d3e6">
            Missão do dia
          </text>
          <text x={32} y={188} fontSize={27} fontWeight={900} fill="#fff">
            BIO
          </text>
          <text x={222} y={188} textAnchor="end" fontSize={27} fontWeight={900} fill="#fff">
            QUI
          </text>
          <path d="M94 186Q125 156 156 186" fill="none" stroke="#7fa9c8" strokeWidth={2.6} strokeDasharray="1 7" strokeLinecap="round" />
          <image href={AVIAO} x={110} y={156} width={30} height={30} transform="rotate(90 125 171)" />
          <circle cx={14} cy={208} r={9} fill="#0b3558" />
          <circle cx={272} cy={208} r={9} fill="#0b3558" />
          <path d="M30 208H256" stroke="#c9d8e4" strokeWidth={2} strokeDasharray="6 5" />
          <circle cx={42} cy={230} r={9} fill={VERDE} />
          <Certo x={42} y={230} s={0.75} />
          <rect x={60} y={226} width={104} height={8} rx={4} fill="#c9d8e4" />
          <circle cx={42} cy={253} r={8} fill="none" stroke={LARANJA} strokeWidth={2.4} />
          <rect x={60} y={249} width={78} height={8} rx={4} fill="#c9d8e4" />
        </g>
      </g>
      <g style={entra(0.55)}>
        <image href="/assets/voo/copiloto-laptop.webp" x={206} y={184} width={112} height={120} style={boia(3.6)} />
      </g>
    </Quadro>
  );
}

function CenaTreino() {
  return (
    <Quadro rotulo="Uma questão respondida, um flashcard e um brasão">
      <circle cx={160} cy={150} r={128} fill={AZUL} opacity={0.35} />
      <g transform="rotate(9 230 90)">
        <g style={entra(0.25)}>
          <rect x={166} y={18} width={132} height={116} rx={18} fill={LARANJA} />
          <text x={232} y={42} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#ffe1cf">
            Flashcard
          </text>
          <text x={232} y={65} textAnchor="middle" fontSize={19} fontWeight={900} fill="#fff">
            Mitose
          </text>
        </g>
      </g>
      <g transform="rotate(-3 140 170)">
        <g style={entra(0)}>
          <rect x={18} y={82} width={228} height={192} rx={20} fill="#fff" />
          <rect x={36} y={100} width={66} height={20} rx={10} fill="#dff3e8" />
          <text x={69} y={114} textAnchor="middle" fontSize={11} fontWeight={800} fill="#12794a">
            Biologia
          </text>
          <rect x={36} y={132} width={178} height={8} rx={4} fill="#c9d8e4" />
          <rect x={36} y={147} width={126} height={8} rx={4} fill="#c9d8e4" />
          {["A", "B", "C"].map((l, i) => {
            const certa = i === 1;
            return (
              <g key={l} style={entra(0.3 + i * 0.12)}>
                <rect x={36} y={168 + i * 33} width={192} height={27} rx={10} fill={certa ? VERDE : CLARO} stroke={certa ? "none" : "#dbe6ee"} />
                <text x={52} y={186 + i * 33} textAnchor="middle" fontSize={12} fontWeight={900} fill={certa ? "#fff" : "#5f7f98"}>
                  {l}
                </text>
                <rect x={68} y={178 + i * 33} width={[92, 110, 74][i]} height={7} rx={3.5} fill={certa ? "rgba(255,255,255,.75)" : "#c9d8e4"} />
                {certa ? <Certo x={211} y={181.5 + i * 33} s={0.95} /> : null}
              </g>
            );
          })}
        </g>
      </g>
      <g style={entra(0.7)}>
        <image href="/assets/voo/medalhas/questoes100.svg" x={202} y={184} width={112} height={112} style={boia(3.2)} />
      </g>
    </Quadro>
  );
}

export function CenaInstalar() {
  return (
    <Quadro rotulo="O ícone da Decola Med na tela inicial do celular">
      <circle cx={160} cy={150} r={128} fill={AZUL} opacity={0.35} />
      <g style={entra(0)}>
        <rect x={62} y={10} width={150} height={284} rx={28} fill="#04192b" stroke="#2c628c" strokeWidth={4} />
        <rect x={72} y={20} width={130} height={264} rx={20} fill={AZUL} />
        <rect x={117} y={28} width={40} height={8} rx={4} fill="#04192b" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) =>
          i === 4 ? null : <rect key={i} x={85 + (i % 3) * 38} y={64 + Math.floor(i / 3) * 52} width={28} height={28} rx={9} fill="#fff" opacity={0.16} />
        )}
        <rect x={84} y={240} width={106} height={34} rx={14} fill="#fff" opacity={0.1} />
      </g>
      <g style={entra(0.35)}>
        <g style={boia(3)}>
          <rect x={101} y={94} width={72} height={72} rx={20} fill="#fff" />
          <clipPath id="dm-icone-app">
            <rect x={104} y={97} width={66} height={66} rx={17} />
          </clipPath>
          <image href="/assets/icone-192.png" x={104} y={97} width={66} height={66} clipPath="url(#dm-icone-app)" />
          <circle cx={172} cy={96} r={14} fill={VERDE} stroke="#fff" strokeWidth={3} />
          <Certo x={172} y={96} />
        </g>
      </g>
      <g style={entra(0.55)}>
        <image href="/assets/voo/copiloto-ideia.webp" x={196} y={130} width={118} height={166} style={boia(3.8)} />
      </g>
    </Quadro>
  );
}

export const CENAS = [CenaBoasVindas, CenaCronograma, CenaTreino, CenaInstalar];
