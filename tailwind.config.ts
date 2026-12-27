import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Paleta nova (Fase 1 — visual "aviação"), extraída do protótipo.
        // Mantém os mesmos NOMES de cor (navy/orange/sky) usados em toda a
        // base de código atual — só os valores exatos mudaram — assim
        // nenhuma classe (bg-navy-dark, text-orange, etc.) precisa ser
        // reescrita em nenhuma página.
        navy: {
          DEFAULT: "#01395E",
          dark: "#07223a",
          light: "#0e3a5c"
        },
        sky: {
          DEFAULT: "#F2F7FB",
          light: "#BFDDF2"
        },
        orange: {
          DEFAULT: "#F36C21",
          dark: "#d95a12"
        },
        // Cores do design Admin
        green: "#0d8a4d",
        red: "#c53f36",
        "blue-soft": "#EAF3FB",
        "green-soft": "#d8f4e6",
        "red-soft": "#fbe4e2",
        // ------------------------------------------------------------------
        // Paleta do app do aluno — os MESMOS valores de decola-app.tsx
        // (colors(), tema escuro, que é o padrão de quem abre a plataforma).
        //
        // O Banco de Questões é o padrão visual aprovado: fundo azul escuro,
        // enunciado numa caixa azul mais clara, cada alternativa na sua
        // própria caixa. As rotas dedicadas (atividade, sessão do cronograma,
        // simulado) são páginas Next separadas do app imersivo e não têm
        // acesso ao objeto de cores dele — por isso os valores vivem aqui,
        // como tokens, em vez de serem copiados classe a classe.
        //
        // Atenção: `green` e `red` acima são as cores PLANAS do admin. Não
        // existe `green-500` nem `red-50` neste tema — para os estados de
        // acerto/erro das telas do aluno, use `app-green`/`app-red`.
        // ------------------------------------------------------------------
        // Os valores moram em globals.css (`:root` = escuro, `[data-tema-aluno
        // ="light"]` = claro): as telas de prova acompanham o tema escolhido.
        app: {
          bg: "rgb(var(--app-bg) / <alpha-value>)",
          card: "rgb(var(--app-card) / <alpha-value>)",
          card2: "rgb(var(--app-card2) / <alpha-value>)",
          line: "var(--app-line)",
          txt: "rgb(var(--app-txt) / <alpha-value>)",
          sub: "var(--app-sub)",
          faint: "var(--app-faint)",
          chip: "var(--app-chip)",
          green: "rgb(var(--app-green) / <alpha-value>)",
          "green-soft": "var(--app-green-soft)",
          "green-deep": "rgb(var(--app-green-deep) / <alpha-value>)",
          red: "rgb(var(--app-red) / <alpha-value>)",
          "red-soft": "var(--app-red-soft)",
          "orange-soft": "var(--app-orange-soft)",
          "orange-txt": "rgb(var(--app-orange-txt) / <alpha-value>)"
        }
      },
      fontFamily: {
        display: ["var(--font-baloo)", "sans-serif"],
        body: ["var(--font-nunito)", "sans-serif"]
      },
      borderRadius: {
        xl2: "1.25rem"
      }
    }
  },
  plugins: []
};

export default config;
