"use client";
import { useEffect, useRef, useState } from "react";
import { CampoFoto } from "./Foto";
import { campo, deCentavos, paraCentavos, principal, secundario } from "./estilos";
import type { Produto } from "@/lib/types";

const novoId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

type Grupo = { id: string; nome: string; obrigatorio: boolean; max: number; opcoes: { id: string; nome: string; preco: string }[] };

export function EditorProduto({ produto, lojaSlug, secoes, aoSalvar, aoFechar }: {
  produto: Produto | null;
  lojaSlug: string;
  secoes: string[];
  /** devolve o texto do erro, ou "" se salvou */
  aoSalvar: (p: Produto) => Promise<string>;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [secao, setSecao] = useState(produto?.secao ?? secoes[0] ?? "");
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [preco, setPreco] = useState(produto ? deCentavos(produto.preco) : "");
  const [grupos, setGrupos] = useState<Grupo[]>(() =>
    (produto?.grupos ?? []).map((g) => ({ id: g.id, nome: g.nome, obrigatorio: g.min > 0, max: g.max, opcoes: g.opcoes.map((o) => ({ ...o, preco: deCentavos(o.preco) })) })));
  const estoqueInicial = produto?.estoque?.toString() ?? "";
  const [estoque, setEstoque] = useState(estoqueInicial);
  const [erro, setErro] = useState("");
  const [fotoUrl, setFotoUrl] = useState(produto?.fotoUrl);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => ref.current?.showModal(), []);

  const mudarGrupo = (id: string, parte: Partial<Grupo>) => setGrupos((gs) => gs.map((g) => (g.id === id ? { ...g, ...parte } : g)));

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const valor = paraCentavos(preco);
    const problema =
      (!nome.trim() && "Informe o nome.") ||
      (!secao.trim() && "Informe a seção, como Bebidas.") ||
      (!(valor > 0) && "Informe o preço, como 12,50.") ||
      (!/^\d{0,5}$/.test(estoque.trim()) && "O estoque é um número inteiro, como 20.") ||
      (grupos.some((g) => !g.nome.trim() || !g.opcoes.length) && "Cada grupo precisa de nome e de ao menos uma opção.") ||
      (grupos.some((g) => g.opcoes.some((o) => !o.nome.trim() || Number.isNaN(paraCentavos(o.preco || "0")))) && "Confira o nome e o preço das opções.");
    if (problema) return setErro(problema);
    setErro("");
    setSalvando(true);
    const falhou = await aoSalvar({
      ...produto,
      fotoUrl,
      id: produto?.id ?? novoId(),
      lojaSlug,
      nome: nome.trim(),
      secao: secao.trim(),
      descricao: descricao.trim(),
      preco: valor,
      // só vai quando o dono mexeu no campo: salvar o resto não desfaz as vendas feitas com o editor aberto
      estoque: estoque === estoqueInicial ? undefined : estoque.trim() ? Number(estoque) : null,
      grupos: grupos.map((g) => ({
        id: g.id,
        nome: g.nome.trim(),
        min: g.obrigatorio ? 1 : 0,
        max: g.obrigatorio ? 1 : Math.min(Math.max(g.max, 1), g.opcoes.length),
        opcoes: g.opcoes.map((o) => ({ id: o.id, nome: o.nome.trim(), preco: paraCentavos(o.preco || "0") })),
      })),
    });
    setSalvando(false);
    if (falhou) return setErro(falhou);
    ref.current?.close();
  }

  return (
    <dialog ref={ref} onClose={aoFechar} aria-labelledby="titulo-editor" className="m-auto max-h-[90dvh] w-full max-w-lg rounded-3xl bg-white p-5 text-tinta backdrop:bg-tinta/60">
      <form onSubmit={salvar} noValidate className="space-y-3">
        <h2 id="titulo-editor" className="font-titulo text-2xl font-bold">{produto ? "Editar produto" : "Novo produto"}</h2>
        <label className="block font-semibold">Nome<input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} className={campo} /></label>
        <label className="block font-semibold">Seção
          <input value={secao} onChange={(e) => setSecao(e.target.value)} list="secoes" maxLength={40} className={campo} />
          <datalist id="secoes">{secoes.map((s) => <option key={s} value={s} />)}</datalist>
        </label>
        <label className="block font-semibold">Descrição<input value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={140} className={campo} /></label>
        <label className="block font-semibold">Preço (R$)<input inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} className={campo} /></label>

        <label className="block font-semibold">Quantidade em estoque
          <input inputMode="numeric" value={estoque} onChange={(x) => setEstoque(x.target.value)} aria-describedby="ajuda-estoque" className={campo} />
        </label>
        <p id="ajuda-estoque" className="text-sm text-suave">Cada venda desconta daqui e, ao chegar a zero, o produto aparece como esgotado. Deixe em branco para não controlar.</p>

        <CampoFoto url={fotoUrl} rotulo="Foto" aoMudar={setFotoUrl} aoEnviar={setEnviandoFoto} />

        {grupos.map((g) => (
          <fieldset key={g.id} className="space-y-2 rounded-2xl border border-linha p-3">
            <legend className="px-1 text-sm font-semibold">Grupo de adicionais</legend>
            <label className="block text-sm font-semibold">Nome do grupo<input value={g.nome} onChange={(e) => mudarGrupo(g.id, { nome: e.target.value })} className={campo} /></label>
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={g.obrigatorio} onChange={(e) => mudarGrupo(g.id, { obrigatorio: e.target.checked })} className="size-5 accent-urucum" /> Cliente precisa escolher 1</label>
            {!g.obrigatorio && (
              <label className="block text-sm font-semibold">Máximo de escolhas<input type="number" min={1} value={g.max || ""} onChange={(e) => mudarGrupo(g.id, { max: Number(e.target.value) })} className={campo} /></label>
            )}
            {g.opcoes.map((o, i) => (
              <div key={o.id} className="flex items-center gap-2">
                <input aria-label={`Opção ${i + 1}: nome`} placeholder="Opção" value={o.nome} onChange={(e) => mudarGrupo(g.id, { opcoes: g.opcoes.map((x) => (x.id === o.id ? { ...x, nome: e.target.value } : x)) })} className={`${campo} min-w-0 flex-1`} />
                <input aria-label={`Opção ${i + 1}: preço extra`} placeholder="+ R$" inputMode="decimal" value={o.preco} onChange={(e) => mudarGrupo(g.id, { opcoes: g.opcoes.map((x) => (x.id === o.id ? { ...x, preco: e.target.value } : x)) })} className={`${campo} !w-20`} />
                <button type="button" className="min-h-11 text-sm underline" onClick={() => mudarGrupo(g.id, { opcoes: g.opcoes.filter((x) => x.id !== o.id) })}>Remover</button>
              </div>
            ))}
            <div className="flex flex-wrap gap-3">
              <button type="button" className={secundario} onClick={() => mudarGrupo(g.id, { opcoes: [...g.opcoes, { id: novoId(), nome: "", preco: "" }] })}>Adicionar opção</button>
              <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => setGrupos((gs) => gs.filter((x) => x.id !== g.id))}>Remover grupo</button>
            </div>
          </fieldset>
        ))}
        <button type="button" className={secundario} onClick={() => setGrupos((gs) => [...gs, { id: novoId(), nome: "", obrigatorio: false, max: 1, opcoes: [{ id: novoId(), nome: "", preco: "" }] }])}>Adicionar grupo de adicionais</button>

        {erro && <p role="alert" className="rounded-xl bg-rapadura p-3">{erro}</p>}
        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={salvando || enviandoFoto} className={`${principal} disabled:opacity-60`}>Salvar produto</button>
          <button type="button" onClick={() => ref.current?.close()} className="min-h-11 font-semibold underline">Fechar sem salvar</button>
        </div>
      </form>
    </dialog>
  );
}
