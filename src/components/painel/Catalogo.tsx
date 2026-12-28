"use client";
import { useState } from "react";
import { EditorProduto } from "./EditorProduto";
import { usePainel } from "./Shell";
import { principal, secundario } from "./estilos";
import { reais } from "@/lib/formato";
import { salvarProdutos } from "@/lib/services/ajustes";
import type { Produto } from "@/lib/types";

export function Catalogo() {
  const { loja, produtos } = usePainel();
  /** undefined = fechado, null = produto novo */
  const [editando, setEditando] = useState<Produto | null | undefined>(undefined);
  const [removendo, setRemovendo] = useState("");
  const secoes = [...new Set(produtos.map((p) => p.secao))];
  const gravar = (lista: Produto[]) => salvarProdutos(loja.slug, lista);
  const trocar = (p: Produto) => gravar(produtos.some((x) => x.id === p.id) ? produtos.map((x) => (x.id === p.id ? p : x)) : [...produtos, p]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-titulo text-2xl font-extrabold">Cardápio</h1>
        <button type="button" className={principal} onClick={() => setEditando(null)}>Novo produto</button>
      </div>
      {produtos.length === 0 && <p className="mt-4 text-suave">Seu cardápio está vazio. Cadastre o primeiro produto.</p>}

      {secoes.map((secao) => (
        <section key={secao} className="mt-6">
          <h2 className="font-titulo text-xl font-bold">{secao}</h2>
          <ul>
            {produtos.filter((p) => p.secao === secao).map((p) => (
              <li key={p.id} className="border-b border-linha py-3">
                <div className="flex justify-between gap-4 font-semibold">
                  <span>{p.nome}{p.pausado && <span className="ml-2 rounded-full bg-amarelo px-2 py-0.5 text-sm">Esgotado</span>}</span>
                  <span className="tabular-nums">{reais(p.preco)}</span>
                </div>
                <p className="text-sm text-suave">{p.descricao}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={secundario} onClick={() => trocar({ ...p, pausado: !p.pausado })}>{p.pausado ? "Voltar a vender" : "Marcar como esgotado"}</button>
                  <button type="button" className={secundario} onClick={() => setEditando(p)}>Editar</button>
                  {removendo === p.id ? (
                    <>
                      <button type="button" className="min-h-11 rounded-full bg-erro px-4 text-sm font-semibold text-white" onClick={() => gravar(produtos.filter((x) => x.id !== p.id))}>Confirmar remoção</button>
                      <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => setRemovendo("")}>Manter</button>
                    </>
                  ) : (
                    <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => setRemovendo(p.id)}>Remover</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {editando !== undefined && (
        <EditorProduto key={editando?.id ?? "novo"} produto={editando} lojaSlug={loja.slug} secoes={secoes} aoSalvar={trocar} aoFechar={() => setEditando(undefined)} />
      )}
    </div>
  );
}
