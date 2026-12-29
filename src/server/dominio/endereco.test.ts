import assert from "node:assert/strict";
import { test } from "node:test";
import { esquemaCadastro, esquemaEnderecoLoja, esquemaLoja } from "@/lib/validacao/painel";
import { textoDoEndereco } from "./endereco";

const base = { cep: "62000-000", rua: "Rua X", numero: "10", complemento: "ap 2", bairro: "Centro", cidade: "Sobral", uf: "ce" };
const mensagem = (mudanca: object) => esquemaEnderecoLoja.safeParse({ ...base, ...mudanca }).error?.issues[0].message;

test("normaliza CEP e UF e monta o texto", () => {
  const e = esquemaEnderecoLoja.parse(base);
  assert.deepEqual([e.cep, e.uf], ["62000000", "CE"]);
  assert.equal(textoDoEndereco(e), "Rua X, 10, ap 2 - Centro, Sobral - CE, 62000-000");
  assert.equal(textoDoEndereco(esquemaEnderecoLoja.parse({ ...base, complemento: undefined })), "Rua X, 10 - Centro, Sobral - CE, 62000-000");
});

test("mensagens em português para cada campo", () => {
  assert.equal(mensagem({ cep: "123" }), "O CEP precisa ter 8 números.");
  assert.equal(mensagem({ rua: " " }), "Informe a rua.");
  assert.equal(mensagem({ numero: "" }), "Informe o número, ou S/N.");
  assert.equal(mensagem({ bairro: undefined }), "Informe o bairro.");
  assert.equal(mensagem({ cidade: "" }), "Informe a cidade.");
  assert.equal(mensagem({ uf: "XX" }), "Informe o estado com 2 letras, como CE.");
  assert.equal(mensagem({ rua: "a".repeat(121) }), "A rua está longa demais.");
});

test("cadastro exige o endereço estruturado", () => {
  const cadastro = { email: "a@b.com", senha: "12345678", loja: { nome: "L", descricao: "", categoria: "Pizza", whatsapp: "5511999990000" } };
  const erro = esquemaCadastro.safeParse({ ...cadastro, loja: { ...cadastro.loja, endereco: "Rua solta" } }).error;
  assert.equal(erro?.issues[0].message, "Informe o endereço.");
  assert.ok(esquemaCadastro.safeParse({ ...cadastro, loja: { ...cadastro.loja, endereco: base } }).success);
});

test("salvar loja aceita o texto mais longo que o servidor monta", () => {
  const longo = textoDoEndereco({ cep: "62000000", rua: "r".repeat(120), numero: "n".repeat(20), complemento: "c".repeat(60), bairro: "b".repeat(80), cidade: "d".repeat(80), uf: "CE" });
  assert.ok(esquemaLoja.shape.endereco.safeParse(longo).success);
});
