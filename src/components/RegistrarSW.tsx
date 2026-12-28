"use client";
import { useEffect } from "react";

/** Só em produção: em desenvolvimento o service worker atrapalha a recarga. */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
