"use client";
import { useState, useTransition } from "react";
import { PageHeader, Card } from "@/components/admin/card";
import { Icon } from "@/components/admin/icon";
import { Toggle, Toast, useToast, PrimaryButton, GhostButton, TextInput, FieldLabel } from "@/components/admin/interactive";
import { BotaoIcone, FormularioLateral, LinhaDeConteudo } from "@/components/admin/lista";
import { criarLink, atualizarLink, alternarAtivoLink, excluirLink } from "./actions";

export function LinksManager({ links: inicial }: { links: any[] }) {
  const [links, setLinks] = useState(inicial);
  const [titulo, setTitulo] = useState("");
  const [url, setUrl] = useState("");
  // Quando preenchido, o cartão da esquerda vira "editar" em vez de
  // "adicionar" — mesmo padrão do banco de questões.
  const [editId, setEditId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { toast, show } = useToast();

  function limpar() {
    setEditId(null);
    setTitulo("");
    setUrl("");
  }

  function editar(l: any) {
    setEditId(l.id);
    setTitulo(l.titulo);
    setUrl(l.url);
  }

  function salvar() {
    startTransition(async () => {
      if (editId) {
        const res = await atualizarLink(editId, titulo, url).catch(() => ({ ok: false, erro: undefined }));
        if (!res.ok) { show(res.erro ?? "Não foi possível salvar."); return; }
        setLinks((a) => a.map((x) => (x.id === editId ? { ...x, titulo, url } : x)));
        limpar();
        show("Link atualizado.");
        return;
      }
      const res = await criarLink(titulo, url).catch(() => ({ ok: false, erro: undefined }));
      if (!res.ok) { show(res.erro ?? "Erro."); return; }
      setLinks((a) => [{ id: crypto.randomUUID(), titulo, url, ativo: true }, ...a]);
      limpar();
      show("Link adicionado.");
    });
  }

  // A troca é otimista (a lista muda antes da resposta do servidor). Se a
  // gravação falhar, desfaz e avisa — senão o admin ficaria com uma tela
  // dizendo "inativo" enquanto o item continua aparecendo para o aluno.
  function alternar(id: string, ativo: boolean) {
    const trocar = (valor: boolean) => setLinks((a) => a.map((x) => (x.id === id ? { ...x, ativo: valor } : x)));
    trocar(!ativo);
    startTransition(async () => {
      // .catch aqui não é decoração: uma Server Action que rejeita (rede fora,
      // servidor reiniciando) vira exceção não tratada e derruba a tela inteira,
      // em vez de só falhar o botão. Verificado no navegador.
      const res = await alternarAtivoLink(id, ativo).catch(() => ({ ok: false }));
      if (!res.ok) {
        trocar(ativo);
        show("Não foi possível atualizar o link. Tente de novo.");
      }
    });
  }

  function excluir(id: string) {
    startTransition(async () => {
      const res = await excluirLink(id);
      if (res.ok) { setLinks((a) => a.filter((x) => x.id !== id)); show("Link removido."); }
    });
  }

  return (
    <div>
      <PageHeader title="Links externos" subtitle="Páginas parceiras que abrem no app do aluno" />
      <div className="grid gap-3 xl:grid-cols-[1fr_1.4fr]">
        <FormularioLateral titulo={editId ? "Editar link" : "Adicionar link"} editando={editId}>
          <FieldLabel>Título</FieldLabel>
          <TextInput value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Livro digital · Química" />
          <FieldLabel>URL</FieldLabel>
          <TextInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
          <div className="mt-4 flex gap-2">
            <PrimaryButton onClick={salvar}>{editId ? "Salvar alterações" : "Adicionar link"}</PrimaryButton>
            {editId && <GhostButton onClick={limpar}>Cancelar</GhostButton>}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-[11px] bg-blue-soft p-3 text-xs font-semibold leading-relaxed text-navy-dark">
            <Icon name="bot" size={14} className="shrink-0 text-orange" />
            Os links abrem no app sem tirar o aluno da plataforma.
          </div>
        </FormularioLateral>
        <Card className="min-w-0 !p-0">
          {links.map((l) => (
            <LinhaDeConteudo
              key={l.id}
              icone="link2"
              titulo={l.titulo}
              detalhe={<span className="line-clamp-1 break-all">{l.url}</span>}
              situacao={<span className={l.ativo ? "text-green" : "text-navy-dark/70"}>{l.ativo ? "Ativo" : "Oculto"}</span>}
            >
              <Toggle on={l.ativo} onClick={() => alternar(l.id, l.ativo)} />
              <BotaoIcone icone="pencil" titulo="Editar" onClick={() => editar(l)} />
              <BotaoIcone icone="trash" titulo="Excluir" tom="perigo" onClick={() => excluir(l.id)} />
            </LinhaDeConteudo>
          ))}
          {links.length === 0 && <p className="py-6 text-center text-sm text-navy-dark/70">Nenhum link cadastrado.</p>}
        </Card>
      </div>
      <Toast message={toast} />
    </div>
  );
}
