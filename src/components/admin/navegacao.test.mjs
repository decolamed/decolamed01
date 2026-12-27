import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AREAS, ondeEstou } from "./navegacao.ts";

const RAIZ = "src/app/(admin)/admin";

function telas(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? telas(path.join(dir, f.name)) : f.name === "page.tsx" ? [path.relative(RAIZ, dir)] : []
  );
}

test("toda tela do painel tem entrada no menu", () => {
  const noMenu = new Set(AREAS.flatMap((a) => a.itens.map((i) => i.href)));
  const principais = telas(RAIZ).filter((t) => !t.includes("["));
  for (const t of principais) assert.ok(noMenu.has(t ? `/admin/${t}` : "/admin"), `falta no menu: ${t || "início"}`);
  assert.equal(noMenu.size, principais.length);
});

test("a tela aberta acende o item certo", () => {
  assert.equal(ondeEstou("/admin").item.label, "Visão geral");
  assert.equal(ondeEstou("/admin/usuarios/123").item.label, "Usuários");
  assert.equal(ondeEstou("/admin/copiloto").item.label, "Copiloto");
  assert.equal(ondeEstou("/admin/copiloto/pesos").item.label, "Pesos das matérias");
  assert.equal(ondeEstou("/admin/planos/1/editar").area.id, "vendas");
});
