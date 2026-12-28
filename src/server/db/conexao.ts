/** Sem "server-only": o seed também usa. O app deve importar de ./index. */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export function conectar() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL (veja .env.example).");
  const cliente = postgres(url, { max: 10 });
  return { db: drizzle(cliente, { schema }), cliente };
}

type Banco = ReturnType<typeof conectar>["db"];
/** A conexão ou uma transação aberta nela. */
export type Executor = Banco | Parameters<Parameters<Banco["transaction"]>[0]>[0];
