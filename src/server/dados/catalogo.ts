/**
 * Catálogo público: só lojas aprovadas e só os campos que o cliente pode ver.
 * Quem alterar loja ou cardápio deve chamar updateTag("lojas") e updateTag(`loja:<slug>`).
 */
import "server-only";
import { and, asc, eq, isNull, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { Categoria, Loja, Produto } from "@/lib/types";
import { banco } from "../db";
import type { Executor } from "../db/conexao";
import * as t from "../db/schema";
import { visaoDoEstoque } from "../dominio/estoque";

export async function lojasPublicas(): Promise<Loja[]> {
  "use cache";
  cacheTag("lojas");
  cacheLife("minutes");
  return consultarLojas(banco(), eq(t.loja.situacaoCadastro, "aprovada"));
}

export async function produtosPublicos(lojaSlug: string | null): Promise<Produto[]> {
  "use cache";
  cacheTag("lojas", ...(lojaSlug ? [`loja:${lojaSlug}`] : []));
  cacheLife("minutes");
  return consultarProdutos(banco(), and(eq(t.loja.situacaoCadastro, "aprovada"), lojaSlug ? eq(t.loja.slug, lojaSlug) : undefined));
}

/** Sem cache: para o pedido e o painel. Quem chama diz quais lojas podem aparecer. */
export async function consultarLojas(db: Executor, onde: SQL | undefined): Promise<Loja[]> {
  const linhas = await db.query.loja.findMany({
    where: onde,
    orderBy: [asc(t.loja.criadoEm), asc(t.loja.slug)],
    with: { turnos: true, taxas: { orderBy: asc(t.taxaBairro.ordem) } },
  });

  return linhas.map((l) => {
    const horarios: Loja["horarios"] = Array(7).fill(null);
    for (const { dia, abre, fecha } of l.turnos) horarios[dia] = { abre, fecha };
    return {
      slug: l.slug,
      nome: l.nome,
      descricao: l.descricao,
      categoria: l.categoria as Categoria,
      cor: l.cor,
      horarios,
      taxasPorBairro: l.taxas.map(({ bairro, taxa }) => ({ bairro, taxa })),
      tempoMin: l.tempoMin,
      tempoMax: l.tempoMax,
      whatsapp: l.whatsapp,
      chavePix: l.chavePix,
      endereco: l.endereco,
      ...(l.enderecoDetalhado && { enderecoDetalhado: l.enderecoDetalhado }),
      formasPagamento: l.formasPagamento,
      aceitaRetirada: l.aceitaRetirada,
      aceitaEntrega: l.aceitaEntrega,
      pausadaAte: l.pausadaAte?.toISOString() ?? null,
      ...(l.fotoUrl && { fotoUrl: l.fotoUrl }),
    };
  });
}

/** `dono` inclui a quantidade em estoque: só para o painel da própria loja. */
export async function consultarProdutos(db: Executor, daLoja: SQL | undefined, { dono = false } = {}): Promise<Produto[]> {
  const linhas = await db
    .select({ produto: t.produto, secao: t.secao.nome, lojaSlug: t.loja.slug, lojaId: t.loja.id })
    .from(t.produto)
    .innerJoin(t.loja, eq(t.produto.lojaId, t.loja.id))
    .innerJoin(t.secao, eq(t.produto.secaoId, t.secao.id))
    .where(and(isNull(t.produto.arquivadoEm), daLoja))
    .orderBy(asc(t.loja.criadoEm), asc(t.loja.slug), asc(t.secao.ordem), asc(t.produto.ordem));
  if (!linhas.length) return [];

  const grupos = await db.query.grupoOpcoes.findMany({
    where: (g, { inArray }) => inArray(g.produtoId, linhas.map((l) => l.produto.id)),
    orderBy: asc(t.grupoOpcoes.ordem),
    with: { opcoes: { orderBy: asc(t.opcao.ordem) } },
  });

  return linhas.map(({ produto: p, secao, lojaSlug: slug }) => {
    const doProduto = grupos.filter((g) => g.produtoId === p.id);
    return {
      id: p.id,
      lojaSlug: slug,
      secao,
      nome: p.nome,
      descricao: p.descricao,
      preco: p.preco,
      ...visaoDoEstoque(p, dono),
      ...(p.fotoUrl && { fotoUrl: p.fotoUrl }),
      ...(doProduto.length && {
        grupos: doProduto.map((g) => ({
          id: g.id, nome: g.nome, min: g.min, max: g.max,
          opcoes: g.opcoes.map(({ id, nome, preco }) => ({ id, nome, preco })),
        })),
      }),
    };
  });
}
