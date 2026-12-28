import { Checkout } from "@/components/cliente/Checkout";
import { listarLojas } from "@/lib/services/catalogo";

export default async function PaginaCheckout() {
  return <Checkout lojas={await listarLojas()} />;
}
