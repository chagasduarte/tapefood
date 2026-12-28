import { z } from "zod";

const texto = (max: number, min = 0) => z.string().trim().min(min).max(max);
const id = z.string().min(1).max(100);

/** Formato e limites do que o navegador envia. Preço, horário e cardápio são conferidos depois, no banco. */
export const esquemaEntradaPedido = z.object({
  chaveIdempotencia: z.string().min(8).max(100),
  lojaSlug: z.string().regex(/^[a-z0-9-]{1,80}$/),
  cliente: z.object({ nome: texto(80, 2), telefone: z.string().regex(/^\d{10,11}$/) }),
  entrega: z.discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("retirada") }),
    z.object({
      tipo: z.literal("entrega"),
      endereco: z.object({ rua: texto(120, 1), numero: texto(20, 1), bairro: texto(80, 1), referencia: texto(140) }),
    }),
  ]),
  pagamento: z.object({ forma: z.enum(["pix", "cartao", "dinheiro"]), trocoPara: z.number().int().min(0).max(10_000_000).nullable() }),
  itens: z.array(z.object({
    produtoId: id,
    opcaoIds: z.array(id).max(20).refine((ids) => new Set(ids).size === ids.length),
    quantidade: z.number().int().min(1).max(99),
    observacao: texto(140),
  })).min(1).max(50),
  totalEsperado: z.number().int().min(0),
});
