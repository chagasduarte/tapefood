"use server";
import { eq } from "drizzle-orm";
import { conferirSenha, gerarHash } from "@/server/auth/senha";
import { abrirSessao, encerrarSessao, usuarioAtual } from "@/server/auth/sessao";
import { banco } from "@/server/db";
import * as t from "@/server/db/schema";
import { criarCadastro } from "@/server/dados/cadastro";
import { avisarCadastro } from "@/server/email/avisos";
import { dentroDoLimite, ipDeQuemChama } from "@/server/limite";
import { falha, invalido } from "@/server/resposta";
import { esquemaCadastro, esquemaEmail } from "../validacao/painel";
import type { EntradaCadastro, Resultado, Sessao } from "../types";

const QUINZE_MIN = 15 * 60_000;
// comparado quando o e-mail não existe, para o tempo de resposta não denunciar
const hashFalso = gerarHash("senha-que-ninguem-usa");

export async function entrar(email: string, senha: string): Promise<Resultado<{ papel: "lojista" | "admin" }>> {
  const ip = await ipDeQuemChama();
  const conta = esquemaEmail.safeParse(email);
  if (!conta.success || typeof senha !== "string" || senha.length > 128) return falha("CREDENCIAIS_INVALIDAS");
  if (!dentroDoLimite(`entrar:${ip}`, 50, QUINZE_MIN) || !dentroDoLimite(`entrar:${ip}:${conta.data}`, 10, QUINZE_MIN)) {
    return falha("MUITAS_TENTATIVAS");
  }
  const [usuario] = await banco().select().from(t.usuario).where(eq(t.usuario.email, conta.data));
  const confere = await conferirSenha(usuario?.senhaHash ?? (await hashFalso), senha);
  if (!usuario || !confere) return falha("CREDENCIAIS_INVALIDAS");
  await abrirSessao(usuario.id);
  return { ok: true, papel: usuario.papel };
}

export async function sair(): Promise<void> {
  await encerrarSessao();
}

export async function sessaoAtual(): Promise<Sessao | null> {
  const u = await usuarioAtual();
  if (!u) return null;
  return {
    email: u.email,
    papel: u.papel,
    loja: u.loja && { slug: u.loja.slug, nome: u.loja.nome, situacaoCadastro: u.loja.situacaoCadastro },
  };
}

/** Cria a conta e a loja (pendente de aprovação) e já entra. */
export async function cadastrarLoja(entrada: EntradaCadastro): Promise<Resultado<{ slug: string }>> {
  if (!dentroDoLimite(`cadastro:${await ipDeQuemChama()}`, 5, 60 * 60_000)) return falha("MUITAS_TENTATIVAS");
  const dados = esquemaCadastro.safeParse(entrada);
  if (!dados.success) return invalido(dados.error);
  const criado = await criarCadastro(dados.data);
  if (!criado) return falha("EMAIL_EM_USO", "Já existe uma conta com esse e-mail.");
  avisarCadastro(dados.data.loja);
  await abrirSessao(criado.usuarioId);
  return { ok: true, slug: criado.slug };
}
