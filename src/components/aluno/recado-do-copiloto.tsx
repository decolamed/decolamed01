import type { ReactNode } from "react";

/** Mensagem de lista vazia ou de fim, com o Copiloto no lugar do emoji. */
export function RecadoDoCopiloto({ pose, titulo, children }: { pose: "comemorando" | "pensando" | "ideia" | "orgulhoso"; titulo: string; children?: ReactNode }) {
  return (
    <div className="rounded-[20px] border border-app-line bg-app-card px-6 py-8 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- arquivo estático, sem ganho com next/image */}
      <img src={`/assets/mascote/copiloto-${pose}.png`} alt="" width={96} height={96} className="mx-auto h-24 w-24 object-contain" />
      <h2 className="mt-3 font-display text-xl font-extrabold text-app-txt">{titulo}</h2>
      {children}
    </div>
  );
}
