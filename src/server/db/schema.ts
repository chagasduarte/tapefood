/** Dinheiro em centavos (integer). Datas em timestamptz. Ver PLANO-BACK.md, seção 3. */
import { relations, sql } from "drizzle-orm";
import {
  boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, smallint, text, timestamp, unique,
} from "drizzle-orm/pg-core";
import type { EnderecoLoja } from "../../lib/types";

export const papel = pgEnum("papel", ["lojista", "admin"]);
export const situacaoCadastro = pgEnum("situacao_cadastro", ["pendente", "aprovada", "bloqueada"]);
export const formaPagamento = pgEnum("forma_pagamento", ["pix", "cartao", "dinheiro"]);
export const statusPedido = pgEnum("status_pedido", [
  "recebido", "em_preparo", "saiu_para_entrega", "pronto_para_retirada", "concluido", "cancelado",
]);
export const tipoEntrega = pgEnum("tipo_entrega", ["entrega", "retirada"]);

const id = () => text().primaryKey().$defaultFn(() => crypto.randomUUID());

export const usuario = pgTable("usuario", {
  id: id(),
  email: text().notNull().unique(),
  senhaHash: text("senha_hash").notNull(),
  papel: papel().notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const sessao = pgTable("sessao", {
  tokenHash: text("token_hash").primaryKey(),
  usuarioId: text("usuario_id").notNull().references(() => usuario.id, { onDelete: "cascade" }),
  expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
}, (t) => [index().on(t.usuarioId)]);

export const loja = pgTable("loja", {
  id: id(),
  /** Uma loja por conta. Vazio só nas lojas de exemplo, até existir login (B2). */
  donoId: text("dono_id").references(() => usuario.id).unique(),
  slug: text().notNull().unique(),
  nome: text().notNull(),
  descricao: text().notNull(),
  categoria: text().notNull(),
  cor: text().notNull(),
  whatsapp: text().notNull(),
  chavePix: text("chave_pix").notNull(),
  /** Texto exibido. Montado a partir de enderecoDetalhado, quando houver. */
  endereco: text().notNull(),
  /** Nulo nas lojas cadastradas antes do endereço por CEP. */
  enderecoDetalhado: jsonb("endereco_detalhado").$type<EnderecoLoja>(),
  formasPagamento: formaPagamento("formas_pagamento").array().notNull(),
  aceitaRetirada: boolean("aceita_retirada").notNull(),
  aceitaEntrega: boolean("aceita_entrega").notNull(),
  tempoMin: integer("tempo_min").notNull(),
  tempoMax: integer("tempo_max").notNull(),
  fotoUrl: text("foto_url"),
  situacaoCadastro: situacaoCadastro("situacao_cadastro").notNull().default("pendente"),
  pausadaAte: timestamp("pausada_ate", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

const daLoja = () => text("loja_id").notNull().references(() => loja.id, { onDelete: "cascade" });

export const turno = pgTable("turno", {
  lojaId: daLoja(),
  /** 0 = domingo. */
  dia: smallint().notNull(),
  abre: smallint().notNull(),
  fecha: smallint().notNull(),
}, (t) => [
  primaryKey({ columns: [t.lojaId, t.dia] }),
  check("turno_valido", sql`${t.dia} between 0 and 6 and ${t.abre} between 0 and 1439 and ${t.fecha} between 0 and 1439`),
]);

export const taxaBairro = pgTable("taxa_bairro", {
  lojaId: daLoja(),
  bairro: text().notNull(),
  taxa: integer().notNull(),
  ordem: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.lojaId, t.bairro] }), check("taxa_positiva", sql`${t.taxa} >= 0`)]);

export const secao = pgTable("secao", {
  id: id(),
  lojaId: daLoja(),
  nome: text().notNull(),
  ordem: integer().notNull().default(0),
}, (t) => [unique().on(t.lojaId, t.nome)]);

export const produto = pgTable("produto", {
  id: id(),
  lojaId: daLoja(),
  secaoId: text("secao_id").notNull().references(() => secao.id),
  nome: text().notNull(),
  descricao: text().notNull().default(""),
  preco: integer().notNull(),
  fotoUrl: text("foto_url"),
  pausado: boolean().notNull().default(false),
  arquivadoEm: timestamp("arquivado_em", { withTimezone: true }),
  ordem: integer().notNull().default(0),
  /** Nulo = sem controle de estoque. */
  estoque: integer(),
}, (t) => [index().on(t.lojaId), check("preco_positivo", sql`${t.preco} >= 0`), check("estoque_positivo", sql`${t.estoque} >= 0`)]);

export const grupoOpcoes = pgTable("grupo_opcoes", {
  id: id(),
  produtoId: text("produto_id").notNull().references(() => produto.id, { onDelete: "cascade" }),
  nome: text().notNull(),
  min: integer().notNull(),
  max: integer().notNull(),
  ordem: integer().notNull().default(0),
}, (t) => [index().on(t.produtoId), check("min_max", sql`${t.min} >= 0 and ${t.max} >= 1 and ${t.min} <= ${t.max}`)]);

export const opcao = pgTable("opcao", {
  id: id(),
  grupoId: text("grupo_id").notNull().references(() => grupoOpcoes.id, { onDelete: "cascade" }),
  nome: text().notNull(),
  preco: integer().notNull(),
  ordem: integer().notNull().default(0),
}, (t) => [index().on(t.grupoId), check("opcao_positiva", sql`${t.preco} >= 0`)]);

/** Cópia do momento da compra. Os dados do cliente ficam nulos depois de anonimizados. */
export const pedido = pgTable("pedido", {
  id: text().primaryKey(),
  lojaId: text("loja_id").notNull().references(() => loja.id),
  lojaNome: text("loja_nome").notNull(),
  numero: integer().notNull(),
  clienteNome: text("cliente_nome"),
  clienteTelefone: text("cliente_telefone"),
  tipoEntrega: tipoEntrega("tipo_entrega").notNull(),
  rua: text(),
  numeroEndereco: text("numero_endereco"),
  bairro: text(),
  referencia: text(),
  formaPagamento: formaPagamento("forma_pagamento").notNull(),
  trocoPara: integer("troco_para"),
  subtotal: integer().notNull(),
  taxaEntrega: integer("taxa_entrega").notNull(),
  total: integer().notNull(),
  status: statusPedido().notNull().default("recebido"),
  motivoCancelamento: text("motivo_cancelamento"),
  chaveIdempotencia: text("chave_idempotencia").notNull().unique(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  anonimizadoEm: timestamp("anonimizado_em", { withTimezone: true }),
}, (t) => [
  unique().on(t.lojaId, t.numero),
  index().on(t.lojaId, t.criadoEm),
  index().on(t.lojaId, t.atualizadoEm),
  check("valores_positivos", sql`${t.subtotal} >= 0 and ${t.taxaEntrega} >= 0 and ${t.total} = ${t.subtotal} + ${t.taxaEntrega}`),
]);

export const pedidoItem = pgTable("pedido_item", {
  id: id(),
  pedidoId: text("pedido_id").notNull().references(() => pedido.id, { onDelete: "cascade" }),
  produtoId: text("produto_id").notNull().references(() => produto.id),
  nome: text().notNull(),
  precoUnitario: integer("preco_unitario").notNull(),
  quantidade: integer().notNull(),
  adicionais: jsonb().$type<{ opcaoId: string; nome: string }[]>().notNull(),
  observacao: text().notNull().default(""),
  /** Se a venda descontou do estoque: só o que saiu volta no cancelamento. */
  baixouEstoque: boolean("baixou_estoque").notNull().default(false),
  ordem: integer().notNull().default(0),
}, (t) => [index().on(t.pedidoId), check("item_valido", sql`${t.quantidade} > 0 and ${t.precoUnitario} >= 0`)]);

export const pedidoEvento = pgTable("pedido_evento", {
  id: id(),
  pedidoId: text("pedido_id").notNull().references(() => pedido.id, { onDelete: "cascade" }),
  status: statusPedido().notNull(),
  quando: timestamp({ withTimezone: true }).notNull().defaultNow(),
  /** Vazio quando o evento vem do cliente. */
  usuarioId: text("usuario_id").references(() => usuario.id, { onDelete: "set null" }),
}, (t) => [index().on(t.pedidoId)]);

export const lojaRelacoes = relations(loja, ({ many }) => ({ turnos: many(turno), taxas: many(taxaBairro) }));
export const turnoRelacoes = relations(turno, ({ one }) => ({ loja: one(loja, { fields: [turno.lojaId], references: [loja.id] }) }));
export const taxaRelacoes = relations(taxaBairro, ({ one }) => ({ loja: one(loja, { fields: [taxaBairro.lojaId], references: [loja.id] }) }));
export const grupoRelacoes = relations(grupoOpcoes, ({ many }) => ({ opcoes: many(opcao) }));
export const opcaoRelacoes = relations(opcao, ({ one }) => ({ grupo: one(grupoOpcoes, { fields: [opcao.grupoId], references: [grupoOpcoes.id] }) }));
