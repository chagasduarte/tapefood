"use client";
import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { Toldo } from "@/components/ui/Toldo";
import { reais, semAcento } from "@/lib/formato";
import { useLojas, useProdutos } from "@/lib/services/ajustes";
import { situacao } from "@/lib/horario";
import { useAgora } from "@/lib/useAgora";
import type { Loja, Produto } from "@/lib/types";

export function Vitrine(base: { lojas: Loja[]; produtos: Produto[] }) {
  const lojas = useLojas(base.lojas);
  const produtos = useProdutos(base.produtos);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const agora = useAgora();

  const categorias = [...new Set(lojas.map((l) => l.categoria))];
  const termo = semAcento(busca.trim());

  const visiveis = lojas
    .filter((l) => !categoria || l.categoria === categoria)
    .filter((l) =>
      !termo ||
      semAcento(`${l.nome} ${l.descricao} ${l.categoria}`).includes(termo) ||
      produtos.some((p) => p.lojaSlug === l.slug && !p.pausado && semAcento(p.nome).includes(termo)))
    .map((loja) => ({ loja, status: agora ? situacao(loja, agora) : null }))
    .sort((a, b) => Number(b.status?.aberta ?? 0) - Number(a.status?.aberta ?? 0));

  return (
    <>
      <h1 className="pt-6 font-titulo text-3xl font-extrabold leading-tight sm:text-4xl">Peça direto do comércio da cidade</h1>

      <label className="mt-5 flex items-center gap-3 rounded-2xl border border-linha bg-white px-4 focus-within:border-azul">
        <Search size={20} className="text-suave" aria-hidden />
        <span className="sr-only">Buscar loja ou prato</span>
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar loja ou prato" className="h-12 w-full bg-transparent outline-none" />
      </label>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1">
        {[null, ...categorias].map((c) => (
          <button key={c ?? "todas"} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
            className="min-h-11 shrink-0 rounded-full border border-linha bg-white px-4 text-sm font-semibold aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-white">
            {c ?? "Todas"}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <p className="mt-10 text-suave">Nenhuma loja encontrada. Tente outra palavra ou escolha “Todas”.</p>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {visiveis.map(({ loja, status }) => (
            <li key={loja.slug}>
              <Link href={`/loja/${loja.slug}`} className="block h-full overflow-hidden rounded-2xl border border-linha bg-white hover:border-tinta">
                <Toldo cor={loja.cor} fechada={status?.aberta === false} />
                <div className="p-4 pt-3">
                  <h2 className="font-titulo text-xl font-bold">{loja.nome}</h2>
                  <p className="text-sm text-suave">{loja.descricao}</p>
                  <p className={`mt-3 text-sm font-semibold ${status?.aberta ? "text-aberta" : "text-suave"}`}>{status?.texto ?? "\u00a0"}</p>
                  <p className="text-sm text-suave">
                    {loja.tempoMin} a {loja.tempoMax} min, entrega a partir de {reais(Math.min(...loja.taxasPorBairro.map((t) => t.taxa)))}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
