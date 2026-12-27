import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/server";
import { AcaoDeCadastro } from "@/components/admin/acao-de-cadastro";
import { PageHeader } from "@/components/admin/card";
import { AdminAlert } from "@/components/admin/admin-alert";
import { SubmitButton } from "@/components/admin/submit-button";
import { TabelaResponsiva } from "@/components/admin/tabela-responsiva";
import { lerEscolhaDePlanos, descreverAplicacao, CAMPO_DA_RESTRICAO, RESTRITO } from "@/lib/cupons/planos-aplicaveis";
import type { Cupom } from "@/types/database";
import { falhaAoCarregar } from "@/lib/supabase/resultado";

async function criarCupom(formData: FormData) {
  "use server";
  await requireAdmin();
  const supabase = createAdminClient();
  const validoAte = String(formData.get("valido_ate") ?? "");
  const limite = String(formData.get("limite_usos") ?? "");
  const parceiroId = String(formData.get("parceiro_id") ?? "");
  const percentualComissao = String(formData.get("percentual_comissao") ?? "");

  // A tabela só garante valor > 0 — sem isso, um percentual digitado errado
  // (ex.: 500 em vez de 50) passa direto pro banco. O checkout já trava o
  // preço final em 0 no mínimo (nunca fica negativo), mas um cupom assim
  // ainda liberaria o plano de graça sem ninguém perceber o erro de digitação.
  const tipo = String(formData.get("tipo"));
  const valorNum = Number(formData.get("valor"));
  if (tipo === "percentual" && (valorNum <= 0 || valorNum > 100)) {
    redirect(`/admin/cupons?erro=${encodeURIComponent("Cupom percentual precisa ser um valor entre 1 e 100.")}`);
  }
  if (percentualComissao) {
    const comissaoNum = Number(percentualComissao);
    if (comissaoNum < 0 || comissaoNum > 100) {
      redirect(`/admin/cupons?erro=${encodeURIComponent("Percentual de comissão precisa estar entre 0 e 100.")}`);
    }
  }

  // A restrição por plano é DECLARADA no formulário, não deduzida das caixas
  // marcadas — ver lib/cupons/planos-aplicaveis.ts.
  const escolhaDePlanos = lerEscolhaDePlanos(formData);
  if (!escolhaDePlanos.ok) {
    redirect(`/admin/cupons?erro=${encodeURIComponent(escolhaDePlanos.erro)}`);
  }

  const { error } = await supabase.from("cupons").insert({
    codigo: String(formData.get("codigo")).trim().toUpperCase(),
    tipo: String(formData.get("tipo")),
    valor: Number(formData.get("valor")),
    valido_ate: validoAte ? new Date(validoAte).toISOString() : null,
    limite_usos: limite ? Number(limite) : null,
    ativo: true,
    // Vínculo de afiliado: quando um parceiro é selecionado, toda venda com
    // este cupom passa a gerar comissão automaticamente (ver migração 005 —
    // trigger sync_comissao_parceiro).
    parceiro_id: parceiroId || null,
    percentual_comissao: parceiroId && percentualComissao ? Number(percentualComissao) : 0,
    planos_aplicaveis: escolhaDePlanos.planos
  });

  revalidatePath("/admin/cupons");

  if (error) {
    const mensagem = error.message.includes("duplicate")
      ? "Já existe um cupom com esse código."
      : "Não foi possível criar o cupom.";
    redirect(`/admin/cupons?erro=${encodeURIComponent(mensagem)}`);
  }
  redirect("/admin/cupons?sucesso=Cupom criado com sucesso.");
}

async function vincularParceiro(formData: FormData) {
  "use server";
  await requireAdmin();
  const supabase = createAdminClient();
  const parceiroId = String(formData.get("parceiro_id") ?? "");
  const percentualComissao = String(formData.get("percentual_comissao") ?? "");
  if (percentualComissao) {
    const comissaoNum = Number(percentualComissao);
    if (comissaoNum < 0 || comissaoNum > 100) {
      redirect(`/admin/cupons?erro=${encodeURIComponent("Percentual de comissão precisa estar entre 0 e 100.")}`);
    }
  }
  const { error } = await supabase
    .from("cupons")
    .update({
      parceiro_id: parceiroId || null,
      percentual_comissao: parceiroId && percentualComissao ? Number(percentualComissao) : 0
    })
    .eq("id", String(formData.get("id")));
  revalidatePath("/admin/cupons");
  if (error) {
    redirect(`/admin/cupons?erro=${encodeURIComponent("Não foi possível salvar o vínculo com o parceiro. Confira se o percentual está entre 0 e 100.")}`);
  }
}

async function salvarPlanosDoCupom(formData: FormData) {
  "use server";
  await requireAdmin();
  const supabase = createAdminClient();
  const escolha = lerEscolhaDePlanos(formData);
  if (!escolha.ok) {
    redirect(`/admin/cupons?erro=${encodeURIComponent(escolha.erro)}`);
  }

  const { error } = await supabase
    .from("cupons")
    .update({ planos_aplicaveis: escolha.planos })
    .eq("id", String(formData.get("id")));
  revalidatePath("/admin/cupons");
  if (error) {
    redirect(`/admin/cupons?erro=${encodeURIComponent("Não foi possível salvar os planos deste cupom.")}`);
  }
  redirect(`/admin/cupons?sucesso=${encodeURIComponent("Planos do cupom atualizados.")}`);
}

async function alternarAtivo(formData: FormData) {
  "use server";
  await requireAdmin();
  const supabase = createAdminClient();
  const id = String(formData.get("id"));
  const ativo = formData.get("ativo") === "true";
  const { error } = await supabase.from("cupons").update({ ativo: !ativo }).eq("id", id);
  revalidatePath("/admin/cupons");
  if (error) {
    redirect(`/admin/cupons?erro=${encodeURIComponent("Não foi possível atualizar o status do cupom.")}`);
  }
}

async function excluirCupom(formData: FormData) {
  "use server";
  await requireAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from("cupons").delete().eq("id", String(formData.get("id")));
  revalidatePath("/admin/cupons");
  if (error) {
    redirect(`/admin/cupons?erro=${encodeURIComponent("Não foi possível excluir o cupom.")}`);
  }
}

export default async function AdminCuponsPage({
  searchParams
}: {
  searchParams: { erro?: string; sucesso?: string };
}) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data: cupons, error: erro_cupons } = await supabase
    .from("cupons")
    .select("*, parceiros:parceiro_id(nome)")
    .order("created_at", { ascending: false });
  const { data: parceiros, error: erro_parceiros } = await supabase
    .from("profiles")
    .select("id, nome")
    .eq("role", "parceiro")
    .order("nome");
  // Todos os planos, inclusive inativos: um cupom pode estar preso a um plano
  // que foi desativado temporariamente, e sumir a marcação da tela faria o
  // admin salvar sem perceber que apagou a restrição.
  const { data: planos, error: erro_planos } = await supabase.from("planos").select("id, nome, ativo").order("ordem");
  const listaDePlanos = (planos as { id: string; nome: string; ativo: boolean }[]) ?? [];
  const nomePorPlano = new Map(listaDePlanos.map((p) => [p.id, p.nome]));
  const lista = (cupons as (Cupom & { parceiros: { nome: string } | null })[]) ?? [];

  // Uma consulta recusada chegava à tela como tabela vazia — o mesmo
  // defeito que fez /admin/matriculas e /admin/usuarios parecerem sem
  // registros. Ver lib/supabase/resultado.ts.
  const falhaDeCarga = falhaAoCarregar({ "cupons": { error: erro_cupons }, "parceiros": { error: erro_parceiros }, "planos": { error: erro_planos } });

  return (
    <div>
      <PageHeader title="Cupons" subtitle="Descontos e links de afiliados." />
      <AdminAlert erro={falhaDeCarga ?? searchParams.erro} sucesso={searchParams.sucesso} />

      <div className="mt-4">
        <AcaoDeCadastro titulo="Novo cupom" descricao="Desconto em porcentagem ou valor fixo, com limite de usos, prazo e parceiro, se quiser.">
        <form action={criarCupom} className="max-w-3xl space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-semibold" htmlFor="codigo">Código</label>
              <input id="codigo" name="codigo" required placeholder="DECOLA10" className="mt-1 w-full rounded-xl border p-3 uppercase" />
            </div>
            <div>
              <label className="text-sm font-semibold" htmlFor="tipo">Tipo de desconto</label>
              <select id="tipo" name="tipo" className="mt-1 w-full rounded-xl border p-3">
                <option value="percentual">Porcentagem (%)</option>
                <option value="fixo">Valor fixo (R$)</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold" htmlFor="valor">Valor do desconto</label>
              <input id="valor" name="valor" type="number" step="0.01" required className="mt-1 w-full rounded-xl border p-3" />
            </div>
            <div>
              <label className="text-sm font-semibold" htmlFor="limite_usos">Limite de usos (vazio = ilimitado)</label>
              <input id="limite_usos" name="limite_usos" type="number" className="mt-1 w-full rounded-xl border p-3" />
            </div>
            <div>
              <label className="text-sm font-semibold" htmlFor="valido_ate">Válido até (vazio = sem prazo)</label>
              <input id="valido_ate" name="valido_ate" type="date" className="mt-1 w-full rounded-xl border p-3" />
            </div>
            <div>
              <label className="text-sm font-semibold" htmlFor="parceiro_id">Parceiro (afiliado) — opcional</label>
              <select id="parceiro_id" name="parceiro_id" className="mt-1 w-full rounded-xl border p-3">
                <option value="">Nenhum (cupom comum)</option>
                {(parceiros ?? []).map((p: any) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-navy-dark/70">
                Não vê o parceiro na lista? Torne a pessoa parceira em Alunos → Usuários primeiro.
              </p>
            </div>
            <div>
              <label className="text-sm font-semibold" htmlFor="percentual_comissao">% de comissão do parceiro</label>
              <input
                id="percentual_comissao"
                name="percentual_comissao"
                type="number"
                min={0}
                max={100}
                step="0.01"
                placeholder="0"
                className="mt-1 w-full rounded-xl border p-3"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold">Cursos/Planos aplicáveis</label>
            <div className="mt-1.5 space-y-1.5">
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name={CAMPO_DA_RESTRICAO} value="todos" defaultChecked />
                <span>Vale em <strong>todos</strong> os planos</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name={CAMPO_DA_RESTRICAO} value={RESTRITO} />
                <span>Somente nos planos marcados abaixo</span>
              </label>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {listaDePlanos.map((plano) => (
                <label key={plano.id} className="flex items-center gap-2 rounded-xl border p-3 text-sm">
                  <input type="checkbox" name="planos_aplicaveis" value={plano.id} />
                  <span className={plano.ativo ? "" : "text-navy-dark/70"}>
                    {plano.nome}
                    {!plano.ativo && " (inativo)"}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <SubmitButton
            pendingText="Cadastrando..."
            className="w-full rounded-xl bg-orange px-6 py-3 font-display font-bold text-white hover:bg-orange-dark sm:w-auto"
          >
            Cadastrar cupom
          </SubmitButton>
        </form>
        </AcaoDeCadastro>
      </div>

      <div className="mt-6">
        <TabelaResponsiva
          linhas={lista}
          ampla
          chave={(cupom) => cupom.id}
          vazio="Nenhum cupom cadastrado."
          colunas={[
            { titulo: "Código", principal: true, celula: (cupom) => <span className="font-mono">{cupom.codigo}</span> },
            {
              titulo: "Desconto",
              celula: (cupom) => (cupom.tipo === "percentual" ? `${cupom.valor}%` : `R$ ${cupom.valor.toFixed(2)}`)
            },
            {
              titulo: "Validade",
              celula: (cupom) => (cupom.valido_ate ? new Date(cupom.valido_ate).toLocaleDateString("pt-BR") : "Sem prazo")
            },
            { titulo: "Usos", celula: (cupom) => `${cupom.usos}${cupom.limite_usos ? ` / ${cupom.limite_usos}` : ""}` },
            { titulo: "Status", celula: (cupom) => (cupom.ativo ? "Ativo" : "Inativo") },
            {
              titulo: "Vale para",
              blocoNoCelular: true,
              celula: (cupom) => (
                <div>
                  {/* O estado ATUAL vem primeiro e em destaque: antes ele
                      ficava embaixo das caixas, e um cupom liberado em todos
                      os planos parecia restrito só porque nenhuma caixa
                      estava marcada. */}
                  <details className="group/planos">
                    <summary className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold text-navy-dark">
                      {descreverAplicacao(cupom.planos_aplicaveis, nomePorPlano)}
                      <span className="text-[13px] font-bold text-navy underline group-open/planos:hidden">Alterar</span>
                    </summary>

                  <form action={salvarPlanosDoCupom} className="space-y-2 pb-1">
                    <input type="hidden" name="id" value={cupom.id} />

                    {/* A decisão é declarada, não deduzida de "nenhuma caixa
                        marcada" — que significava TODOS e era o inverso do
                        que desmarcar sugere. */}
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name={CAMPO_DA_RESTRICAO}
                        value="todos"
                        defaultChecked={(cupom.planos_aplicaveis ?? []).length === 0}
                      />
                      <span>Vale em todos os planos</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name={CAMPO_DA_RESTRICAO}
                        value={RESTRITO}
                        defaultChecked={(cupom.planos_aplicaveis ?? []).length > 0}
                      />
                      <span>Somente nos planos marcados:</span>
                    </label>

                    <div className="ml-4 space-y-1 border-l border-navy-dark/10 pl-2">
                      {listaDePlanos.map((plano) => (
                        <label key={plano.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="planos_aplicaveis"
                            value={plano.id}
                            defaultChecked={(cupom.planos_aplicaveis ?? []).includes(plano.id)}
                          />
                          <span className={plano.ativo ? "" : "text-navy-dark/70"}>
                            {plano.nome}
                            {!plano.ativo && " (inativo)"}
                          </span>
                        </label>
                      ))}
                    </div>

                    <SubmitButton pendingText="..." className="min-h-10 rounded-xl bg-navy-dark/5 px-4 text-sm font-bold text-navy-dark">
                      Salvar planos
                    </SubmitButton>
                  </form>
                  </details>
                </div>
              )
            },
            {
              titulo: "Parceiro (afiliado)",
              blocoNoCelular: true,
              celula: (cupom) => (
                <div>
                  <form action={vincularParceiro} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={cupom.id} />
                    <select name="parceiro_id" defaultValue={cupom.parceiro_id ?? ""} className="min-w-0 flex-1 basis-full rounded-xl border p-2 text-sm 2xl:basis-auto">
                      <option value="">Sem parceiro</option>
                      {(parceiros ?? []).map((p: any) => (
                        <option key={p.id} value={p.id}>{p.nome}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      name="percentual_comissao"
                      defaultValue={cupom.percentual_comissao || ""}
                      placeholder="% com."
                      min={0}
                      max={100}
                      step="0.01"
                      className="w-24 rounded-xl border p-2 text-sm"
                    />
                    <SubmitButton pendingText="..." className="min-h-11 rounded-xl bg-navy-dark/5 px-4 text-sm font-bold text-navy-dark xl:min-h-9">
                      Salvar
                    </SubmitButton>
                  </form>
                  {cupom.parceiros?.nome && (
                    <p className="mt-1 text-xs text-navy-dark/70">
                      {cupom.parceiros.nome} · {cupom.percentual_comissao}% de comissão
                    </p>
                  )}
                </div>
              )
            }
          ]}
          acoes={(cupom) => (
            <>
              <form action={alternarAtivo}>
                <input type="hidden" name="id" value={cupom.id} />
                <input type="hidden" name="ativo" value={String(cupom.ativo)} />
                <button className="text-orange-dark hover:underline">
                  {cupom.ativo ? "Desativar" : "Ativar"}
                </button>
              </form>
              <form action={excluirCupom}>
                <input type="hidden" name="id" value={cupom.id} />
                <button className="text-red hover:underline">Excluir</button>
              </form>
            </>
          )}
        />
      </div>
    </div>
  );
}
