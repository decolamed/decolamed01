import { redirect } from "next/navigation";

// As Conquistas moram dentro do app (brasões e desafios da Decola MED 3.0). O
// endereço continua valendo para itens do cronograma que apontam para cá.
export default function Pagina() {
  redirect("/aluno?tela=conquistas");
}
