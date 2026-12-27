import Link from "next/link";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { COOKIE_DO_TEMA, lerTema } from "@/lib/site/tema-aluno";

// ============================================================================
// MOLDURA DAS PÁGINAS AVULSAS DO ALUNO (itens 10 e 11)
//
// Rotas próprias do Next (Atividades, sessão do cronograma, simulado, revisão),
// fora do app imersivo (decola-app.tsx). A casca é a mesma das telas de lá:
// botão de voltar à esquerda, título na mesma linha, cartões arredondados e o
// tema claro ou escuro que o aluno escolheu.
//
// É só moldura. Nada aqui sabe o que as páginas calculam ou mostram — a
// estrutura, a lógica e o conteúdo delas continuam exatamente como estavam.
// ============================================================================

export function PaginaAluno({
  titulo,
  descricao,
  children,
  voltarPara = "/aluno",
  rotuloVoltar = "Voltar ao painel"
}: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
  /** Destino do botão de voltar — telas internas voltam para a sua lista. */
  voltarPara?: string;
  rotuloVoltar?: string;
}) {
  return (
    <div data-tema-aluno={lerTema(cookies().get(COOKIE_DO_TEMA)?.value) ?? "dark"} className="min-h-screen bg-app-bg text-app-txt">
      <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-[18px] pb-2.5 pt-3.5 sm:pt-6">
        <Link
          href={voltarPara}
          aria-label={rotuloVoltar}
          title={rotuloVoltar}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-app-chip text-app-txt"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="min-w-0 flex-1 font-display text-lg font-extrabold leading-snug sm:text-xl">{titulo}</h1>
      </header>

      <main className="mx-auto w-full max-w-3xl px-[18px] pb-16 pt-1">
        {descricao && <p className="mb-4 text-[13px] font-semibold leading-relaxed text-app-sub">{descricao}</p>}
        {children}
      </main>
    </div>
  );
}

/** O mesmo cartão das telas do app. */
export function CartaoAluno({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[20px] border border-app-line bg-app-card p-5 ${className}`}>{children}</div>;
}
