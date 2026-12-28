/** Sessão no banco: o cookie leva um token aleatório, o banco guarda só o hash dele. */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { banco } from "../db";
import * as t from "../db/schema";
import { COOKIE_SESSAO } from "./cookie";

const DIA = 24 * 60 * 60_000;
const VALIDADE = 30 * DIA;

const resumo = (token: string) => createHash("sha256").update(token).digest("hex");

export async function abrirSessao(usuarioId: string) {
  const token = randomBytes(32).toString("base64url");
  await banco().delete(t.sessao).where(lt(t.sessao.expiraEm, new Date()));
  await banco().insert(t.sessao).values({ tokenHash: resumo(token), usuarioId, expiraEm: new Date(Date.now() + VALIDADE) });
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: "lax",
    // em http (teste pelo IP da rede) um cookie "secure" seria descartado
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    // quem manda na validade é o banco, que renova enquanto houver uso
    maxAge: (180 * DIA) / 1000,
  });
}

export async function encerrarSessao() {
  const jarro = await cookies();
  const token = jarro.get(COOKIE_SESSAO)?.value;
  if (token) await banco().delete(t.sessao).where(eq(t.sessao.tokenHash, resumo(token)));
  jarro.delete(COOKIE_SESSAO);
}

export const usuarioAtual = cache(async () => {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!token) return null;
  const tokenHash = resumo(token);
  const [linha] = await banco()
    .select({ usuarioId: t.usuario.id, email: t.usuario.email, papel: t.usuario.papel, expiraEm: t.sessao.expiraEm, loja: t.loja })
    .from(t.sessao)
    .innerJoin(t.usuario, eq(t.sessao.usuarioId, t.usuario.id))
    .leftJoin(t.loja, eq(t.loja.donoId, t.usuario.id))
    .where(eq(t.sessao.tokenHash, tokenHash));
  if (!linha || linha.expiraEm < new Date()) return null;
  if (linha.expiraEm.getTime() - Date.now() < VALIDADE / 2) {
    await banco().update(t.sessao).set({ expiraEm: new Date(Date.now() + VALIDADE) }).where(eq(t.sessao.tokenHash, tokenHash));
  }
  return linha;
});

/** A loja vem sempre da sessão, nunca de um parâmetro enviado pelo navegador. */
export async function lojaDaSessao() {
  const usuario = await usuarioAtual();
  return usuario?.papel === "lojista" ? usuario.loja : null;
}

export async function ehAdmin() {
  return (await usuarioAtual())?.papel === "admin";
}
