"use client";
/**
 * Pedidos, do lado do navegador. O cliente fala com o servidor e guarda no aparelho só os ids.
 * No fim do arquivo, o painel ainda usa pedidos de demonstração salvos no aparelho (até a fase B2).
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { enviarPedido, listarPedidosPorIds } from "../actions/pedidos";
import type { EntradaPedido, Pedido, PedidoPublico, ResultadoPedido, StatusPedido } from "../types";

const CHAVE_IDS = "tapefoods:meus-pedidos";
const INTERVALO = 15_000;

function meusIds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(CHAVE_IDS) ?? "[]");
    return Array.isArray(ids) ? ids.filter((i) => typeof i === "string") : [];
  } catch {
    return [];
  }
}

export async function criarPedido(entrada: EntradaPedido): Promise<ResultadoPedido> {
  const resultado = await enviarPedido(entrada);
  if (resultado.ok) {
    try {
      const ids = [resultado.pedidoId, ...meusIds().filter((i) => i !== resultado.pedidoId)];
      localStorage.setItem(CHAVE_IDS, JSON.stringify(ids.slice(0, 50)));
    } catch {
      // sem armazenamento, o pedido vale do mesmo jeito: a tela vai para o link dele
    }
  }
  return resultado;
}

const terminou = (p: PedidoPublico) => p.status === "concluido" || p.status === "cancelado";

/** Consulta agora, a cada INTERVALO enquanto `consultar` devolver true, e ao voltar para a aba. */
function acompanhar(consultar: () => Promise<boolean>) {
  let fim = false;
  let espera: ReturnType<typeof setTimeout>;
  let rodando = false;
  async function rodar() {
    clearTimeout(espera);
    if (rodando || fim) return;
    rodando = true;
    const continua = await consultar();
    rodando = false;
    if (!fim && continua) espera = setTimeout(rodar, INTERVALO);
  }
  const aoVoltar = () => document.visibilityState === "visible" && rodar();
  document.addEventListener("visibilitychange", aoVoltar);
  rodar();
  return () => {
    fim = true;
    clearTimeout(espera);
    document.removeEventListener("visibilitychange", aoVoltar);
  };
}

/** `pedido`: undefined enquanto carrega, null se não existe. `semConexao`: a última consulta falhou. */
export function usePedido(id: string) {
  const [estado, setEstado] = useState<{ id: string; pedido?: PedidoPublico | null; semConexao: boolean }>({ id, semConexao: false });

  useEffect(() => acompanhar(async () => {
    try {
      const resposta = await fetch(`/api/pedidos/${encodeURIComponent(id)}`, { cache: "no-store" });
      if (resposta.status === 404) {
        setEstado({ id, pedido: null, semConexao: false });
        return false;
      }
      if (!resposta.ok) throw new Error();
      const pedido = (await resposta.json()) as PedidoPublico;
      setEstado({ id, pedido, semConexao: false });
      return !terminou(pedido);
    } catch {
      setEstado((e) => ({ id, pedido: e.id === id ? e.pedido : undefined, semConexao: true }));
      return true;
    }
  }), [id]);

  return estado.id === id ? estado : { id, pedido: undefined, semConexao: false };
}

/** Os pedidos feitos neste aparelho, do mais novo para o mais antigo. */
export function usePedidos() {
  const [estado, setEstado] = useState<{ pedidos?: PedidoPublico[]; semConexao: boolean }>({ semConexao: false });

  useEffect(() => acompanhar(async () => {
    try {
      const ids = meusIds();
      const pedidos = ids.length ? await listarPedidosPorIds(ids) : [];
      setEstado({ pedidos, semConexao: false });
      return pedidos.some((p) => !terminou(p));
    } catch {
      setEstado((e) => ({ ...e, semConexao: true }));
      return true;
    }
  }), []);

  return estado;
}

// ---- Painel (demonstração): pedidos só deste aparelho, até existir login (B2). ----

const CHAVE = "tapefoods:pedidos:v2";
const ouvintes = new Set<() => void>();

function registros(): Pedido[] {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Pedido[];
  } catch {
    return [];
  }
}

function assinar(f: () => void) {
  ouvintes.add(f);
  window.addEventListener("storage", f);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", f);
  };
}

let cacheCompletoTexto: string | null = null;
let cacheCompleto: Pedido[] = [];

function lerCompletos(): Pedido[] {
  let texto: string | null = null;
  try {
    texto = localStorage.getItem(CHAVE);
  } catch {}
  if (texto !== cacheCompletoTexto) {
    cacheCompletoTexto = texto;
    cacheCompleto = registros();
  }
  return cacheCompleto;
}

const NENHUM: Pedido[] = [];

/** Só para o painel: inclui telefone e endereço. */
export const usePedidosDoPainel = () => useSyncExternalStore(assinar, lerCompletos, () => NENHUM);

/** Só grava se o status ainda for o esperado, para duas telas não se atropelarem. */
export function mudarStatus(id: string, de: StatusPedido, para: StatusPedido, motivo?: string) {
  localStorage.setItem(CHAVE, JSON.stringify(registros().map((p) => (p.id === id && p.status === de ? { ...p, status: para, motivoCancelamento: motivo } : p))));
  ouvintes.forEach((f) => f());
}
