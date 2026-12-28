"use client";
import { useSyncExternalStore } from "react";
import type { Carrinho, ItemCarrinho } from "./types";

const CHAVE = "tapefoods:carrinho:v2";
const ouvintes = new Set<() => void>();
let cacheTexto: string | null = null;
let cacheValor: Carrinho | null = null;

function ler(): Carrinho | null {
  let texto: string | null = null;
  try {
    texto = localStorage.getItem(CHAVE);
    if (texto !== cacheTexto) {
      cacheTexto = texto;
      cacheValor = texto ? (JSON.parse(texto) as Carrinho) : null;
    }
  } catch {
    cacheValor = null;
  }
  return cacheValor;
}

function gravar(c: Carrinho | null) {
  if (c && c.itens.length) localStorage.setItem(CHAVE, JSON.stringify(c));
  else localStorage.removeItem(CHAVE);
  ouvintes.forEach((f) => f());
}

function assinar(f: () => void) {
  ouvintes.add(f);
  window.addEventListener("storage", f);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", f);
  };
}

export const useCarrinho = () => useSyncExternalStore(assinar, ler, () => null);

/** Se o item for de outra loja, a sacola anterior é substituída. A tela confirma antes. */
export function adicionar(loja: { slug: string; nome: string }, item: ItemCarrinho) {
  const atual = ler();
  const itens = atual?.lojaSlug === loja.slug ? atual.itens : [];
  gravar({ lojaSlug: loja.slug, lojaNome: loja.nome, itens: [...itens, item] });
}

export function mudarQuantidade(itemId: string, quantidade: number) {
  const atual = ler();
  if (!atual) return;
  const itens = atual.itens
    .map((i) => (i.id === itemId ? { ...i, quantidade } : i))
    .filter((i) => i.quantidade > 0);
  gravar({ ...atual, itens });
}

export const substituir = (c: Carrinho) => gravar(c);
export const esvaziar = () => gravar(null);

export const totais = (c: Carrinho | null) => ({
  quantidade: c?.itens.reduce((s, i) => s + i.quantidade, 0) ?? 0,
  subtotal: c?.itens.reduce((s, i) => s + i.precoUnitario * i.quantidade, 0) ?? 0,
});
