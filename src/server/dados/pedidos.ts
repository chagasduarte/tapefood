import "server-only";
import { and, asc, count, desc, eq, gt, inArray, isNotNull, max, notInArray, sql, type SQL } from "drizzle-orm";
import type { EntradaPedido, Pedido, PedidoPublico, ResultadoPedido } from "@/lib/types";
import { banco } from "../db";
import * as t from "../db/schema";
import type { ResumoDoPedido } from "../dominio/avisos";
import { cabeNoEstoque, somarPorProduto } from "../dominio/estoque";
import { calcularPedido } from "../dominio/pedido";
import { consultarLojas, consultarProdutos } from "./catalogo";

const MAX_EM_ABERTO = 5;
const JANELA_EM_ABERTO = 3 * 60 * 60_000;

const novoId = () => Buffer.from(crypto.getRandomValues(new Uint8Array(12))).toString("hex");

/**
 * `novo` só vem quando o pedido foi criado agora (não num reenvio), já gravado no banco.
 * `esgotou` avisa que algum produto chegou a zero e a vitrine precisa ser renovada.
 */
export async function gravarPedido(entrada: EntradaPedido, agora = new Date()): Promise<{ resultado: ResultadoPedido; novo?: ResumoDoPedido; esgotou: boolean }> {
  let novo: ResumoDoPedido | undefined;
  let esgotou = false;
  const resultado = await banco().transaction(async (tx): Promise<ResultadoPedido> => {
    // trava a loja: a numeração fica em sequência e o toque duplo espera o primeiro terminar
    const [linha] = await tx.select({ id: t.loja.id }).from(t.loja).where(eq(t.loja.slug, entrada.lojaSlug)).for("update");
    if (!linha) return { ok: false, erro: "DADOS_INVALIDOS" };

    const [repetido] = await tx.select({ id: t.pedido.id }).from(t.pedido)
      .where(and(eq(t.pedido.chaveIdempotencia, entrada.chaveIdempotencia), eq(t.pedido.lojaId, linha.id)));
    if (repetido) return { ok: true, pedidoId: repetido.id };

    const aprovada = eq(t.loja.situacaoCadastro, "aprovada");
    const [loja] = await consultarLojas(tx, and(eq(t.loja.id, linha.id), aprovada));
    if (!loja) return { ok: false, erro: "DADOS_INVALIDOS" };
    const calculo = calcularPedido(entrada, loja, await consultarProdutos(tx, eq(t.loja.id, linha.id)), agora);
    if (!calculo.ok) return calculo;

    const [{ abertos }] = await tx.select({ abertos: count() }).from(t.pedido).where(and(
      eq(t.pedido.clienteTelefone, entrada.cliente.telefone),
      notInArray(t.pedido.status, ["concluido", "cancelado"]),
      gt(t.pedido.criadoEm, new Date(agora.getTime() - JANELA_EM_ABERTO)),
    ));
    if (abertos >= MAX_EM_ABERTO) return { ok: false, erro: "MUITAS_TENTATIVAS" };

    const [{ ultimo }] = await tx.select({ ultimo: max(t.pedido.numero) }).from(t.pedido).where(eq(t.pedido.lojaId, linha.id));
    // a trava da loja impede que dois pedidos vendam a mesma unidade
    const quantidades = somarPorProduto(calculo.itens);
    const controlados = await tx.select({ id: t.produto.id, estoque: t.produto.estoque }).from(t.produto)
      .where(and(inArray(t.produto.id, [...quantidades.keys()]), isNotNull(t.produto.estoque)))
      .orderBy(asc(t.produto.id)).for("update");
    // nada foi escrito até aqui: recusar não deixa resto
    if (!cabeNoEstoque(quantidades, controlados)) return { ok: false, erro: "ITEM_INDISPONIVEL" };
    for (const { id: produtoId, estoque } of controlados) {
      const quantidade = quantidades.get(produtoId)!;
      await tx.update(t.produto).set({ estoque: sql`${t.produto.estoque} - ${quantidade}` }).where(eq(t.produto.id, produtoId));
      if (estoque === quantidade) esgotou = true;
    }
    const baixados = new Set(controlados.map((p) => p.id));

    const id = novoId();
    const endereco = entrada.entrega.tipo === "entrega" ? entrada.entrega.endereco : null;

    await tx.insert(t.pedido).values({
      id,
      lojaId: linha.id,
      lojaNome: loja.nome,
      numero: (ultimo ?? 0) + 1,
      clienteNome: entrada.cliente.nome,
      clienteTelefone: entrada.cliente.telefone,
      tipoEntrega: entrada.entrega.tipo,
      rua: endereco?.rua,
      numeroEndereco: endereco?.numero,
      bairro: endereco?.bairro,
      referencia: endereco?.referencia,
      formaPagamento: entrada.pagamento.forma,
      trocoPara: entrada.pagamento.forma === "dinheiro" ? entrada.pagamento.trocoPara : null,
      subtotal: calculo.subtotal,
      taxaEntrega: calculo.taxaEntrega,
      total: calculo.total,
      chaveIdempotencia: entrada.chaveIdempotencia,
      criadoEm: agora,
      atualizadoEm: agora,
    });
    await tx.insert(t.pedidoItem).values(calculo.itens.map((item, ordem) => {
      const opcoes = item.opcaoIds.map((opcaoId, i) => ({ opcaoId, nome: item.adicionais[i] }));
      return {
        pedidoId: id,
        produtoId: item.produtoId,
        nome: item.nome,
        precoUnitario: item.precoUnitario,
        quantidade: item.quantidade,
        adicionais: opcoes,
        observacao: item.observacao,
        baixouEstoque: baixados.has(item.produtoId),
        ordem,
      };
    }));
    await tx.insert(t.pedidoEvento).values({ pedidoId: id, status: "recebido", quando: agora });
    novo = { loja: loja.nome, numero: (ultimo ?? 0) + 1, total: calculo.total, itens: calculo.itens };
    return { ok: true, pedidoId: id };
  });
  return { resultado, novo, esgotou };
}

/** Lê pedidos com os itens, no formato do painel (com os dados do cliente). Do mais novo para o mais antigo. */
export async function lerPedidos(onde: SQL | undefined, limite = 500): Promise<Pedido[]> {
  const linhas = await banco()
    .select({ pedido: t.pedido, lojaSlug: t.loja.slug })
    .from(t.pedido)
    .innerJoin(t.loja, eq(t.pedido.lojaId, t.loja.id))
    .where(onde)
    .orderBy(desc(t.pedido.criadoEm))
    .limit(limite);
  if (!linhas.length) return [];
  const itens = await banco().select().from(t.pedidoItem)
    .where(inArray(t.pedidoItem.pedidoId, linhas.map((l) => l.pedido.id)))
    .orderBy(asc(t.pedidoItem.ordem));
  const porPedido = Map.groupBy(itens, (i) => i.pedidoId);

  return linhas.map(({ pedido: p, lojaSlug }) => ({
    id: p.id,
    numero: p.numero,
    criadoEm: p.criadoEm.toISOString(),
    lojaSlug,
    lojaNome: p.lojaNome,
    cliente: { nome: p.clienteNome ?? "", telefone: p.clienteTelefone ?? "" },
    entrega: p.tipoEntrega === "retirada"
      ? { tipo: "retirada" }
      : { tipo: "entrega", endereco: { rua: p.rua ?? "", numero: p.numeroEndereco ?? "", bairro: p.bairro ?? "", referencia: p.referencia ?? "" } },
    pagamento: { forma: p.formaPagamento, trocoPara: p.trocoPara },
    itens: (porPedido.get(p.id) ?? []).map((i) => ({
      id: i.id,
      produtoId: i.produtoId,
      nome: i.nome,
      precoUnitario: i.precoUnitario,
      quantidade: i.quantidade,
      opcaoIds: i.adicionais.map((a) => a.opcaoId),
      adicionais: i.adicionais.map((a) => a.nome),
      observacao: i.observacao,
    })),
    subtotal: p.subtotal,
    taxaEntrega: p.taxaEntrega,
    total: p.total,
    status: p.status,
    ...(p.motivoCancelamento && { motivoCancelamento: p.motivoCancelamento }),
  }));
}

/** O que quem tem o link vê. Telefone, sobrenome, rua e número não saem daqui. */
export async function buscarPedidosPublicos(ids: string[]): Promise<PedidoPublico[]> {
  if (!ids.length) return [];
  return (await lerPedidos(inArray(t.pedido.id, ids))).map(({ cliente, entrega, ...pedido }) => ({
    ...pedido,
    primeiroNome: cliente.nome.split(" ")[0],
    entrega: entrega.tipo === "retirada" ? entrega : { tipo: "entrega", bairro: entrega.endereco.bairro },
  }));
}

export const idDePedido = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/.test(id);
