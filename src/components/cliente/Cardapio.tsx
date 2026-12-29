"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Bike, Clock } from "lucide-react";
import { ModalProduto } from "./ModalProduto";
import { Prato } from "@/components/ui/Prato";
import { Toldo } from "@/components/ui/Toldo";
import { reais } from "@/lib/formato";
import { situacao } from "@/lib/horario";
import { useAgora } from "@/lib/useAgora";
import type { Loja, Produto } from "@/lib/types";

export function Cardapio({ loja, produtos }: { loja: Loja; produtos: Produto[] }) {
  const [selecionado, setSelecionado] = useState<Produto | null>(null);
  const agora = useAgora();
  const status = agora ? situacao(loja, agora) : null;
  const secoes = [...new Set(produtos.map((p) => p.secao))];

  return (
    <>
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold"><ArrowLeft size={18} aria-hidden /> Todas as lojas</Link>

      <div className="overflow-hidden rounded-2xl border border-linha bg-white">
        <Toldo cor={loja.cor} fechada={status?.aberta === false} alto />
        {loja.fotoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor
          <img src={loja.fotoUrl} alt="" className="h-40 w-full object-cover" />
        )}
        <div className="p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-placa text-3xl leading-tight">{loja.nome}</h1>
              <p className="mt-1 text-suave">{loja.descricao}</p>
            </div>
            {!loja.fotoUrl && <Prato loja={loja} fechada={status?.aberta === false} />}
          </div>
          <p className={`mt-2 font-semibold ${status?.aberta ? "text-aberta" : "text-suave"}`}>{status?.texto ?? "\u00a0"}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-suave">
            <span className="inline-flex items-center gap-1.5"><Clock size={15} aria-hidden />{loja.tempoMin} a {loja.tempoMax} min</span>
            {!loja.aceitaEntrega && <span className="inline-flex items-center gap-1.5"><Bike size={16} aria-hidden />Só retirada</span>}
          </p>
          {loja.aceitaEntrega && loja.taxasPorBairro.length > 0 && <details className="mt-2 text-sm">
            <summary className="cursor-pointer py-2 font-semibold">Taxa de entrega por bairro</summary>
            <ul className="max-w-xs">
              {loja.taxasPorBairro.map((t) => (
                <li key={t.bairro} className="flex justify-between py-1"><span>{t.bairro}</span><span className="tabular-nums">{reais(t.taxa)}</span></li>
              ))}
            </ul>
          </details>}
        </div>
      </div>

      {secoes.map((secao) => (
        <section key={secao} className="mt-7">
          <h2 className="border-b-4 border-double border-tinta/70 pb-1 font-placa text-xl">{secao}</h2>
          <ul className="mt-2 grid gap-x-6 md:grid-cols-2">
            {produtos.filter((p) => p.secao === secao).map((p) => (
              <li key={p.id} className="border-b border-linha">
                <button type="button" disabled={p.pausado} onClick={() => setSelecionado(p)} className="flex w-full items-start justify-between gap-4 py-4 text-left disabled:opacity-50">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="font-semibold">{p.nome}</span>
                      <span aria-hidden className="pontilhado" />
                      <span className="shrink-0 font-semibold tabular-nums">{p.pausado ? "Esgotado" : reais(p.preco)}</span>
                    </span>
                    <span className="block text-sm text-suave">{p.descricao}</span>
                  </span>
                  {p.fotoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor
                    <img src={p.fotoUrl} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {selecionado && (
        <ModalProduto key={selecionado.id} loja={loja} produto={selecionado} aberta={status?.aberta ?? false} aoFechar={() => setSelecionado(null)} />
      )}
    </>
  );
}
