"use client";
import Link from "next/link";
import { useState } from "react";
import { Bike, Clock, Search } from "lucide-react";
import { Capa } from "./Capa";
import { Prato } from "@/components/ui/Prato";
import { Toldo } from "@/components/ui/Toldo";
import { reais, semAcento } from "@/lib/formato";
import { situacao, type Situacao } from "@/lib/horario";
import { useAgora } from "@/lib/useAgora";
import type { Loja, Produto } from "@/lib/types";

type Item = { loja: Loja; status: Situacao | null; pratos: string[] };

export function Vitrine({ lojas, produtos }: { lojas: Loja[]; produtos: Produto[] }) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const agora = useAgora();

  const categorias = [...new Set(lojas.map((l) => l.categoria))];
  const termo = semAcento(busca.trim());

  const visiveis: Item[] = lojas
    .filter((l) => !categoria || l.categoria === categoria)
    .map((loja) => ({
      loja,
      status: agora ? situacao(loja, agora) : null,
      pratos: termo ? produtos.filter((p) => p.lojaSlug === loja.slug && !p.pausado && semAcento(p.nome).includes(termo)).map((p) => p.nome) : [],
    }))
    .filter(({ loja, pratos }) => !termo || pratos.length > 0 || semAcento(`${loja.nome} ${loja.descricao} ${loja.categoria}`).includes(termo));

  // sem a hora do aparelho ainda não dá para separar: um grupo só, com a mesma altura de título
  const grupos = agora
    ? [
        { titulo: "Abertas agora", itens: visiveis.filter((v) => v.status?.aberta) },
        { titulo: "Fechadas agora", itens: visiveis.filter((v) => !v.status?.aberta) },
      ].filter((g) => g.itens.length > 0)
    : [{ titulo: "Lojas", itens: visiveis }];

  return (
    <>
      <Capa />

      <label className="relative z-10 -mt-7 flex items-center gap-3 rounded-2xl border border-linha bg-white px-4 shadow-md focus-within:border-urucum focus-within:ring-2 focus-within:ring-urucum">
        <Search size={22} className="shrink-0 text-urucum" aria-hidden />
        <span className="sr-only">Buscar loja ou prato</span>
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar loja ou prato" className="h-14 w-full bg-transparent text-base outline-none placeholder:text-suave sm:text-lg" />
      </label>

      {categorias.length > 1 && (
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1">
          {[null, ...categorias].map((c) => (
            <button key={c ?? "todas"} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
              className="min-h-11 shrink-0 rounded-full border border-linha bg-white px-4 text-sm font-semibold hover:border-tinta aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-white">
              {c ?? "Todas"}
            </button>
          ))}
        </div>
      )}

      {visiveis.length === 0 ? (
        <p className="mt-10 text-suave">
          {lojas.length === 0 ? "Ainda não há lojas por aqui." : categorias.length > 1 ? "Nenhuma loja encontrada. Tente outra palavra ou escolha “Todas”." : "Nenhuma loja encontrada. Tente outra palavra."}
        </p>
      ) : grupos.map(({ titulo, itens }) => (
        <section key={titulo} className="mt-7">
          <h2 className="font-titulo text-xl font-bold">{titulo}</h2>
          <ul className={`mt-3 grid gap-4 ${itens.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {itens.map((item) => <li key={item.loja.slug}><CartaoLoja {...item} /></li>)}
          </ul>
        </section>
      ))}
    </>
  );
}

function CartaoLoja({ loja, status, pratos }: Item) {
  const fechada = status?.aberta === false;
  const taxas = loja.taxasPorBairro.map((t) => t.taxa);
  const entrega = !loja.aceitaEntrega ? "Só retirada" : taxas.length ? `Entrega desde ${reais(Math.min(...taxas))}` : null;
  return (
    <Link href={`/loja/${loja.slug}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-linha bg-white hover:border-tinta">
      <Toldo cor={loja.cor} fechada={fechada} />
      <div className="flex flex-1 items-center gap-4 p-4 pt-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-placa text-xl leading-snug">{loja.nome}</h3>
          <p className="text-sm text-suave">{loja.descricao}</p>
          {pratos.length > 0 && <p className="mt-1 text-sm">Tem <strong className="font-semibold">{pratos.slice(0, 3).join(", ")}</strong>{pratos.length > 3 && ` e mais ${pratos.length - 3}`}</p>}
          <p className={`mt-3 text-sm font-semibold ${status?.aberta ? "text-aberta" : "text-suave"}`}>{status?.texto ?? "\u00a0"}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-suave">
            <span className="inline-flex items-center gap-1.5"><Clock size={15} aria-hidden />{loja.tempoMin} a {loja.tempoMax} min</span>
            {entrega && <span className="inline-flex items-center gap-1.5"><Bike size={16} aria-hidden />{entrega}</span>}
          </p>
        </div>
        <Prato loja={loja} fechada={fechada} />
      </div>
    </Link>
  );
}
