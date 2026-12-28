import { lojaDaSessao } from "@/server/auth/sessao";
import { guardarFoto, MAX_BYTES } from "@/server/fotos";
import { dentroDoLimite } from "@/server/limite";
import { falha } from "@/server/resposta";
import type { ErroPainel } from "@/lib/types";

const erro = (status: number, codigo: ErroPainel, mensagem?: string) => Response.json(falha(codigo, mensagem), { status });

export async function POST(req: Request) {
  // route handler não confere a origem sozinho, como as actions fazem
  const origem = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origem || new URL(origem).host !== host) return erro(403, "NAO_AUTENTICADO");

  const loja = await lojaDaSessao();
  if (!loja) return erro(401, "NAO_AUTENTICADO");
  if (!dentroDoLimite(`foto:${loja.id}`, 60, 60 * 60_000)) return erro(429, "MUITAS_TENTATIVAS");

  const grande = "A foto precisa ter no máximo 5 MB.";
  // recusa antes de ler o corpo; a folga cobre o envelope do formulário
  if (!(Number(req.headers.get("content-length")) <= MAX_BYTES + 100_000)) return erro(413, "DADOS_INVALIDOS", grande);
  const arquivo = (await req.formData().catch(() => null))?.get("foto");
  if (!(arquivo instanceof File)) return erro(400, "DADOS_INVALIDOS", "Envie o arquivo no campo foto.");
  if (arquivo.size > MAX_BYTES) return erro(413, "DADOS_INVALIDOS", grande);

  const url = await guardarFoto(loja.id, Buffer.from(await arquivo.arrayBuffer()));
  return url ? Response.json({ ok: true, url }) : erro(415, "DADOS_INVALIDOS", "Use uma foto JPEG, PNG ou WebP.");
}
