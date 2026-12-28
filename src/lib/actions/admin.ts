"use server";
import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { gerarHash } from "@/server/auth/senha";
import { ehAdmin } from "@/server/auth/sessao";
import { lerCadastros, mudarCadastro, somarVolume } from "@/server/dados/admin";
import { banco } from "@/server/db";
import * as t from "@/server/db/schema";
import { falha, invalido } from "@/server/resposta";
import { esquemaDias, esquemaEmail, esquemaSenha } from "../validacao/painel";
import type { CadastroAdmin, Resultado } from "../types";

export async function listarCadastros(): Promise<Resultado<{ cadastros: CadastroAdmin[] }>> {
  if (!(await ehAdmin())) return falha("NAO_AUTENTICADO");
  return { ok: true, cadastros: await lerCadastros() };
}

export async function definirSituacao(slug: string, situacao: "aprovada" | "bloqueada"): Promise<Resultado> {
  if (!(await ehAdmin())) return falha("NAO_AUTENTICADO");
  if (situacao !== "aprovada" && situacao !== "bloqueada") return falha("DADOS_INVALIDOS");
  if (!(await mudarCadastro(String(slug), situacao))) return falha("NAO_ENCONTRADO");
  updateTag("lojas");
  updateTag(`loja:${slug}`);
  return { ok: true };
}

/** Não há e-mail de recuperação: o admin define uma senha nova e as sessões caem. */
export async function redefinirSenha(email: string, novaSenha: string): Promise<Resultado> {
  if (!(await ehAdmin())) return falha("NAO_AUTENTICADO");
  const conta = esquemaEmail.safeParse(email);
  const senha = esquemaSenha.safeParse(novaSenha);
  if (!conta.success) return invalido(conta.error);
  if (!senha.success) return invalido(senha.error);
  const [usuario] = await banco().update(t.usuario).set({ senhaHash: await gerarHash(senha.data) })
    .where(eq(t.usuario.email, conta.data)).returning({ id: t.usuario.id });
  if (!usuario) return falha("NAO_ENCONTRADO");
  await banco().delete(t.sessao).where(eq(t.sessao.usuarioId, usuario.id));
  return { ok: true };
}

export async function volumeGeral(dias: number): Promise<Resultado<Awaited<ReturnType<typeof somarVolume>>>> {
  if (!(await ehAdmin())) return falha("NAO_AUTENTICADO");
  const periodo = esquemaDias.safeParse(dias);
  if (!periodo.success) return falha("DADOS_INVALIDOS");
  return { ok: true, ...(await somarVolume(periodo.data)) };
}
