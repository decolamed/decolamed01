"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, Card } from "@/components/admin/card";
import { Toggle, PrimaryButton, Toast, useToast } from "@/components/admin/interactive";
import { BotaoIcone, LinhaDeConteudo } from "@/components/admin/lista";
import { criarSimulado, alternarAtivoSimulado, duplicarSimulado, excluirSimulado } from "./actions";
import { motivoIndisponivel } from "@/lib/site/avaliacoes";
import type { Simulado } from "@/types/database";

export function SimuladosManager({ simulados, totalQuestoesPorId }: { simulados: Simulado[]; totalQuestoesPorId: Record<string, number> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { toast, show } = useToast();

  function criar() {
    startTransition(async () => {
      const res = await criarSimulado("Novo simulado", 60);
      if (res.ok) {
        router.push(`/admin/simulados/${res.id}`);
      } else {
        show(res.erro ?? "Erro ao criar.");
      }
    });
  }

  function alternar(id: string, ativo: boolean) {
    startTransition(async () => {
      // .catch aqui não é decoração: uma Server Action que rejeita (rede fora,
      // servidor reiniciando) vira exceção não tratada e derruba a tela inteira,
      // em vez de só falhar o botão. Verificado no navegador.
      const res = await alternarAtivoSimulado(id, ativo).catch(() => ({ ok: false }));
      if (!res.ok) show("Não foi possível atualizar.");
    });
  }

  function duplicar(id: string) {
    startTransition(async () => {
      const res = await duplicarSimulado(id);
      show(res.ok ? "Simulado duplicado." : res.erro ?? "Erro ao duplicar.");
    });
  }

  function excluir(id: string) {
    if (!confirm("Excluir este simulado? As tentativas dos alunos serão mantidas no histórico deles.")) return;
    startTransition(async () => {
      const res = await excluirSimulado(id);
      show(res.ok ? "Simulado excluído." : "Erro ao excluir.");
    });
  }

  return (
    <div>
      <PageHeader
        title="Simulados"
        subtitle="Provas completas. A nota usa os pesos oficiais. Quais entram no cronograma, você escolhe em Configurações."
        right={
          <PrimaryButton onClick={criar} className={`w-full sm:w-auto ${pending ? "opacity-60" : ""}`}>
            {pending ? "Criando..." : "+ Criar simulado"}
          </PrimaryButton>
        }
      />

      <Card className="!p-0">
        {simulados.map((s) => {
          const total = totalQuestoesPorId[s.id] ?? 0;
          // A mesma regra que a aba Atividades do aluno aplica. Sem isto o
          // painel dizia "Ativo" para um simulado que o aluno nunca via.
          const motivo = motivoIndisponivel({
            ativo: s.ativo,
            totalQuestoes: total,
            temRedacao: Boolean((s as { redacao?: unknown }).redacao)
          });
          return (
            <LinhaDeConteudo
              key={s.id}
              icone="file"
              titulo={s.titulo}
              detalhe={`${total} questões · ${s.tempo_minutos} min`}
              aviso={motivo && s.ativo ? `⚠ ${motivo}` : null}
              situacao={
                <span className={motivo ? (s.ativo ? "text-orange-dark" : "text-navy-dark/70") : "text-green"}>
                  {!s.ativo ? "Desativado" : motivo ? "Ativo (invisível)" : "Ativo"}
                </span>
              }
            >
              <Toggle on={s.ativo} onClick={() => alternar(s.id, s.ativo)} />
              <a
                href={`/admin/simulados/${s.id}`}
                className="flex h-10 items-center rounded-xl border border-navy-dark/15 px-3.5 text-sm font-bold text-navy-dark lg:h-9"
              >
                Editar
              </a>
              <BotaoIcone icone="copy" titulo="Duplicar" onClick={() => duplicar(s.id)} />
              <BotaoIcone icone="trash" titulo="Excluir" tom="perigo" onClick={() => excluir(s.id)} />
            </LinhaDeConteudo>
          );
        })}
        {simulados.length === 0 && <p className="py-6 text-center text-sm text-navy-dark/70">Nenhum simulado cadastrado ainda.</p>}
      </Card>

      <Toast message={toast} />
    </div>
  );
}
