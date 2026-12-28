/** As telas só leem o catálogo por aqui. Só no servidor, e só devolve dados públicos. */
import "server-only";
import { lojasPublicas, produtosPublicos } from "@/server/dados/catalogo";

export async function listarLojas() {
  return lojasPublicas();
}

export async function buscarLoja(slug: string) {
  return (await lojasPublicas()).find((l) => l.slug === slug) ?? null;
}

export async function listarProdutos(lojaSlug?: string) {
  return produtosPublicos(lojaSlug ?? null);
}
