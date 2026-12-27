import type { ReactNode } from "react";

// Tabela do admin que vira lista de cartões no celular.
//
// Antes toda tabela usava TableCard, que impõe `min-w-[720px]`: num celular
// de 360px isso significa rolagem horizontal em TODAS as telas de gestão —
// o admin precisava arrastar a tabela de lado para ler qualquer coluna
// depois da segunda. Reduzir a fonte não resolve; a tabela continua larga.
//
// A solução é ter duas apresentações do MESMO dado: tabela de verdade no
// desktop e um cartão por registro no celular, onde cada coluna vira uma
// linha "rótulo: valor". As duas saem da mesma definição de colunas, então
// não há como uma ficar desatualizada em relação à outra — que é o defeito
// clássico de manter dois blocos de marcação escritos à mão.

export interface ColunaTabela<T> {
  /** Cabeçalho da coluna (e rótulo do campo no cartão do celular). */
  titulo: string;
  /** Conteúdo da célula. */
  celula: (linha: T) => ReactNode;
  /**
   * No celular esta coluna vira o título do cartão, sem rótulo ao lado.
   * Use na coluna que identifica o registro (nome, título, código).
   */
  principal?: boolean;
  /**
   * Não mostrar no cartão do celular — para colunas que só fazem sentido
   * ao lado das outras e apenas poluiriam a tela pequena.
   */
  ocultarNoCelular?: boolean;
  /**
   * No celular, ocupa a largura toda, com o rótulo em cima. Para o que não
   * cabe numa linha "rótulo: valor": contato, formulários, textos.
   */
  blocoNoCelular?: boolean;
  /** Classe extra aplicada à célula na tabela (alinhamento etc.). */
  className?: string;
}

interface Props<T> {
  colunas: ColunaTabela<T>[];
  linhas: T[];
  /** Chave estável de cada linha. */
  chave: (linha: T) => string;
  /** Texto quando não há nenhum registro. */
  vazio?: string;
  /** Ações do registro (botões), renderizadas no rodapé do cartão. */
  acoes?: (linha: T) => ReactNode;
  /**
   * Guarda as ações atrás de um botão "Ações". Para telas com muitas por
   * registro, em que elas ocupavam mais espaço do que o próprio registro.
   */
  acoesRecolhidas?: boolean;
  /**
   * Muitas colunas: a tabela só entra em telas de 1536px ou mais. Abaixo
   * disso as últimas colunas (e as ações) ficavam escondidas na rolagem.
   */
  ampla?: boolean;
}

function Acoes({ recolhidas, children }: { recolhidas?: boolean; children: ReactNode }) {
  if (!recolhidas) return <div className="acoes-do-registro flex flex-wrap gap-2">{children}</div>;
  return (
    <details className="group/acoes">
      <summary className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-navy-dark/15 bg-white px-4 text-sm font-bold text-navy-dark xl:min-h-9 xl:px-3">
        Ações
        <span aria-hidden="true" className="text-navy-dark/70 transition-transform group-open/acoes:rotate-180">
          ▾
        </span>
      </summary>
      <div className="acoes-do-registro mt-2">{children}</div>
    </details>
  );
}

export function TabelaResponsiva<T>({ colunas, linhas, chave, vazio = "Nenhum registro.", acoes, acoesRecolhidas, ampla = false }: Props<T>) {
  if (linhas.length === 0) {
    return (
      <div className="rounded-2xl border border-navy-dark/10 bg-white p-6 text-center text-sm font-semibold text-navy-dark/70">
        {vazio}
      </div>
    );
  }

  const principal = colunas.find((c) => c.principal) ?? colunas[0];
  const secundarias = colunas.filter((c) => c !== principal && !c.ocultarNoCelular);

  return (
    <>
      {/* Celular, tablet e janela estreita: um cartão por registro. A tabela só
          entra em `xl`, porque ao lado do menu sobra pouco abaixo disso. */}
      <div className={`grid items-start gap-2.5 md:grid-cols-2 ${ampla ? "xl:grid-cols-3 2xl:hidden" : "xl:hidden"}`}>
        {linhas.map((linha) => (
          <div key={chave(linha)} className="min-w-0 rounded-2xl border border-navy-dark/10 bg-white p-4">
            <div className="break-words text-base font-extrabold text-navy-dark">{principal.celula(linha)}</div>
            <dl className="mt-3 space-y-2">
              {secundarias.map((coluna) => (
                <div
                  key={coluna.titulo}
                  className={
                    coluna.blocoNoCelular ? "border-t border-navy-dark/10 pt-2" : "flex items-baseline justify-between gap-4"
                  }
                >
                  <dt className="shrink-0 text-[13px] font-medium text-navy-dark/70">
                    {coluna.titulo}
                  </dt>
                  <dd
                    className={`min-w-0 break-words text-sm font-semibold text-navy-dark ${
                      coluna.blocoNoCelular ? "mt-1" : "text-right"
                    }`}
                  >
                    {coluna.celula(linha)}
                  </dd>
                </div>
              ))}
            </dl>
            {acoes && (
              <div className="mt-3 border-t border-navy-dark/10 pt-3">
                <Acoes recolhidas={acoesRecolhidas}>{acoes(linha)}</Acoes>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop: tabela de verdade. */}
      <div
        className={`hidden overflow-x-auto rounded-2xl border border-navy-dark/10 bg-white ${ampla ? "2xl:block" : "xl:block"}`}
      >
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {colunas.map((coluna) => (
                <th
                  key={coluna.titulo}
                  className="whitespace-nowrap border-b border-navy-dark/10 bg-navy-dark/[0.03] p-3 text-xs font-bold text-navy-dark/70"
                >
                  {coluna.titulo}
                </th>
              ))}
              {acoes && <th className="border-b border-navy-dark/10 bg-navy-dark/[0.03] p-3" />}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => (
              <tr key={chave(linha)}>
                {colunas.map((coluna) => (
                  <td
                    key={coluna.titulo}
                    className={`border-t border-navy-dark/10 p-3 align-top text-sm ${coluna.className ?? ""}`}
                  >
                    {coluna.celula(linha)}
                  </td>
                ))}
                {acoes && (
                  <td className="border-t border-navy-dark/10 p-3 align-top">
                    <Acoes recolhidas={acoesRecolhidas}>{acoes(linha)}</Acoes>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
