"use client";
/**
 * O que o lojista altera no painel, salvo no aparelho e aplicado por cima do catálogo.
 * Provisório: quando o painel gravar no banco, este arquivo deixa de existir.
 */
import { useMemo, useSyncExternalStore } from "react";
import type { Loja, Produto } from "../types";

const CHAVE = "tapefoods:ajustes:v1";
type Ajustes = { lojas: Record<string, Loja>; produtos: Record<string, Produto[]> };

const VAZIO: Ajustes = { lojas: {}, produtos: {} };
const ouvintes = new Set<() => void>();
let cacheTexto: string | null = null;
let cacheValor = VAZIO;

function ler(): Ajustes {
  try {
    const texto = localStorage.getItem(CHAVE);
    if (texto !== cacheTexto) {
      cacheTexto = texto;
      cacheValor = texto ? (JSON.parse(texto) as Ajustes) : VAZIO;
    }
  } catch {
    cacheValor = VAZIO;
  }
  return cacheValor;
}

function assinar(f: () => void) {
  ouvintes.add(f);
  window.addEventListener("storage", f);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", f);
  };
}

function gravar(a: Ajustes) {
  localStorage.setItem(CHAVE, JSON.stringify(a));
  ouvintes.forEach((f) => f());
}

export const salvarLoja = (loja: Loja) => gravar({ ...ler(), lojas: { ...ler().lojas, [loja.slug]: loja } });
export const salvarProdutos = (slug: string, produtos: Produto[]) => gravar({ ...ler(), produtos: { ...ler().produtos, [slug]: produtos } });

const comLojas = (base: Loja[], a: Ajustes) => base.map((l) => a.lojas[l.slug] ?? l);
const comProdutos = (base: Produto[], a: Ajustes) => [
  ...base.filter((p) => !a.produtos[p.lojaSlug]),
  ...Object.values(a.produtos).flat().filter((p) => base.some((b) => b.lojaSlug === p.lojaSlug)),
];

/** Para usar fora de componentes, na hora de criar o pedido. */
export const aplicarAjustes = (loja: Loja, produtos: Produto[]) => ({
  loja: comLojas([loja], ler())[0],
  produtos: comProdutos(produtos, ler()),
});

const useAjustes = () => useSyncExternalStore(assinar, ler, () => VAZIO);

export function useLojas(base: Loja[]) {
  const a = useAjustes();
  return useMemo(() => comLojas(base, a), [base, a]);
}

export function useProdutos(base: Produto[]) {
  const a = useAjustes();
  return useMemo(() => comProdutos(base, a), [base, a]);
}
