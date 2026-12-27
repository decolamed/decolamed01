import { redirect } from "next/navigation";

// A lista de simulados mora dentro do app (Decola MED 3.0), com tudo o que esta página
// mostrava. O endereço continua valendo para atalhos que apontam para cá.
export default function Pagina() {
  redirect("/aluno?tela=simulados");
}
