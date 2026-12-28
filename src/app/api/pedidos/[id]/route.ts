import { buscarPedidosPublicos, idDePedido } from "@/server/dados/pedidos";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [pedido] = idDePedido(id) ? await buscarPedidosPublicos([id]) : [];
  const headers = { "Cache-Control": "no-store" };
  return pedido ? Response.json(pedido, { headers }) : new Response(null, { status: 404, headers });
}
