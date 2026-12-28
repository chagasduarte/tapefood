import assert from "node:assert/strict";
import { test } from "node:test";
import { proximosStatus } from "./status";

test("fluxo do pedido", () => {
  assert.deepEqual(proximosStatus("recebido", "entrega"), ["em_preparo", "cancelado"]);
  assert.deepEqual(proximosStatus("em_preparo", "entrega"), ["saiu_para_entrega", "cancelado"]);
  assert.deepEqual(proximosStatus("em_preparo", "retirada"), ["pronto_para_retirada", "cancelado"]);
  assert.deepEqual(proximosStatus("pronto_para_retirada", "retirada"), ["concluido", "cancelado"]);
  assert.deepEqual(proximosStatus("concluido", "entrega"), []);
  assert.deepEqual(proximosStatus("cancelado", "entrega"), []);
});
