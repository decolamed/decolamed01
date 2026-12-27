// ============================================================================
// TÍTULO DA AULA, LIMPO PARA LEITURA (Decola MED 3.0)
//
// As aulas entram com o título do YouTube, que carrega nome do canal, número
// da aula na playlist do professor, emojis, hashtags e caixa alta. Numa lista
// de doze aulas isso vira um paredão de texto.
//
// Só a EXIBIÇÃO muda: o título gravado continua o mesmo, e um título que o
// admin já escreveu curto e limpo sai daqui igual.
// ============================================================================

export interface TituloDeAula {
  titulo: string;
  /** Professor ou canal, quando o título o cita. */
  autor: string | null;
}

const MAX = 58;

const SIGLAS = new Map(
  ["DNA", "RNA", "ATP", "PCR", "ABO", "PA", "PG", "NOX", "HIV", "ECG", "MRU", "MRUV", "ISTs", "pH", "pOH", "Rh", "mol/L", "Enem", "Facape", "II", "III", "IV", "VI", "VII", "VIII"].map((s) => [s.toLowerCase(), s])
);

const NOMES = new Map(
  [
    "Newton", "Ohm", "Arquimedes", "Stevin", "Pascal", "Bernoulli", "Faraday", "Kepler", "Mendel", "Darwin", "Lamarck", "Wallace", "Lineu", "Platão", "Euler", "Pappus", "Guldin",
    "Krebs", "Vargas", "Canudos", "Cisplatina", "Brasil", "Einstein", "Joule", "Coulomb", "Galileu", "Pitágoras", "Tales", "Bhaskara", "Machado", "Assis", "Jorge", "Amado"
  ].map((s) => [s.toLowerCase(), s])
);

// Pedaços que só dizem de quem é a aula ou em que série ela está.
const AUTOR = /^(?:aula\s*[|:-]?\s*)?(?:prof(?:ª|a|º|essora|essor)?\.?\s|[a-zà-ú]+ com (?:o |a )?(?:prof|samuel|tubar)|com (?:o |a )?prof)/i;
const CANAIS = /^(?:pro\s?enem|brasil escola|khan academy(?: brasil)?|toda matéria|geobrasil|stoodi|quer que desenhe|descomplica|ricardo marcílio|débora aladim|português do zero|equaciona)$/i;
const RUIDO =
  /^(?:(?:título da )?aula(?: completa| \d+.*)?|aulas?|m[óo]d(?:ulo|\.)?\s.*|apêndice.*|m(?:ab|em)(?: ?#?\d+)?|#?\d+|dica enem|química enem|matemática do enem|leia a descrição|programa de saúde|revoltas do brasil|resumo de geografia para o enem|revisão enem|esquenta enem|r[áa]pido e f[áa]cil|.*\bdo zero|parte \d+ d[eo].*|\d+[ºª°]? ano|biologia|química|física|matemática|história|geografia|linguagens)$/i;
// Sozinho não diz qual é a aula ("Cinemática - Exercícios Simples").
const GENERICO = /^(?:exerc[íi]cios.*|introdu[çc][ãa]o|resum[ãa]?o|revis[ãa]o|teoria.*)$/i;
// Áreas da matéria: a aula "TECIDO NERVOSO | Histologia" é só "Tecido nervoso".
const AREA =
  /^["“]?(?:histologia|fisiologia(?: humana)?|bioquímica|citologia|biologia celular|ecologia|evolução|genética|botânica|microbiologia|imunologia|zoologia|biotecnologia|engenharia genética|compostos orgânicos|impactos ambientais|eletrodinâmica|hidrostática|dinâmica|cinemática|termologia|óptica|ondulatória|eletromagnetismo|funções inorgânicas|geometria plana|matemática básica|matemática financeira|origem da vida)["”]?$/i;

const espacos = (s: string) => s.replace(/\s+/g, " ").trim();
const semPontas = (s: string) => espacos(s.replace(/^[\s\-–|:;,."“]+|[\s\-–|:;,"“”]+$/g, ""));

function emCaixaAlta(s: string): boolean {
  const letras = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letras.length < 4) return false;
  return letras.replace(/[^A-ZÀ-Þ]/g, "").length / letras.length > 0.55;
}

function frase(s: string): string {
  const palavra = (p: string) => {
    const m = /^([^A-Za-zÀ-ÿ]*)([A-Za-zÀ-ÿ/]+)(.*)$/.exec(p);
    if (!m) return p;
    const chave = m[2].toLowerCase();
    if (/\d$/.test(m[1]) && m[2].length === 1) return p;
    return m[1] + (SIGLAS.get(chave) ?? NOMES.get(chave) ?? chave) + m[3].toLowerCase();
  };
  const t = s.split(" ").map(palavra).join(" ");
  return t.replace(/^([^A-Za-zÀ-ÿ\d]*)([a-zà-ÿ])/, (tudo, a, b) => (/^pOH|^pH|^mol\/L/.test(t) ? tudo : a + b.toUpperCase())).replace(/([?!.]\s+)([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase());
}

/** "O que é um ECOSSISTEMA?": só as palavras gritadas viram minúsculas. */
const semGrito = (s: string) =>
  s
    .split(" ")
    .map((p) => (p.replace(/[^A-Za-zÀ-ÿ]/g, "").length >= 4 && emCaixaAlta(p) ? frase(p).replace(/^[A-ZÀ-Þ](?=[a-zà-ÿ])/, (c) => (SIGLAS.has(p.toLowerCase()) || NOMES.has(p.toLowerCase().replace(/[^a-zà-ÿ]/g, "")) ? c : c.toLowerCase())) : p))
    .join(" ");

/** "Perífrase e Antonomásia" depois de dois-pontos vira texto corrido. */
const emTitulo = (s: string) => s.split(" ").filter((p) => /^[A-ZÀ-Þ][a-zà-ÿ]{3,}/.test(p)).length > 1;

/** O nome do professor como aparece no título, sem o resto. */
function nomeDoAutor(s: string): string | null {
  const t = semPontas(s.replace(/[()[\]{}]/g, " ").replace(/^aula\s*[|:-]?\s*/i, ""));
  if (!t || t.length > 40) return null;
  const prof = /^prof(ª|a|essora)?(?:º|essor)?\.?\s+(.+)$/i.exec(t);
  const nome = (n: string) => (emCaixaAlta(n) ? n.toLowerCase().replace(/(^|\s)([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase()) : n);
  if (prof) return (prof[1] ? "Profa. " : "Prof. ") + nome(prof[2]);
  return nome(t);
}

export function tituloDaAula(original: string): TituloDeAula {
  const cru = espacos((original ?? "").replace(/ {3,}/g, " | "));
  let autor: string | null = null;
  const guardarAutor = (s: string) => {
    autor = autor ?? nomeDoAutor(s);
    return " | ";
  };

  let s = cru
    .replace(/[♫♪][^♫♪]*[♫♪]/g, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}♫♪]/gu, " ")
    .replace(/#\w+/gi, " ")
    .replace(/\bprof\.(?=\S)/gi, "Prof. ")
    .replace(/\b([12])a(?= guerra)/gi, "$1ª")
    // Colchetes, chaves e parênteses: autor, número da aula, recado ou conteúdo.
    .replace(/[([{]([^()[\]{}]*)[)\]}]/g, (tudo, dentro: string) => {
      const d = dentro.trim();
      if (AUTOR.test(d + " ") || CANAIS.test(d) || /^prof/i.test(d)) return guardarAutor(d);
      if (/^(?:aula\s*)?\d+\s*(?:\/|de)\s*\d+$|^aula\s*\d+.*$|^mais link|^entenda|^muito f|do zero$/i.test(d)) return " ";
      return ` (${d})`;
    })
    .replace(/[-–|]?\s*história geral\s+/i, " ")
    .replace(/^título da aula\s*:/i, " ")
    .replace(/^resumo de história\s*:/i, " ");

  const partes = s
    .split(/\s*\|\s*|\s+[-–—]+\s*|\s*[-–—]+\s+/)
    .map(semPontas)
    .filter((p) => /[A-Za-zÀ-ÿ0-9]/.test(p));

  const uteis: string[] = [];
  let serie: string | null = null;
  let modulo = false;
  for (const p of partes) {
    // "Prof Boaro" colado depois do assunto, sem separador.
    const colado = /^(.{6,}?)(?<!\s(?:d[eoa]|com|pelo|pela))\s+(prof(?:ª|a|essora|essor)?\.?\s+.+)$/i.exec(p);
    if (AUTOR.test(p + " ") || CANAIS.test(p)) {
      guardarAutor(p);
      continue;
    }
    const numero = /^aula\s*(\d+)(?:\s*(?:\/|de)\s*\d+)?\b\s*(.*)$/i.exec(p);
    if (numero) {
      if (/^d[eo]\s/i.test(numero[2])) {
        uteis.push(p);
        continue;
      }
      const resto = semPontas(numero[2].replace(/^\((.*)\)$/, "$1"));
      if (resto && /[A-Za-zÀ-ÿ]{3}/.test(resto)) {
        if (/^prof/i.test(resto)) guardarAutor(resto);
        else uteis.push(resto);
      } else if (uteis.length === 1 && /^aula\s*\d+$/i.test(p)) serie = String(Number(numero[1]));
      continue;
    }
    if (RUIDO.test(p)) {
      if (/^(?:m[óo]d|apêndice)/i.test(p)) modulo = true;
      continue;
    }
    if (colado) {
      guardarAutor(colado[2]);
      uteis.push(semPontas(colado[1]));
      continue;
    }
    uteis.push(p);
  }

  // A área só fica quando é tudo que sobrou ("ZOOLOGIA").
  const especificas = uteis.filter((p) => !AREA.test(p));
  const lista = (especificas.some((p) => !GENERICO.test(p)) ? especificas : uteis).map((p) => semPontas(p.replace(/^\(([^()]*)\)$/, "$1"))).map((p) => (emCaixaAlta(p) ? frase(p) : semGrito(p)));
  if (lista.length === 0) return { titulo: cru, autor: null };

  let titulo = lista[0];
  const segunda = lista[1] && emTitulo(lista[1]) ? frase(lista[1]) : lista[1];
  if (segunda && !titulo.toLowerCase().includes(segunda.toLowerCase()) && titulo.length + segunda.length + 2 <= MAX) {
    const inicio = segunda.split(" ")[0];
    const manter = /^[A-ZÀ-Þ]{2}|^p[HO]/.test(inicio) || NOMES.has(inicio.toLowerCase());
    titulo = titulo + (/[?!:]$/.test(titulo) ? " " : ": ") + (manter ? segunda : segunda[0].toLowerCase() + segunda.slice(1));
  }
  titulo = titulo.replace(/!{2,}/g, "!").replace(/\?{2,}/g, "?").replace(/:\s*r[áa]pido e f[áa]cil$/i, "").replace(/(?<!\.)\.$/, "").replace(/^./, (c) => (/^p(?:OH|H)/.test(titulo) ? c : c.toUpperCase()));
  // "Orações coordenadas ou subordinadas? Entenda as diferenças!": a chamada
  // depois da pergunta só empurra o título para fora da linha.
  const chamada = titulo.length > 45 ? /^(.{12,}?\?)\s+\S/.exec(titulo) : null;
  if (chamada) titulo = chamada[1];
  // Série do professor sem outro nome: "Trabalho de uma força", aulas 1, 2 e 5.
  // Sem o número, três linhas diferentes ficariam iguais.
  if (serie && lista.length === 1 && !autor && !modulo) titulo += `, aula ${serie}`;
  return { titulo: espacos(titulo), autor };
}
