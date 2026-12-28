import "server-only";
import { conectar } from "./conexao";

// uma conexão só, mesmo com o recarregamento do `next dev`
const global_ = globalThis as unknown as { banco?: ReturnType<typeof conectar> };

export function banco() {
  return (global_.banco ??= conectar()).db;
}
