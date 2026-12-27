// ============================================================================
// TODAS AS LINHAS, e não as primeiras mil
//
// O PostgREST devolve no máximo 1.000 linhas por resposta, sem avisar que
// cortou. Uma conta feita em cima de `select` simples sobre `respostas_aluno`
// funciona no começo e, quando a plataforma cresce, passa a errar para menos
// em silêncio: a tela de Conquistas mostrava 3 alunos com 100 questões quando
// eram 6.
//
// Aqui a leitura é feita em blocos, até acabar. `consultar` precisa devolver
// uma consulta NOVA a cada chamada e ordenada por colunas que não se repetem:
// sem ordem total, um bloco pode repetir ou pular linhas do outro.
// ============================================================================

const BLOCO = 1000;
const MAXIMO_DE_BLOCOS = 200;

interface Resposta<T> {
  data: T[] | null;
  error: { message: string } | null;
}

export async function lerTudo<T = any>(
  consultar: () => { range: (de: number, ate: number) => PromiseLike<Resposta<any>> }
): Promise<Resposta<T>> {
  const linhas: T[] = [];
  for (let bloco = 0; bloco < MAXIMO_DE_BLOCOS; bloco++) {
    const { data, error } = await consultar().range(bloco * BLOCO, (bloco + 1) * BLOCO - 1);
    // Parcial é pior do que falha: um total incompleto parece certo.
    if (error) return { data: null, error };
    linhas.push(...((data ?? []) as T[]));
    if ((data ?? []).length < BLOCO) return { data: linhas, error: null };
  }
  return { data: null, error: { message: `mais de ${BLOCO * MAXIMO_DE_BLOCOS} linhas` } };
}
