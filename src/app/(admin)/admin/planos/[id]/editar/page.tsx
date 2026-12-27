import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/server";
import { Field } from "@/app/(admin)/admin/planos/page";
import { AdminAlert } from "@/components/admin/admin-alert";
import { SubmitButton } from "@/components/admin/submit-button";
import { slugificar } from "@/lib/site/slugificar";
import { ehSlugDuplicado, mensagemDeSlugDuplicado } from "@/lib/site/erro-de-plano";
import { lerCamposDoFormulario, erroDeParcelamento } from "@/lib/planos/parcelamento";
import { lerComissaoDeRedacao, erroDeComissaoDeRedacao } from "@/lib/planos/comissao-redacao";
import { ComissaoDeRedacao } from "@/components/admin/comissao-de-redacao";
import type { Plano } from "@/types/database";

async function salvarPlano(id: string, formData: FormData) {
  "use server";
  await requireAdmin();
  const supabase = createAdminClient();

  const beneficios = String(formData.get("beneficios") ?? "")
    .split("\n")
    .map((linha) => linha.trim())
    .filter(Boolean);

  const duracao = String(formData.get("duracao_meses") ?? "");
  const slug = slugificar(String(formData.get("slug") ?? ""));

  if (!slug) {
    redirect(`/admin/planos/${id}/editar?erro=${encodeURIComponent("Informe um slug válido (ex.: plano-intensivo).")}`);
  }

  const erroParcelas = erroDeParcelamento(formData);
  if (erroParcelas) redirect(`/admin/planos/${id}/editar?erro=${encodeURIComponent(erroParcelas)}`);

  const erroComissao = erroDeComissaoDeRedacao(formData);
  if (erroComissao) redirect(`/admin/planos/${id}/editar?erro=${encodeURIComponent(erroComissao)}`);

  const { error } = await supabase
    .from("planos")
    .update({
      nome: String(formData.get("nome")),
      slug,
      descricao: String(formData.get("descricao") ?? ""),
      preco_centavos: Math.round(Number(formData.get("preco")) * 100),
      duracao_meses: duracao ? Number(duracao) : null,
      creditos_redacao: Number(formData.get("creditos_redacao") ?? 0),
      tem_copiloto: formData.get("tem_copiloto") === "on",
      beneficios,
      ordem: Number(formData.get("ordem") ?? 0),
      ...lerCamposDoFormulario(formData),
      ...lerComissaoDeRedacao(formData)
    })
    .eq("id", id);

  revalidatePath("/admin/planos");
  revalidatePath("/planos");

  if (error) {
    console.error("Falha ao salvar plano:", id, error.code, error.message);

    let mensagem = "Não foi possível salvar as alterações.";
    if (ehSlugDuplicado(error)) {
      // `neq("id", id)` porque o próprio plano nunca conflita consigo mesmo:
      // sem isso a mensagem apontaria para o plano que está sendo editado.
      const { data: dono } = await supabase
        .from("planos")
        .select("nome")
        .eq("slug", slug)
        .neq("id", id)
        .maybeSingle();
      mensagem = mensagemDeSlugDuplicado(slug, dono?.nome);
    }
    redirect(`/admin/planos/${id}/editar?erro=${encodeURIComponent(mensagem)}`);
  }

  redirect("/admin/planos?sucesso=Plano atualizado com sucesso.");
}

export default async function EditarPlanoPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { erro?: string };
}) {
  await requireAdmin();
  const supabase = createAdminClient();
  const [{ data: plano }, { data: professores }] = await Promise.all([
    supabase.from("planos").select("*").eq("id", params.id).single(),
    supabase.from("profiles").select("id, nome").eq("role", "professor").eq("ativo", true).order("nome")
  ]);

  if (!plano) notFound();
  const p = plano as Plano;
  const listaProfessores = (professores ?? []) as { id: string; nome: string }[];
  const salvarComId = salvarPlano.bind(null, p.id);

  return (
    <div className="max-w-xl">
      <h1 className="font-display text-xl font-extrabold text-navy-dark sm:text-2xl">Editar plano</h1>
      <AdminAlert erro={searchParams.erro} />

      <form action={salvarComId} className="mt-6 space-y-4 rounded-2xl border border-navy-dark/10 bg-white p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome" name="nome" required defaultValue={p.nome} />
          <Field label="Slug (para URL)" name="slug" required defaultValue={p.slug} />
          <Field label="Preço (R$)" name="preco" type="number" step="0.01" required defaultValue={String(p.preco_centavos / 100)} />
          <Field
            label="Duração do acesso (meses, vazio = ilimitado)"
            name="duracao_meses"
            type="number"
            defaultValue={p.duracao_meses ? String(p.duracao_meses) : ""}
          />
          <Field label="Ordem de exibição" name="ordem" type="number" defaultValue={String(p.ordem)} />
          <Field
            label="Créditos de redação incluídos"
            name="creditos_redacao"
            type="number"
            defaultValue={String(p.creditos_redacao ?? 0)}
          />
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-navy/10 bg-navy/5 p-3 text-sm">
          <input type="checkbox" name="tem_copiloto" defaultChecked={p.tem_copiloto ?? false} />
          <span>
            <strong>Ativar Copiloto adaptativo</strong> — este plano terá cronograma inteligente que se
            adapta ao desempenho do aluno.
          </span>
        </label>

          {/* ---- Parcelamento no cartão ---- */}
          {/* Só o cartão parcela. Pix e boleto não têm parcela, e o valor
              deles continua sendo o preço do plano — nada aqui os afeta. */}
          <fieldset className="rounded-xl border border-navy/10 bg-navy/5 p-4">
            <legend className="px-2 text-sm font-bold text-navy-dark">Parcelamento no cartão</legend>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="parcelamento_ativo" defaultChecked={p.parcelamento_ativo ?? false} />
              <span>
                <strong>Permitir pagamento parcelado no cartão</strong> — desligado, o cartão só aceita à vista.
              </span>
            </label>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field
                label="Número máximo de parcelas"
                name="parcelas_maximas"
                type="number"
                defaultValue={String(p.parcelas_maximas ?? 1)}
              />
              <Field
                label="Percentual de juros ao mês (%)"
                name="juros_percentual"
                type="number"
                step="0.01"
                defaultValue={String(p.juros_percentual ?? 0)}
              />
            </div>

            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" name="juros_ativo" defaultChecked={p.juros_ativo ?? false} />
              <span>
                <strong>Cobrar juros no parcelamento</strong> — desligado, o campo de percentual acima é
                ignorado e o cliente paga o preço do plano dividido.
              </span>
            </label>

            <p className="mt-3 text-xs text-navy-dark/70">
              O checkout mostra de 1x até o limite configurado, com o valor de cada parcela e o total. Máximo
              de 24 parcelas — é o teto do próprio Asaas.
            </p>
          </fieldset>

        <ComissaoDeRedacao
          professores={listaProfessores}
          valorPadrao={p.comissao_redacao_centavos}
          professorPadrao={p.professor_id}
        />

        <div>
          <label className="text-sm font-semibold">Descrição</label>
          <textarea name="descricao" rows={2} defaultValue={p.descricao ?? ""} className="mt-1 w-full rounded-xl border p-3" />
        </div>
        <div>
          <label className="text-sm font-semibold">Benefícios (um por linha)</label>
          <textarea
            name="beneficios"
            rows={4}
            defaultValue={p.beneficios.join("\n")}
            className="mt-1 w-full rounded-xl border p-3"
          />
        </div>
        <SubmitButton
          pendingText="Salvando..."
          className="w-full rounded-xl bg-orange px-6 py-3 font-display font-bold text-white hover:bg-orange-dark sm:w-auto"
        >
          Salvar alterações
        </SubmitButton>
      </form>
    </div>
  );
}
