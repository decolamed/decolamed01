import type { ReactNode } from "react";
import { Icon } from "@/components/admin/icon";

/**
 * Uma seção que abre no toque. Para telas com muitos assuntos (Configurações,
 * a ficha do aluno): em vez de uma página de várias telas de altura, uma lista
 * do que existe, e cada assunto abre no lugar.
 *
 * `<details>` nativo: funciona com teclado e leitor de tela, e o formulário lá
 * dentro é o mesmo, aberto ou fechado.
 */
export function SecaoRecolhivel({
  id,
  icone,
  titulo,
  resumo,
  aberta = false,
  children
}: {
  id?: string;
  icone: string;
  titulo: string;
  /** Uma linha: o que se ajusta aqui. */
  resumo: ReactNode;
  aberta?: boolean;
  children: ReactNode;
}) {
  return (
    <details id={id} open={aberta} className="group/secao scroll-mt-28 rounded-2xl border border-navy-dark/10 bg-white">
      <summary className="flex cursor-pointer items-center gap-3 rounded-2xl p-4 hover:bg-navy/[0.03]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-soft text-navy">
          <Icon name={icone} size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-extrabold leading-tight text-navy-dark">{titulo}</span>
          <span className="mt-0.5 block text-[13px] font-medium leading-snug text-navy-dark/70">{resumo}</span>
        </span>
        <Icon
          name="chevR"
          size={16}
          className="shrink-0 rotate-90 text-navy-dark/70 transition-transform group-open/secao:-rotate-90"
        />
      </summary>
      <div className="border-t border-navy-dark/10 p-4 sm:p-5">{children}</div>
    </details>
  );
}
