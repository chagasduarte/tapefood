"use client";
import Link from "next/link";
import { totais, useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formato";
import { usePathname } from "next/navigation";

export function BarraSacola() {
  const carrinho = useCarrinho();
  const rota = usePathname();
  if (!carrinho || rota === "/carrinho" || rota === "/checkout") return null;
  const { quantidade, subtotal } = totais(carrinho);
  return (
    <div className="sticky bottom-0 p-3">
      <Link href="/carrinho" className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl bg-urucum px-5 py-4 font-semibold text-white">
        <span>Ver sacola ({quantidade})</span>
        <span className="tabular-nums">{reais(subtotal)}</span>
      </Link>
    </div>
  );
}
