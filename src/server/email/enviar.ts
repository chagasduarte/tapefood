/** Envio por SMTP, todo configurado por ambiente. Sem "server-only": o script de teste também usa. */
import nodemailer from "nodemailer";
import type { Mensagem } from "../dominio/avisos";

const PRAZO = 20_000;

export function configuracao() {
  const { SMTP_HOST: host, SMTP_PORTA, SMTP_USUARIO: usuario, SMTP_SENHA, SMTP_REMETENTE, AVISO_EMAIL_PARA: para } = process.env;
  const remetente = SMTP_REMETENTE || usuario;
  if (!host || !para || !remetente) return null;
  const porta = Number(SMTP_PORTA) || 587;
  // o Google mostra a senha de app em blocos separados por espaço
  const senha = host.endsWith("gmail.com") ? SMTP_SENHA?.replace(/\s/g, "") : SMTP_SENHA;
  return { host, porta, usuario, senha, remetente, para };
}

export async function enviarEmail({ assunto, texto }: Mensagem) {
  const c = configuracao();
  if (!c) return false;
  const transporte = nodemailer.createTransport({
    host: c.host,
    port: c.porta,
    secure: c.porta === 465,
    // com senha, só com TLS (a exceção é um servidor de teste na própria máquina)
    requireTLS: !!c.usuario && !["localhost", "127.0.0.1"].includes(c.host),
    ...(c.usuario && { auth: { user: c.usuario, pass: c.senha ?? "" } }),
    connectionTimeout: PRAZO / 2,
    greetingTimeout: PRAZO / 2,
    socketTimeout: PRAZO,
  });
  try {
    await transporte.sendMail({ from: { name: "TapeFoods", address: c.remetente }, to: c.para, subject: assunto, text: texto });
    return true;
  } finally {
    transporte.close();
  }
}

/** Para o log: só os códigos. A mensagem do servidor pode repetir endereços. */
export function motivoDaFalha(erro: unknown) {
  const e = erro as { code?: string; responseCode?: number; command?: string };
  return [e?.code, e?.responseCode, e?.command].filter(Boolean).join(" ") || "erro desconhecido";
}
