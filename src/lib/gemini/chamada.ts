// "-latest" é um alias que a própria Google mantém apontado pro modelo Flash
// vigente — evita fixar um nome de modelo específico (ex.: "gemini-2.0-flash")
// que em algum momento perde a cota gratuita/deixa de existir e quebra a
// integração sem nenhuma mudança no nosso código.
const MODELO = "gemini-flash-latest";
// Reserva para quando o principal está sobrecarregado (503) ou já gastou a
// cota gratuita do dia (429, vinte pedidos). A cota é contada por modelo, então
// o Lite continua respondendo quando o outro para.
const MODELO_RESERVA = "gemini-flash-lite-latest";

/** Falhas do modelo, não do pedido: trocar de modelo resolve, repetir não. */
const TROCA_DE_MODELO = new Set([404, 429, 500, 502, 503, 504]);

/**
 * Quanto se espera, no total, pelos dois modelos. O servidor corta a página em
 * 60 segundos sem dar chance de responder nada: em 27/12 o reserva ficou mudo e
 * o aluno viu "Procurando…" até o corte. A IA precisa desistir bem antes.
 */
export const PRAZO_PADRAO_MS = 20_000;
/** O principal não pode gastar o prazo todo, senão o reserva nem começa. */
const PARTE_DO_PRINCIPAL = 0.6;

// Ponto único de chamada da API. Devolve null em qualquer falha — inclusive
// quando a resposta veio truncada, porque meia resposta é pior que nenhuma: um
// JSON pela metade quebra o parse e uma frase cortada chegaria ao aluno.
export async function chamarGemini(
  apiKey: string,
  prompt: string,
  temperatura: number,
  maxOutputTokens: number,
  rotulo: string,
  prazoMs: number = PRAZO_PADRAO_MS
): Promise<string | null> {
  const fim = Date.now() + prazoMs;
  const r = await tentarModelo(MODELO, apiKey, prompt, temperatura, maxOutputTokens, rotulo, prazoMs * PARTE_DO_PRINCIPAL);
  if (!r.trocar) return r.texto;
  const resta = fim - Date.now();
  if (resta < 1000) return null;
  return (await tentarModelo(MODELO_RESERVA, apiKey, prompt, temperatura, maxOutputTokens, rotulo, resta)).texto;
}

/** `trocar`: a falha é deste modelo, e vale tentar o outro. */
async function tentarModelo(
  modelo: string,
  apiKey: string,
  prompt: string,
  temperatura: number,
  maxOutputTokens: number,
  rotulo: string,
  prazoMs: number
): Promise<{ texto: string | null; trocar: boolean }> {
  let data: any;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: temperatura, maxOutputTokens }
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(Math.round(prazoMs))
      }
    );

    if (!res.ok) {
      const detalhe = await res.text();
      const trocar = TROCA_DE_MODELO.has(res.status);
      if (trocar) console.warn(`[gemini] ${rotulo}: ${modelo} respondeu ${res.status}.`);
      else console.error(`[gemini] ${rotulo}: erro ${res.status} em ${modelo}:`, detalhe);
      return { texto: null, trocar };
    }
    data = await res.json();
  } catch (e) {
    // Prazo estourado ou rede: o outro modelo pode responder.
    console.warn(`[gemini] ${rotulo}: ${modelo} não respondeu (${e instanceof Error ? e.name : "falha"}).`);
    return { texto: null, trocar: true };
  }

  const candidato = data?.candidates?.[0];

  if (candidato?.finishReason === "MAX_TOKENS") {
    // Log explícito: sem isso, o sintoma no ar é "a IA parou de funcionar" sem
    // nenhuma pista de causa, porque o HTTP foi 200.
    console.error(
      `[gemini] ${rotulo}: resposta truncada em ${maxOutputTokens} tokens ` +
      `(raciocínio: ${data?.usageMetadata?.thoughtsTokenCount ?? "?"}). Descartada.`
    );
    return { texto: null, trocar: false };
  }

  const texto = candidato?.content?.parts?.[0]?.text;
  return { texto: typeof texto === "string" ? texto.trim() : null, trocar: false };
}
