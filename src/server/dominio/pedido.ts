/** Regras do pedido, sem banco nem rede. O cliente só diz o que quer; os valores saem daqui. */
import { situacao } from "@/lib/horario";
import { conferirItens } from "@/lib/itens";
import type { EntradaPedido, ItemCarrinho, Loja, Produto, ResultadoPedido } from "@/lib/types";

export type Calculo =
  | { ok: true; itens: ItemCarrinho[]; subtotal: number; taxaEntrega: number; total: number }
  | Extract<ResultadoPedido, { ok: false }>;

/** `loja` e `produtos` (só os dela) precisam vir do banco, nunca do navegador. */
export function calcularPedido(entrada: EntradaPedido, loja: Loja, produtos: Produto[], agora: Date): Calculo {
  if (!situacao(loja, agora).aberta) return { ok: false, erro: "LOJA_FECHADA" };

  const { entrega, pagamento } = entrada;
  const aceita = entrega.tipo === "entrega" ? loja.aceitaEntrega : loja.aceitaRetirada;
  if (!aceita || !loja.formasPagamento.includes(pagamento.forma)) return { ok: false, erro: "DADOS_INVALIDOS" };

  const itens: ItemCarrinho[] = [];
  for (const [n, pedido] of entrada.itens.entries()) {
    const produto = produtos.find((p) => p.id === pedido.produtoId && !p.pausado);
    if (!produto) return { ok: false, erro: "ITEM_INDISPONIVEL" };
    const gruposOk = (produto.grupos ?? []).every((g) => {
      const qtd = g.opcoes.filter((o) => pedido.opcaoIds.includes(o.id)).length;
      return qtd >= g.min && qtd <= g.max;
    });
    const [item] = conferirItens([{ ...pedido, id: `${n}`, nome: "", precoUnitario: 0, adicionais: [] }], [produto]);
    if (!item || !gruposOk) return { ok: false, erro: "OPCAO_INVALIDA" };
    itens.push(item);
  }

  let taxaEntrega = 0;
  if (entrega.tipo === "entrega") {
    const bairro = loja.taxasPorBairro.find((t) => t.bairro === entrega.endereco.bairro);
    if (!bairro) return { ok: false, erro: "BAIRRO_NAO_ATENDIDO" };
    taxaEntrega = bairro.taxa;
  }
  const subtotal = itens.reduce((s, i) => s + i.precoUnitario * i.quantidade, 0);
  const total = subtotal + taxaEntrega;
  if (total !== entrada.totalEsperado) return { ok: false, erro: "PRECO_MUDOU", itens, taxaEntrega, total };

  if (pagamento.forma === "dinheiro" && pagamento.trocoPara !== null && pagamento.trocoPara < total) {
    return { ok: false, erro: "DADOS_INVALIDOS" };
  }
  return { ok: true, itens, subtotal, taxaEntrega, total };
}
