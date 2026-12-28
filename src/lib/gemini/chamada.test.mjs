import test from "node:test";
import assert from "node:assert/strict";
import { chamarGemini } from "./chamada.ts";

const pedir = () => chamarGemini("chave", "oi", 0.1, 100, "teste");

const ok = (texto) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] } }] }), { status: 200 });

async function comRespostas(respostas, fn) {
  const original = globalThis.fetch, avisos = [console.warn, console.error], modelos = [];
  console.warn = console.error = () => {};
  globalThis.fetch = async (url) => {
    modelos.push(/models\/([^:]+):/.exec(String(url))[1]);
    return respostas.shift()();
  };
  try {
    return { texto: await fn(), modelos };
  } finally {
    globalThis.fetch = original;
    [console.warn, console.error] = avisos;
  }
}
const erro = (status) => () => new Response("{}", { status });

test("cota esgotada ou modelo sobrecarregado: responde pelo reserva", async () => {
  for (const status of [429, 503]) {
    const r = await comRespostas([erro(status), () => ok("pronto")], pedir);
    assert.equal(r.texto, "pronto");
    assert.deepEqual(r.modelos, ["gemini-flash-latest", "gemini-flash-lite-latest"]);
  }
});

test("os dois fora do ar: devolve null, sem insistir", async () => {
  const r = await comRespostas([erro(503), erro(429)], pedir);
  assert.equal(r.texto, null);
  assert.equal(r.modelos.length, 2);
});

test("chave recusada não gasta o reserva", async () => {
  const r = await comRespostas([erro(403)], pedir);
  assert.equal(r.texto, null);
  assert.equal(r.modelos.length, 1);
});

test("principal mudo: desiste no prazo e passa para o reserva", async () => {
  const original = globalThis.fetch, aviso = console.warn, modelos = [];
  console.warn = () => {};
  globalThis.fetch = (url, { signal }) => {
    modelos.push(/models\/([^:]+):/.exec(String(url))[1]);
    if (modelos.length === 2) return Promise.resolve(ok("pronto"));
    return new Promise((_, rejeitar) => signal.addEventListener("abort", () => rejeitar(signal.reason)));
  };
  const trava = setInterval(() => {}, 50);
  try {
    const antes = Date.now();
    assert.equal(await chamarGemini("chave", "oi", 0.1, 100, "teste", 3000), "pronto");
    assert.ok(Date.now() - antes < 2600);
    assert.equal(modelos.length, 2);
  } finally {
    clearInterval(trava);
    globalThis.fetch = original;
    console.warn = aviso;
  }
});

test("os dois mudos: devolve null dentro do prazo", async () => {
  const original = globalThis.fetch, aviso = console.warn;
  console.warn = () => {};
  globalThis.fetch = (_url, { signal }) => new Promise((_, rejeitar) => signal.addEventListener("abort", () => rejeitar(signal.reason)));
  const trava = setInterval(() => {}, 50);
  try {
    const antes = Date.now();
    assert.equal(await chamarGemini("chave", "oi", 0.1, 100, "teste", 3000), null);
    assert.ok(Date.now() - antes < 3600);
  } finally {
    clearInterval(trava);
    globalThis.fetch = original;
    console.warn = aviso;
  }
});
