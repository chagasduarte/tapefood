ALTER TABLE "pedido_item" ADD COLUMN "baixou_estoque" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "produto" ADD COLUMN "estoque" integer;--> statement-breakpoint
ALTER TABLE "produto" ADD CONSTRAINT "estoque_positivo" CHECK ("produto"."estoque" >= 0);