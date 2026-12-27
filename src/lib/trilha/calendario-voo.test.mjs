import { test } from "node:test";
import assert from "node:assert/strict";
import * as cal from "@/lib/trilha/calendario-voo";

const item = (tipo, materia, n = 0) => ({ tipo, materia, titulo: `${tipo} ${n}`, ref_id: `${tipo}${materia}${n}`, url: null });
const dia = (n, itens, extra = {}) => ({ id: "d" + n, dia_numero: n, titulo: "Dia " + n, itens, atividades: [], updated_at: "", ...extra });
const nada = () => false;

test("matérias do dia: na ordem, sem repetir, e redação sem matéria conta", () => {
  assert.deepEqual(cal.materiasDoDia([item("aula", "Biologia"), item("questoes", "Biologia"), item("redacao", null), item("aula", "Física")]), ["Biologia", "Redação", "Física"]);
});

test("bloco extra não conta como matéria nem segura a conclusão", () => {
  const d = dia(1, [item("aula", "Química"), { ...item("questoes", "História"), extra: true }]);
  const [v] = cal.montarDiasDoVoo([d], (c) => c.startsWith("aula:"), () => null);
  assert.deepEqual(v.materias, ["Química"]);
  assert.equal(v.total, 1);
  assert.equal(v.concluido, true);
});

test("título genérico dá lugar às matérias; título próprio é mantido", () => {
  const v = cal.montarDiasDoVoo([dia(1, [item("aula", "Biologia"), item("aula", "Física")]), dia(2, [item("aula", "Biologia")], { titulo: "Citologia do zero" }), dia(3, [item("simulado", null)])], nada, () => null);
  assert.deepEqual(v.map((d) => d.titulo), ["Missão 1", "Citologia do zero", "Simulado"]);
  // Com datas (rota do Voo Guiado), o título são as matérias do dia.
  const [comData] = cal.montarDiasDoVoo([dia(1, [item("aula", "Biologia"), item("aula", "Física")])], nada, () => "2026-12-28");
  assert.equal(comData.titulo, "Biologia e Física");
});

test("título da rota que só lista matérias vira a lista por extenso", () => {
  const itens = ["Biologia", "Química", "Física", "História", "Geografia"].map((m) => item("aula", m));
  const [a, b] = cal.montarDiasDoVoo([dia(1, itens, { titulo: "Biologia · Química · Física +2" }), dia(2, itens.slice(0, 2), { titulo: "Biologia · Química" })], nada, () => null);
  assert.equal(a.titulo, "Biologia, Química, Física e mais 2");
  assert.equal(b.titulo, "Biologia e Química");
});

test("sigla: conhecida, com acento e de matéria nova", () => {
  assert.equal(cal.siglaDaMateria("Química"), "QUI");
  assert.equal(cal.siglaDaMateria("INGLÊS"), "ING");
  assert.equal(cal.siglaDaMateria("Sociologia"), "SOC");
});

test("sem datas (Decolando): 40 blocos em grupos de sete, sem dia livre nem prova", () => {
  const v = cal.montarDiasDoVoo(Array.from({ length: 40 }, (_, i) => dia(i + 1, [item("aula", "Biologia", i)])), nada, () => null);
  const s = cal.paginasDaSemana(v, null);
  assert.equal(s.length, 6);
  assert.equal(s[5].titulo, "Dias 36 a 40");
  assert.equal(s[5].celulas.length, 7);
  const [m] = cal.paginasDoMes(v, null);
  assert.equal(m.celulas.length, 40);
  assert.ok(m.celulas.every((c) => !c.livre && !c.prova));
});

const DATAS = { 1: "2026-12-10", 2: "2026-12-11", 3: "2026-12-14", 4: "2026-12-31", 5: "2027-01-04" };
const guiado = (feito = nada) => cal.montarDiasDoVoo([1, 2, 3, 4, 5].map((n) => dia(n, [item("aula", "Biologia", n)])), feito, (n) => DATAS[n]);

test("com datas: dia sem missão dentro da rota é livre; fora dela, não", () => {
  const [dez] = cal.paginasDoMes(guiado(), "2027-01-09");
  const em = (d) => dez.celulas.find((c) => c.data === d);
  assert.equal(em("2026-12-12").livre, true);
  assert.equal(em("2026-12-09").livre, false);
  assert.equal(em("2026-12-10").livre, false);
  assert.equal(em("2026-12-10").dia.numero, 1);
  // 1º de dezembro de 2026 é terça: duas casas vazias antes.
  assert.equal(dez.celulas.findIndex((c) => c.data === "2026-12-01"), 2);
});

test("virada de ano e dia da prova depois da última missão", () => {
  const meses = cal.paginasDoMes(guiado(), "2027-02-06");
  assert.deepEqual(meses.map((m) => m.titulo), ["Dezembro de 2026", "Janeiro de 2027", "Fevereiro de 2027"]);
  assert.equal(meses[2].celulas.filter((c) => c.prova).length, 1);
  assert.match(meses[2].resumo, /^Mês da prova/);
  const semanas = cal.paginasDaSemana(guiado(), "2027-02-06");
  assert.equal(semanas[semanas.length - 1].temProva, true);
});

test("prova no meio da rota: o dia mostra a prova, nunca a missão", () => {
  const [dez] = cal.paginasDoMes(guiado(), "2026-12-14");
  const c = dez.celulas.find((x) => x.data === "2026-12-14");
  assert.equal(c.prova, true);
  assert.equal(c.dia, null);
});

test("semana concluída exige todas as missões; rota, idem", () => {
  const v = guiado((c) => ["aula:aulaBiologia1", "aula:aulaBiologia2"].includes(c));
  const ok = cal.semanasConcluidas(v, null);
  assert.equal(ok.length, 1);
  assert.equal(ok[0].dias.length, 2);
  assert.equal(cal.rotaConcluida(v), false);
  assert.equal(cal.rotaConcluida(guiado(() => true)), true);
  assert.equal(cal.rotaConcluida([]), false);
});

test("véspera de descanso e dia da prova não seguram o fim da rota", () => {
  const v = cal.montarDiasDoVoo([dia(1, [item("aula", "Biologia", 1)]), dia(2, [], { tipo_rota: "descanso" }), dia(3, [], { tipo_rota: "prova" })], () => true, (n) => DATAS[n]);
  assert.equal(cal.rotaConcluida(v), true);
});
