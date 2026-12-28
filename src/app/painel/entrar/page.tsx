import { Entrar } from "@/components/painel/Entrar";
import { listarLojas } from "@/lib/services/catalogo";

export default async function PaginaEntrar() {
  return <Entrar lojas={await listarLojas()} />;
}
