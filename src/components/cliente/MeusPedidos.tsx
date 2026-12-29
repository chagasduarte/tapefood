"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { substituir, useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formato";
import { conferirItens } from "@/lib/itens";
import { usePedidos } from "@/lib/services/pedidos";
import { NOME_STATUS } from "@/lib/status";
import { useMontado } from "@/lib/useMontado";
import { PedraContorno } from "@/components/ui/Pedra";
import type { PedidoPublico, Produto } from "@/lib/types";

export function MeusPedidos({ produtos }: { produtos: Produto[] }) {
  const { pedidos, semConexao } = usePedidos();
  const carrinho = useCarrinho();
  const montado = useMontado();
  const router = useRouter();
  const [confirmar, setConfirmar] = useState("");
  const [aviso, setAviso] = useState({ id: "", texto: "" });

  if (!montado) return <p className="pt-8 text-suave">Carregando…</p>;

  function repetir(pedido: PedidoPublico) {
    const itens = conferirItens(pedido.itens, produtos.filter((p) => p.lojaSlug === pedido.lojaSlug));
    if (!itens.length) return setAviso({ id: pedido.id, texto: "Esses itens não estão mais no cardápio." });
    const faltam = itens.length < pedido.itens.length;
    if (confirmar !== pedido.id && (carrinho || faltam)) {
      setConfirmar(pedido.id);
      return setAviso({ id: pedido.id, texto: [carrinho && "Sua sacola atual será substituída.", faltam && "Alguns itens saíram do cardápio e não entram.", "Toque de novo para continuar."].filter(Boolean).join(" ") });
    }
    substituir({ lojaSlug: pedido.lojaSlug, lojaNome: pedido.lojaNome, itens });
    router.push("/carrinho");
  }

  return (
    <div className="mx-auto max-w-xl pt-6">
      <h1 className="font-titulo text-3xl font-extrabold">Meus pedidos</h1>
      {semConexao && <p role="status" className="mt-2 rounded-xl bg-rapadura p-3 text-sm">Sem conexão. Tentando de novo…</p>}
      {!pedidos && !semConexao && <p className="mt-2 text-suave">Carregando…</p>}
      {pedidos?.length === 0 && (
        <>
          <PedraContorno className="mt-6 size-20 text-ceu" />
          <p className="mt-2 text-suave">Você ainda não fez pedidos neste aparelho.</p>
          <Link href="/" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-urucum px-6 font-semibold text-white">Ver lojas</Link>
        </>
      )}
      <ul className="mt-4 space-y-3">
        {pedidos?.map((p) => (
          <li key={p.id} className="rounded-2xl border border-linha bg-white p-4">
            <div className="flex justify-between gap-4"><h2 className="font-semibold">{p.lojaNome}</h2><span className="tabular-nums">{reais(p.total)}</span></div>
            <p className="text-sm text-suave">{new Date(p.criadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}, {NOME_STATUS[p.status].toLowerCase()}</p>
            <p className="text-sm text-suave">{p.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(", ")}</p>
            <div className="mt-2 flex gap-5">
              <Link href={`/pedido/${p.id}`} className="inline-flex min-h-11 items-center font-semibold underline">Ver pedido</Link>
              <button type="button" onClick={() => repetir(p)} className="min-h-11 font-semibold underline">Pedir de novo</button>
            </div>
            {aviso.id === p.id && <p role="alert" className="mt-2 rounded-xl bg-rapadura p-3 text-sm">{aviso.texto}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
