import assert from "node:assert/strict";
import { test } from "node:test";
import { lojas, produtos } from "@/lib/mock/dados";
import type { EntradaPedido } from "@/lib/types";
import { calcularPedido } from "./pedido";

const loja = lojas.find((l) => l.slug === "lanche-da-praca")!; // todo dia, das 17h às 2h
const cardapio = produtos.filter((p) => p.lojaSlug === loja.slug);
const [xSalada] = cardapio;
const aberta = new Date("2026-12-28T20:00:00-03:00");

// X-Salada ao ponto com bacon (1800 + 400), entrega no Centro (300)
const base: EntradaPedido = {
  chaveIdempotencia: "chave-de-teste",
  lojaSlug: loja.slug,
  cliente: { nome: "Teste", telefone: "11999999999" },
  entrega: { tipo: "entrega", endereco: { rua: "A", numero: "1", bairro: "Centro", referencia: "" } },
  pagamento: { forma: "pix", trocoPara: null },
  itens: [{ produtoId: xSalada.id, opcaoIds: ["ao-ponto", "bacon"], quantidade: 2, observacao: "" }],
  totalEsperado: 4700,
};

const erro = (mudanca: Partial<EntradaPedido>, agora = aberta) => {
  const r = calcularPedido({ ...base, ...mudanca }, loja, cardapio, agora);
  return r.ok ? "ok" : r.erro;
};
const item = (mudanca: Partial<EntradaPedido["itens"][number]>) => ({ itens: [{ ...base.itens[0], ...mudanca }] });

test("calcula os valores a partir do cardápio", () => {
  const r = calcularPedido(base, loja, cardapio, aberta);
  assert.ok(r.ok);
  assert.deepEqual([r.subtotal, r.taxaEntrega, r.total], [4400, 300, 4700]);
});

test("recusa total adulterado e devolve o certo", () => {
  const r = calcularPedido({ ...base, totalEsperado: 100 }, loja, cardapio, aberta);
  assert.ok(!r.ok && r.erro === "PRECO_MUDOU");
  assert.deepEqual([r.total, r.taxaEntrega], [4700, 300]);
});

test("horário no fuso da cidade, inclusive depois da meia-noite", () => {
  assert.equal(erro({}, new Date("2026-12-29T01:30:00-03:00")), "ok");
  assert.equal(erro({}, new Date("2026-12-28T10:00:00-03:00")), "LOJA_FECHADA");
});

test("item, opção, bairro e troco inválidos", () => {
  assert.equal(erro(item({ produtoId: "nao-existe" })), "ITEM_INDISPONIVEL");
  assert.equal(erro(item({ opcaoIds: [] })), "OPCAO_INVALIDA");
  assert.equal(erro(item({ opcaoIds: ["ao-ponto", "inventada"] })), "OPCAO_INVALIDA");
  assert.equal(erro(item({ opcaoIds: ["ao-ponto", "mal"] })), "OPCAO_INVALIDA");
  assert.equal(erro({ entrega: { tipo: "entrega", endereco: { rua: "A", numero: "1", bairro: "Lua", referencia: "" } } }), "BAIRRO_NAO_ATENDIDO");
  assert.equal(erro({ pagamento: { forma: "dinheiro", trocoPara: 1000 } }), "DADOS_INVALIDOS");
});
