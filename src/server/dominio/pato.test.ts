import assert from "node:assert/strict";
import { test } from "node:test";
import { donoDoAlvo, jogoInicial, passoJogo, pontuacao } from "../../../public/offline/regras.mjs";

const tela = { largura: 390, altura: 844 };
const meio = () => 0.5;
const alvo = { x: 200, y: 500 };

/** Roda até `parar` valer ou passarem 60 s de jogo. */
function rodar(jogo: ReturnType<typeof jogoInicial>, entrada: { presente: boolean; movimento?: number }, parar: (eventos: string[]) => boolean) {
  for (let i = 0; i < 1200; i++) {
    const r = passoJogo(jogo, { alvo, movimento: 0, tela, dt: 0.05, aleatorio: meio, ...entrada });
    jogo = r.jogo;
    if (parar(r.eventos)) return { jogo, eventos: r.eventos };
  }
  throw new Error("não aconteceu");
}

test("sem ninguém segurando, o pato não caça e o relógio não anda", () => {
  let jogo = jogoInicial(tela, meio);
  for (let i = 0; i < 400; i++) jogo = passoJogo(jogo, { alvo, presente: false, movimento: 0, tela, dt: 0.05, aleatorio: meio }).jogo;
  assert.equal(jogo.patos[0].fase, "passeando");
  assert.equal(pontuacao(jogo), 0);
});

test("o pato pega, leva embora e zera os pontos", () => {
  const { jogo } = rodar(jogoInicial(tela, meio), { presente: true }, (e) => e.includes("Roubo"));
  assert.ok(donoDoAlvo(jogo));
  assert.equal(pontuacao(jogo), 0);
});

test("sacudir salva a marmita", () => {
  let jogo = jogoInicial(tela, meio);
  for (let i = 0; i < 1200 && donoDoAlvo(jogo)?.fase !== "arrastando"; i++) jogo = passoJogo(jogo, { alvo, presente: true, movimento: 0, tela, dt: 0.05, aleatorio: meio }).jogo;
  const r = passoJogo(jogo, { alvo, presente: true, movimento: 5000, tela, dt: 0.05, aleatorio: meio });
  assert.deepEqual(r.eventos, ["Resgate"]);
  assert.equal(donoDoAlvo(r.jogo), undefined);
});
