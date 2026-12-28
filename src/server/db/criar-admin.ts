/** ADMIN_EMAIL=... ADMIN_SENHA=... npm run admin:criar (variáveis, para a senha não ficar nos argumentos) */
import { loadEnvConfig } from "@next/env";
import { gerarHash } from "../auth/senha";
import { conectar } from "./conexao";
import * as t from "./schema";

async function main() {
  loadEnvConfig(process.cwd());
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_SENHA ?? "";
  if (!email || senha.length < 12) throw new Error("Defina ADMIN_EMAIL e ADMIN_SENHA (ao menos 12 caracteres).");
  const { db, cliente } = conectar();
  try {
    const criado = await db.insert(t.usuario).values({ email, senhaHash: await gerarHash(senha), papel: "admin" })
      .onConflictDoNothing({ target: t.usuario.email }).returning({ id: t.usuario.id });
    console.log(criado.length ? "Admin criado." : "Já existe uma conta com esse e-mail; nada mudou.");
  } finally {
    await cliente.end();
  }
}

main().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
