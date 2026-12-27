import { redirect } from "next/navigation";

// Desempenho virou parte do Painel do app (Decola MED 3.0): as duas páginas mostravam
// os mesmos números. O endereço continua valendo para itens do cronograma e
// atalhos que já apontam para cá.
export default function Pagina() {
  redirect("/aluno?tela=painel");
}
