import { Vitrine } from "@/components/cliente/Vitrine";
import { listarLojas, listarProdutos } from "@/lib/services/catalogo";

export default async function Home() {
  const [lojas, produtos] = await Promise.all([listarLojas(), listarProdutos()]);
  return <Vitrine lojas={lojas} produtos={produtos} />;
}
