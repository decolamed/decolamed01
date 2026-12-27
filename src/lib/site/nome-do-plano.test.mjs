import { test } from "node:test";
import assert from "node:assert/strict";
import { nomeDoPlanoNaTela, mensagemConhecerVooGuiado } from "./nome-do-plano.ts";

test("os planos cadastrados hoje saem legíveis", () => {
  assert.equal(nomeDoPlanoNaTela("PLANO DECOLANDO", false), "Decolando");
  assert.equal(nomeDoPlanoNaTela("DECOLANDO PRO", false), "Decolando PRO");
  assert.equal(nomeDoPlanoNaTela("VOO GUIADO", true), "Voo Guiado");
  assert.equal(nomeDoPlanoNaTela("REVISÃO FACAPE", false), "Revisão FACAPE");
});

test("nome escrito com minúsculas pelo admin não muda", () => {
  assert.equal(nomeDoPlanoNaTela("Plano Intensivo de Verão", false), "Intensivo de Verão");
});

test("sem nome, vale o acesso ao Copiloto", () => {
  assert.equal(nomeDoPlanoNaTela(null, false), "Decolando");
  assert.equal(nomeDoPlanoNaTela("", true), "Voo Guiado");
});

test("a mensagem do WhatsApp cita o plano do aluno e o Voo Guiado", () => {
  const m = mensagemConhecerVooGuiado("Decolando");
  assert.match(m, /plano Decolando/);
  assert.match(m, /benefícios do plano Voo Guiado/);
  assert.match(m, /preço promocional para alunos/);
});
