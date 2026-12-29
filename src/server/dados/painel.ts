/** Leituras e escritas do lojista. Todas recebem a loja da sessão e filtram por ela. */
import "server-only";
import { and, eq, gt, isNotNull, notInArray, or, sql } from "drizzle-orm";
import { somarPorProduto } from "../dominio/estoque";
import { proximosStatus } from "../dominio/status";
import { banco } from "../db";
import type { Executor } from "../db/conexao";
import * as t from "../db/schema";
import { lerPedidos } from "./pedidos";
import type { Pedido, StatusPedido } from "@/lib/types";

const DIA = 24 * 60 * 60_000;
/** Cobre transações que gravam com horário um pouco anterior ao da consulta. */
const SOBREPOSICAO = 10_000;

/** Sem `desde`: os em aberto e os das últimas 24h. Com `desde`: só o que mudou. */
export async function pedidosDaLoja(lojaId: string, desde: Date | null) {
  const cursor = new Date(Date.now() - SOBREPOSICAO).toISOString();
  const recorte = desde
    ? gt(t.pedido.atualizadoEm, desde)
    : or(notInArray(t.pedido.status, ["concluido", "cancelado"]), gt(t.pedido.atualizadoEm, new Date(Date.now() - DIA)));
  return { pedidos: await lerPedidos(and(eq(t.pedido.lojaId, lojaId), recorte)), cursor };
}

/** Para a tela de vendas: sem nome, telefone nem endereço. */
export async function pedidosDoPeriodo(lojaId: string, dias: number): Promise<Pedido[]> {
  // um dia a mais porque o dia de vendas vira às 5h; quem recorta é resumir()
  const inicio = new Date(Date.now() - (dias + 1) * DIA);
  const pedidos = await lerPedidos(and(eq(t.pedido.lojaId, lojaId), gt(t.pedido.criadoEm, inicio)), 20_000);
  return pedidos.map((p) => ({
    ...p,
    cliente: { nome: "", telefone: "" },
    entrega: p.entrega.tipo === "retirada" ? p.entrega : { tipo: "entrega", endereco: { rua: "", numero: "", bairro: p.entrega.endereco.bairro, referencia: "" } },
    itens: p.itens.map((i) => ({ ...i, observacao: "" })),
  }));
}

/** Devolve ao estoque o que o pedido tirou, se o produto ainda for controlado. Diz se algum voltou a ter. */
async function devolverAoEstoque(tx: Executor, pedidoId: string) {
  const itens = await tx.select({ produtoId: t.pedidoItem.produtoId, quantidade: t.pedidoItem.quantidade }).from(t.pedidoItem)
    .where(and(eq(t.pedidoItem.pedidoId, pedidoId), eq(t.pedidoItem.baixouEstoque, true)));
  let voltou = false;
  // em ordem de id, como na venda, para duas transações não se travarem
  for (const [produtoId, quantidade] of [...somarPorProduto(itens)].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [produto] = await tx.update(t.produto).set({ estoque: sql`${t.produto.estoque} + ${quantidade}` })
      .where(and(eq(t.produto.id, produtoId), isNotNull(t.produto.estoque)))
      .returning({ estoque: t.produto.estoque });
    if (produto?.estoque === quantidade) voltou = true;
  }
  return voltou;
}

export async function trocarStatus(lojaId: string, usuarioId: string, id: string, de: StatusPedido, para: StatusPedido, motivo: string) {
  const doPedido = and(eq(t.pedido.id, id), eq(t.pedido.lojaId, lojaId));
  let voltou = false;
  const resultado = await banco().transaction(async (tx) => {
    const [atual] = await tx.select({ status: t.pedido.status, tipo: t.pedido.tipoEntrega }).from(t.pedido).where(doPedido).for("update");
    if (!atual) return "NAO_ENCONTRADO" as const;
    if (atual.status !== de) return "STATUS_MUDOU" as const;
    if (!proximosStatus(de, atual.tipo).includes(para)) return "TRANSICAO_INVALIDA" as const;
    await tx.update(t.pedido)
      .set({ status: para, atualizadoEm: new Date(), motivoCancelamento: para === "cancelado" ? motivo : null })
      .where(doPedido);
    await tx.insert(t.pedidoEvento).values({ pedidoId: id, status: para, usuarioId });
    // uma vez só: o pedido está travado e não há saída de "cancelado"
    if (para === "cancelado") voltou = await devolverAoEstoque(tx, id);
    return null;
  });
  if (resultado) return { erro: resultado };
  const [pedido] = await lerPedidos(doPedido);
  return { pedido, voltou };
}
