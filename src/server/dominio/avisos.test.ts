import assert from "node:assert/strict";
import { test } from "node:test";
import { avisoDeCadastro, avisoDePedido } from "./avisos";

test("cadastro: nome do usuário não cria linhas novas e o link usa a URL pública", () => {
  const m = avisoDeCadastro({ nome: "Loja\r\nBcc: x@y.z\u2028fim", categoria: "Lanches" }, "https://exemplo.com/");
  assert.ok(!/[\r\n\u2028]/.test(m.assunto));
  assert.ok(m.texto.includes("Nome: Loja Bcc: x@y.z fim"));
  assert.ok(m.texto.includes("https://exemplo.com/admin"));
  assert.ok(avisoDeCadastro({ nome: "a", categoria: "Pizza" }).texto.includes("/admin (no endereço do site)"));
});

test("pedido: loja, número, itens e total", () => {
  const m = avisoDePedido({ loja: "Cantina", numero: 7, total: 4700, itens: [{ quantidade: 2, nome: "X-Salada", adicionais: ["Bacon"] }] });
  assert.match(m.assunto, /pedido nº 7 em Cantina \(R\$\s47,00\)/);
  assert.ok(m.texto.includes("2x X-Salada (Bacon)"));
});
