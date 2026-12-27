import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/auth/permissions";
import { LogoutButton } from "@/components/auth/logout-button";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { MenuLateral } from "@/components/admin/menu-lateral";
import { Icon } from "@/components/admin/icon";

// O menu reflete o estado do admin logado a cada carga, sem cache.
export const dynamic = "force-dynamic";

// O que aparece no menu, e em qual área, está em components/admin/navegacao.ts.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  const nome = profile.nome.split(" ")[0];

  return (
    <div className="painel-admin min-h-screen bg-sky font-body lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[244px] shrink-0 flex-col overflow-y-auto bg-gradient-to-b from-[#0d4a79] to-navy-dark p-3.5 pb-2 pt-4 lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <Image src="/assets/voo/logo.webp" alt="Decola Med" width={63} height={26} className="h-[26px] w-auto shrink-0" />
          <div className="min-w-0">
            <p className="whitespace-nowrap font-display text-[13px] font-extrabold text-white">Torre de Comando</p>
            <p className="truncate text-xs font-semibold text-white/65">Olá, {nome}</p>
          </div>
        </div>
        <MenuLateral />
        <div className="min-h-4 flex-1" />
        <Link
          href="/preview-aluno"
          target="_blank"
          className="mb-1.5 flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] font-bold text-white"
        >
          <Icon name="plane" size={15} className="text-[#F8935A]" />
          Ver app do aluno
        </Link>
        <div className="px-3 py-2">
          <LogoutButton />
        </div>
      </aside>

      {/* `min-w-0` é o que impede uma linha comprida de alargar a página
          inteira: sem ele o celular abria o painel "afastado", e era preciso
          tirar o zoom para ler. */}
      <div className="min-w-0 flex-1">
        <AdminMobileNav nome={nome} />
        <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-5 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
