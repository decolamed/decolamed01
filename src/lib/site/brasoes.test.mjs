import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { brasoesDoAluno } from "./brasoes.ts";

const zero = { questoes: 0, acertos: 0, flashcards: 0, simulados: 0, posicao: null };
const ganhos = (d) => brasoesDoAluno({ ...zero, ...d }).filter((b) => b.conquistado).map((b) => b.id);

test("conta nova não tem brasão nenhum", () => {
  assert.deepEqual(ganhos({}), []);
  assert.equal(brasoesDoAluno(zero).at(-1).progresso, "sem pontos");
});

test("cada brasão sai exatamente na meta", () => {
  assert.deepEqual(ganhos({ questoes: 9 }), []);
  assert.deepEqual(ganhos({ questoes: 10 }), ["questoes10"]);
  assert.deepEqual(ganhos({ questoes: 100 }), ["questoes10", "questoes100"]);
  assert.deepEqual(ganhos({ flashcards: 50 }), ["revisor"]);
  assert.deepEqual(ganhos({ simulados: 1 }), ["simulado"]);
  assert.deepEqual(ganhos({ simulados: 3 }), ["simulado", "expert"]);
  assert.deepEqual(ganhos({ posicao: 10 }), ["top10"]);
  assert.deepEqual(ganhos({ posicao: 11 }), []);
});

test("precisão só vale a partir de 20 questões", () => {
  assert.ok(!ganhos({ questoes: 19, acertos: 19 }).includes("precisao"));
  assert.ok(ganhos({ questoes: 20, acertos: 18 }).includes("precisao"));
  assert.ok(!ganhos({ questoes: 20, acertos: 17 }).includes("precisao"));
});

test("todo brasão tem o desenho dele", () => {
  brasoesDoAluno(zero).forEach((b) => assert.ok(fs.existsSync("public" + b.imagem), b.id));
});
