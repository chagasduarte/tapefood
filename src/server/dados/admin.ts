import "server-only";
import { and, count, desc, eq, gt, sum } from "drizzle-orm";
import type { CadastroAdmin, Categoria } from "@/lib/types";
import { banco } from "../db";
import * as t from "../db/schema";

export async function lerCadastros(): Promise<CadastroAdmin[]> {
  const linhas = await banco().select({ loja: t.loja, email: t.usuario.email }).from(t.loja)
    .leftJoin(t.usuario, eq(t.loja.donoId, t.usuario.id)).orderBy(desc(t.loja.criadoEm));
  return linhas.map(({ loja: l, email }) => ({
    slug: l.slug,
    nome: l.nome,
    categoria: l.categoria as Categoria,
    whatsapp: l.whatsapp,
    email,
    situacaoCadastro: l.situacaoCadastro,
    criadoEm: l.criadoEm.toISOString(),
  }));
}

export async function mudarCadastro(slug: string, situacao: "aprovada" | "bloqueada") {
  return (await banco().update(t.loja).set({ situacaoCadastro: situacao }).where(eq(t.loja.slug, slug)).returning({ id: t.loja.id })).length > 0;
}

/** Só pedidos concluídos, sem dados de clientes. */
export async function somarVolume(dias: number) {
  const porLoja = await banco()
    .select({ slug: t.loja.slug, nome: t.loja.nome, pedidos: count(), faturamento: sum(t.pedido.total).mapWith(Number) })
    .from(t.pedido)
    .innerJoin(t.loja, eq(t.pedido.lojaId, t.loja.id))
    .where(and(eq(t.pedido.status, "concluido"), gt(t.pedido.criadoEm, new Date(Date.now() - dias * 24 * 60 * 60_000))))
    .groupBy(t.loja.id);
  return {
    pedidos: porLoja.reduce((s, l) => s + l.pedidos, 0),
    faturamento: porLoja.reduce((s, l) => s + l.faturamento, 0),
    porLoja,
  };
}
