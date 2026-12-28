"use client";
import { useSyncExternalStore } from "react";

const assinar = (avisar: () => void) => {
  const id = setInterval(avisar, 15_000);
  return () => clearInterval(id);
};
const minutoAtual = () => Math.floor(Date.now() / 60_000);

/** Hora do aparelho. null no servidor, para não gravar "aberta/fechada" no HTML estático. */
export function useAgora() {
  const minuto = useSyncExternalStore(assinar, minutoAtual, () => null);
  return minuto === null ? null : new Date(minuto * 60_000);
}
