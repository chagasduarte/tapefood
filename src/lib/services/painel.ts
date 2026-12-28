"use client";
/** Sessão de demonstração do lojista: só lembra qual loja foi escolhida. Não protege nada. */
import { useSyncExternalStore } from "react";

const CHAVE = "tapefoods:painel";
const ouvintes = new Set<() => void>();

const ler = () => {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
};

function assinar(f: () => void) {
  ouvintes.add(f);
  window.addEventListener("storage", f);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", f);
  };
}

export const useLojaLogada = () => useSyncExternalStore(assinar, ler, () => null);

export function entrar(slug: string) {
  localStorage.setItem(CHAVE, slug);
  ouvintes.forEach((f) => f());
}

export function sair() {
  localStorage.removeItem(CHAVE);
  ouvintes.forEach((f) => f());
}
