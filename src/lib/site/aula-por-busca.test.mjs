import { test } from "node:test";
import assert from "node:assert/strict";
import { lerAssunto, lerEscolha, limparTermo } from "@/lib/site/aula-por-busca";

test("termo: limpa símbolos, corta o tamanho e recusa o que é curto demais", () => {
  assert.equal(limparTermo("  Ecg  "), "Ecg");
  assert.equal(limparTermo('ciclo <b>"de"</b> krebs'), "ciclo b de /b krebs");
  assert.equal(limparTermo("ec"), null);
  assert.equal(limparTermo("!!!???"), null);
  assert.equal(limparTermo(null), null);
  assert.equal(limparTermo("a".repeat(300)).length, 80);
});

test("assunto: aceita só matéria oficial, mesmo com texto em volta do JSON", () => {
  assert.deepEqual(lerAssunto('```json\n{"valido": true, "assunto": "Eletrocardiograma (ECG)", "materia": "Biologia"}\n```'), { assunto: "Eletrocardiograma (ECG)", materia: "Biologia" });
  assert.equal(lerAssunto('{"valido": true, "assunto": "Direito civil", "materia": "Direito"}'), null);
  assert.equal(lerAssunto('{"valido": false}'), "invalido");
  assert.equal(lerAssunto("não sei"), null);
  assert.equal(lerAssunto("{quebrado"), null);
  assert.equal(lerAssunto(null), null);
});

test("escolha: só vale um vídeo da lista", () => {
  const lista = [{ videoId: "abc12345678" }, { videoId: "xyz98765432" }];
  assert.equal(lerEscolha("ID:xyz98765432", lista), lista[1]);
  assert.equal(lerEscolha("inventado00", lista), null);
  assert.equal(lerEscolha("NENHUM", lista), null);
  assert.equal(lerEscolha(null, lista), null);
});
