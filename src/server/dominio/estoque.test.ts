import assert from "node:assert/strict";
import { test } from "node:test";
import { esquemaProduto } from "@/lib/validacao/painel";
import { cabeNoEstoque, somarPorProduto, visaoDoEstoque } from "./estoque";

test("soma as linhas do mesmo produto antes de comparar", () => {
  const soma = somarPorProduto([{ produtoId: "a", quantidade: 2 }, { produtoId: "b", quantidade: 1 }, { produtoId: "a", quantidade: 2 }]);
  assert.equal(soma.get("a"), 4);
  assert.ok(cabeNoEstoque(soma, [{ id: "a", estoque: 4 }, { id: "b", estoque: null }]));
  assert.ok(!cabeNoEstoque(soma, [{ id: "a", estoque: 3 }]));
});

test("a vitrine não recebe a quantidade; estoque 0 sai pausado só nela", () => {
  assert.deepEqual(visaoDoEstoque({ pausado: false, estoque: 7 }, false), {});
  assert.deepEqual(visaoDoEstoque({ pausado: false, estoque: 0 }, false), { pausado: true });
  assert.deepEqual(visaoDoEstoque({ pausado: false, estoque: 0 }, true), { estoque: 0 });
  assert.deepEqual(visaoDoEstoque({ pausado: true, estoque: null }, true), { pausado: true });
});

test("validação: ausente, null ou inteiro de 0 a 99999", () => {
  const estoque = esquemaProduto.shape.estoque;
  for (const v of [undefined, null, 0, 99999]) assert.equal(estoque.parse(v), v);
  for (const v of [-1, 1.5, 100000, "3"]) assert.match(estoque.safeParse(v).error!.issues[0].message, /estoque/);
});
