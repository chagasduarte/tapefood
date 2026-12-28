"use server";
/** Endpoints públicos: o que chega aqui não é confiável. */
import { headers } from "next/headers";
import { buscarPedidosPublicos, gravarPedido, idDePedido } from "@/server/dados/pedidos";
import { dentroDoLimite } from "@/server/limite";
import { esquemaEntradaPedido } from "../validacao/pedido";
import type { EntradaPedido, PedidoPublico, ResultadoPedido } from "../types";

export async function enviarPedido(entrada: EntradaPedido): Promise<ResultadoPedido> {
  // atrás do proxy (Caddy), o último endereço da lista é o que ele viu
  const ip = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "sem-ip";
  // folga grande: muita gente divide o mesmo IP na rede de celular
  if (!dentroDoLimite(`pedido:${ip}`, 30, 10 * 60_000)) return { ok: false, erro: "MUITAS_TENTATIVAS" };

  const dados = esquemaEntradaPedido.safeParse(entrada);
  if (!dados.success) return { ok: false, erro: "DADOS_INVALIDOS" };
  return gravarPedido(dados.data);
}

/** Só devolve os pedidos cujos ids quem chama já conhece. */
export async function listarPedidosPorIds(ids: string[]): Promise<PedidoPublico[]> {
  return buscarPedidosPublicos(Array.isArray(ids) ? ids.filter(idDePedido).slice(0, 50) : []);
}
