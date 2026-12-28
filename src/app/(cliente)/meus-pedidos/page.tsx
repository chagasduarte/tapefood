import { MeusPedidos } from "@/components/cliente/MeusPedidos";
import { listarProdutos } from "@/lib/services/catalogo";

export default async function PaginaMeusPedidos() {
  return <MeusPedidos produtos={await listarProdutos()} />;
}
