import Link from "next/link";
import { Suspense } from "react";
import { BarraSacola } from "@/components/cliente/BarraSacola";

export default function LayoutCliente({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-ceu text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-2">
          <Link href="/" className="inline-flex min-h-11 items-center font-placa text-2xl text-rapadura">TapeFoods</Link>
          <Link href="/meus-pedidos" className="inline-flex min-h-11 items-center font-semibold">Meus pedidos</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-10">{children}</main>
      <Suspense>
        <BarraSacola />
      </Suspense>
    </>
  );
}
