"use client";
import { useEffect, useRef, useState } from "react";
import { usePainel } from "./Shell";
import { reais } from "@/lib/formato";
import { mudarStatus, usePedidosDoPainel } from "@/lib/services/pedidos";
import { etapas, NOME_STATUS } from "@/lib/status";
import { useAgora } from "@/lib/useAgora";
import type { Pedido, StatusPedido } from "@/lib/types";

const ACAO: Partial<Record<StatusPedido, string>> = {
  em_preparo: "Aceitar e preparar",
  saiu_para_entrega: "Saiu para entrega",
  pronto_para_retirada: "Pronto para retirada",
  concluido: "Concluir",
};

const FORMA = { pix: "Pix (confira se caiu)", cartao: "Cartão na maquininha", dinheiro: "Dinheiro" };

function paraEtapas(p: Pedido) {
  return etapas({ ...p, primeiroNome: "", entrega: p.entrega.tipo === "retirada" ? p.entrega : { tipo: "entrega", bairro: p.entrega.endereco.bairro } });
}

function Cartao({ pedido, agora }: { pedido: Pedido; agora: Date | null }) {
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const passos = paraEtapas(pedido);
  const proximo = pedido.status === "cancelado" ? undefined : passos[passos.indexOf(pedido.status) + 1];
  const minutos = agora ? Math.max(0, Math.floor((agora.getTime() - new Date(pedido.criadoEm).getTime()) / 60_000)) : 0;

  return (
    <article className="rounded-2xl border border-linha bg-white p-4">
      <header className="flex items-baseline justify-between gap-2">
        <h3 className="font-titulo text-lg font-bold">Pedido nº {pedido.numero}</h3>
        <span className="text-sm text-suave">{proximo ? `há ${minutos} min` : NOME_STATUS[pedido.status]}</span>
      </header>
      <p className="font-semibold">{pedido.cliente.nome}</p>
      <a href={`https://wa.me/55${pedido.cliente.telefone}`} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-sm underline">
        WhatsApp {pedido.cliente.telefone}
      </a>

      <ul className="my-3 space-y-1 border-y border-linha py-3">
        {pedido.itens.map((i) => (
          <li key={i.id}>
            <span className="font-semibold">{i.quantidade}x {i.nome}</span>
            {i.adicionais.length > 0 && <span className="block text-sm text-suave">{i.adicionais.join(", ")}</span>}
            {i.observacao && <span className="mt-1 block rounded-lg bg-amarelo px-2 py-1 text-sm">{i.observacao}</span>}
          </li>
        ))}
      </ul>

      <p className="text-sm">
        {pedido.entrega.tipo === "retirada" ? "Cliente retira na loja" : (
          <>
            {pedido.entrega.endereco.rua}, {pedido.entrega.endereco.numero}, {pedido.entrega.endereco.bairro}
            {pedido.entrega.endereco.referencia && ` (${pedido.entrega.endereco.referencia})`}
          </>
        )}
      </p>
      <p className="text-sm">{FORMA[pedido.pagamento.forma]}{pedido.pagamento.trocoPara !== null && `, troco para ${reais(pedido.pagamento.trocoPara)}`}</p>
      <p className="mt-1 text-lg font-bold tabular-nums">{reais(pedido.total)}</p>
      {pedido.motivoCancelamento && <p className="text-sm text-erro">Cancelado: {pedido.motivoCancelamento}</p>}

      {proximo && !cancelando && (
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => mudarStatus(pedido.id, pedido.status, proximo)} className="min-h-12 flex-1 rounded-full bg-azul px-4 font-semibold text-white">{ACAO[proximo]}</button>
          <button type="button" onClick={() => setCancelando(true)} className="min-h-11 text-sm font-semibold underline">Cancelar</button>
        </div>
      )}
      {proximo && cancelando && (
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); mudarStatus(pedido.id, pedido.status, "cancelado", motivo.trim()); }}>
          <label className="block text-sm font-semibold">
            Motivo, que o cliente vai ver
            <input required autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={140} className="mt-1 h-11 w-full rounded-xl border border-linha px-3 font-normal" />
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={!motivo.trim()} className="min-h-11 rounded-full bg-erro px-4 font-semibold text-white disabled:opacity-40">Cancelar pedido</button>
            <button type="button" onClick={() => setCancelando(false)} className="min-h-11 font-semibold underline">Voltar</button>
          </div>
        </form>
      )}
    </article>
  );
}

export function Pedidos() {
  const { loja } = usePainel();
  const pedidos = usePedidosDoPainel().filter((p) => p.lojaSlug === loja.slug);
  const agora = useAgora();
  const audio = useRef<AudioContext | null>(null);
  const [som, setSom] = useState(false);
  const novos = pedidos.filter((p) => p.status === "recebido").length;
  const anterior = useRef(novos);

  function apitar() {
    const ctx = audio.current;
    if (!ctx) return;
    for (const inicio of [0, 0.25]) {
      const tom = ctx.createOscillator();
      tom.frequency.value = 880;
      tom.connect(ctx.destination);
      tom.start(ctx.currentTime + inicio);
      tom.stop(ctx.currentTime + inicio + 0.15);
    }
  }

  useEffect(() => {
    if (novos > anterior.current) apitar();
    anterior.current = novos;
    document.title = novos ? `(${novos}) Pedidos novos` : "Painel da loja | TapeFoods";
  }, [novos]);

  const colunas = [
    { titulo: "Novos", itens: pedidos.filter((p) => p.status === "recebido").reverse() },
    { titulo: "Em preparo", itens: pedidos.filter((p) => p.status === "em_preparo").reverse() },
    { titulo: "A caminho ou prontos", itens: pedidos.filter((p) => p.status === "saiu_para_entrega" || p.status === "pronto_para_retirada").reverse() },
  ];
  const finalizados = pedidos.filter((p) => p.status === "concluido" || p.status === "cancelado");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-titulo text-2xl font-extrabold">Pedidos</h1>
        <button type="button" aria-pressed={som} className="min-h-11 rounded-full border border-linha bg-white px-4 text-sm font-semibold aria-pressed:bg-tinta aria-pressed:text-white"
          onClick={() => {
            if (som) { audio.current?.close(); audio.current = null; return setSom(false); }
            audio.current = new AudioContext(); setSom(true); apitar();
          }}>
          {som ? "Aviso sonoro ligado" : "Ativar aviso sonoro"}
        </button>
      </div>

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-3">
        {colunas.map((c) => (
          <section key={c.titulo} className="space-y-3">
            <h2 className="font-semibold">{c.titulo} ({c.itens.length})</h2>
            {c.itens.length === 0 && <p className="text-sm text-suave">Nenhum pedido aqui.</p>}
            {c.itens.map((p) => <Cartao key={p.id} pedido={p} agora={agora} />)}
          </section>
        ))}
      </div>

      {finalizados.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer py-2 font-semibold">Finalizados ({finalizados.length})</summary>
          <div className="mt-2 grid items-start gap-3 lg:grid-cols-3">
            {finalizados.map((p) => <Cartao key={p.id} pedido={p} agora={agora} />)}
          </div>
        </details>
      )}
    </>
  );
}
