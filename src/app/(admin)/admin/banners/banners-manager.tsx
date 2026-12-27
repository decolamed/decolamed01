"use client";
import { useState, useTransition } from "react";
import { PageHeader, Card } from "@/components/admin/card";
import { Toggle, Toast, useToast, PrimaryButton, GhostButton, TextInput, FieldLabel } from "@/components/admin/interactive";
import { BotaoIcone, LinhaDeConteudo } from "@/components/admin/lista";
import { salvarBanner, alternarAtivoBanner, excluirBanner } from "./actions";

const CORES = [
  ["Azul Decola", "linear-gradient(140deg,#0d4a79,#01395E)"],
  ["Laranja", "linear-gradient(140deg,#F36C21,#c9560f)"],
  ["Verde", "linear-gradient(140deg,#0c6b4f,#0a4a38)"],
  ["Foto · Montanha", "linear-gradient(140deg,rgba(1,30,50,.78),rgba(1,30,50,.38)),url(/assets/mountain_lake.png) center/cover"],
  ["Foto · Ilha", "linear-gradient(140deg,rgba(1,30,50,.78),rgba(1,30,50,.30)),url(/assets/island.png) center/cover"],
  ["Foto · Passagem", "linear-gradient(140deg,rgba(1,30,50,.80),rgba(1,30,50,.40)),url(/assets/boarding_pass.png) center/cover"],
] as const;

export function BannersManager({ banners: inicial }: { banners: any[] }) {
  const [banners, setBanners] = useState(inicial);
  const [editId, setEditId] = useState<string | "novo" | null>(null);
  const [draft, setDraft] = useState<{ titulo: string; link: string; bg: string; ativo: boolean }>({
    titulo: "", link: "", bg: CORES[0][1], ativo: false
  });
  const [, startTransition] = useTransition();
  const { toast, show } = useToast();

  function editar(b: any) {
    setEditId(b.id);
    setDraft({ titulo: b.titulo, link: b.link ?? "", bg: b.bg, ativo: b.ativo });
  }

  function novo() {
    setEditId("novo");
    setDraft({ titulo: "", link: "", bg: CORES[0][1], ativo: false });
  }

  function salvar() {
    startTransition(async () => {
      const id = editId === "novo" ? null : editId;
      const res = await salvarBanner(id, draft.titulo, draft.link, draft.bg, draft.ativo);
      if (!res.ok) { show(res.erro ?? "Erro."); return; }
      show("Banner salvo.");
      setEditId(null);
      window.location.reload();
    });
  }

  // A troca é otimista (a lista muda antes da resposta do servidor). Se a
  // gravação falhar, desfaz e avisa — senão o admin ficaria com uma tela
  // dizendo "inativo" enquanto o item continua aparecendo para o aluno.
  function alternar(id: string, ativo: boolean) {
    const trocar = (valor: boolean) => setBanners((a) => a.map((x) => (x.id === id ? { ...x, ativo: valor } : x)));
    trocar(!ativo);
    startTransition(async () => {
      // .catch aqui não é decoração: uma Server Action que rejeita (rede fora,
      // servidor reiniciando) vira exceção não tratada e derruba a tela inteira,
      // em vez de só falhar o botão. Verificado no navegador.
      const res = await alternarAtivoBanner(id, ativo).catch(() => ({ ok: false }));
      if (!res.ok) {
        trocar(ativo);
        show("Não foi possível atualizar o banner. Tente de novo.");
      }
    });
  }

  function excluir(id: string) {
    startTransition(async () => {
      const res = await excluirBanner(id);
      if (res.ok) { setBanners((a) => a.filter((x) => x.id !== id)); show("Banner removido."); }
    });
  }

  return (
    <div>
      <PageHeader
        title="Banners"
        subtitle="Avisos exibidos no topo do app do aluno"
        right={
          <PrimaryButton onClick={novo} className="w-full sm:w-auto">
            + Novo banner
          </PrimaryButton>
        }
      />

      {editId && (
        <Card className="mb-4">
          <h2 className="text-sm font-extrabold text-navy-dark">{editId === "novo" ? "Novo banner" : "Editar banner"}</h2>
          <div className="mb-3 mt-2 rounded-xl p-4 text-white" style={{ background: draft.bg }}>
            <p className="font-extrabold">{draft.titulo || "Prévia do banner"}</p>
          </div>
          <FieldLabel>Título</FieldLabel>
          <TextInput value={draft.titulo} onChange={(e) => setDraft({ ...draft, titulo: e.target.value })} placeholder="Ex.: Aulão ao vivo" />
          <FieldLabel>Link de destino</FieldLabel>
          <TextInput value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} placeholder="app/estudos" />
          <FieldLabel>Cor/Fundo</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {CORES.map(([nome, bg]) => (
              <button key={nome} type="button" onClick={() => setDraft({ ...draft, bg })} title={nome}
                className={`h-11 w-11 rounded-xl border-[3px] ${draft.bg === bg ? "border-orange" : "border-transparent"}`}
                style={{ background: bg }} />
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <PrimaryButton onClick={salvar}>Salvar</PrimaryButton>
            <GhostButton onClick={() => setEditId(null)}>Cancelar</GhostButton>
          </div>
        </Card>
      )}

      <Card className="!p-0">
        {banners.map((b) => (
          <LinhaDeConteudo
            key={b.id}
            marca={<span className="h-10 w-14 shrink-0 rounded-xl" style={{ background: b.bg }} />}
            titulo={b.titulo}
            detalhe={<span className="line-clamp-1 break-all">{b.link || "sem link"}</span>}
            situacao={<span className={b.ativo ? "text-green" : "text-navy-dark/70"}>{b.ativo ? "No ar" : "Fora do ar"}</span>}
          >
            <Toggle on={b.ativo} onClick={() => alternar(b.id, b.ativo)} />
            <BotaoIcone icone="pencil" titulo="Editar" onClick={() => editar(b)} />
            <BotaoIcone icone="trash" titulo="Excluir" tom="perigo" onClick={() => excluir(b.id)} />
          </LinhaDeConteudo>
        ))}
        {banners.length === 0 && <p className="py-6 text-center text-sm text-navy-dark/70">Nenhum banner cadastrado.</p>}
      </Card>
      <Toast message={toast} />
    </div>
  );
}
