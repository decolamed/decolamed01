"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, Card } from "@/components/admin/card";
import { Toggle, PrimaryButton, Toast, useToast } from "@/components/admin/interactive";
import { BotaoIcone, LinhaDeConteudo } from "@/components/admin/lista";
import { criarAtividade, alternarAtivoAtividade, excluirAtividade } from "./actions";
import { motivoIndisponivel } from "@/lib/site/avaliacoes";
import type { Atividade } from "@/types/database";

const GABARITO_LABEL: Record<string, string> = { imediato: "Gabarito imediato", apos_envio: "Gabarito após o envio" };

export function AtividadesManager({ atividades, totalQuestoesPorId }: { atividades: Atividade[]; totalQuestoesPorId: Record<string, number> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { toast, show } = useToast();

  function criar() {
    startTransition(async () => {
      const res = await criarAtividade("Nova atividade");
      if (res.ok) router.push(`/admin/atividades/${res.id}`);
      else show(res.erro ?? "Erro ao criar.");
    });
  }

  function alternar(id: string, ativo: boolean) {
    startTransition(async () => {
      // .catch aqui não é decoração: uma Server Action que rejeita (rede fora,
      // servidor reiniciando) vira exceção não tratada e derruba a tela inteira,
      // em vez de só falhar o botão. Verificado no navegador.
      const res = await alternarAtivoAtividade(id, ativo).catch(() => ({ ok: false }));
      if (!res.ok) show("Não foi possível atualizar.");
    });
  }

  function excluir(id: string) {
    if (!confirm("Excluir esta atividade? As tentativas dos alunos serão mantidas no histórico deles.")) return;
    startTransition(async () => {
      const res = await excluirAtividade(id);
      show(res.ok ? "Atividade excluída." : "Erro ao excluir.");
    });
  }

  return (
    <div>
      <PageHeader
        title="Atividades"
        subtitle="Listas menores de questões, separadas dos simulados, com gabarito, peso e tempo próprios"
        right={
          <PrimaryButton onClick={criar} className={`w-full sm:w-auto ${pending ? "opacity-60" : ""}`}>
            {pending ? "Criando..." : "+ Criar atividade"}
          </PrimaryButton>
        }
      />

      <Card className="!p-0">
        {atividades.map((a) => {
          const total = totalQuestoesPorId[a.id] ?? 0;
          // Mesma regra da aba Atividades do aluno — ver lib/site/avaliacoes.ts.
          const motivo = motivoIndisponivel({
            ativo: a.ativo,
            totalQuestoes: total,
            temRedacao: Boolean((a as { redacao?: unknown }).redacao)
          });
          return (
            <LinhaDeConteudo
              key={a.id}
              icone="target"
              titulo={a.titulo}
              detalhe={`${total} questões · ${GABARITO_LABEL[a.gabarito_modo]} · ${a.tempo_limite_minutos ? `${a.tempo_limite_minutos} min` : "sem limite de tempo"} · peso ${a.peso_facape}x`}
              aviso={motivo && a.ativo ? `⚠ ${motivo}` : null}
              situacao={
                <span className={motivo ? (a.ativo ? "text-orange-dark" : "text-navy-dark/70") : "text-green"}>
                  {!a.ativo ? "Desativada" : motivo ? "Ativa (invisível)" : "Ativa"}
                </span>
              }
            >
              <Toggle on={a.ativo} onClick={() => alternar(a.id, a.ativo)} />
              <a
                href={`/admin/atividades/${a.id}`}
                className="flex h-10 items-center rounded-xl border border-navy-dark/15 px-3.5 text-sm font-bold text-navy-dark lg:h-9"
              >
                Editar
              </a>
              <BotaoIcone icone="trash" titulo="Excluir" tom="perigo" onClick={() => excluir(a.id)} />
            </LinhaDeConteudo>
          );
        })}
        {atividades.length === 0 && <p className="py-6 text-center text-sm text-navy-dark/70">Nenhuma atividade cadastrada ainda.</p>}
      </Card>

      <Toast message={toast} />
    </div>
  );
}
