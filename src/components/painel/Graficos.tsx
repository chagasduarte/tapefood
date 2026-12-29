"use client";
import { useState } from "react";
import type { Barra } from "@/lib/vendas";

/** Colunas de uma série só. Passar o mouse, tocar ou focar mostra o valor. */
export function Colunas({ titulo, coluna, dados, formatar }: { titulo: string; coluna: string; dados: Barra[]; formatar: (v: number) => string }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const maior = Math.max(...dados.map((d) => d.valor), 1);
  const topo = dados.findIndex((d) => d.valor === maior);
  const escolhido = dados[ativo ?? topo];
  const passo = Math.ceil(dados.length / 7);

  return (
    <section className="rounded-2xl border border-linha bg-white p-4">
      <h2 className="font-titulo text-lg font-bold">{titulo}</h2>
      <p className="text-sm text-suave">{escolhido ? `${escolhido.rotulo}: ${formatar(escolhido.valor)}` : "\u00a0"}</p>
      <div className="mt-3 flex h-40 items-stretch gap-0.5 border-b border-linha" onMouseLeave={() => setAtivo(null)}>
        {dados.map((d, i) => (
          <button key={d.rotulo} type="button" aria-label={`${d.rotulo}: ${formatar(d.valor)}`} onMouseEnter={() => setAtivo(i)} onFocus={() => setAtivo(i)} onClick={() => setAtivo(i)}
            className="flex min-w-0 flex-1 items-end justify-center">
            <span className={`block w-full max-w-10 rounded-t ${ativo === i ? "bg-tinta" : "bg-urucum"}`} style={{ height: d.valor ? `max(2px, ${(d.valor / maior) * 100}%)` : 0 }} />
          </button>
        ))}
      </div>
      <div aria-hidden className="flex gap-0.5 text-xs text-suave">
        {dados.map((d, i) => <span key={d.rotulo} className={`min-w-0 flex-1 whitespace-nowrap pt-1 ${passo === 1 ? "text-center" : ""}`}>{i % passo === 0 ? d.rotulo : ""}</span>)}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer py-2 font-semibold">Ver em tabela</summary>
        <table className="w-full tabular-nums">
          <thead><tr><th scope="col" className="text-left">{coluna}</th><th scope="col" className="text-right">Valor</th></tr></thead>
          <tbody>{dados.map((d) => <tr key={d.rotulo}><td>{d.rotulo}</td><td className="text-right">{formatar(d.valor)}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}

/** Ranking: cada barra já traz nome e valor escritos. */
export function Barras({ titulo, dados, formatar }: { titulo: string; dados: Barra[]; formatar: (v: number) => string }) {
  const maior = Math.max(...dados.map((d) => d.valor), 1);
  return (
    <section className="rounded-2xl border border-linha bg-white p-4">
      <h2 className="font-titulo text-lg font-bold">{titulo}</h2>
      <ul className="mt-3 space-y-3">
        {dados.map((d) => (
          <li key={d.rotulo}>
            <div className="flex justify-between gap-3 text-sm"><span>{d.rotulo}</span><span className="font-semibold tabular-nums">{formatar(d.valor)}</span></div>
            <div aria-hidden className="mt-1 h-2"><div className="h-full rounded-r bg-urucum" style={{ width: `${(d.valor / maior) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
