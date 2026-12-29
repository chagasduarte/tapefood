import "server-only";
import { updateTag } from "next/cache";

/** Renova o catálogo público de uma loja. Só funciona dentro de uma Server Action. */
export function renovarVitrine(slug: string) {
  updateTag("lojas");
  updateTag(`loja:${slug}`);
}
