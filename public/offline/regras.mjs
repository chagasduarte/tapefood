// Regras do Pato Ladrão, sem DOM. Adaptado do projeto de estudo (maquina.ts e jogo.ts).
// Aqui o "alvo" é o que a pessoa segura: o cursor do mouse ou a marmita presa ao dedo.

const PONTOS_POR_FUGA = 10;
const DISTANCIA_PARA_PEGAR = 26;
const TEMPO_PARA_DESISTIR = 7;
const TEMPO_FORA_DA_TELA = 1.6;
const MARGEM_FORA = 90;
const BICO = { x: 50, y: -22 };

/** Telas pequenas pedem um pato mais lento e uma sacudida mais curta. */
export function ajustes(tela) {
  const menor = Math.min(tela.largura, tela.altura);
  const k = Math.min(Math.max(menor / 800, 0.6), 1);
  return {
    passeio: 90 * k,
    caca: 270 * k,
    arrasto: 170 * k,
    susto: 460,
    sacudida: Math.min(Math.max(menor * 3.5, 1200), 2600),
    maxPatos: menor < 600 ? 4 : 10,
    margem: Math.min(80, menor * 0.18),
  };
}

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const segurando = (fase) => fase === "arrastando" || fase === "fugiu" || fase === "voltando";
const bico = (p) => ({ x: p.pos.x + BICO.x * p.direcao, y: p.pos.y + BICO.y });

function pontoNaTela(tela, aleatorio) {
  const m = ajustes(tela).margem;
  return { x: m + aleatorio() * Math.max(1, tela.largura - 2 * m), y: m + aleatorio() * Math.max(1, tela.altura - 2 * m) };
}

const espera = (aleatorio) => 3 + aleatorio() * 4;

function saidaMaisProxima(p, tela) {
  return [
    [p.x, { x: -MARGEM_FORA, y: p.y }],
    [tela.largura - p.x, { x: tela.largura + MARGEM_FORA, y: p.y }],
    [p.y, { x: p.x, y: -MARGEM_FORA }],
    [tela.altura - p.y, { x: p.x, y: tela.altura + MARGEM_FORA }],
  ].reduce((a, b) => (b[0] < a[0] ? b : a))[1];
}

function novoPato(tela, aleatorio) {
  return {
    fase: "passeando", direcao: 1, tempoNaFase: 0, agitacao: 0,
    pos: { x: -MARGEM_FORA, y: tela.altura * (0.3 + aleatorio() * 0.6) },
    destino: pontoNaTela(tela, aleatorio),
    proximaCaca: espera(aleatorio),
  };
}

export function jogoInicial(tela, aleatorio) {
  return { patos: [novoPato(tela, aleatorio)], tempo: 0, fugas: 0 };
}

export const pontuacao = (jogo) => Math.floor(jogo.tempo) + jogo.fugas * PONTOS_POR_FUGA;
export const donoDoAlvo = (jogo) => jogo.patos.find((p) => segurando(p.fase));
export const posicaoDoBico = bico;

/** Anda até `destino`; devolve true ao chegar. */
function andar(p, destino, passo) {
  if (destino.x - p.pos.x > 1) p.direcao = 1;
  else if (destino.x - p.pos.x < -1) p.direcao = -1;
  const d = distancia(p.pos, destino);
  if (d <= passo || d === 0) {
    p.pos = { ...destino };
    return true;
  }
  p.pos = { x: p.pos.x + ((destino.x - p.pos.x) * passo) / d, y: p.pos.y + ((destino.y - p.pos.y) * passo) / d };
  return false;
}

/** Anda até o bico ficar em cima de `ponto`, sempre olhando para ele. */
function bicar(p, ponto, passo) {
  const lado = ponto.x >= p.pos.x ? 1 : -1;
  andar(p, { x: ponto.x - BICO.x * lado, y: ponto.y - BICO.y }, passo);
  // chegando por trás, andar() deixaria o pato de costas e o bico nunca alcançaria
  p.direcao = ponto.x >= p.pos.x ? 1 : -1;
}

function passear(p, tela, aleatorio, extra = 0) {
  p.fase = "passeando";
  p.tempoNaFase = 0;
  p.destino = pontoNaTela(tela, aleatorio);
  p.proximaCaca = espera(aleatorio) + extra;
}

function mudar(p, fase) {
  p.fase = fase;
  p.tempoNaFase = 0;
}

/**
 * Avança um quadro. `entrada`: { alvo, presente, movimento, tela, dt, aleatorio }.
 * `presente` é false quando ninguém está segurando a marmita (dedo fora da tela).
 * Devolve o novo jogo e os eventos ("Roubo", "Resgate", "Fuga").
 */
export function passoJogo(jogo, { alvo, presente, movimento, tela, dt, aleatorio }) {
  const a = ajustes(tela);
  const eventos = [];
  const donoAntes = jogo.patos.findIndex((p) => segurando(p.fase));

  const patos = jogo.patos.map((original) => {
    const p = { ...original, tempoNaFase: original.tempoNaFase + dt };
    switch (p.fase) {
      case "passeando":
        if (andar(p, p.destino, a.passeio * dt)) p.destino = pontoNaTela(tela, aleatorio);
        if (presente && p.tempoNaFase >= p.proximaCaca) mudar(p, "perseguindo");
        break;
      case "perseguindo":
        // soltou o dedo: não há o que caçar (e não vale ponto)
        if (!presente) {
          passear(p, tela, aleatorio);
          break;
        }
        bicar(p, alvo, a.caca * dt);
        if (distancia(bico(p), alvo) <= DISTANCIA_PARA_PEGAR) {
          p.agitacao = 0;
          p.destino = saidaMaisProxima(p.pos, tela);
          mudar(p, "arrastando");
        } else if (p.tempoNaFase >= TEMPO_PARA_DESISTIR) {
          eventos.push("Fuga");
          passear(p, tela, aleatorio);
        }
        break;
      case "arrastando":
        p.agitacao += movimento;
        if (p.agitacao >= a.sacudida) {
          eventos.push("Resgate");
          p.destino = saidaMaisProxima(p.pos, tela);
          mudar(p, "assustado");
        } else if (andar(p, p.destino, a.arrasto * dt)) {
          eventos.push("Roubo");
          mudar(p, "fugiu");
        }
        break;
      case "fugiu":
        if (p.tempoNaFase >= TEMPO_FORA_DA_TELA) mudar(p, "voltando");
        break;
      case "voltando":
        bicar(p, alvo, a.arrasto * dt);
        if (distancia(bico(p), alvo) <= DISTANCIA_PARA_PEGAR) passear(p, tela, aleatorio);
        break;
      case "assustado":
        if (andar(p, p.destino, a.susto * dt)) passear(p, tela, aleatorio, 2);
        break;
    }
    return p;
  });

  // Só um pato segura o alvo: quem já segurava continua.
  const dono = donoAntes >= 0 && segurando(patos[donoAntes].fase) ? donoAntes : patos.findIndex((p) => segurando(p.fase));
  if (dono >= 0) {
    patos.forEach((p, i) => {
      if (i !== dono && (p.fase === "perseguindo" || segurando(p.fase))) passear(p, tela, aleatorio);
    });
  }

  // Cada fuga traz um pato novo.
  const fugas = eventos.filter((e) => e === "Fuga").length;
  for (let i = 0; i < fugas && patos.length < a.maxPatos; i++) patos.push(novoPato(tela, aleatorio));

  return {
    // o relógio zera quando o alvo é roubado e só corre enquanto há alguém segurando
    jogo: { patos, tempo: dono >= 0 ? 0 : jogo.tempo + (presente ? dt : 0), fugas: dono >= 0 ? 0 : jogo.fugas + fugas },
    eventos,
  };
}
