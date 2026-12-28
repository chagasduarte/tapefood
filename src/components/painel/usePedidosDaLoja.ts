"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Pedido } from "@/lib/types";

const INTERVALO = 8_000;

/** Consulta o servidor a cada 8 s, trazendo só o que mudou e mesclando por id. */
export function usePedidosDaLoja() {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [semConexao, setSemConexao] = useState(false);
  const cursor = useRef("");
  const consultarRef = useRef<(completo?: boolean) => void>(() => {});

  const aplicar = useCallback((novos: Pedido[], substituir = false) => {
    setPedidos((atuais) => {
      const mapa = new Map((substituir ? [] : (atuais ?? [])).map((p) => [p.id, p]));
      novos.forEach((p) => mapa.set(p.id, p));
      return [...mapa.values()].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    });
  }, []);

  useEffect(() => {
    let fim = false;
    let rodando = false;
    let espera: ReturnType<typeof setTimeout>;

    async function consultar(completo = false) {
      clearTimeout(espera);
      if (completo) cursor.current = "";
      if (rodando || fim) return;
      rodando = true;
      const desde = cursor.current;
      try {
        const resposta = await fetch(`/api/painel/pedidos${desde ? `?desde=${encodeURIComponent(desde)}` : ""}`, { cache: "no-store" });
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- recarga completa de propósito: a sessão mudou
        if (resposta.status === 401) return window.location.assign("/painel/entrar");
        const corpo = await resposta.json();
        if (!resposta.ok || !corpo.ok) throw new Error();
        if (!fim) {
          cursor.current = corpo.cursor;
          aplicar(corpo.pedidos, !desde);
          setSemConexao(false);
        }
      } catch {
        if (!fim) setSemConexao(true);
      }
      rodando = false;
      if (!fim) espera = setTimeout(consultar, INTERVALO);
    }

    consultarRef.current = consultar;
    const aoVoltar = () => document.visibilityState === "visible" && consultar();
    document.addEventListener("visibilitychange", aoVoltar);
    consultar(true);
    return () => {
      fim = true;
      clearTimeout(espera);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [aplicar]);

  const recarregar = useCallback(() => consultarRef.current(true), []);
  return { pedidos, semConexao, aplicar, recarregar };
}
