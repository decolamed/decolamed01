"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MarcaCarregando, AZUL_MARCA } from "./marca-carregando";
import { AberturaVoo } from "./aluno/voo/abertura-voo";

// Tela de abertura exibida a cada carregamento novo do app (não usa
// localStorage de propósito — o pedido foi "sempre que o app for
// iniciado", não só na primeira visita).
//
// Desde a 3.0 ela tem duas versões:
//
//   - COMPLETA: o Copiloto salta e o avião desenha a logo (2,6 s). Só na área
//     do aluno e no login, e uma vez por sessão do navegador. O app navega
//     recarregando a página em vários pontos (sessão de questões, Raio-X,
//     Desempenho); repetir 2,6 s de animação em cada volta atrapalharia o
//     estudo.
//   - CURTA: a marca parada, como sempre foi. Todo o resto.
//
// O fade em si é feito por animação CSS (`.dm-splash*` em globals.css), não por
// estado do React: como essa camada cobre a tela inteira com z-index alto,
// um fade dependente de JS prenderia o usuário numa tela azul inerte caso
// a hidratação falhasse. Aqui o React só remove o nó depois que a animação
// já terminou.
//
// ---------------------------------------------------------------------------
// POR QUE O FUNDO É CHAPADO, E NÃO UM GRADIENTE
//
// Instalado como PWA, o app abre em duas etapas que o usuário enxergava como
// duas telas de carregamento seguidas:
//
//   1. Android/iOS desenham um splash próprio, a partir do `background_color`
//      e do ícone do manifesto. Isso acontece ANTES de qualquer código nosso
//      rodar e NÃO pode ser desativado num app standalone.
//   2. Só então o app carrega e esta splash aparece.
//
// Como a etapa 1 é um azul chapado (#01395E) e esta tela usava um gradiente
// (#0d4a79 → #01395E), a troca entre as duas era visível — daí a impressão de
// "tela azul padrão, depois a splash By Decola". Usando exatamente a mesma cor
// do manifesto, a passagem de uma para a outra fica imperceptível e o usuário
// vê uma única tela.
//
// Ou seja: a cor aqui está amarrada ao manifesto. Trocar uma sem a outra faz
// o problema voltar.
// ---------------------------------------------------------------------------

const DURACAO_VISIVEL_MS = 700;
const DURACAO_FADE_MS = 400;
const CHAVE_SESSAO = "decola:abertura-vista";

type Modo = "espera" | "completa" | "curta" | "saindo" | "fora";

/** A versão completa cabe agora? Também marca a sessão, para não repetir. */
function podeSerCompleta(): boolean {
  const caminho = window.location.pathname;
  if (!caminho.startsWith("/aluno") && !caminho.startsWith("/login")) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    if (sessionStorage.getItem(CHAVE_SESSAO)) return false;
    sessionStorage.setItem(CHAVE_SESSAO, "1");
    return true;
  } catch {
    // Sem sessionStorage (modo privado antigo) não há como saber se já foi
    // vista: fica a curta, para não repetir a longa a cada página.
    return false;
  }
}

export function SplashScreen() {
  const [modo, setModo] = useState<Modo>("espera");
  const camada = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Hidratação tardia: a camada já sumiu sozinha pelo CSS. Reaparecer agora
    // cobriria um app que o usuário já está usando.
    if (camada.current && Number(getComputedStyle(camada.current).opacity) < 0.99) return setModo("fora");
    setModo(podeSerCompleta() ? "completa" : "curta");
  }, []);

  useEffect(() => {
    if (modo === "curta") {
      const t = setTimeout(() => setModo("fora"), DURACAO_VISIVEL_MS + DURACAO_FADE_MS);
      return () => clearTimeout(t);
    }
    if (modo === "saindo") {
      const t = setTimeout(() => setModo("fora"), 240);
      return () => clearTimeout(t);
    }
  }, [modo]);

  const encerrar = useCallback(() => setModo("saindo"), []);

  if (modo === "fora") return null;

  return (
    <div
      ref={camada}
      aria-hidden="true"
      className={{ curta: "dm-splash", saindo: "dm-splash-saindo", completa: "dm-splash-voo", espera: "dm-splash-espera" }[modo]}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: AZUL_MARCA,
        pointerEvents: modo === "completa" ? "auto" : "none"
      }}
    >
      {modo === "completa" || modo === "saindo" ? <AberturaVoo onFim={encerrar} /> : (
        // Na espera a marca só entra se o app demorar a responder: numa rede
        // boa ela piscaria por um instante antes de o Copiloto saltar.
        <div className={modo === "espera" ? "dm-splash-marca" : undefined}>
          <MarcaCarregando />
        </div>
      )}
    </div>
  );
}
