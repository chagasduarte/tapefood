import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Cardapio } from "@/components/cliente/Cardapio";
import { buscarLoja, listarProdutos } from "@/lib/services/catalogo";

type Props = { params: Promise<{ slug: string }> };

// sem generateStaticParams: loja nova aparece sem precisar de outro build
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const loja = await buscarLoja((await params).slug);
  return loja ? { title: `${loja.nome} | TapeFoods`, description: loja.descricao } : {};
}

export default function PaginaLoja({ params }: Props) {
  return (
    <Suspense fallback={<p className="pt-8 text-suave">Carregando…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: Props) {
  const loja = await buscarLoja((await params).slug);
  if (!loja) notFound();
  return <Cardapio loja={loja} produtos={await listarProdutos(loja.slug)} />;
}
