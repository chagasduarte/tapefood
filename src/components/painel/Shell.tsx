"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo } from "react";
import { useLojas, useProdutos } from "@/lib/services/ajustes";
import { sair, useLojaLogada } from "@/lib/services/painel";
import { useMontado } from "@/lib/useMontado";
import type { Loja, Produto } from "@/lib/types";

const Contexto = createContext<{ loja: Loja; produtos: Produto[] } | null>(null);

export function usePainel() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("usePainel fora do painel");
  return valor;
}

const ABAS = [
  ["/painel/pedidos", "Pedidos"],
  ["/painel/catalogo", "Cardápio"],
  ["/painel/vendas", "Vendas"],
  ["/painel/loja", "Loja"],
] as const;

export function Shell(props: { lojas: Loja[]; produtos: Produto[]; children: React.ReactNode }) {
  const lojas = useLojas(props.lojas);
  const todos = useProdutos(props.produtos);
  const slug = useLojaLogada();
  const montado = useMontado();
  const rota = usePathname();

  const loja = lojas.find((l) => l.slug === slug);
  const produtos = useMemo(() => todos.filter((p) => p.lojaSlug === slug), [todos, slug]);

  if (rota === "/painel/entrar") return <>{props.children}</>;
  if (!montado) return <p className="p-6 text-suave">Carregando…</p>;
  if (!loja) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <h1 className="font-titulo text-3xl font-extrabold">Entre para ver o painel</h1>
        <Link href="/painel/entrar" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-azul px-6 font-semibold text-white">Entrar</Link>
      </main>
    );
  }

  return (
    <Contexto value={{ loja, produtos }}>
      <header className="bg-tinta text-white">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex items-center justify-between gap-3 pt-2">
            <p className="font-titulo text-xl font-bold">{loja.nome}</p>
            <button type="button" onClick={sair} className="min-h-11 text-sm font-semibold underline">Sair</button>
          </div>
          <nav className="flex gap-1">
            {ABAS.map(([href, nome]) => (
              <Link key={href} href={href} aria-current={rota === href ? "page" : undefined}
                className="min-h-11 rounded-t-xl px-4 py-2.5 font-semibold aria-[current=page]:bg-fundo aria-[current=page]:text-tinta">
                {nome}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5">
        <p className="mb-4 rounded-xl bg-amarelo p-3 text-sm">
          Demonstração: o que você altera aqui fica só neste aparelho e ainda não chega à vitrine. Pedidos novos de clientes também não aparecem aqui.
        </p>
        {props.children}
      </main>
    </Contexto>
  );
}
