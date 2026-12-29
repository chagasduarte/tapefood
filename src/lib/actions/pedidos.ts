"use server";
/** Endpoints públicos: o que chega aqui não é confiável. */
import { buscarPedidosPublicos, gravarPedido, idDePedido } from "@/server/dados/pedidos";
import { avisarPedido } from "@/server/email/avisos";
import { dentroDoLimite, ipDeQuemChama } from "@/server/limite";
import { renovarVitrine } from "@/server/vitrine";
import { esquemaEntradaPedido } from "../validacao/pedido";
import type { EntradaPedido, PedidoPublico, ResultadoPedido } from "../types";

export async function enviarPedido(entrada: EntradaPedido): Promise<ResultadoPedido> {
  const ip = await ipDeQuemChama();
  // folga grande: muita gente divide o mesmo IP na rede de celular
  if (!dentroDoLimite(`pedido:${ip}`, 30, 10 * 60_000)) return { ok: false, erro: "MUITAS_TENTATIVAS" };

  const dados = esquemaEntradaPedido.safeParse(entrada);
  if (!dados.success) return { ok: false, erro: "DADOS_INVALIDOS" };
  const { resultado, novo, esgotou } = await gravarPedido(dados.data);
  if (esgotou) renovarVitrine(dados.data.lojaSlug);
  if (novo) avisarPedido(novo);
  return resultado;
}

/** Só devolve os pedidos cujos ids quem chama já conhece. */
export async function listarPedidosPorIds(ids: string[]): Promise<PedidoPublico[]> {
  return buscarPedidosPublicos(Array.isArray(ids) ? ids.filter(idDePedido).slice(0, 50) : []);
}
