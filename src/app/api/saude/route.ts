import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { banco } from "@/server/db";

/** Usado pelo Docker e pelo monitor: o app está de pé e fala com o banco? */
export async function GET() {
  await connection();
  try {
    await banco().execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
