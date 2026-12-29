"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Contador } from "@/components/ui/Contador";
import { adicionar, useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formato";
import type { Loja, Produto } from "@/lib/types";

export function ModalProduto({ loja, produto, aberta, aoFechar }: { loja: Loja; produto: Produto; aberta: boolean; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [escolhas, setEscolhas] = useState<Record<string, string[]>>({});
  const [quantidade, setQuantidade] = useState(1);
  const [observacao, setObservacao] = useState("");
  const [confirmarTroca, setConfirmarTroca] = useState(false);
  const carrinho = useCarrinho();

  useEffect(() => ref.current?.showModal(), []);

  const grupos = produto.grupos ?? [];
  const marcadas = grupos.flatMap((g) => g.opcoes.filter((o) => escolhas[g.id]?.includes(o.id)));
  const precoUnitario = produto.preco + marcadas.reduce((s, o) => s + o.preco, 0);
  const pendente = grupos.find((g) => (escolhas[g.id]?.length ?? 0) < g.min);

  function alternar(grupoId: string, opcaoId: string, max: number) {
    setEscolhas((e) => {
      const atual = e[grupoId] ?? [];
      if (atual.includes(opcaoId)) return { ...e, [grupoId]: atual.filter((i) => i !== opcaoId) };
      if (max === 1) return { ...e, [grupoId]: [opcaoId] };
      return atual.length < max ? { ...e, [grupoId]: [...atual, opcaoId] } : e;
    });
  }

  function confirmar() {
    if (carrinho && carrinho.lojaSlug !== loja.slug && !confirmarTroca) return setConfirmarTroca(true);
    adicionar(loja, {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      produtoId: produto.id,
      nome: produto.nome,
      precoUnitario,
      quantidade,
      opcaoIds: marcadas.map((o) => o.id),
      adicionais: marcadas.map((o) => o.nome),
      observacao: observacao.trim(),
    });
    ref.current?.close();
  }

  return (
    <dialog ref={ref} onClose={aoFechar} aria-labelledby="titulo-produto"
      className="m-auto mb-0 max-h-[90dvh] w-full max-w-lg rounded-t-3xl bg-white p-0 text-tinta backdrop:bg-tinta/60 sm:mb-auto sm:rounded-3xl">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id="titulo-produto" className="font-titulo text-2xl font-bold">{produto.nome}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="grid size-11 shrink-0 place-items-center rounded-full border border-linha">
            <X size={20} />
          </button>
        </div>
        <p className="mt-1 text-suave">{produto.descricao}</p>
        {produto.fotoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor
          <img src={produto.fotoUrl} alt="" className="mt-3 max-h-60 w-full rounded-xl object-cover" />
        )}

        {grupos.map((g) => (
          <fieldset key={g.id} className="mt-5">
            <legend className="font-semibold">{g.nome}</legend>
            <p className="text-sm text-suave">
              {g.min > 0 ? "Obrigatório, escolha 1" : g.max === 1 ? "Opcional" : `Opcional, até ${g.max}`}
            </p>
            {g.opcoes.map((o) => {
              const marcada = escolhas[g.id]?.includes(o.id) ?? false;
              const cheio = g.max > 1 && (escolhas[g.id]?.length ?? 0) >= g.max;
              return (
                <label key={o.id} className="flex min-h-11 items-center gap-3 has-disabled:opacity-40">
                  <input type={g.min === 1 && g.max === 1 ? "radio" : "checkbox"} name={g.id} checked={marcada}
                    disabled={!marcada && cheio} onChange={() => alternar(g.id, o.id, g.max)} className="size-5 accent-urucum" />
                  <span className="flex-1">{o.nome}</span>
                  {o.preco > 0 && <span className="text-sm text-suave">+ {reais(o.preco)}</span>}
                </label>
              );
            })}
          </fieldset>
        ))}

        <label className="mt-5 block font-semibold">
          Alguma observação?
          <textarea value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={140} rows={2}
            placeholder="Ex.: sem cebola" className="mt-2 w-full rounded-xl border border-linha p-3 font-normal" />
        </label>
      </div>

      <div className="sticky bottom-0 border-t border-linha bg-white p-4">
        {!aberta ? (
          <p className="text-center font-semibold text-suave">A loja está fechada e não aceita pedidos agora.</p>
        ) : (
          <>
            {confirmarTroca && (
              <p role="alert" className="mb-3 rounded-xl bg-rapadura p-3 text-sm">
                Sua sacola tem itens de {carrinho?.lojaNome}. Ao trocar de loja, eles são removidos.
              </p>
            )}
            <div className="flex items-center gap-3">
              <Contador valor={quantidade} rotulo="quantidade" aoMudar={setQuantidade} />
              <button type="button" onClick={confirmar} disabled={!!pendente}
                className="min-h-12 flex-1 rounded-full bg-urucum px-4 font-semibold text-white disabled:bg-linha disabled:text-suave">
                {pendente ? `Escolha: ${pendente.nome.toLowerCase()}` : `${confirmarTroca ? "Trocar e adicionar" : "Adicionar"} ${reais(precoUnitario * quantidade)}`}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
