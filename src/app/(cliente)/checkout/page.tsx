import { Checkout } from "@/components/cliente/Checkout";
import { listarLojas, listarProdutos } from "@/lib/services/catalogo";

export default async function PaginaCheckout() {
  const [lojas, produtos] = await Promise.all([listarLojas(), listarProdutos()]);
  return <Checkout lojas={lojas} produtos={produtos} />;
}
