"use client";

import { useEffect, useState } from "react";
import { CenaInstalar } from "@/components/onboarding/cenas";
import { botaoLaranja, cartaoVoo, LARANJA, Traco, type Cores } from "./pecas";

const NO_IPHONE = ["Abra esta página no Safari", "Toque no botão de compartilhar", "Escolha “Adicionar à Tela de Início”"];
const NO_ANDROID = ["Abra o menu ⋮ do navegador", "Toque em “Instalar aplicativo” ou “Adicionar à tela inicial”", "Confirme em “Instalar”"];

/** Configurações → Instalar aplicativo. Só a instalação; o tutorial é outra tela. */
export function InstalarAplicativo({ C, instalado, passoAPasso, instalar }: { C: Cores; instalado: boolean; passoAPasso: boolean; instalar: () => void }) {
  const [iphone, setIphone] = useState(false);
  useEffect(() => setIphone(/iPhone|iPad|iPod/i.test(navigator.userAgent)), []);
  return (
    <div style={{ ...cartaoVoo(C), padding: "20px 18px 22px", textAlign: "center" }}>
      <div style={{ height: 250 }}>
        <CenaInstalar />
      </div>
      <h2 style={{ margin: "16px 0 0", fontSize: 21, fontWeight: 900, lineHeight: 1.2 }}>{instalado ? "Tudo pronto!" : "Decola Med na sua tela inicial"}</h2>
      <p style={{ margin: "8px auto 0", maxWidth: 320, fontSize: 14, fontWeight: 600, lineHeight: 1.5, color: C.sub }}>{instalado ? "O aplicativo já está instalado neste aparelho." : "Abra a plataforma com um toque, direto do celular."}</p>
      {instalado ? (
        <div role="status" style={{ marginTop: 18, minHeight: 50, borderRadius: 16, background: C.greenSoft, color: C.dark ? C.green : "#12794a", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, fontSize: 15, fontWeight: 800 }}>
          <Traco nome="certo" tamanho={18} peso={3.2} />
          Aplicativo já instalado
        </div>
      ) : (
        <button type="button" onClick={instalar} style={{ ...botaoLaranja, marginTop: 18 }}>
          Instalar aplicativo
        </button>
      )}
      {passoAPasso && !instalado ? (
        <div role="status" style={{ marginTop: 18, padding: "14px 16px", borderRadius: 16, background: C.chip, textAlign: "left" }}>
          <p style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, lineHeight: 1.35 }}>Aqui a instalação é pelo navegador:</p>
          {(iphone ? NO_IPHONE : NO_ANDROID).map((t, i) => (
            <div key={t} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "5px 0" }}>
              <span style={{ flexShrink: 0, width: 24, height: 24, borderRadius: 24, background: LARANJA, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900 }}>{i + 1}</span>
              <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.45, paddingTop: 2 }}>{t}</span>
            </div>
          ))}
          <p style={{ margin: "10px 0 0", fontSize: 13, fontWeight: 600, lineHeight: 1.45, color: C.sub }}>Se o ícone da Decola Med já aparece no seu celular, o aplicativo já está instalado.</p>
        </div>
      ) : null}
    </div>
  );
}
