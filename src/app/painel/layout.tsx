import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/painel/Shell";
import { listarLojas, listarProdutos } from "@/lib/services/catalogo";

export const metadata: Metadata = { title: "Painel da loja | TapeFoods", robots: { index: false } };

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const [lojas, produtos] = await Promise.all([listarLojas(), listarProdutos()]);
  return (
    <Suspense fallback={<p className="p-6 text-suave">Carregando…</p>}>
      <Shell lojas={lojas} produtos={produtos}>{children}</Shell>
    </Suspense>
  );
}
