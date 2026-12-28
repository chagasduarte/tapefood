"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { reais } from "@/lib/formato";
import { usePedido } from "@/lib/services/pedidos";
import { etapas, NOME_STATUS } from "@/lib/status";
import type { Loja } from "@/lib/types";

export function Acompanhamento({ lojas }: { lojas: Loja[] }) {
  const { id } = useParams<{ id: string }>();
  const { pedido, semConexao } = usePedido(id);
  const [copiado, setCopiado] = useState("");

  if (pedido === undefined) {
    return <p role="status" className="pt-8 text-suave">{semConexao ? "Sem conexão. Tentando de novo…" : "Carregando…"}</p>;
  }
  if (pedido === null) {
    return (
      <div className="pt-8">
        <h1 className="font-titulo text-3xl font-extrabold">Pedido não encontrado</h1>
        <p className="mt-2 text-suave">Confira se o link está completo.</p>
        <Link href="/meus-pedidos" className="mt-4 inline-block py-2 font-semibold underline">Ver meus pedidos</Link>
      </div>
    );
  }

  const loja = lojas.find((l) => l.slug === pedido.lojaSlug);
  const passos = etapas(pedido);
  const atual = passos.indexOf(pedido.status);
  const mensagem = `Olá! Fiz o pedido nº ${pedido.numero} pelo TapeFoods.`;

  async function copiar(chave: string) {
    try {
      await navigator.clipboard.writeText(chave);
      setCopiado("Chave copiada");
    } catch {
      setCopiado("Não deu para copiar. Selecione a chave e copie.");
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 pt-6">
      <div>
        <h1 className="font-titulo text-3xl font-extrabold">{NOME_STATUS[pedido.status]}</h1>
        <p className="text-suave">Pedido nº {pedido.numero} em {pedido.lojaNome}</p>
      </div>

      {semConexao && <p role="status" className="rounded-xl bg-amarelo p-3 text-sm">Sem conexão: o status pode estar desatualizado.</p>}

      {pedido.status === "cancelado" && pedido.motivoCancelamento && <p>Motivo: {pedido.motivoCancelamento}</p>}

      {pedido.status !== "cancelado" && (
        <ol aria-label="Andamento do pedido">
          {passos.map((s, i) => (
            <li key={s} aria-current={i === atual ? "step" : undefined} className="flex items-center gap-3 py-1">
              <span aria-hidden className={`size-3 rounded-full ${i <= atual ? "bg-aberta" : "bg-linha"}`} />
              <span className={i === atual ? "font-bold" : "text-suave"}>{NOME_STATUS[s]}</span>
            </li>
          ))}
        </ol>
      )}

      {loja && pedido.pagamento.forma === "pix" && pedido.status !== "cancelado" && (
        <div className="rounded-2xl bg-amarelo p-4">
          <p className="font-semibold">Pague {reais(pedido.total)} por Pix para {loja.nome}</p>
          <p className="break-all py-2 select-all">{loja.chavePix}</p>
          <button type="button" onClick={() => copiar(loja.chavePix)} className="min-h-11 rounded-full bg-tinta px-5 font-semibold text-white">Copiar chave</button>
          <p role="status" className="text-sm">{copiado}</p>
        </div>
      )}

      {loja && (
        <a href={`https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center rounded-full bg-azul font-semibold text-white">
          Falar com a loja no WhatsApp
        </a>
      )}

      <div>
        <h2 className="font-titulo text-xl font-bold">Resumo</h2>
        <ul className="mt-2 space-y-2">
          {pedido.itens.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span>
                {i.quantidade}x {i.nome}
                <span className="block text-sm text-suave">{[...i.adicionais, i.observacao].filter(Boolean).join(", ")}</span>
              </span>
              <span className="tabular-nums">{reais(i.precoUnitario * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t border-linha pt-3"><span>Entrega</span><span className="tabular-nums">{reais(pedido.taxaEntrega)}</span></p>
        <p className="flex justify-between text-lg font-bold"><span>Total</span><span className="tabular-nums">{reais(pedido.total)}</span></p>
        <p className="mt-3 text-sm text-suave">
          {pedido.entrega.tipo === "entrega"
            ? `Entrega no bairro ${pedido.entrega.bairro}`
            : `Retirar em ${loja?.endereco ?? pedido.lojaNome}`}
        </p>
        {pedido.pagamento.trocoPara !== null && <p className="text-sm text-suave">Troco para {reais(pedido.pagamento.trocoPara)}</p>}
      </div>

      <p className="text-sm text-suave">Em construção: o pedido é registrado, mas o painel da loja ainda não o recebe.</p>
    </div>
  );
}
