/** Um login de teste por loja de exemplo. Só em banco local e com SEED_SENHA definida. */
import { and, eq, isNull } from "drizzle-orm";
import { lojas } from "../../lib/mock/dados";
import { gerarHash } from "../auth/senha";
import type { conectar } from "./conexao";
import * as t from "./schema";

export async function criarLojistasDeTeste(db: ReturnType<typeof conectar>["db"]) {
  const senha = process.env.SEED_SENHA;
  const local = ["127.0.0.1", "localhost"].includes(new URL(process.env.DATABASE_URL!).hostname);
  if (!senha || !local || process.env.NODE_ENV === "production") {
    console.log("Lojistas de teste não criados (exigem SEED_SENHA e banco local).");
    return;
  }
  const senhaHash = await gerarHash(senha);
  for (const { slug } of lojas) {
    await db.transaction(async (tx) => {
      const [loja] = await tx.select({ id: t.loja.id }).from(t.loja).where(and(eq(t.loja.slug, slug), isNull(t.loja.donoId)));
      if (!loja) return;
      const email = `${slug}@exemplo.com`;
      await tx.insert(t.usuario).values({ email, senhaHash, papel: "lojista" }).onConflictDoNothing({ target: t.usuario.email });
      const [usuario] = await tx.select({ id: t.usuario.id }).from(t.usuario).where(eq(t.usuario.email, email));
      await tx.update(t.loja).set({ donoId: usuario.id }).where(eq(t.loja.id, loja.id));
    });
  }
}
