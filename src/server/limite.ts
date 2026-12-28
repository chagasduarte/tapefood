/** Limite de tentativas em memória: basta porque o app é um processo só. */
import "server-only";

const registros = new Map<string, number[]>();

export function dentroDoLimite(chave: string, maximo: number, janelaMs: number) {
  const agora = Date.now();
  if (registros.size > 10_000) registros.clear();
  const recentes = (registros.get(chave) ?? []).filter((quando) => agora - quando < janelaMs);
  const ok = recentes.length < maximo;
  if (ok) recentes.push(agora);
  registros.set(chave, recentes);
  return ok;
}
