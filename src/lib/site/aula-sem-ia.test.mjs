import test from "node:test";
import assert from "node:assert/strict";
import { andamentoDaBusca, assuntoSemIA, escolherSemIA } from "./aula-por-busca.ts";

const v = (videoId, titulo, canal = "Débora Aladim", visualizacoes = 1000, min = 30) => ({ videoId, titulo, canal, visualizacoes, inscritosCanal: 9000, duracaoSegundos: min * 60 });

test("reconhece a matéria pelo termo, sem a IA", () => {
  assert.deepEqual(assuntoSemIA("ditadura militar"), { assunto: "Ditadura militar", materia: "História" });
  assert.equal(assuntoSemIA("Ecg").materia, null);
});

test("escolhe a aula mais vista que traz todas as palavras", () => {
  const r = escolherSemIA(
    [
      v("a", "Ditadura Militar: podcast com convidados", "Aula X", 9e6),
      v("b", "História do Brasil: Era Vargas | aula ENEM", "Prof", 8e6),
      v("c", "DITADURA MILITAR | Resumo para o ENEM", "Débora Aladim", 5e6),
      v("d", "Ditadura militar no Brasil - aula completa", "Prof Y", 7e6, 180)
    ],
    ["Ditadura militar"],
    "História"
  );
  assert.equal(r.video.videoId, "c");
  assert.equal(r.materia, "História");
});

test("sem matéria no termo, vale a do título; sem nenhuma, não cadastra", () => {
  assert.equal(escolherSemIA([v("a", "ECG: aula de fisiologia cardíaca", "Canal Z")], ["Ecg"], null).materia, "Biologia");
  assert.equal(escolherSemIA([v("a", "ECG aula 1", "Canal Z")], ["Ecg"], null), null);
});

test("texto que não está no título nunca vira assunto", () => {
  assert.equal(escolherSemIA([v("a", "Citologia: aula completa")], ["fulano feio citologia"], "Biologia"), null);
});

test("a barra da espera sempre anda e nunca chega ao fim sozinha", () => {
  let antes = 0;
  for (const s of [0, 3, 8, 15, 25, 40]) {
    const { pct, etapa } = andamentoDaBusca(s);
    assert.ok(pct > antes && pct < 100 && etapa);
    antes = pct;
  }
});
