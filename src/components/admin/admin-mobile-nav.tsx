"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { Icon } from "@/components/admin/icon";
import { AREAS, ondeEstou } from "@/components/admin/navegacao";

// A navegação do painel no celular e no tablet (abaixo de `lg`, onde a barra
// lateral não cabe):
//
//   • embaixo, as cinco áreas, ao alcance do polegar;
//   • no topo, as telas da área aberta, para trocar sem abrir menu;
//   • em "Menu", tudo de uma vez, com uma linha dizendo o que cada tela faz.
export function AdminMobileNav({ nome }: { nome: string }) {
  const caminho = usePathname() ?? "/admin";
  const { area, item: atual } = ondeEstou(caminho);
  const [aberto, setAberto] = useState(false);
  const abaAtiva = useRef<HTMLAnchorElement>(null);

  // Trocar de tela fecha o menu e traz a aba dela para a vista.
  useEffect(() => {
    setAberto(false);
    const aba = abaAtiva.current;
    const trilho = aba?.parentElement;
    if (aba && trilho) trilho.scrollLeft = aba.offsetLeft - (trilho.clientWidth - aba.clientWidth) / 2;
  }, [caminho]);

  // Com o menu aberto, a página de trás não rola, e Esc fecha.
  useEffect(() => {
    if (!aberto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  return (
    <div className="lg:hidden">
      <header className="fixed inset-x-0 top-0 z-40 bg-navy text-white">
        <div className="flex h-14 items-center gap-3 px-4">
          <Image src="/assets/voo/logo.webp" alt="Decola Med" width={77} height={32} className="h-8 w-auto shrink-0" />
          <p className="min-w-0 flex-1 truncate font-display text-base font-extrabold">{area.label}</p>
          <button
            type="button"
            onClick={() => setAberto(true)}
            aria-expanded={aberto}
            className="flex h-10 items-center gap-2 rounded-xl bg-white/10 px-3.5 text-sm font-bold"
          >
            <span aria-hidden="true" className="flex w-4 flex-col gap-[3px]">
              <span className="h-0.5 rounded bg-white" />
              <span className="h-0.5 rounded bg-white" />
              <span className="h-0.5 rounded bg-white" />
            </span>
            Menu
          </button>
        </div>
        {area.itens.length > 1 && (
          <nav aria-label={`Telas de ${area.label}`} className="sem-barra relative flex gap-1.5 overflow-x-auto px-4 pb-2.5">
            {area.itens.map((i) => {
              const ativo = i.href === atual.href;
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  ref={ativo ? abaAtiva : undefined}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-bold ${
                    ativo ? "bg-white text-navy-dark" : "bg-white/10 text-white"
                  }`}
                >
                  {i.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
      {/* O cabeçalho é fixo: este espaço impede que ele cubra o conteúdo. */}
      <div aria-hidden="true" className={area.itens.length > 1 ? "h-[102px]" : "h-14"} />

      <nav
        aria-label="Áreas do painel"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-navy-dark/10 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        {AREAS.map((a) => {
          const ativa = a.id === area.id;
          return (
            <Link
              key={a.id}
              href={a.itens[0].href}
              aria-current={ativa ? "true" : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-bold ${
                ativa ? "text-orange-dark" : "text-navy-dark/70"
              }`}
            >
              <Icon name={a.icon} size={21} />
              {a.id === "configuracoes" ? "Ajustes" : a.label}
            </Link>
          );
        })}
      </nav>

      {aberto && (
        <div role="dialog" aria-modal="true" aria-label="Menu do painel" className="fixed inset-0 z-50 flex flex-col bg-sky">
          <div className="flex h-14 shrink-0 items-center justify-between bg-navy px-4 text-white">
            <p className="min-w-0 truncate font-display text-base font-extrabold">Olá, {nome}</p>
            <button
              type="button"
              autoFocus
              onClick={() => setAberto(false)}
              className="flex h-10 items-center gap-2 rounded-xl bg-white/10 px-3.5 text-sm font-bold"
            >
              <Icon name="x" size={15} /> Fechar
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-8 pt-4">
            {AREAS.map((a) => (
              <section key={a.id} className="mb-5">
                {a.itens.length > 1 && <h2 className="mb-2 font-display text-sm font-extrabold text-navy-dark">{a.label}</h2>}
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  {a.itens.map((i) => {
                    const ativo = i.href === atual.href;
                    return (
                      <Link
                        key={i.href}
                        href={i.href}
                        onClick={() => setAberto(false)}
                        aria-current={ativo ? "page" : undefined}
                        className={`rounded-2xl border bg-white p-3 ${a.itens.length === 1 ? "col-span-2 md:col-span-3" : ""} ${
                          ativo ? "border-orange" : "border-navy-dark/10"
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm font-bold text-navy-dark">
                          <Icon name={i.icon} size={17} className={`shrink-0 ${ativo ? "text-orange" : "text-navy"}`} />
                          <span className="min-w-0">{i.label}</span>
                        </span>
                        <span className="mt-1 block text-xs leading-snug text-navy-dark/70">{i.descricao}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
            <div className="flex items-center justify-between gap-3 border-t border-navy-dark/10 pt-4">
              <Link href="/preview-aluno" target="_blank" className="flex h-11 items-center gap-2 text-sm font-bold text-navy">
                <Icon name="plane" size={16} className="text-orange" /> Ver app do aluno
              </Link>
              <LogoutButton />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
