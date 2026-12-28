CREATE TYPE "public"."forma_pagamento" AS ENUM('pix', 'cartao', 'dinheiro');--> statement-breakpoint
CREATE TYPE "public"."papel" AS ENUM('lojista', 'admin');--> statement-breakpoint
CREATE TYPE "public"."situacao_cadastro" AS ENUM('pendente', 'aprovada', 'bloqueada');--> statement-breakpoint
CREATE TYPE "public"."status_pedido" AS ENUM('recebido', 'em_preparo', 'saiu_para_entrega', 'pronto_para_retirada', 'concluido', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."tipo_entrega" AS ENUM('entrega', 'retirada');--> statement-breakpoint
CREATE TABLE "grupo_opcoes" (
	"id" text PRIMARY KEY NOT NULL,
	"produto_id" text NOT NULL,
	"nome" text NOT NULL,
	"min" integer NOT NULL,
	"max" integer NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "min_max" CHECK ("grupo_opcoes"."min" >= 0 and "grupo_opcoes"."max" >= 1 and "grupo_opcoes"."min" <= "grupo_opcoes"."max")
);
--> statement-breakpoint
CREATE TABLE "loja" (
	"id" text PRIMARY KEY NOT NULL,
	"dono_id" text,
	"slug" text NOT NULL,
	"nome" text NOT NULL,
	"descricao" text NOT NULL,
	"categoria" text NOT NULL,
	"cor" text NOT NULL,
	"whatsapp" text NOT NULL,
	"chave_pix" text NOT NULL,
	"endereco" text NOT NULL,
	"formas_pagamento" "forma_pagamento"[] NOT NULL,
	"aceita_retirada" boolean NOT NULL,
	"aceita_entrega" boolean NOT NULL,
	"tempo_min" integer NOT NULL,
	"tempo_max" integer NOT NULL,
	"foto_url" text,
	"situacao_cadastro" "situacao_cadastro" DEFAULT 'pendente' NOT NULL,
	"pausada_ate" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loja_dono_id_unique" UNIQUE("dono_id"),
	CONSTRAINT "loja_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "opcao" (
	"id" text PRIMARY KEY NOT NULL,
	"grupo_id" text NOT NULL,
	"nome" text NOT NULL,
	"preco" integer NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "opcao_positiva" CHECK ("opcao"."preco" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pedido" (
	"id" text PRIMARY KEY NOT NULL,
	"loja_id" text NOT NULL,
	"loja_nome" text NOT NULL,
	"numero" integer NOT NULL,
	"cliente_nome" text,
	"cliente_telefone" text,
	"tipo_entrega" "tipo_entrega" NOT NULL,
	"rua" text,
	"numero_endereco" text,
	"bairro" text,
	"referencia" text,
	"forma_pagamento" "forma_pagamento" NOT NULL,
	"troco_para" integer,
	"subtotal" integer NOT NULL,
	"taxa_entrega" integer NOT NULL,
	"total" integer NOT NULL,
	"status" "status_pedido" DEFAULT 'recebido' NOT NULL,
	"motivo_cancelamento" text,
	"chave_idempotencia" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"anonimizado_em" timestamp with time zone,
	CONSTRAINT "pedido_chave_idempotencia_unique" UNIQUE("chave_idempotencia"),
	CONSTRAINT "pedido_loja_id_numero_unique" UNIQUE("loja_id","numero"),
	CONSTRAINT "valores_positivos" CHECK ("pedido"."subtotal" >= 0 and "pedido"."taxa_entrega" >= 0 and "pedido"."total" = "pedido"."subtotal" + "pedido"."taxa_entrega")
);
--> statement-breakpoint
CREATE TABLE "pedido_evento" (
	"id" text PRIMARY KEY NOT NULL,
	"pedido_id" text NOT NULL,
	"status" "status_pedido" NOT NULL,
	"quando" timestamp with time zone DEFAULT now() NOT NULL,
	"usuario_id" text
);
--> statement-breakpoint
CREATE TABLE "pedido_item" (
	"id" text PRIMARY KEY NOT NULL,
	"pedido_id" text NOT NULL,
	"produto_id" text NOT NULL,
	"nome" text NOT NULL,
	"preco_unitario" integer NOT NULL,
	"quantidade" integer NOT NULL,
	"adicionais" jsonb NOT NULL,
	"observacao" text DEFAULT '' NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "item_valido" CHECK ("pedido_item"."quantidade" > 0 and "pedido_item"."preco_unitario" >= 0)
);
--> statement-breakpoint
CREATE TABLE "produto" (
	"id" text PRIMARY KEY NOT NULL,
	"loja_id" text NOT NULL,
	"secao_id" text NOT NULL,
	"nome" text NOT NULL,
	"descricao" text DEFAULT '' NOT NULL,
	"preco" integer NOT NULL,
	"foto_url" text,
	"pausado" boolean DEFAULT false NOT NULL,
	"arquivado_em" timestamp with time zone,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "preco_positivo" CHECK ("produto"."preco" >= 0)
);
--> statement-breakpoint
CREATE TABLE "secao" (
	"id" text PRIMARY KEY NOT NULL,
	"loja_id" text NOT NULL,
	"nome" text NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "secao_loja_id_nome_unique" UNIQUE("loja_id","nome")
);
--> statement-breakpoint
CREATE TABLE "sessao" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"usuario_id" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taxa_bairro" (
	"loja_id" text NOT NULL,
	"bairro" text NOT NULL,
	"taxa" integer NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "taxa_bairro_loja_id_bairro_pk" PRIMARY KEY("loja_id","bairro"),
	CONSTRAINT "taxa_positiva" CHECK ("taxa_bairro"."taxa" >= 0)
);
--> statement-breakpoint
CREATE TABLE "turno" (
	"loja_id" text NOT NULL,
	"dia" smallint NOT NULL,
	"abre" smallint NOT NULL,
	"fecha" smallint NOT NULL,
	CONSTRAINT "turno_loja_id_dia_pk" PRIMARY KEY("loja_id","dia"),
	CONSTRAINT "turno_valido" CHECK ("turno"."dia" between 0 and 6 and "turno"."abre" between 0 and 1439 and "turno"."fecha" between 0 and 1439)
);
--> statement-breakpoint
CREATE TABLE "usuario" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"senha_hash" text NOT NULL,
	"papel" "papel" NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuario_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "grupo_opcoes" ADD CONSTRAINT "grupo_opcoes_produto_id_produto_id_fk" FOREIGN KEY ("produto_id") REFERENCES "public"."produto"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loja" ADD CONSTRAINT "loja_dono_id_usuario_id_fk" FOREIGN KEY ("dono_id") REFERENCES "public"."usuario"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opcao" ADD CONSTRAINT "opcao_grupo_id_grupo_opcoes_id_fk" FOREIGN KEY ("grupo_id") REFERENCES "public"."grupo_opcoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_loja_id_loja_id_fk" FOREIGN KEY ("loja_id") REFERENCES "public"."loja"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_evento" ADD CONSTRAINT "pedido_evento_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_evento" ADD CONSTRAINT "pedido_evento_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD CONSTRAINT "pedido_item_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD CONSTRAINT "pedido_item_produto_id_produto_id_fk" FOREIGN KEY ("produto_id") REFERENCES "public"."produto"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produto" ADD CONSTRAINT "produto_loja_id_loja_id_fk" FOREIGN KEY ("loja_id") REFERENCES "public"."loja"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produto" ADD CONSTRAINT "produto_secao_id_secao_id_fk" FOREIGN KEY ("secao_id") REFERENCES "public"."secao"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secao" ADD CONSTRAINT "secao_loja_id_loja_id_fk" FOREIGN KEY ("loja_id") REFERENCES "public"."loja"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessao" ADD CONSTRAINT "sessao_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "taxa_bairro" ADD CONSTRAINT "taxa_bairro_loja_id_loja_id_fk" FOREIGN KEY ("loja_id") REFERENCES "public"."loja"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turno" ADD CONSTRAINT "turno_loja_id_loja_id_fk" FOREIGN KEY ("loja_id") REFERENCES "public"."loja"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "grupo_opcoes_produto_id_index" ON "grupo_opcoes" USING btree ("produto_id");--> statement-breakpoint
CREATE INDEX "opcao_grupo_id_index" ON "opcao" USING btree ("grupo_id");--> statement-breakpoint
CREATE INDEX "pedido_loja_id_criado_em_index" ON "pedido" USING btree ("loja_id","criado_em");--> statement-breakpoint
CREATE INDEX "pedido_loja_id_atualizado_em_index" ON "pedido" USING btree ("loja_id","atualizado_em");--> statement-breakpoint
CREATE INDEX "pedido_evento_pedido_id_index" ON "pedido_evento" USING btree ("pedido_id");--> statement-breakpoint
CREATE INDEX "pedido_item_pedido_id_index" ON "pedido_item" USING btree ("pedido_id");--> statement-breakpoint
CREATE INDEX "produto_loja_id_index" ON "produto" USING btree ("loja_id");--> statement-breakpoint
CREATE INDEX "sessao_usuario_id_index" ON "sessao" USING btree ("usuario_id");