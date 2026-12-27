import { test } from "node:test";
import assert from "node:assert/strict";
import { lerTudo } from "./ler-tudo.ts";

const tabela = (n, falhaEm = -1) => {
  const linhas = Array.from({ length: n }, (_, i) => i);
  let chamadas = 0;
  return () => ({
    range: async (de, ate) => (chamadas++ === falhaEm ? { data: null, error: { message: "caiu" } } : { data: linhas.slice(de, ate + 1), error: null })
  });
};

test("lê além das mil linhas, sem repetir nem pular", async () => {
  for (const n of [0, 1, 999, 1000, 1001, 2500]) {
    const { data, error } = await lerTudo(tabela(n));
    assert.equal(error, null);
    assert.equal(data.length, n);
    assert.equal(new Set(data).size, n);
  }
});

test("falha no meio não vira total parcial", async () => {
  const { data, error } = await lerTudo(tabela(2500, 1));
  assert.equal(data, null);
  assert.equal(error.message, "caiu");
});
