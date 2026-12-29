"use client";
import { useEffect, useState } from "react";
import { chamar } from "./chamar";
import { pedidosParaVendas } from "@/lib/actions/painel";
import { Barras, Colunas } from "./Graficos";
import { usePainel } from "./Shell";
import { secundario } from "./estilos";
import { reais } from "@/lib/formato";
import { useAgora } from "@/lib/useAgora";
import { paraCsv, pedidosDeExemplo, resumir } from "@/lib/vendas";
import type { Pedido } from "@/lib/types";

const PERIODOS = [[1, "Hoje"], [7, "7 dias"], [30, "30 dias"]] as const;

export function Vendas() {
  const { loja, produtos } = usePainel();
  const agora = useAgora();
  const [dias, setDias] = useState<number>(7);
  const [exemplo, setExemplo] = useState(false);
  const [busca, setBusca] = useState<{ dias: number; pedidos: Pedido[]; erro: string } | null>(null);

  useEffect(() => {
    let atual = true;
    chamar(() => pedidosParaVendas(dias)).then((r) => {
      if (atual) setBusca({ dias, pedidos: r.ok ? r.pedidos : [], erro: r.ok ? "" : r.mensagem });
    });
    return () => { atual = false; };
  }, [dias]);

  if (!agora || busca?.dias !== dias) return <p className="text-suave">Carregando…</p>;
  const reaisDaLoja = busca.pedidos;

  const r = resumir(exemplo ? pedidosDeExemplo(loja.slug, produtos, agora) : reaisDaLoja, dias, agora);

  function baixar() {
    const url = URL.createObjectURL(new Blob([paraCsv(r.pedidos)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `vendas-${loja.slug}-${exemplo ? "exemplo-" : ""}${dias}dias.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const indicador = (nome: string, valor: string, nota?: string) => (
    <div className="rounded-2xl border border-linha bg-white p-4">
      <dt className="text-sm text-suave">{nome}</dt>
      <dd className="font-titulo text-2xl font-extrabold">{valor}</dd>
      {nota && <dd className="text-sm text-suave">{nota}</dd>}
    </div>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-titulo text-2xl font-extrabold">Vendas</h1>
        <div className="flex gap-2">
          {PERIODOS.map(([n, nome]) => (
            <button key={n} type="button" aria-pressed={dias === n} onClick={() => setDias(n)} className={`${secundario} aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-white`}>{nome}</button>
          ))}
        </div>
      </div>

      {exemplo && (
        <p role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rapadura p-3 font-semibold">
          Dados de exemplo. Não são vendas da sua loja.
          <button type="button" className={secundario} onClick={() => setExemplo(false)}>Voltar aos meus dados</button>
        </p>
      )}

      {r.pedidos.length === 0 ? (
        <div className="mt-6">
          <p className="text-suave">{(!exemplo && busca.erro) || "Nenhum pedido neste período."}</p>
          {!exemplo && <button type="button" className={`${secundario} mt-3`} onClick={() => setExemplo(true)}>Ver como fica com dados de exemplo</button>}
        </div>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {indicador("Faturamento", reais(r.faturamento), `${reais(r.taxas)} de entrega`)}
            {indicador("Pedidos concluídos", String(r.concluidos), r.andamento ? `${r.andamento} em andamento` : undefined)}
            {indicador("Ticket médio", reais(r.ticket))}
            {indicador("Cancelados", String(r.cancelados), `${Math.round((r.cancelados / r.pedidos.length) * 100)}% dos pedidos`)}
          </dl>

          {r.concluidos > 0 && (
            <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
              {dias > 1 && <Colunas key={`dia-${dias}`} titulo="Faturamento por dia" coluna="Dia" dados={r.porDia} formatar={reais} />}
              <Colunas key={`hora-${dias}`} titulo="Pedidos por horário" coluna="Hora" dados={r.porHora} formatar={(v) => `${v} ${v === 1 ? "pedido" : "pedidos"}`} />
              <Barras titulo="Mais vendidos" dados={r.maisVendidos} formatar={(v) => `${v} un.`} />
              <Barras titulo="Formas de pagamento" dados={r.porForma} formatar={reais} />
            </div>
          )}

          <button type="button" className={`${secundario} mt-4`} onClick={baixar}>Baixar planilha (CSV)</button>
        </>
      )}
    </>
  );
}
