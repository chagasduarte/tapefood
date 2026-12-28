import { lojaDaSessao } from "@/server/auth/sessao";
import { pedidosDaLoja } from "@/server/dados/painel";
import { falha } from "@/server/resposta";

export async function GET(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  const loja = await lojaDaSessao();
  if (!loja) return Response.json(falha("NAO_AUTENTICADO"), { status: 401, headers });
  const parametro = new URL(req.url).searchParams.get("desde");
  const desde = parametro ? new Date(parametro) : null;
  if (desde && Number.isNaN(desde.getTime())) return Response.json(falha("DADOS_INVALIDOS"), { status: 400, headers });
  return Response.json({ ok: true, ...(await pedidosDaLoja(loja.id, desde)) }, { headers });
}
