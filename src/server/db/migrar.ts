/** Aplica as migrações em produção, sem depender do drizzle-kit (que é só de desenvolvimento). */
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { conectar } from "./conexao";

async function main() {
  const { db, cliente } = conectar();
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
    console.log("Migrações aplicadas.");
  } finally {
    await cliente.end();
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
