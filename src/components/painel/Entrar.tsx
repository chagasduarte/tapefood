"use client";
import { useRouter } from "next/navigation";
import { useLojas } from "@/lib/services/ajustes";
import { entrar } from "@/lib/services/painel";
import { Toldo } from "@/components/ui/Toldo";
import type { Loja } from "@/lib/types";

export function Entrar(props: { lojas: Loja[] }) {
  const lojas = useLojas(props.lojas);
  const router = useRouter();
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="font-titulo text-3xl font-extrabold">Painel da loja</h1>
      <p className="mt-2 text-suave">Demonstração: escolha uma loja. O login com senha chega junto com o servidor.</p>
      <ul className="mt-5 space-y-3">
        {lojas.map((l) => (
          <li key={l.slug}>
            <button type="button" onClick={() => { entrar(l.slug); router.push("/painel/pedidos"); }}
              className="w-full overflow-hidden rounded-2xl border border-linha bg-white text-left hover:border-tinta">
              <Toldo cor={l.cor} />
              <span className="block p-4 font-titulo text-xl font-bold">{l.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
