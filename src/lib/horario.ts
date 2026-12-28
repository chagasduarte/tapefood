import type { Loja } from "./types";

const hora = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
};

/** Fuso da cidade: o horário da loja não depende do relógio de quem acessa. */
export const FUSO = "America/Sao_Paulo";

const relogio = new Intl.DateTimeFormat("en-US", { timeZone: FUSO, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const SIGLAS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function naCidade(data: Date) {
  const p = Object.fromEntries(relogio.formatToParts(data).map((x) => [x.type, x.value]));
  return { dia: SIGLAS.indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
}

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export type Situacao = { aberta: boolean; texto: string };

export function situacao(loja: Loja, agora: Date): Situacao {
  if (loja.pausadaAte && agora < new Date(loja.pausadaAte)) return { aberta: false, texto: "Pausada no momento" };
  const { dia, min } = naCidade(agora);

  // turno de ontem que atravessou a meia-noite
  const ontem = loja.horarios[(dia + 6) % 7];
  if (ontem && ontem.fecha <= ontem.abre && min < ontem.fecha) {
    return { aberta: true, texto: `Aberta até ${hora(ontem.fecha)}` };
  }

  const hoje = loja.horarios[dia];
  if (hoje) {
    const fim = hoje.fecha <= hoje.abre ? hoje.fecha + 1440 : hoje.fecha;
    if (min >= hoje.abre && min < fim) return { aberta: true, texto: `Aberta até ${hora(hoje.fecha)}` };
    if (min < hoje.abre) return { aberta: false, texto: `Abre às ${hora(hoje.abre)}` };
  }

  for (let i = 1; i <= 7; i++) {
    const d = (dia + i) % 7;
    const t = loja.horarios[d];
    if (t) return { aberta: false, texto: `Abre ${i === 1 ? "amanhã" : DIAS[d]} às ${hora(t.abre)}` };
  }
  return { aberta: false, texto: "Fechada" };
}
