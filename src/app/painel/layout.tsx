import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/painel/Shell";

export const metadata: Metadata = { title: "Painel da loja | TapeFoods", robots: { index: false } };

export default function LayoutPainel({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6 text-suave">Carregando…</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
