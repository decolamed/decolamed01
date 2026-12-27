"use client";

import { useEffect, useRef, useState } from "react";
import { botaoLaranja, limpo } from "@/components/aluno/voo/pecas";
import { CENAS } from "./cenas";

// Onboarding genérico (sem depender de sessão/dados de aluno) — por isso
// pode ser mostrado tanto ANTES do login (primeiro acesso ao site, ver
// OnboardingGate) quanto de dentro do app já autenticado (botão em
// Configurações), com o mesmo componente e o mesmo conteúdo.
const SLIDES = [
  {
    titulo: "Bem-vindo à Decola Med",
    texto: "Aulas, questões, flashcards e simulados para o vestibular de Medicina da FACAPE, tudo num só lugar."
  },
  {
    titulo: "Uma missão por dia",
    texto: "Seu cronograma mostra o que estudar hoje. No Voo Guiado, o Copiloto ajusta a rota ao seu desempenho."
  },
  {
    titulo: "Treine do jeito da prova",
    texto: "Responda questões, revise com flashcards e faça simulados com nota pelos pesos oficiais."
  },
  {
    titulo: "Leve no seu celular",
    texto: "Depois de entrar, instale a Decola Med como aplicativo e abra direto da tela inicial."
  }
];

const DESLIZE_MINIMO = 45;

export function OnboardingCarousel({ onFinish }: { onFinish: () => void }) {
  const [passo, setPasso] = useState(0);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const slide = SLIDES[passo];
  const Cena = CENAS[passo];
  const ultimo = passo === SLIDES.length - 1;
  const ir = (n: number) => setPasso(Math.max(0, Math.min(SLIDES.length - 1, n)));

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setPasso((p) => Math.min(SLIDES.length - 1, p + 1));
      if (e.key === "ArrowLeft") setPasso((p) => Math.max(0, p - 1));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  return (
    <div
      onTouchStart={(e) => (toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const t = toque.current;
        toque.current = null;
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x;
        const dy = e.changedTouches[0].clientY - t.y;
        if (Math.abs(dx) > DESLIZE_MINIMO && Math.abs(dx) > Math.abs(dy) * 1.5) ir(passo + (dx < 0 ? 1 : -1));
      }}
      style={{ position: "fixed", inset: 0, zIndex: 999, display: "flex", flexDirection: "column", alignItems: "center", overflow: "hidden", color: "#fff", background: "linear-gradient(180deg,#01395E 0%,#06263f 100%)" }}
    >
      <div style={{ width: "100%", maxWidth: 460, flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "18px 24px 26px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
          <img src="/assets/voo/logo.webp" alt="Decola Med" style={{ height: 34, width: "auto" }} />
          {ultimo ? null : (
            <button type="button" onClick={onFinish} style={{ ...limpo, minHeight: 44, padding: "0 4px", fontSize: 14, fontWeight: 700, color: "#b9d3e6" }}>
              Pular
            </button>
          )}
        </div>

        {/* A chave remonta a cena, e é isso que faz a animação de entrada rodar. */}
        <div key={passo} style={{ flex: "1 1 0", minHeight: 0, maxHeight: 400, margin: "10px 0 6px" }}>
          <Cena />
        </div>

        <div aria-live="polite" style={{ textAlign: "center", minHeight: 108 }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>{slide.titulo}</h2>
          <p style={{ margin: "10px auto 0", maxWidth: 340, fontSize: 15, fontWeight: 500, lineHeight: 1.5, color: "#d3e4f0" }}>{slide.texto}</p>
        </div>

        <div style={{ display: "flex", justifyContent: "center", margin: "8px 0 12px" }}>
          {SLIDES.map((s, i) => (
            <button key={s.titulo} type="button" aria-label={`Ir para ${i + 1} de ${SLIDES.length}: ${s.titulo}`} aria-current={i === passo} onClick={() => ir(i)} style={{ ...limpo, padding: "12px 5px" }}>
              <span style={{ display: "block", height: 9, width: i === passo ? 28 : 9, borderRadius: 9, background: i === passo ? "#F36C21" : "rgba(191,221,242,.3)", transition: "width .25s" }} />
            </button>
          ))}
        </div>

        <button type="button" onClick={() => (ultimo ? onFinish() : ir(passo + 1))} style={botaoLaranja}>
          {ultimo ? "Começar" : "Próximo"}
        </button>
      </div>
    </div>
  );
}
