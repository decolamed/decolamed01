import { test } from "node:test";
import assert from "node:assert/strict";
import * as d from "@/lib/site/desempenho-voo";

const r = (materia, assunto, correta, id = null) => ({ correta, created_at: "2026-12-20T15:00:00Z", questao_id: id, questoes: { materia, assunto } });
const PESOS = [{ materia: "Biologia", peso: "3" }, { materia: "Linguagens", peso: 2 }, { materia: "Inglês", peso: 1 }, { materia: "Espanhol", peso: 1 }];

test("junta os nomes antigos na matéria oficial e mostra a que falta treinar", () => {
  const l = d.desempenhoPorMateria([r("Português", "Crase", true), r("Literatura", "Romantismo", false)], PESOS, ["Biologia", "Inglês"]);
  const ling = l.find((x) => x.materia === "Linguagens");
  assert.equal(ling.total, 2);
  assert.equal(ling.precisao, 50);
  assert.equal(l.find((x) => x.materia === "Biologia").precisao, null);
  assert.equal(l.find((x) => x.materia === "Biologia").peso, 3);
});

test("língua estrangeira: só a do aluno — ou a que ele já respondeu", () => {
  const nomes = (l) => l.map((x) => x.materia);
  assert.ok(!nomes(d.desempenhoPorMateria([], PESOS, ["Inglês"])).includes("Espanhol"));
  assert.ok(nomes(d.desempenhoPorMateria([], PESOS, ["Inglês"])).includes("Inglês"));
  assert.ok(nomes(d.desempenhoPorMateria([r("Espanhol", null, true)], PESOS, ["Inglês"])).includes("Espanhol"));
});

test("foco: erro × peso; matéria sem resposta vai para o fim", () => {
  const l = d.desempenhoPorMateria([r("Biologia", "A", false), r("Biologia", "A", true), r("Inglês", "B", false)], PESOS, ["Inglês", "Espanhol"]);
  assert.deepEqual(d.ordenarPorFoco(l).map((x) => x.materia), ["Biologia", "Inglês", "Linguagens", "Espanhol"]);
  assert.equal(d.ordenarPorNota(l)[0].materia, "Biologia");
});

test("assuntos críticos: mais erros × peso primeiro, sem os dominados", () => {
  const l = d.desempenhoPorMateria([r("Biologia", "Ecologia", true), r("Biologia", "Genética", false), r("Linguagens", "Crase", false), r("Linguagens", "Crase", false)], PESOS, []);
  assert.deepEqual(d.assuntosCriticos(l).map((a) => a.assunto), ["Crase", "Genética"]);
});

test("altitude: limites dos níveis e topo", () => {
  assert.equal(d.altitude(0).nivel, 1);
  assert.equal(d.altitude(499).nivel, 1);
  assert.equal(d.altitude(500).nivel, 2);
  assert.equal(d.altitude(1780).faltam, 1220);
  const topo = d.altitude(9000);
  assert.equal(topo.nivel, 5);
  assert.equal(topo.proximo, null);
  assert.equal(topo.posicao, 1);
});

test("semana de domingo a sábado, atravessando o mês", () => {
  const s = d.semanaDe("2027-01-01");
  assert.equal(s.size, 7);
  assert.ok(s.has("2026-12-27") && s.has("2027-01-02") && !s.has("2027-01-03"));
});

test("elite do ranking: sem posição não conta como conquistado", () => {
  const elite = (posicao) => d.desafiosDeLongoPrazo({ simulados: 0, precisao: null, questoes: 0, posicao }).find((x) => x.id === "elite").feito;
  assert.deepEqual([elite(null), elite(14), elite(10)], [0, 0, 1]);
});
