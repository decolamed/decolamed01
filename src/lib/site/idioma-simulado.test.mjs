import test from "node:test";
import assert from "node:assert/strict";
import { idiomaDaTentativa, questoesNaProva, simuladoPedeIdioma } from "./idioma-aluno.ts";

const q = (id, materia) => ({ id, materia });
const prova = [q("b1", "Biologia"), q("b2", "Biologia"), q("i1", "Inglês"), q("i2", "Inglês"), q("e1", "Espanhol"), q("e2", "Espanhol")];

test("pergunta a língua só quando há as duas e nada foi escolhido", () => {
  assert.equal(simuladoPedeIdioma(true, prova, null), true);
  assert.equal(simuladoPedeIdioma(true, prova, "ingles"), false);
  assert.equal(simuladoPedeIdioma(false, prova, null), false);
  assert.equal(simuladoPedeIdioma(true, prova.slice(0, 4), null), false);
});

test("conta as questões que o aluno responde de fato", () => {
  assert.equal(questoesNaProva(true, prova, null), 4);
  assert.equal(questoesNaProva(true, prova, "espanhol"), 4);
  assert.equal(questoesNaProva(false, prova, null), 6);
});

test("descobre a língua de uma tentativa já feita", () => {
  assert.equal(idiomaDaTentativa(prova, { b1: "a", i1: "a" }, 4, null), "ingles");
  assert.equal(idiomaDaTentativa(prova, { e2: "a" }, 4, "ingles"), "espanhol");
  // Deixou a língua em branco: vale o briefing.
  assert.equal(idiomaDaTentativa(prova, { b1: "a" }, 4, "ingles"), "ingles");
  // Tentativa antiga, corrigida com as duas línguas: o gabarito mostra as duas.
  assert.equal(idiomaDaTentativa(prova, { b1: "a", i1: "a" }, 6, "ingles"), null);
});
