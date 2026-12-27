/**
 * O plano como o aluno lê na tela.
 *
 * O admin cadastra o nome do jeito que quer ("PLANO DECOLANDO", "DECOLANDO
 * PRO"). Aqui sai "Decolando" e "Decolando PRO", porque quem usa já escreve
 * "plano" antes quando precisa. Um nome que o admin escreveu com minúsculas é
 * respeitado como está.
 */
const SIGLAS = new Set(["PRO", "FACAPE", "MED", "ENEM", "IA"]);

export function nomeDoPlanoNaTela(nome: string | null | undefined, temCopiloto: boolean): string {
  const limpo = (nome ?? "").trim().replace(/^plano\s+/i, "").trim();
  if (!limpo) return temCopiloto ? "Voo Guiado" : "Decolando";
  if (limpo !== limpo.toUpperCase()) return limpo;
  return limpo
    .split(/\s+/)
    .map((p) => (SIGLAS.has(p) ? p : p.charAt(0) + p.slice(1).toLowerCase()))
    .join(" ");
}

/** Mensagem que abre no WhatsApp quando o aluno pede para conhecer o Voo Guiado. */
export function mensagemConhecerVooGuiado(nomeDoPlano: string): string {
  return `Olá! Sou aluno(a) do plano ${nomeDoPlano} e gostaria de saber os benefícios do plano Voo Guiado e o preço promocional para alunos.`;
}
