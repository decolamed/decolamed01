import { requireAcessoAluno } from "@/lib/auth/permissions";
import { Apresentacao } from "./apresentacao";

export default async function AlunoTutorialPage() {
  await requireAcessoAluno();
  return <Apresentacao />;
}
