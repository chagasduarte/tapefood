import type { ItemCarrinho, Produto } from "./types";

/** Refaz os itens com o cardápio de hoje; o que não existe mais fica de fora. */
export function conferirItens(itens: ItemCarrinho[], produtos: Produto[]): ItemCarrinho[] {
  return itens.flatMap((item) => {
    const produto = produtos.find((p) => p.id === item.produtoId && !p.pausado);
    if (!produto) return [];
    const opcoes = (produto.grupos ?? []).flatMap((g) => g.opcoes);
    const marcadas = item.opcaoIds.flatMap((id) => opcoes.filter((o) => o.id === id));
    if (marcadas.length !== item.opcaoIds.length) return [];
    return [{ ...item, nome: produto.nome, adicionais: marcadas.map((o) => o.nome), precoUnitario: produto.preco + marcadas.reduce((s, o) => s + o.preco, 0) }];
  });
}
