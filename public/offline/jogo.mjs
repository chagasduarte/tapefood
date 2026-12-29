// Liga as regras à tela. Sem bibliotecas: precisa caber no cache e abrir sem internet.
import { ajustes, donoDoAlvo, jogoInicial, passoJogo, pontuacao, posicaoDoBico } from "./regras.mjs";

const RECORDE = "tapefoods:pato-recorde";
const palco = document.getElementById("palco");
const marmita = document.getElementById("marmita");
const cursor = document.getElementById("cursor");
const mensagem = document.getElementById("mensagem");
const barra = document.getElementById("barra");
const pontos = document.getElementById("pontos");
const recordeNaTela = document.getElementById("recorde");
const modelo = document.getElementById("pato");

const toque = !matchMedia("(pointer: fine)").matches;
/** a mesma tela serve de "página não encontrada", dentro de um quadro (src/app/not-found.tsx) */
const perdida = new URLSearchParams(location.search).has("perdida");
/** o dedo cobre o que está embaixo dele: a marmita fica um pouco acima */
const ACIMA = toque ? 64 : 0;

const tela = () => ({ largura: palco.clientWidth, altura: palco.clientHeight });
let jogo = jogoInicial(tela(), Math.random);
let alvo = { x: palco.clientWidth / 2, y: palco.clientHeight * 0.62 };
let presente = false;
let movimento = 0;
let recorde = 0;
try {
  recorde = Number(localStorage.getItem(RECORDE)) || 0;
} catch {}
recordeNaTela.textContent = recorde;

const item = toque ? marmita : cursor;
item.hidden = false;
const convite = document.getElementById("convite");
if (!toque) convite.textContent = "Enquanto ela não volta, proteja o seu cursor do pato.";
if (perdida) {
  document.title = "Página não encontrada | TapeFoods";
  document.getElementById("titulo").textContent = "Não encontramos essa página";
  convite.textContent = `O link pode estar errado ou a loja saiu do TapeFoods. Já que está aqui, proteja ${toque ? "a sua marmita" : "o seu cursor"} do pato.`;
  const lojas = Object.assign(document.createElement("a"), { id: "voltar", className: "botao", href: "/", target: "_top", textContent: "Ver lojas" });
  document.getElementById("voltar").replaceWith(lojas);
}

function mover(e) {
  if (toque && !presente) return;
  const novo = { x: e.clientX, y: e.clientY - ACIMA };
  if (presente) movimento += Math.hypot(novo.x - alvo.x, novo.y - alvo.y);
  alvo = novo;
  presente = true;
}

palco.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, a")) return;
  if (toque) {
    palco.setPointerCapture(e.pointerId);
    presente = true;
    alvo = { x: e.clientX, y: e.clientY - ACIMA };
  }
  mover(e);
});
palco.addEventListener("pointermove", mover);
for (const fim of ["pointerup", "pointercancel"]) palco.addEventListener(fim, () => { if (toque) presente = false; });
if (!toque) {
  palco.classList.add("sem-cursor");
  document.documentElement.addEventListener("pointerleave", () => (presente = false));
}

const nome = toque ? "a marmita" : "o cursor";
const TEXTOS = {
  parado: toque ? "Segure o dedo na tela para pegar a marmita." : "Passe o mouse por aqui. Cuidado com o pato.",
  passeando: "O pato está só passeando… por enquanto.",
  perseguindo: `Corre! O pato quer ${nome}!`,
  arrastando: `Ele pegou! Sacuda ${toque ? "o dedo" : "o mouse"} para salvar!`,
  fugiu: `O pato levou ${nome} embora.`,
  voltando: "Ufa, ele está devolvendo.",
  assustado: "Você salvou! O pato fugiu assustado.",
};

const elementos = [];
function desenharPatos() {
  jogo.patos.forEach((p, i) => {
    if (!elementos[i]) {
      elementos[i] = modelo.content.firstElementChild.cloneNode(true);
      palco.append(elementos[i]);
    }
    elementos[i].style.transform = `translate(${p.pos.x - 60}px, ${p.pos.y - 60}px) scaleX(${p.direcao})`;
    elementos[i].dataset.fase = p.fase;
  });
}

let antes = performance.now();
function quadro(agora) {
  const dt = Math.min((agora - antes) / 1000, 0.05); // evita saltos ao voltar para a aba
  antes = agora;
  const t = tela();
  jogo = passoJogo(jogo, { alvo, presente, movimento, tela: t, dt, aleatorio: Math.random }).jogo;
  movimento = 0;
  desenharPatos();

  const dono = donoDoAlvo(jogo);
  const onde = dono ? posicaoDoBico(dono) : alvo;
  item.style.transform = `translate(${onde.x}px, ${onde.y}px)`;
  item.style.opacity = dono || presente || !toque ? 1 : 0.45;

  const fase = dono?.fase
    ?? (["perseguindo", "assustado"].find((f) => jogo.patos.some((p) => p.fase === f)) || (presente ? "passeando" : "parado"));
  if (mensagem.dataset.fase !== fase) {
    mensagem.dataset.fase = fase;
    mensagem.textContent = TEXTOS[fase];
    if (fase === "arrastando") navigator.vibrate?.(120);
  }
  barra.parentElement.style.visibility = dono?.fase === "arrastando" ? "visible" : "hidden";
  barra.style.transform = `scaleX(${dono ? Math.min(dono.agitacao / ajustes(t).sacudida, 1) : 0})`;

  const valor = pontuacao(jogo);
  pontos.textContent = valor;
  if (valor > recorde) {
    recorde = valor;
    recordeNaTela.textContent = valor;
    try {
      localStorage.setItem(RECORDE, valor);
    } catch {}
  }
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);

// não recarrega sozinho, para não interromper a partida
addEventListener("online", () => {
  if (perdida) return;
  document.getElementById("titulo").textContent = "A internet voltou";
  document.getElementById("voltar").textContent = "Voltar ao TapeFoods";
});
