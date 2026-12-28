"use client";
/**
 * Pedidos. Enquanto não há back-end, este arquivo faz o papel do servidor e guarda tudo no aparelho.
 * As regras aqui (preço, loja aberta, bairro) valem só para a demonstração: no back elas são refeitas.
 */
import { useSyncExternalStore } from "react";
import { situacao } from "../horario";
import type { EntradaPedido, ItemCarrinho, Loja, Pedido, StatusPedido, PedidoPublico, Produto, ResultadoPedido } from "../types";
import { aplicarAjustes } from "./ajustes";

const CHAVE = "tapefoods:pedidos:v2";
type Registro = Pedido & { chaveIdempotencia: string };

const VAZIO: PedidoPublico[] = [];
const ouvintes = new Set<() => void>();
let cacheTexto: string | null = null;
let cacheValor: PedidoPublico[] = VAZIO;

function registros(): Registro[] {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Registro[];
  } catch {
    return [];
  }
}

function publico({ cliente, entrega, ...registro }: Registro): PedidoPublico {
  const resto: Omit<typeof registro, "chaveIdempotencia"> & { chaveIdempotencia?: string } = { ...registro };
  delete resto.chaveIdempotencia;
  return {
    ...resto,
    primeiroNome: cliente.nome.split(" ")[0],
    entrega: entrega.tipo === "retirada" ? entrega : { tipo: "entrega", bairro: entrega.endereco.bairro },
  };
}

function ler(): PedidoPublico[] {
  let texto: string | null = null;
  try {
    texto = localStorage.getItem(CHAVE);
  } catch {}
  if (texto !== cacheTexto) {
    cacheTexto = texto;
    cacheValor = texto ? registros().map(publico) : VAZIO;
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

/** Do mais novo para o mais antigo. */
export const usePedidos = () => useSyncExternalStore(assinar, ler, () => VAZIO);

/** Refaz os itens com o cardápio de hoje; o que não existe mais fica de fora. */
export function conferirItens(itens: ItemCarrinho[], produtos: Produto[]): ItemCarrinho[] {
  return itens.flatMap((item) => {
    const produto = produtos.find((p) => p.id === item.produtoId && !p.pausado);
    if (!produto) return [];
    const opcoes = (produto.grupos ?? []).flatMap((g) => g.opcoes);
    const marcadas = item.opcaoIds.flatMap((id) => opcoes.filter((o) => o.id === id));
    if (marcadas.length !== item.opcaoIds.length) return [];
    return [{ ...item, nome: produto.nome, adicionais: marcadas.map((o) => o.nome), precoUnitario: produto.preco + marcadas.reduce((s, o) => s + o.preco, 0) }];
  });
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

function gravar(lista: Registro[]) {
  localStorage.setItem(CHAVE, JSON.stringify(lista));
  ouvintes.forEach((f) => f());
}

/** Só grava se o status ainda for o esperado, para duas telas não se atropelarem. */
export function mudarStatus(id: string, de: StatusPedido, para: StatusPedido, motivo?: string) {
  gravar(registros().map((p) => (p.id === id && p.status === de ? { ...p, status: para, motivoCancelamento: motivo } : p)));
}

/** O catálogo vem da tela, para este arquivo não depender de onde ele é lido. */
export async function criarPedido(entrada: EntradaPedido, catalogo: { loja: Loja; produtos: Produto[] }): Promise<ResultadoPedido> {
  const anteriores = registros();
  const repetido = anteriores.find((p) => p.chaveIdempotencia === entrada.chaveIdempotencia);
  if (repetido) return { ok: true, pedidoId: repetido.id };

  const { loja, produtos: todos } = aplicarAjustes(catalogo.loja, catalogo.produtos);
  if (loja.slug !== entrada.lojaSlug) return { ok: false, erro: "DADOS_INVALIDOS" };
  if (!situacao(loja, new Date()).aberta) return { ok: false, erro: "LOJA_FECHADA" };

  const { entrega, pagamento } = entrada;
  const aceita = entrega.tipo === "entrega" ? loja.aceitaEntrega : loja.aceitaRetirada;
  const quantidadesOk = entrada.itens.every((i) => Number.isInteger(i.quantidade) && i.quantidade >= 1 && i.quantidade <= 99);
  if (!aceita || !quantidadesOk || !entrada.itens.length || !loja.formasPagamento.includes(pagamento.forma)) {
    return { ok: false, erro: "DADOS_INVALIDOS" };
  }

  const produtos = todos.filter((p) => p.lojaSlug === loja.slug);
  const itens: ItemCarrinho[] = [];
  for (const [n, pedido] of entrada.itens.entries()) {
    const produto = produtos.find((p) => p.id === pedido.produtoId && !p.pausado);
    if (!produto) return { ok: false, erro: "ITEM_INDISPONIVEL" };
    const grupos = produto.grupos ?? [];
    const gruposOk = grupos.every((g) => {
      const qtd = g.opcoes.filter((o) => pedido.opcaoIds.includes(o.id)).length;
      return qtd >= g.min && qtd <= g.max;
    });
    const [item] = conferirItens([{ ...pedido, id: `${n}`, nome: "", precoUnitario: 0, adicionais: [] }], [produto]);
    if (!item || !gruposOk) return { ok: false, erro: "OPCAO_INVALIDA" };
    itens.push(item);
  }

  let taxaEntrega = 0;
  if (entrega.tipo === "entrega") {
    const bairro = loja.taxasPorBairro.find((t) => t.bairro === entrega.endereco.bairro);
    if (!bairro) return { ok: false, erro: "BAIRRO_NAO_ATENDIDO" };
    taxaEntrega = bairro.taxa;
  }
  const subtotal = itens.reduce((s, i) => s + i.precoUnitario * i.quantidade, 0);
  const total = subtotal + taxaEntrega;
  if (total !== entrada.totalEsperado) return { ok: false, erro: "PRECO_MUDOU", itens, taxaEntrega, total };

  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
  const registro: Registro = {
    id,
    numero: anteriores.filter((p) => p.lojaSlug === loja.slug).length + 1,
    chaveIdempotencia: entrada.chaveIdempotencia,
    criadoEm: new Date().toISOString(),
    lojaSlug: loja.slug,
    lojaNome: loja.nome,
    cliente: entrada.cliente,
    entrega,
    pagamento,
    itens,
    subtotal,
    taxaEntrega,
    total,
    status: "recebido",
  };
  gravar([registro, ...anteriores]);
  return { ok: true, pedidoId: id };
}
