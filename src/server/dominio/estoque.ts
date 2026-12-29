/** Estoque: `null` é produto sem controle. */

/** O mesmo produto pode vir em várias linhas da sacola. */
export function somarPorProduto(itens: { produtoId: string; quantidade: number }[]) {
  const soma = new Map<string, number>();
  for (const { produtoId, quantidade } of itens) soma.set(produtoId, (soma.get(produtoId) ?? 0) + quantidade);
  return soma;
}

export const cabeNoEstoque = (pedido: Map<string, number>, estoques: { id: string; estoque: number | null }[]) =>
  estoques.every((p) => p.estoque === null || (pedido.get(p.id) ?? 0) <= p.estoque);

/** O que o dono vê: o valor guardado. A vitrine nunca vê a quantidade, só "pausado" quando acaba. */
export function visaoDoEstoque(p: { pausado: boolean; estoque: number | null }, dono: boolean): { pausado?: true; estoque?: number } {
  if (!dono) return p.pausado || p.estoque === 0 ? { pausado: true } : {};
  return { ...(p.pausado && { pausado: true as const }), ...(p.estoque !== null && { estoque: p.estoque }) };
}
