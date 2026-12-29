"use server";
/** Pedidos do lojista. A loja vem da sessão. */
import { lojaDaSessao, usuarioAtual } from "@/server/auth/sessao";
import { pedidosDoPeriodo, trocarStatus } from "@/server/dados/painel";
import { idDePedido } from "@/server/dados/pedidos";
import { falha } from "@/server/resposta";
import { renovarVitrine } from "@/server/vitrine";
import { esquemaDias } from "../validacao/painel";
import type { Pedido, Resultado, StatusPedido } from "../types";

export async function mudarStatusDoPedido(id: string, de: StatusPedido, para: StatusPedido, motivo = ""): Promise<Resultado<{ pedido: Pedido }>> {
  const loja = await lojaDaSessao();
  const usuario = await usuarioAtual();
  if (!loja || !usuario) return falha("NAO_AUTENTICADO");
  if (!idDePedido(id)) return falha("NAO_ENCONTRADO");
  const texto = String(motivo).trim().slice(0, 140);
  if (para === "cancelado" && !texto) return falha("DADOS_INVALIDOS", "Informe o motivo do cancelamento.");
  const r = await trocarStatus(loja.id, usuario.usuarioId, id, de, para, texto);
  if (r.erro) return falha(r.erro);
  if (r.voltou) renovarVitrine(loja.slug);
  return { ok: true, pedido: r.pedido! };
}

/** Pedidos para resumir() e paraCsv() de lib/vendas.ts, sem dados pessoais. */
export async function pedidosParaVendas(dias: number): Promise<Resultado<{ pedidos: Pedido[] }>> {
  const loja = await lojaDaSessao();
  if (!loja) return falha("NAO_AUTENTICADO");
  const periodo = esquemaDias.safeParse(dias);
  if (!periodo.success) return falha("DADOS_INVALIDOS");
  return { ok: true, pedidos: await pedidosDoPeriodo(loja.id, periodo.data) };
}
