import type { StatusPedido } from "@/lib/types";

/** Para onde o pedido pode ir. Concluído e cancelado são finais. */
export function proximosStatus(de: StatusPedido, tipo: "entrega" | "retirada"): StatusPedido[] {
  const seguinte: Partial<Record<StatusPedido, StatusPedido>> = {
    recebido: "em_preparo",
    em_preparo: tipo === "entrega" ? "saiu_para_entrega" : "pronto_para_retirada",
    saiu_para_entrega: "concluido",
    pronto_para_retirada: "concluido",
  };
  const proximo = seguinte[de];
  return proximo ? [proximo, "cancelado"] : [];
}
