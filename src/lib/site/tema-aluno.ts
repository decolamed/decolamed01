// O tema (claro ou escuro) que o aluno escolheu em Configurações.
//
// Fica num cookie, e não no banco: é preferência do aparelho, e o servidor
// consegue lê-la antes de desenhar a página, então nada pisca na cor errada.
export const COOKIE_DO_TEMA = "decola_tema";

export type TemaAluno = "dark" | "light";

/** Qualquer valor desconhecido vira `null`: vale o padrão da plataforma. */
export function lerTema(valor: unknown): TemaAluno | null {
  return valor === "dark" || valor === "light" ? valor : null;
}
