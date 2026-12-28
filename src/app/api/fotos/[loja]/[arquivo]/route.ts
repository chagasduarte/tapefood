import { lerFoto } from "@/server/fotos";

export async function GET(_req: Request, { params }: { params: Promise<{ loja: string; arquivo: string }> }) {
  const { loja, arquivo } = await params;
  const foto = await lerFoto(loja, arquivo);
  if (!foto) return new Response(null, { status: 404 });
  // o nome é aleatório e o conteúdo nunca muda
  return new Response(new Uint8Array(foto), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
