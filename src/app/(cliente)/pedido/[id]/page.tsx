import { Suspense } from "react";
import { Acompanhamento } from "@/components/cliente/Acompanhamento";
import { listarLojas } from "@/lib/services/catalogo";

export default async function PaginaPedido() {
  const lojas = await listarLojas();
  return (
    <Suspense fallback={<p className="pt-8 text-suave">Carregando…</p>}>
      <Acompanhamento lojas={lojas} />
    </Suspense>
  );
}
