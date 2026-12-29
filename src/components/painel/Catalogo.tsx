"use client";
import { ImageOff } from "lucide-react";
import { useEffect, useState } from "react";
import { EditorProduto } from "./EditorProduto";
import { usePainel } from "./Shell";
import { principal, secundario } from "./estilos";
import { reais } from "@/lib/formato";
import { chamar } from "./chamar";
import { pausarProduto, removerProduto, salvarProduto } from "@/lib/actions/loja";
import type { Produto } from "@/lib/types";

export function Catalogo() {
  const { loja, produtos, mudarProdutos, recarregar } = usePainel();
  /** undefined = fechado, null = produto novo */
  const [editando, setEditando] = useState<Produto | null | undefined>(undefined);
  const [removendo, setRemovendo] = useState("");
  const secoes = [...new Set(produtos.map((p) => p.secao))];
  const [erro, setErro] = useState("");

  // o estoque muda a cada venda: busca de novo ao abrir a aba
  useEffect(() => {
    recarregar();
  }, [recarregar]);

  /** devolve o texto do erro, ou "" se salvou */
  async function salvar(p: Produto) {
    const r = await chamar(() => salvarProduto(p));
    if (!r.ok) return r.mensagem;
    // o servidor dá ids novos a produtos, grupos e opções: vale o que voltou
    mudarProdutos((atual) => (atual.some((x) => x.id === p.id) ? atual.map((x) => (x.id === p.id ? r.produto : x)) : [...atual, r.produto]));
    return "";
  }

  async function pausar(p: Produto) {
    const r = await chamar(() => pausarProduto(p.id, !p.pausado));
    if (!r.ok) return setErro(r.mensagem);
    setErro("");
    mudarProdutos((atual) => atual.map((x) => (x.id === p.id ? { ...x, pausado: !p.pausado } : x)));
  }

  async function remover(id: string) {
    const r = await chamar(() => removerProduto(id));
    if (!r.ok) return setErro(r.mensagem);
    setErro("");
    mudarProdutos((atual) => atual.filter((x) => x.id !== id));
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-titulo text-2xl font-extrabold">Cardápio</h1>
        <button type="button" className={principal} onClick={() => setEditando(null)}>Novo produto</button>
      </div>
      {erro && <p role="alert" className="mt-4 rounded-xl bg-rapadura p-3">{erro}</p>}
      {produtos.length === 0 && <p className="mt-4 text-suave">Seu cardápio está vazio. Cadastre o primeiro produto.</p>}

      {secoes.map((secao) => (
        <section key={secao} className="mt-6">
          <h2 className="font-titulo text-xl font-bold">{secao}</h2>
          <ul>
            {produtos.filter((p) => p.secao === secao).map((p) => (
              <li key={p.id} className="border-b border-linha py-3">
                <div className="flex gap-3">
                  {p.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor
                    <img src={p.fotoUrl} alt={`Foto de ${p.nome}`} loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <span className="grid size-20 shrink-0 place-content-center justify-items-center gap-1 rounded-xl border border-dashed border-linha text-xs text-suave">
                      <ImageOff size={20} aria-hidden />
                      Sem foto
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-4 font-semibold">
                      <span>{p.nome}{(p.pausado || p.estoque === 0) && <span className="ml-2 rounded-full bg-rapadura px-2 py-0.5 text-sm">Esgotado</span>}</span>
                      <span className="shrink-0 tabular-nums">{reais(p.preco)}</span>
                    </div>
                    <p className="text-sm text-suave">{p.descricao}</p>
                    {p.estoque != null && <p className="mt-1 text-sm font-semibold tabular-nums">{p.estoque} em estoque</p>}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {/* sem estoque, o que resolve é repor a quantidade em Editar */}
                  {p.estoque !== 0 && <button type="button" className={secundario} onClick={() => pausar(p)}>{p.pausado ? "Voltar a vender" : "Marcar como esgotado"}</button>}
                  <button type="button" className={secundario} onClick={() => setEditando(p)}>Editar</button>
                  {removendo === p.id ? (
                    <>
                      <button type="button" className="min-h-11 rounded-full bg-erro px-4 text-sm font-semibold text-white" onClick={() => remover(p.id)}>Confirmar remoção</button>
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
        <EditorProduto key={editando?.id ?? "novo"} produto={editando} lojaSlug={loja.slug} secoes={secoes} aoSalvar={salvar} aoFechar={() => setEditando(undefined)} />
      )}
    </div>
  );
}
