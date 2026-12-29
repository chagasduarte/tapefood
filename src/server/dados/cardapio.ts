/** Configuração da loja e cardápio, do ponto de vista do dono. */
import "server-only";
import { and, eq, isNull, max, sql } from "drizzle-orm";
import type { z } from "zod";
import type { esquemaLoja, esquemaProduto } from "@/lib/validacao/painel";
import { banco } from "../db";
import type { Executor } from "../db/conexao";
import * as t from "../db/schema";
import { textoDoEndereco } from "../dominio/endereco";
import { consultarLojas, consultarProdutos } from "./catalogo";

const MAX_PRODUTOS = 300;

export async function lerMinhaLoja(lojaId: string) {
  const [loja] = await consultarLojas(banco(), eq(t.loja.id, lojaId));
  return loja;
}

export const lerMeusProdutos = (lojaId: string) => consultarProdutos(banco(), eq(t.loja.id, lojaId), { dono: true });

export async function gravarLoja(lojaId: string, { horarios, taxasPorBairro, fotoUrl, endereco, enderecoDetalhado, ...dados }: z.output<typeof esquemaLoja>) {
  await banco().transaction(async (tx) => {
    // com endereço detalhado, o texto é sempre o montado aqui; sem ele, o texto livre só vale em loja antiga
    await tx.update(t.loja)
      .set({
        ...dados,
        ...(fotoUrl !== undefined && { fotoUrl: fotoUrl || null }),
        ...(enderecoDetalhado && { enderecoDetalhado }),
        endereco: enderecoDetalhado
          ? textoDoEndereco(enderecoDetalhado)
          : sql`case when ${t.loja.enderecoDetalhado} is null then ${endereco} else ${t.loja.endereco} end`,
      })
      .where(eq(t.loja.id, lojaId));
    await tx.delete(t.turno).where(eq(t.turno.lojaId, lojaId));
    const turnos = horarios.flatMap((turno, dia) => (turno ? [{ lojaId, dia, ...turno }] : []));
    if (turnos.length) await tx.insert(t.turno).values(turnos);
    await tx.delete(t.taxaBairro).where(eq(t.taxaBairro.lojaId, lojaId));
    if (taxasPorBairro.length) await tx.insert(t.taxaBairro).values(taxasPorBairro.map((x, ordem) => ({ lojaId, ordem, ...x })));
  });
}

export const gravarPausa = (lojaId: string, ate: Date | null) =>
  banco().update(t.loja).set({ pausadaAte: ate }).where(eq(t.loja.id, lojaId));

const doDono = (lojaId: string, id: string) => and(eq(t.produto.id, id), eq(t.produto.lojaId, lojaId), isNull(t.produto.arquivadoEm));

async function idDaSecao(tx: Executor, lojaId: string, nome: string) {
  const [existente] = await tx.select({ id: t.secao.id }).from(t.secao).where(and(eq(t.secao.lojaId, lojaId), eq(t.secao.nome, nome)));
  if (existente) return existente.id;
  const [{ ultima }] = await tx.select({ ultima: max(t.secao.ordem) }).from(t.secao).where(eq(t.secao.lojaId, lojaId));
  const [nova] = await tx.insert(t.secao).values({ lojaId, nome, ordem: (ultima ?? -1) + 1 }).returning({ id: t.secao.id });
  return nova.id;
}

/** Cria ou altera. Devolve o id, ou null se a loja chegou ao limite de produtos. */
export async function gravarProduto(lojaId: string, { id: informado, secao, grupos = [], fotoUrl, pausado = false, ...dados }: z.output<typeof esquemaProduto>) {
  return banco().transaction(async (tx) => {
    // serializa as gravações da mesma loja (seções e ordem)
    await tx.select({ id: t.loja.id }).from(t.loja).where(eq(t.loja.id, lojaId)).for("update");
    // um id que não é desta loja conta como produto novo
    const [atual] = informado ? await tx.select({ id: t.produto.id }).from(t.produto).where(doDono(lojaId, informado)) : [];
    const secaoId = await idDaSecao(tx, lojaId, secao);
    const valores = { ...dados, secaoId, pausado, ...(fotoUrl !== undefined && { fotoUrl: fotoUrl || null }) };
    const id = atual?.id ?? crypto.randomUUID();

    if (atual) {
      await tx.update(t.produto).set(valores).where(eq(t.produto.id, id));
    } else {
      const existentes = await tx.$count(t.produto, and(eq(t.produto.lojaId, lojaId), isNull(t.produto.arquivadoEm)));
      if (existentes >= MAX_PRODUTOS) return null;
      const [{ ultima }] = await tx.select({ ultima: max(t.produto.ordem) }).from(t.produto).where(eq(t.produto.lojaId, lojaId));
      await tx.insert(t.produto).values({ ...valores, id, lojaId, ordem: (ultima ?? -1) + 1 });
    }

    // mantém os ids que já eram deste produto, para as sacolas abertas continuarem valendo
    const antigos = await tx.select({ grupo: t.grupoOpcoes.id, opcao: t.opcao.id })
      .from(t.grupoOpcoes).leftJoin(t.opcao, eq(t.opcao.grupoId, t.grupoOpcoes.id))
      .where(eq(t.grupoOpcoes.produtoId, id));
    const meusGrupos = new Set(antigos.map((a) => a.grupo));
    const minhasOpcoes = new Set(antigos.map((a) => a.opcao));
    const manter = (conjunto: Set<string | null>, candidato: string) => (conjunto.delete(candidato) ? candidato : crypto.randomUUID());

    await tx.delete(t.grupoOpcoes).where(eq(t.grupoOpcoes.produtoId, id));
    for (const [ordem, { opcoes, id: grupoInformado, ...grupo }] of grupos.entries()) {
      const grupoId = manter(meusGrupos, grupoInformado);
      await tx.insert(t.grupoOpcoes).values({ ...grupo, id: grupoId, produtoId: id, ordem });
      await tx.insert(t.opcao).values(opcoes.map((o, i) => ({ ...o, id: manter(minhasOpcoes, o.id), grupoId, ordem: i })));
    }
    return id;
  });
}

export async function marcarPausado(lojaId: string, id: string, pausado: boolean) {
  return (await banco().update(t.produto).set({ pausado }).where(doDono(lojaId, id)).returning({ id: t.produto.id })).length > 0;
}

/** Não apaga: o histórico de pedidos aponta para o produto. */
export async function arquivar(lojaId: string, id: string) {
  return (await banco().update(t.produto).set({ arquivadoEm: new Date() }).where(doDono(lojaId, id)).returning({ id: t.produto.id })).length > 0;
}
