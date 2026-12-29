import Link from "next/link";
import { Suspense } from "react";
import { ReceiptText } from "lucide-react";
import { BarraSacola } from "@/components/cliente/BarraSacola";
import { Pedra, PedraContorno } from "@/components/ui/Pedra";

export default function LayoutCliente({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-ceu text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-2">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-placa text-2xl text-rapadura"><Pedra className="size-9" />TapeFoods</Link>
          <Link href="/meus-pedidos" className="inline-flex min-h-11 items-center gap-2 font-semibold"><ReceiptText size={20} aria-hidden className="max-[359px]:hidden" />Meus pedidos</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-12">{children}</main>
      <footer className="border-t border-linha">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 text-sm text-suave">
          <p className="flex items-center gap-3"><PedraContorno className="size-10 shrink-0 text-ceu" />Taperuaba, Sobral, Ceará</p>
          <p>Tem um comércio na cidade? <Link href="/painel/entrar" className="inline-flex min-h-11 items-center font-semibold text-urucum underline">Venda no TapeFoods</Link></p>
        </div>
      </footer>
      <Suspense>
        <BarraSacola />
      </Suspense>
    </>
  );
}
