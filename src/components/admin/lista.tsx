"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/admin/icon";

// As peças das telas de conteúdo (aulas, PDFs, links, simulados...): a linha
// da lista, os botões dela e o formulário ao lado. Eram repetidas à mão em
// cada tela, e todas espremiam título e botões numa linha só.

/**
 * Um registro da lista. No celular o título ocupa a largura toda e as ações
 * ficam na linha de baixo; no computador, tudo lado a lado.
 */
export function LinhaDeConteudo({
  icone,
  tom = "azul",
  marca,
  titulo,
  detalhe,
  aviso,
  situacao,
  children
}: {
  icone?: string;
  tom?: "azul" | "vermelho";
  /** No lugar do ícone (a cor de um banner, por exemplo). */
  marca?: ReactNode;
  titulo: ReactNode;
  detalhe?: ReactNode;
  aviso?: ReactNode;
  /** Texto curto ao lado do interruptor: "Ativo", "Oculto". */
  situacao?: ReactNode;
  /** Interruptor e botões. */
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3 border-b border-navy-dark/10 px-4 py-3.5 last:border-0">
      {marca ?? (
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            tom === "vermelho" ? "bg-red/10 text-red" : "bg-blue-soft text-navy"
          }`}
        >
          <Icon name={icone ?? "file"} size={18} />
        </span>
      )}
      <div className="min-w-0 flex-1 md:flex md:items-center md:gap-4">
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-bold leading-snug text-navy-dark">{titulo}</p>
          {detalhe && <p className="mt-0.5 break-words text-[13px] font-medium text-navy-dark/70">{detalhe}</p>}
          {aviso && <p className="mt-1 text-[13px] font-semibold text-orange-dark">{aviso}</p>}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 md:mt-0 md:flex-nowrap">
          {situacao && <span className="mr-auto text-[13px] font-semibold md:mr-0">{situacao}</span>}
          {children}
        </div>
      </div>
    </div>
  );
}

/** Editar, duplicar, excluir: 40px no celular, para o dedo acertar. */
export function BotaoIcone({
  icone,
  titulo,
  onClick,
  tom = "neutro"
}: {
  icone: string;
  titulo: string;
  onClick: () => void;
  tom?: "neutro" | "perigo" | "certo";
}) {
  const cor =
    tom === "perigo" ? "bg-red/10 text-red" : tom === "certo" ? "bg-green/10 text-green" : "bg-navy-dark/5 text-navy-dark/80";
  return (
    <button
      type="button"
      onClick={onClick}
      title={titulo}
      aria-label={titulo}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl lg:h-9 lg:w-9 ${cor}`}
    >
      <Icon name={icone} size={16} />
    </button>
  );
}

/**
 * O formulário de adicionar/editar. No computador fica sempre aberto ao lado
 * da lista. No celular começa fechado, para a lista aparecer primeiro, e abre
 * sozinho quando se toca em editar: antes o formulário preenchia lá em cima,
 * fora da vista, e parecia que o toque não tinha funcionado.
 */
export function FormularioLateral({
  titulo,
  editando,
  children
}: {
  titulo: string;
  /** Id do registro em edição, ou vazio quando é um cadastro novo. */
  editando: string | null | undefined;
  children: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editando) return;
    setAberto(true);
    // Só rola quando o formulário não está ao lado da lista (abaixo de `xl`).
    if (window.matchMedia("(max-width: 1279px)").matches) {
      caixa.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [editando]);

  return (
    <div
      ref={caixa}
      className="scroll-mt-28 self-start rounded-2xl border border-navy-dark/10 bg-white p-4 sm:p-[18px] xl:sticky xl:top-7 xl:max-h-[calc(100vh-56px)] xl:overflow-y-auto"
    >
      <h2 className="hidden text-base font-extrabold text-navy-dark xl:block">{titulo}</h2>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        className="flex min-h-9 w-full items-center gap-2.5 text-left text-base font-extrabold text-navy-dark xl:hidden"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange text-white">
          <Icon name={editando ? "pencil" : "plus"} size={17} strokeWidth={2.6} />
        </span>
        <span className="flex-1">{titulo}</span>
        <Icon name="chevR" size={16} className={`transition-transform ${aberto ? "-rotate-90" : "rotate-90"}`} />
      </button>
      <div className={`${aberto ? "block" : "hidden"} xl:block`}>{children}</div>
    </div>
  );
}
