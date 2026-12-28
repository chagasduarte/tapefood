import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-12">
      <h1 className="font-titulo text-3xl font-extrabold">Não encontramos essa página</h1>
      <p className="mt-2 text-suave">O link pode estar errado ou a loja saiu do TapeFoods.</p>
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-azul px-6 font-semibold text-white">Ver lojas</Link>
    </main>
  );
}
