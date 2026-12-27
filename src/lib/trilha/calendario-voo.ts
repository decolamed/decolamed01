import { itensQueContam, chaveDeItemTrilha, minutosDoItem } from "@/lib/trilha/progresso";
import { chaveMateria, mesmaMateria } from "@/lib/site/materia-canonica";
import { diaDaSemana, diffDias, somarDias } from "@/lib/site/data";
import type { TrilhaDia } from "@/types/database";

// ============================================================================
// CALENDÁRIO DO VOO (Decola MED 3.0)
//
// Transforma os dias da rota — os MESMOS que o cronograma sempre recebeu — no
// formato que o calendário e o cartão do dia desenham. Nada aqui consulta ou
// grava no banco, e nenhuma regra de conclusão nasce aqui: "dia concluído"
// continua sendo a de sempre (itensQueContam + chave de progresso).
//
// Dois tipos de rota, sem ramificar por plano:
//   - com datas (Voo Guiado): cada dia tem a data decidida na geração da rota.
//     Os dias do intervalo que não têm missão são os dias LIVRES do aluno;
//   - sem datas (Decolando): são blocos numerados. Não há dia livre nem dia da
//     prova, e a "semana" é um grupo de sete blocos.
// ============================================================================

export type TipoDoDia = "estudo" | "simulado" | "revisao" | "descanso" | "prova";

export interface DiaDoVoo {
  numero: number;
  data: string | null;
  tipo: TipoDoDia;
  titulo: string;
  materias: string[];
  minutos: number;
  total: number;
  feitos: number;
  concluido: boolean;
}

export interface CelulaDoCalendario {
  chave: string;
  texto: string;
  dia: DiaDoVoo | null;
  data: string | null;
  prova: boolean;
  livre: boolean;
}

export interface PaginaDoCalendario {
  chave: string;
  titulo: string;
  resumo: string;
  dias: DiaDoVoo[];
  temProva: boolean;
  celulas: CelulaDoCalendario[];
}

type DiaDaRota = TrilhaDia & { tipo_rota?: TipoDoDia };

const SIGLAS: Record<string, string> = {
  biologia: "BIO",
  quimica: "QUI",
  fisica: "FIS",
  matematica: "MAT",
  linguagens: "LIN",
  portugues: "POR",
  literatura: "LIT",
  redacao: "RED",
  ingles: "ING",
  espanhol: "ESP",
  historia: "HIS",
  geografia: "GEO"
};

/** "Biologia" → "BIO". Matéria nova cadastrada pelo admin usa as 3 primeiras letras. */
export function siglaDaMateria(materia: string): string {
  const chave = chaveMateria(materia);
  return SIGLAS[chave] ?? chave.replace(/[^a-z0-9]/g, "").slice(0, 3).toUpperCase();
}

/** As matérias do dia, na ordem em que aparecem e sem repetir. */
export function materiasDoDia(itens: TrilhaDia["itens"] | null | undefined): string[] {
  const vistas = new Set<string>();
  const saida: string[] = [];
  itensQueContam(itens ?? []).forEach(({ item }) => {
    const nome = (item.materia ?? "").trim() || (item.tipo === "redacao" ? "Redação" : "");
    const chave = chaveMateria(nome);
    if (!chave || vistas.has(chave)) return;
    vistas.add(chave);
    saida.push(nome);
  });
  return saida;
}

/** "Biologia, Física e História" */
export function listar(nomes: string[]): string {
  if (nomes.length < 2) return nomes.join("");
  return nomes.slice(0, -1).join(", ") + " e " + nomes[nomes.length - 1];
}

/** 95 → "1h35"; 50 → "50 min" */
export function duracaoCurta(minutos: number): string {
  if (minutos < 60) return minutos + " min";
  return Math.floor(minutos / 60) + "h" + String(minutos % 60).padStart(2, "0");
}

/**
 * "Dia 12" é o título padrão do template: repete o número que já está ao lado
 * e não diz ao aluno o que ele vai estudar. Nesse caso valem as matérias.
 */
export function tituloDoDia(titulo: string, materias: string[], tipo: TipoDoDia, itens: TrilhaDia["itens"]): string {
  // A rota do Voo Guiado grava "Biologia · Química · Física +2" (ver
  // tituloDoDia em lib/trilha/rota.ts): é a lista de matérias, não um título.
  const soMaterias =
    materias.length > 0 &&
    (titulo ?? "")
      .replace(/\s\+\d+$/, "")
      .split(" · ")
      .every((parte) => materias.some((m) => mesmaMateria(m, parte)));
  const generico = !titulo?.trim() || /^dia\s+\d+$/i.test(titulo.trim()) || soMaterias;
  if (!generico) return titulo;
  if (materias.length > 4) return materias.slice(0, 3).join(", ") + " e mais " + (materias.length - 3);
  if (materias.length) return listar(materias);
  const primeiro = itensQueContam(itens ?? [])[0]?.item;
  if (tipo === "simulado" || primeiro?.tipo === "simulado") return "Simulado";
  if (tipo === "revisao" || primeiro?.tipo === "revisao") return "Revisão geral";
  return primeiro?.titulo || "Dia livre";
}

export function montarDiasDoVoo(
  dias: DiaDaRota[],
  estaConcluido: (chave: string) => boolean,
  dataDoDia: (numero: number) => string | null
): DiaDoVoo[] {
  return [...dias]
    .sort((a, b) => a.dia_numero - b.dia_numero)
    .map((d) => {
      const itens = d.itens ?? [];
      const contam = itensQueContam(itens);
      const feitos = contam.filter(({ item, indice }) => {
        const chave = chaveDeItemTrilha(d.dia_numero, indice, item);
        // Item sem chave possível não tem como ser marcado, então não pode ser
        // exigido — a mesma regra de blocoConcluido (lib/trilha/decolando.ts).
        return chave === null || estaConcluido(chave);
      }).length;
      const materias = materiasDoDia(itens);
      const tipo: TipoDoDia = d.tipo_rota ?? (contam[0]?.item.tipo === "simulado" && contam.length === 1 ? "simulado" : "estudo");
      const data = dataDoDia(d.dia_numero);
      // Cronograma padrão (sem datas, em qualquer plano): os blocos misturam
      // assuntos, e a lista de matérias no lugar do nome fazia o dia parecer de
      // uma matéria só. Um título escrito pelo admin continua valendo.
      const padrao = data === null && tipo === "estudo" && materias.length > 0 && (!d.titulo?.trim() || /^dia\s+\d+$/i.test(d.titulo.trim()));
      return {
        numero: d.dia_numero,
        data,
        tipo,
        titulo: padrao ? "Missão " + d.dia_numero : tituloDoDia(d.titulo, materias, tipo, itens),
        materias,
        minutos: contam.reduce((s, { item }) => s + minutosDoItem(item), 0),
        total: contam.length,
        feitos,
        concluido: contam.length > 0 && feitos === contam.length
      };
    });
}

/** Dias que valem missão: ficam de fora a prova, a véspera de descanso e os dias vazios. */
export function diasDeMissao(dias: DiaDoVoo[]): DiaDoVoo[] {
  return dias.filter((d) => d.tipo !== "prova" && d.tipo !== "descanso" && d.total > 0);
}

export function rotaConcluida(dias: DiaDoVoo[]): boolean {
  const m = diasDeMissao(dias);
  return m.length > 0 && m.every((d) => d.concluido);
}

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const diaMes = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
const domingoDe = (iso: string) => somarDias(iso, -diaDaSemana(iso));

function resumoDe(dias: DiaDoVoo[], livres: number, temProva: boolean): string {
  const m = diasDeMissao(dias);
  const feitos = m.filter((d) => d.concluido).length;
  const partes = [
    m.length === 0 ? (temProva ? "Semana da prova" : "Sem missões") : feitos === m.length ? "Tudo feito" : `${feitos} de ${m.length} dias feitos`
  ];
  if (livres > 0) partes.push(livres === 1 ? "1 livre" : `${livres} livres`);
  return partes.join(" · ");
}

/** A rota tem data para todos os dias? É isso que separa os dois calendários. */
export function rotaTemDatas(dias: DiaDoVoo[]): boolean {
  return dias.length > 0 && dias.every((d) => d.data !== null);
}

function celulasDeDatas(inicio: string, quantas: number, dias: DiaDoVoo[], prova: string | null) {
  const porData = new Map(dias.map((d) => [d.data as string, d]));
  const primeiro = dias[0].data as string;
  const fim = prova ?? (dias[dias.length - 1].data as string);
  return Array.from({ length: quantas }, (_, i): CelulaDoCalendario => {
    const data = somarDias(inicio, i);
    const ehProva = data === prova;
    const dia = ehProva ? null : porData.get(data) ?? null;
    return {
      chave: data,
      texto: String(Number(data.slice(8, 10))),
      dia,
      data,
      prova: ehProva,
      livre: !ehProva && data >= primeiro && data <= fim && (!dia || (dia.total === 0 && dia.tipo !== "descanso"))
    };
  });
}

const celulaDoBloco = (d: DiaDoVoo): CelulaDoCalendario => ({
  chave: "d" + d.numero,
  texto: String(d.numero),
  dia: d,
  data: null,
  prova: false,
  livre: false
});

const vazia = (i: number): CelulaDoCalendario => ({ chave: "v" + i, texto: "", dia: null, data: null, prova: false, livre: false });

/** Uma página por semana (com datas) ou por grupo de sete blocos (sem datas). */
export function paginasDaSemana(dias: DiaDoVoo[], prova: string | null): PaginaDoCalendario[] {
  if (dias.length === 0) return [];
  if (!rotaTemDatas(dias)) {
    const paginas: PaginaDoCalendario[] = [];
    for (let i = 0; i < dias.length; i += 7) {
      const grupo = dias.slice(i, i + 7);
      paginas.push({
        chave: "b" + grupo[0].numero,
        titulo: grupo.length > 1 ? `Dias ${grupo[0].numero} a ${grupo[grupo.length - 1].numero}` : `Dia ${grupo[0].numero}`,
        resumo: resumoDe(grupo, 0, false),
        dias: grupo,
        temProva: false,
        celulas: [...grupo.map(celulaDoBloco), ...Array.from({ length: 7 - grupo.length }, (_, k) => vazia(k))]
      });
    }
    return paginas;
  }
  const inicio = domingoDe(dias[0].data as string);
  const ultimo = dias[dias.length - 1].data as string;
  const fim = prova && prova > ultimo ? prova : ultimo;
  const semanas = Math.floor(diffDias(inicio, fim) / 7) + 1;
  return Array.from({ length: semanas }, (_, s) => {
    const ini = somarDias(inicio, s * 7);
    const celulas = celulasDeDatas(ini, 7, dias, prova);
    const daSemana = celulas.flatMap((c) => (c.dia ? [c.dia] : []));
    const temProva = celulas.some((c) => c.prova);
    return {
      chave: ini,
      titulo: "Semana " + (s + 1),
      resumo: diaMes(ini) + " a " + diaMes(somarDias(ini, 6)) + " · " + resumoDe(daSemana, 0, temProva),
      dias: daSemana,
      temProva,
      celulas
    };
  });
}

/** Uma página por mês (com datas) ou uma só, com todos os blocos (sem datas). */
export function paginasDoMes(dias: DiaDoVoo[], prova: string | null): PaginaDoCalendario[] {
  if (dias.length === 0) return [];
  if (!rotaTemDatas(dias)) {
    return [{ chave: "todos", titulo: "Todos os dias", resumo: resumoDe(dias, 0, false), dias, temProva: false, celulas: dias.map(celulaDoBloco) }];
  }
  const ultimo = dias[dias.length - 1].data as string;
  const fim = prova && prova > ultimo ? prova : ultimo;
  const paginas: PaginaDoCalendario[] = [];
  let [ano, mes] = (dias[0].data as string).split("-").map(Number);
  for (;;) {
    const chave = `${ano}-${String(mes).padStart(2, "0")}`;
    if (chave > fim.slice(0, 7)) break;
    const primeiro = chave + "-01";
    const quantos = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const doMes = celulasDeDatas(primeiro, quantos, dias, prova);
    const comMissao = doMes.flatMap((c) => (c.dia ? [c.dia] : []));
    const temProva = doMes.some((c) => c.prova);
    paginas.push({
      chave,
      titulo: `${MESES[mes - 1]} de ${ano}`,
      resumo: resumoDe(comMissao, doMes.filter((c) => c.livre).length, temProva).replace("Semana da prova", "Mês da prova"),
      dias: comMissao,
      temProva,
      celulas: [...Array.from({ length: diaDaSemana(primeiro) }, (_, k) => vazia(k)), ...doMes]
    });
    mes += 1;
    if (mes > 12) {
      mes = 1;
      ano += 1;
    }
  }
  return paginas;
}

/** Semanas (ou grupos de sete) em que todas as missões foram cumpridas. */
export function semanasConcluidas(dias: DiaDoVoo[], prova: string | null): PaginaDoCalendario[] {
  return paginasDaSemana(dias, prova).filter((p) => {
    const m = diasDeMissao(p.dias);
    return m.length > 0 && m.every((d) => d.concluido);
  });
}
