"use server";
/** Configuração e cardápio da loja da sessão. Cada escrita renova o cache da vitrine. */
import { updateTag } from "next/cache";
import { lojaDaSessao } from "@/server/auth/sessao";
import * as dados from "@/server/dados/cardapio";
import { fotoEhDaLoja } from "@/server/fotos";
import { falha, invalido } from "@/server/resposta";
import { esquemaLoja, esquemaPausa, esquemaProduto } from "../validacao/painel";
import type { Falha, Loja, Produto, Resultado, SituacaoCadastro } from "../types";

type DaSessao = NonNullable<Awaited<ReturnType<typeof lojaDaSessao>>>;

async function comLoja<T>(fazer: (loja: DaSessao) => Promise<T>): Promise<T | Falha> {
  const loja = await lojaDaSessao();
  return loja ? fazer(loja) : falha("NAO_AUTENTICADO");
}

function renovar(slug: string) {
  updateTag("lojas");
  updateTag(`loja:${slug}`);
}

const fotoAlheia = (url: string | undefined, lojaId: string) => !!url && !fotoEhDaLoja(url, lojaId);

/** Tudo o que o painel precisa para abrir, sem cache e mesmo com a loja pendente. */
export async function meuPainel(): Promise<Resultado<{ loja: Loja; produtos: Produto[]; situacaoCadastro: SituacaoCadastro }>> {
  return comLoja(async (l) => ({
    ok: true as const,
    loja: await dados.lerMinhaLoja(l.id),
    produtos: await dados.lerMeusProdutos(l.id),
    situacaoCadastro: l.situacaoCadastro,
  }));
}

/** Dados, horários, taxas e pagamento de uma vez. Não mexe na pausa. */
export async function salvarLoja(loja: Loja): Promise<Resultado<{ loja: Loja }>> {
  return comLoja(async (l) => {
    const r = esquemaLoja.safeParse(loja);
    if (!r.success) return invalido(r.error);
    // uma foto que já estava na loja pode voltar; uma nova precisa ter sido enviada por ela
    if (r.data.fotoUrl !== l.fotoUrl && fotoAlheia(r.data.fotoUrl, l.id)) return falha("DADOS_INVALIDOS", "Envie a foto de novo.");
    await dados.gravarLoja(l.id, r.data);
    renovar(l.slug);
    return { ok: true as const, loja: await dados.lerMinhaLoja(l.id) };
  });
}

/** `ate` em ISO 8601, ou null para voltar a receber pedidos. */
export async function pausarLoja(ate: string | null): Promise<Resultado<{ pausadaAte: string | null }>> {
  return comLoja(async (l) => {
    const r = esquemaPausa.safeParse(ate);
    if (!r.success) return invalido(r.error);
    await dados.gravarPausa(l.id, r.data ? new Date(r.data) : null);
    renovar(l.slug);
    return { ok: true as const, pausadaAte: r.data };
  });
}

/** Cria (id novo ou ausente) ou altera. Use o produto devolvido: os ids podem ter mudado. */
export async function salvarProduto(produto: Produto): Promise<Resultado<{ produto: Produto }>> {
  return comLoja(async (l) => {
    const r = esquemaProduto.safeParse(produto);
    if (!r.success) return invalido(r.error);
    const atual = (await dados.lerMeusProdutos(l.id)).find((p) => p.id === r.data.id);
    if (r.data.fotoUrl !== atual?.fotoUrl && fotoAlheia(r.data.fotoUrl, l.id)) return falha("DADOS_INVALIDOS", "Envie a foto de novo.");
    const id = await dados.gravarProduto(l.id, r.data);
    if (!id) return falha("DADOS_INVALIDOS", "A loja chegou ao limite de produtos.");
    renovar(l.slug);
    return { ok: true as const, produto: (await dados.lerMeusProdutos(l.id)).find((p) => p.id === id)! };
  });
}

export async function pausarProduto(id: string, pausado: boolean): Promise<Resultado> {
  return comLoja(async (l) => {
    if (!(await dados.marcarPausado(l.id, String(id), pausado === true))) return falha("NAO_ENCONTRADO");
    renovar(l.slug);
    return { ok: true as const };
  });
}

export async function removerProduto(id: string): Promise<Resultado> {
  return comLoja(async (l) => {
    if (!(await dados.arquivar(l.id, String(id)))) return falha("NAO_ENCONTRADO");
    renovar(l.slug);
    return { ok: true as const };
  });
}
