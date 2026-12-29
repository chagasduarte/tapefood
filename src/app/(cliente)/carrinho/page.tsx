"use client";
import Link from "next/link";
import { Contador } from "@/components/ui/Contador";
import { mudarQuantidade, totais, useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formato";

export default function Sacola() {
  const carrinho = useCarrinho();

  if (!carrinho) {
    return (
      <div className="pt-8">
        <h1 className="font-titulo text-3xl font-extrabold">Sua sacola está vazia</h1>
        <Link href="/" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-urucum px-6 font-semibold text-white">Ver lojas</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl pt-6">
      <h1 className="font-titulo text-3xl font-extrabold">Sua sacola</h1>
      <Link href={`/loja/${carrinho.lojaSlug}`} className="inline-block py-2 font-semibold underline">{carrinho.lojaNome}</Link>

      <ul>
        {carrinho.itens.map((i) => (
          <li key={i.id} className="border-b border-linha py-4">
            <div className="flex justify-between gap-4 font-semibold">
              <span>{i.nome}</span>
              <span className="tabular-nums">{reais(i.precoUnitario * i.quantidade)}</span>
            </div>
            {i.adicionais.length > 0 && <p className="text-sm text-suave">{i.adicionais.join(", ")}</p>}
            {i.observacao && <p className="text-sm text-suave">Observação: {i.observacao}</p>}
            <div className="mt-2 flex items-center gap-4">
              <Contador valor={i.quantidade} rotulo={i.nome} aoMudar={(v) => mudarQuantidade(i.id, v)} />
              <button type="button" onClick={() => mudarQuantidade(i.id, 0)} className="min-h-11 text-sm font-semibold underline">Remover</button>
            </div>
          </li>
        ))}
      </ul>

      <p className="flex justify-between py-4 text-lg font-bold"><span>Subtotal</span><span className="tabular-nums">{reais(totais(carrinho).subtotal)}</span></p>
      <Link href="/checkout" className="flex min-h-12 items-center justify-center rounded-full bg-urucum font-semibold text-white">Continuar para o pedido</Link>
    </div>
  );
}
