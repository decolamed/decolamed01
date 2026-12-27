"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/admin/icon";
import { AREAS, ondeEstou } from "@/components/admin/navegacao";

/** A navegação da barra lateral, no computador. */
export function MenuLateral() {
  const { item: atual } = ondeEstou(usePathname() ?? "/admin");

  const ativoRef = useRef<HTMLAnchorElement>(null);

  // Em janela baixa a barra rola por dentro: traz o item da tela para a vista.
  useEffect(() => {
    ativoRef.current?.scrollIntoView({ block: "nearest" });
  }, [atual.href]);

  return (
    <nav aria-label="Menu do painel" className="mt-3 space-y-2.5">
      {AREAS.map((area) => (
        <div key={area.id}>
          {area.itens.length > 1 && <p className="mb-1 px-3 text-xs font-bold text-white/55">{area.label}</p>}
          <div className="space-y-0.5">
            {area.itens.map((item) => {
              const ativo = item.href === atual.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={ativo ? ativoRef : undefined}
                  title={item.descricao}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-[7px] text-[13px] font-semibold ${
                    ativo ? "bg-orange text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon name={item.icon} size={16} className="shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
