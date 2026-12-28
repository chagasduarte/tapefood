import type { PedidoPublico, StatusPedido } from "./types";

export const NOME_STATUS: Record<StatusPedido, string> = {
  recebido: "Pedido recebido",
  em_preparo: "Em preparo",
  saiu_para_entrega: "Saiu para entrega",
  pronto_para_retirada: "Pronto para retirada",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const etapas = (p: PedidoPublico): StatusPedido[] =>
  ["recebido", "em_preparo", p.entrega.tipo === "entrega" ? "saiu_para_entrega" : "pronto_para_retirada", "concluido"];
