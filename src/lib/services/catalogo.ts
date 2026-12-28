"use server";
/**
 * As telas só leem o catálogo por aqui.
 * "use server" porque o navegador também importa (services/pedidos.ts): lá, cada chamada vira uma action.
 * Só devolve dados públicos.
 */
import { lojasPublicas, produtosPublicos } from "@/server/dados/catalogo";

export async function listarLojas() {
  return lojasPublicas();
}

export async function buscarLoja(slug: string) {
  return (await lojasPublicas()).find((l) => l.slug === slug) ?? null;
}

export async function listarProdutos(lojaSlug?: string) {
  // o argumento pode vir do navegador: só aceita um slug plausível
  if (lojaSlug !== undefined && !/^[a-z0-9-]{1,80}$/.test(String(lojaSlug))) return [];
  return produtosPublicos(lojaSlug ?? null);
}
