import "server-only";
import { eq } from "drizzle-orm";
import { semAcento } from "@/lib/formato";
import type { EntradaCadastro } from "@/lib/types";
import { gerarHash } from "../auth/senha";
import { banco } from "../db";
import * as t from "../db/schema";
import { textoDoEndereco } from "../dominio/endereco";

// todas escuras o bastante para texto branco
const CORES = ["#1f3a93", "#8a2f5c", "#1b6e4a", "#4b2a7b", "#a63d17", "#0f5e73"];

export async function criarCadastro({ email, senha, loja }: EntradaCadastro) {
  const senhaHash = await gerarHash(senha);
  const base = semAcento(loja.nome).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "loja";

  return banco().transaction(async (tx) => {
    const [usuario] = await tx.insert(t.usuario).values({ email, senhaHash, papel: "lojista" })
      .onConflictDoNothing({ target: t.usuario.email }).returning({ id: t.usuario.id });
    if (!usuario) return null;

    for (let n = 1; ; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      const [criada] = await tx.insert(t.loja).values({
        ...loja,
        endereco: textoDoEndereco(loja.endereco),
        enderecoDetalhado: loja.endereco,
        slug,
        donoId: usuario.id,
        cor: CORES[Math.floor(Math.random() * CORES.length)],
        chavePix: "",
        formasPagamento: ["cartao", "dinheiro"],
        aceitaRetirada: true,
        aceitaEntrega: false,
        tempoMin: 30,
        tempoMax: 45,
      }).onConflictDoNothing({ target: t.loja.slug }).returning({ id: t.loja.id });
      if (criada) {
        const [{ slug: final }] = await tx.select({ slug: t.loja.slug }).from(t.loja).where(eq(t.loja.id, criada.id));
        return { usuarioId: usuario.id, slug: final };
      }
    }
  });
}
