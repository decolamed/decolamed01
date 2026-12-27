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

// Ponto único de chamada da API. Antes as três funções abaixo repetiam o mesmo
// fetch, e por isso o mesmo defeito de orçamento existia em triplicata.
// Devolve null em qualquer falha — inclusive quando a resposta veio truncada,
// porque meia resposta é pior que nenhuma: um JSON pela metade quebra o parse
// e uma frase cortada chegaria ao aluno assim mesmo.
export async function chamarGemini(
  apiKey: string,
  prompt: string,
  temperatura: number,
  maxOutputTokens: number,
  rotulo: string,
  modelo: string = MODELO
): Promise<string | null> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: temperatura, maxOutputTokens }
      }),
      cache: "no-store"
    }
  );

  if (!res.ok) {
    const detalhe = await res.text();
    if (modelo === MODELO && TROCA_DE_MODELO.has(res.status)) {
      console.warn(`[gemini] ${rotulo}: ${modelo} respondeu ${res.status}; tentando ${MODELO_RESERVA}.`);
      return chamarGemini(apiKey, prompt, temperatura, maxOutputTokens, rotulo, MODELO_RESERVA);
    }
    console.error(`[gemini] ${rotulo}: erro ${res.status} em ${modelo}:`, detalhe);
    return null;
  }

  const data = await res.json();
  const candidato = data?.candidates?.[0];

  if (candidato?.finishReason === "MAX_TOKENS") {
    // Log explícito: sem isso, o sintoma no ar é "a IA parou de funcionar" sem
    // nenhuma pista de causa, porque o HTTP foi 200.
    console.error(
      `[gemini] ${rotulo}: resposta truncada em ${maxOutputTokens} tokens ` +
      `(raciocínio: ${data?.usageMetadata?.thoughtsTokenCount ?? "?"}). Descartada.`
    );
    return null;
  }

  const texto = candidato?.content?.parts?.[0]?.text;
  return typeof texto === "string" ? texto.trim() : null;
}
