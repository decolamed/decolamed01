import { test } from "node:test";
import assert from "node:assert/strict";
import { tituloDaAula } from "@/lib/trilha/titulo-da-aula";

const t = (s) => tituloDaAula(s).titulo;

test("tira canal, módulo e caixa alta dos títulos do YouTube", () => {
  assert.equal(t("TECIDO NERVOSO | Histologia"), "Tecido nervoso");
  assert.equal(t("SISTEMA NERVOSO - FISIOLOGIA - Aula | Biologia com Samuel Cunha"), "Sistema nervoso");
  assert.equal(t("VALOR SEMÂNTICO DAS PREPOSIÇÕES PARA PROVAS - Profa. Pamba"), "Valor semântico das preposições para provas");
  assert.equal(t("Mitose - Aula 32 - Módulo I: Biologia Celular | Prof. Gui"), "Mitose");
  assert.equal(t("MEGA AULA COMPLETA de VETORES!!!(Mais link para resolução de DEZENAS de exercícios)-Professor Boaro"), "Mega aula completa de vetores!");
  assert.equal(t("🟣 ORAÇÕES COORDENADAS OU SUBORDINADAS? ENTENDA AS DIFERENÇAS! | Português do Zero"), "Orações coordenadas ou subordinadas? Entenda as diferenças!");
});

test("preserva siglas e nomes próprios", () => {
  assert.equal(t("EMPUXO - TEOREMA DE ARQUIMEDES - HIDROSTÁTICA - Aula 4 - Prof.  Boaro"), "Empuxo: teorema de Arquimedes");
  assert.equal(t("SISTEMA ABO e RH - TIPOS SANGUÍNEOS - Aula | Biologia com Samuel Cunha"), "Sistema ABO e Rh: tipos sanguíneos");
  assert.equal(t("EQUILÍBRIO IÔNICO DA ÁGUA  E O CONCEITO DE pH E pOH"), "Equilíbrio iônico da água e o conceito de pH e pOH");
  assert.equal(t("HISTÓRIA GERAL #22 1ª GUERRA MUNDIAL"), "1ª guerra mundial");
});

test("guarda quem dá a aula", () => {
  assert.equal(tituloDaAula("Semântica [Prof Noslen]").autor, "Prof. Noslen");
  assert.equal(tituloDaAula("ADJUNTO ADVERBIAL: APRENDA EM 7 MINUTOS - Profa. Pamba").autor, "Profa. Pamba");
  assert.equal(tituloDaAula("TECIDO NERVOSO | Histologia").autor, null);
});

test("aulas da mesma série continuam diferentes entre si", () => {
  assert.equal(t("Trabalho de uma força - Aula 01"), "Trabalho de uma força, aula 1");
  assert.equal(t("Trabalho de uma força - Aula 02"), "Trabalho de uma força, aula 2");
  assert.equal(t("Trabalho de uma força - Aula 05 (Exercícios)"), "Trabalho de uma força: exercícios");
});

test("título já limpo não muda, e nada vira texto vazio", () => {
  for (const s of ["Crase", "Leis de Kepler", "Eletrólise ígnea", "Aula 1 de Biologia", "Leitura do resumo do Livro 1", "Histologia"]) assert.equal(t(s), s);
  assert.equal(t("Aula 7"), "Aula 7");
  assert.equal(t(""), "");
  assert.equal(t("🔴🔴"), "🔴🔴");
});
